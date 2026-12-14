import assert from "node:assert/strict";
import { test } from "node:test";
import { layoutTopicGraph } from "../../lib/topic-graph-layout";
import { parseGraphState, TOPIC_EDGES, TOPIC_NODES, topicGraphHref } from "../../lib/topic-graph";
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

test("map choices round trip and the export describes the selected view", () => {
  const state = parseGraphState({ from: "alignment", layout: "neighborhood", emphasis: "connections" });
  assert.deepEqual(parseGraphState(Object.fromEntries(new URL(topicGraphHref(state), "https://example.com").searchParams)), state);
  assert.equal(topicGraphReceipt(state).layout.method, "focus-and-direct-neighbors-arrangement");
  assert.equal(topicGraphReceipt(state).layout.emphasis, "connections");
  assert.equal(parseGraphState({ layout: ["circle", "families"], emphasis: "invalid" }).layout, "families");
});
