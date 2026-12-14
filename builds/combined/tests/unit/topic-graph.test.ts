import assert from "node:assert/strict";
import { test } from "node:test";
import { activeTopics, topicActivityWindow } from "../../lib/topic-activity";
import { ONTOLOGY_TOPICS } from "../../lib/ontology-data";
import { GRAPH_PRESETS, TOPIC_EDGES, TOPIC_NEIGHBORS, TOPIC_NODES, parseGraphState, topicGraphHref } from "../../lib/topic-graph";
import { aStar, learnRoute, personalizedPageRank, sageNeighbors, topicGraphReceipt } from "../../lib/topic-graph-algorithms";

const ids = TOPIC_NODES.map(({ id }) => id);

test("topic registry has canonical nodes, typed edge provenance and inverse labels", () => {
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(TOPIC_NODES.every(({ group }) => Number.isInteger(group)));
  for (const topic of ONTOLOGY_TOPICS) {
    const node = TOPIC_NODES.find(({ id }) => id === topic.id)!;
    assert.equal(node.parentId, topic.parent ?? null);
    assert.deepEqual(node.phrases, topic.canonicalPhrases);
    assert.deepEqual(node.extendedTerms, topic.extendedTerms ?? []);
  }
  assert.equal(TOPIC_EDGES.filter(({ basis }) => basis === "ontology").length, TOPIC_NODES.filter(({ kind }) => kind === "subtopic").length);
  for (const edge of TOPIC_EDGES) {
    const forward = TOPIC_NEIGHBORS.get(edge.from)!.find(({ to }) => to === edge.to)!;
    const reverse = TOPIC_NEIGHBORS.get(edge.to)!.find(({ to }) => to === edge.from)!;
    assert.equal(forward.reversed, false);
    assert.equal(reverse.reversed, true);
    assert.equal(forward.cost, edge.basis === "ontology" ? 1 : 2);
    assert.equal(reverse.cost, forward.cost);
    assert.notEqual(reverse.label, forward.label);
  }
});

test("A* matches an independent all-pairs shortest path calculation and traces every edge", () => {
  const distances = ids.map((from) => ids.map((to) => from === to ? 0 : TOPIC_NEIGHBORS.get(from)!.find((edge) => edge.to === to)?.cost ?? Infinity));
  for (const k of ids.keys()) for (const i of ids.keys()) for (const j of ids.keys()) {
    distances[i][j] = Math.min(distances[i][j], distances[i][k] + distances[k][j]);
  }
  for (const [i, from] of ids.entries()) for (const [j, to] of ids.entries()) {
    const { path } = aStar(from, to);
    assert.equal(path?.cost ?? Infinity, distances[i][j], `${from} → ${to}`);
    if (!path) continue;
    assert.equal(path.steps.reduce((sum, step) => sum + step.cost, 0), path.cost);
    let cursor = from;
    for (const step of path.steps) { assert.equal(cursor, step.from); cursor = step.to; }
    assert.equal(cursor, to);
  }
  assert.equal(aStar("missing", "alignment").path, null);
});

test("personalized PageRank conserves probability and changes with context", () => {
  for (const start of ["alignment", "compute-scaling"]) {
    const scores = personalizedPageRank(start);
    assert.equal(scores.length, ids.length);
    assert.equal(scores[0].id, start);
    assert.ok(Math.abs(scores.reduce((sum, { score }) => sum + score, 0) - 1) < 1e-12);
  }
  assert.notEqual(personalizedPageRank("alignment")[1].id, personalizedPageRank("compute-scaling")[1].id);
});

test("GraphSAGE reports context-sensitive learned profiles and the neighbors used", () => {
  const alignment = sageNeighbors("alignment");
  const compute = sageNeighbors("compute-scaling");
  assert.notDeepEqual(alignment.anchor.profile, compute.anchor.profile);
  assert.equal(alignment.scores[0].id, "alignment");
  for (const { id, score, profile, sampled } of alignment.scores) {
    assert.ok(score >= 0 && score <= 1);
    assert.ok(Math.abs(profile.reduce((sum, v) => sum + v, 0) - 1) < 1e-12);
    assert.ok(sampled.length <= 6 && sampled.every((to) => TOPIC_NEIGHBORS.get(id)!.some((edge) => edge.to === to)));
  }
});

test("Q-learning runs seeded training and keeps its route separate from the A* baseline", () => {
  const state = parseGraphState({ from: "alignment", to: "governance-policy", method: "qlearning" });
  const learned = learnRoute(state.from, state.to);
  assert.deepEqual(learned, learnRoute(state.from, state.to));
  assert.ok(learned.goalEpisodes > 0 && learned.goalEpisodes <= learned.episodes);
  assert.equal(learned.path?.steps.at(-1)?.to, state.to);
  assert.ok(learned.path!.cost >= aStar(state.from, state.to).path!.cost);
  const receipt = JSON.parse(JSON.stringify(topicGraphReceipt(state)));
  assert.deepEqual(receipt.state, state);
  assert.equal(receipt.nodes.length, ids.length);
  assert.deepEqual(receipt.result.path, learned.path);
  assert.deepEqual(receipt.result.baseline, aStar(state.from, state.to).path);
});

test("graph state resolves aliases, rejects repeated values and round-trips presets", () => {
  assert.deepEqual(parseGraphState({ from: "SIM", method: ["qlearning", "astar"], to: "nonsense" }), { from: "self-improvement-memory", to: "governance-policy", method: "astar", layout: "families", emphasis: "balanced" });
  for (const { state } of GRAPH_PRESETS) {
    const url = new URL(topicGraphHref(state, true), "https://example.com");
    assert.deepEqual(parseGraphState(Object.fromEntries(url.searchParams)), { ...state, layout: "families", emphasis: "balanced" });
    assert.equal(url.hash, "#graph-results");
  }
});

test("Hot topics rank volume rather than claim quality and preserve negative changes", () => {
  const date = new Date("2026-12-10T12:00:00.000Z");
  assert.deepEqual(topicActivityWindow(date), { through: date.toISOString(), recentFrom: "2026-11-10T12:00:00.000Z", previousFrom: "2026-10-11T12:00:00.000Z" });
  const result = activeTopics([
    { id: "one", label: "One", recent: 7, previous: 9 },
    { id: "two", label: "Two", recent: 3, previous: 0 },
    { id: "three", label: "Three", recent: 3, previous: 1 },
    { id: "four", label: "Four", recent: 0, previous: 4 },
  ]);
  assert.deepEqual(result.map(({ id, change }) => [id, change]), [["one", -2], ["two", 3], ["three", 2]]);
  assert.deepEqual(activeTopics([]), []);
});
