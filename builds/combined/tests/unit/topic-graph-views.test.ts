import assert from "node:assert/strict";
import { test } from "node:test";
import { layoutTopicGraph } from "../../lib/topic-graph-layout";
import { GRAPH_VIEW_PRESETS, parseGraphState, TOPIC_EDGES, TOPIC_NODES, topicGraphHref } from "../../lib/topic-graph";
import { topicGraphReceipt } from "../../lib/topic-graph-algorithms";

test("map layouts are deterministic, complete, and place the focus and its direct neighbors in the inner ring", () => {
  const focus = "alignment";
  const neighbors = new Set(TOPIC_EDGES.flatMap((edge) => edge.from === focus ? [edge.to] : edge.to === focus ? [edge.from] : []));
  const positions = layoutTopicGraph(TOPIC_NODES, TOPIC_EDGES, focus, "neighborhood");
  assert.deepEqual(positions, layoutTopicGraph(TOPIC_NODES, TOPIC_EDGES, focus, "neighborhood"));
  assert.equal(positions.size, TOPIC_NODES.length);
  assert.deepEqual(positions.get(focus), { x: 0, y: 0, z: 0 });
  for (const [id, point] of positions) {
    const radius = Math.hypot(point.x, point.y / .8);
    assert.ok(id === focus ? radius === 0 : Math.abs(radius - (neighbors.has(id) ? 3 : 8)) < 1e-10);
  }
  assert.notDeepEqual(positions, layoutTopicGraph(TOPIC_NODES, TOPIC_EDGES, focus, "circle"));
});

test("view presets preserve the analysis and topic while round-tripping through links and exports", () => {
  const original = parseGraphState({ from: "compute-scaling", to: "automating-ai-research", method: "qlearning" });
  assert.equal(new Set(GRAPH_VIEW_PRESETS.map(({ layout, emphasis }) => `${layout}:${emphasis}`)).size, GRAPH_VIEW_PRESETS.length);
  for (const { layout, emphasis } of GRAPH_VIEW_PRESETS) {
    const expected = { ...original, layout, emphasis };
    const actual = parseGraphState(Object.fromEntries(new URL(topicGraphHref(expected), "https://example.com").searchParams));
    assert.deepEqual(actual, expected);
    assert.equal(topicGraphReceipt(actual).layout.emphasis, emphasis);
    assert.equal(topicGraphReceipt(actual).state.from, original.from);
  }
});

test("map choices round trip and the export describes the selected view", () => {
  const state = parseGraphState({ from: "alignment", layout: "neighborhood", emphasis: "connections" });
  assert.deepEqual(parseGraphState(Object.fromEntries(new URL(topicGraphHref(state), "https://example.com").searchParams)), state);
  assert.equal(topicGraphReceipt(state).layout.method, "focus-and-direct-neighbors-arrangement");
  assert.equal(topicGraphReceipt(state).layout.emphasis, "connections");
  assert.equal(parseGraphState({ layout: ["circle", "families"], emphasis: "invalid" }).layout, "families");
});
