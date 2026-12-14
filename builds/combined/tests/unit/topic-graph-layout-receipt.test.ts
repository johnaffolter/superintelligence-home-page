import assert from "node:assert/strict";
import { test } from "node:test";
import { parseGraphState, TOPIC_EDGES, TOPIC_NODES } from "../../lib/topic-graph";
import { inspectTopicGraph, topicGraphReceipt } from "../../lib/topic-graph-algorithms";

test("graph export distinguishes fixed layout from graph analysis and resolved entities", () => {
  const state = parseGraphState({ from: "alignment", to: "governance-policy", method: "astar" });
  const result = inspectTopicGraph(state);
  const receipt = JSON.parse(JSON.stringify(topicGraphReceipt(state, result)));
  assert.equal(receipt.layout.method, "fixed-editorial-family-arrangement");
  assert.match(receipt.layout.interpretation, /not a UMAP projection or a graph of resolved entities/);
  assert.deepEqual(receipt.state, state);
  assert.deepEqual(receipt.result, result);
  assert.deepEqual(receipt.nodes, JSON.parse(JSON.stringify(TOPIC_NODES)));
  assert.deepEqual(receipt.edges, JSON.parse(JSON.stringify(TOPIC_EDGES)));
});
