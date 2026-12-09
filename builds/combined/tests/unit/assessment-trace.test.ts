import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateAssessmentRules, runModelCascade } from "../../lib/assessment-rubric";
import { assessmentOrigin, formatRecordedAssessment } from "../../lib/score-reading";
import { parsePublicAssessmentTrail } from "../../lib/stories";

const text = { title: "Testing evaluation awareness", summary: "Models behave differently during evaluations." };
const rules = evaluateAssessmentRules({ ...text, url: "https://example.org/report", inScope: true, scopeReason: "Topic match", topicIds: ["alignment"], significanceScore: 35, rigorScore: 25, hypeScore: 0, promptInjection: false });
const model = { tier: 1, id: "test-model" } as const;
const gateway = { durationMs: 120, inputTokens: 20, outputTokens: 12 };

test("trace distinguishes a metered response from an attempted or skipped call", async () => {
  const invalid = await runModelCascade({ rules, text, models: [model], reserve: async () => true, judge: async () => ({ output: null, gateway }) });
  assert.equal(invalid.accepted, null);
  assert.equal(invalid.trail[0].status, "not-accepted");
  assert.deepEqual(invalid.trail[0].gateway, gateway);
  const unavailable = await runModelCascade({ rules, text, models: [model], reserve: async () => true, judge: async () => { throw Error("internal test detail"); } });
  assert.equal(unavailable.trail[0].status, "unavailable");
  assert.equal(unavailable.trail[0].note?.includes("internal"), false);
  const skipped = await runModelCascade({ rules, text, models: [model], reserve: async () => false, judge: async () => assert.fail("model must not be called") });
  assert.equal(skipped.trail[0].status, "skipped");
  assert.equal(skipped.trail[0].gateway, undefined);
});

test("an accepted model records its guarded score without publishing private SDK metadata", async () => {
  const output = { relevant: true, score: Math.max(5.5, rules.baseline.score), confidence: .9, topics: ["alignment"], reason: "Directly concerns alignment testing.", evidence: "Models behave differently" };
  const result = await runModelCascade({ rules, text, models: [model], reserve: async () => true, judge: async () => ({ output, gateway }) });
  assert.ok(result.accepted);
  assert.equal(result.trail[0].status, "accepted");
  assert.equal(result.trail[0].score, result.accepted.score);
  const publicStep = parsePublicAssessmentTrail([{ ...result.trail[0], gateway: { ...gateway, responseId: "private" }, rawPrompt: "private" }])[0];
  assert.deepEqual(publicStep, result.trail[0]);
});

test("older rule, missing and human assessments are not relabeled as Gateway calls", () => {
  const rule = { tier: 0, model: "tier0-ontology", verdict: "relevant", confidence: .9 } as const;
  const human = { tier: 3, model: null, verdict: "relevant", confidence: 1 } as const;
  assert.deepEqual(parsePublicAssessmentTrail([rule, { tier: 7 }, human]), [rule, human]);
  assert.equal(assessmentOrigin({ aiTier: 0, aiTrail: [rule], aiScore: 7.1, aiModel: rule.model }), "Rules-based assessment");
  assert.equal(assessmentOrigin({ aiTier: 1, aiTrail: [rule, human], aiScore: 8, aiModel: model.id }), "Human consensus");
  assert.equal(formatRecordedAssessment(null), "Not recorded");
  assert.equal(formatRecordedAssessment(8), "8.0/10");
  const legacyError = parsePublicAssessmentTrail([{ tier: 2, model: model.id, confidence: 0, verdict: "unsure", note: "private provider error" }])[0];
  assert.match(legacyError.note ?? "", /did not settle/);
  assert.doesNotMatch(legacyError.note ?? "", /private provider error/);
});
