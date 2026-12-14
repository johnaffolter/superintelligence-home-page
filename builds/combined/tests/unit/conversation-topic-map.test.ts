import assert from "node:assert/strict";
import { test } from "node:test";
import { mapTaskOutput, parseConversationExport } from "../../lib/conversation-topic-map";

test("imports actual ChatGPT message text and keeps assistant outputs separate", () => {
  const result = parseConversationExport([{ title: "AI safety research", mapping: { a: { message: { author: { role: "user" }, content: { parts: ["Explore AI safety"] }, create_time: 1 } }, b: { message: { author: { role: "assistant" }, content: { parts: ["AI safety evaluations", { image: "ignored" }] }, create_time: 2 } } } }]);
  assert.equal(result.length, 2);
  assert.equal(result[0].kind, "Conversation");
  assert.equal(result[1].kind, "Assistant output");
  assert.equal(result[1].text, "AI safety evaluations");
  assert.ok(result[0].topics.some(({ id }) => id === "safety-risk"));
});

test("rejects invalid exports and keeps unmatched outputs", () => {
  assert.throws(() => parseConversationExport({ conversations: [] }));
  const item = mapTaskOutput("Shopping list", "Apples and pears");
  assert.equal(item.kind, "Task output");
  assert.deepEqual(item.topics, []);
});
