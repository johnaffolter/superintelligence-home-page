import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateAssessmentRules, GatewayAttemptError, runModelCascade } from "../../lib/assessment-rubric";
import { assessmentOrigin, formatRecordedAssessment } from "../../lib/score-reading";
import { parsePublicAssessmentTrail } from "../../lib/stories";
import { assessmentInputFingerprint, buildAssessmentEvidence } from "../../lib/assessment-evidence";
import { ScheduledRunIdSchema } from "../../lib/schemas";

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

test("failed Gateway attempts retain only bounded receipt metadata", async () => {
  const receipt = { durationMs: 320, startedAt: "2026-12-13T12:00:00.000Z", outcome: "invalid-output" as const, inputTokens: 25, outputTokens: 9 };
  const result = await runModelCascade({ rules, text, models: [model], reserve: async () => true, judge: async () => { throw new GatewayAttemptError(receipt); } });
  assert.equal(result.trail[0].status, "unavailable");
  assert.deepEqual(result.trail[0].gateway, receipt);
  const [publicStep] = parsePublicAssessmentTrail([{ ...result.trail[0], gateway: { ...receipt, responseId: "private", rawPrompt: "private" } }]);
  assert.deepEqual(publicStep.gateway, receipt);
  const [legacy] = parsePublicAssessmentTrail([{ tier: 1, model: "test-model", verdict: "unsure", confidence: 0, gateway: { durationMs: 2, startedAt: "invalid", outcome: "unknown" } }]);
  assert.deepEqual(legacy.gateway, { durationMs: 2, startedAt: undefined, outcome: undefined });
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

test("story evidence separates actual model spans from current ontology matches and code links", async () => {
  const output = { relevant: true, score: Math.max(5.5, rules.baseline.score), confidence: .9, topics: ["alignment", "alignment"], reason: "Alignment testing", evidence: "Models behave differently" };
  const result = await runModelCascade({ rules, text, models: [model], reserve: async () => true, judge: async () => ({ output, gateway }) });
  assert.deepEqual(result.trail[0].agreedTopicIds, ["alignment"]);
  const input = { ...text, url: "https://example.org/report" };
  const story = {
    ...input, aiTrail: parsePublicAssessmentTrail([
      { tier: 0, model: "rules", confidence: .58, verdict: "unsure", inputFingerprint: assessmentInputFingerprint(input), scheduledRunId: "41", machineResult: { score: 6.5, verdict: "relevant" } },
      ...result.trail,
    ]), aiScore: 8, aiVerdict: "relevant", machineAssessedAt: null,
    topics: [{ id: "alignment", label: "Alignment", matched: ["EVALUATION", "models", "behave diff"], isRoot: true, via: null }],
    sources: [{ sourceId: "example" }], orgs: [], people: [], benchmarks: [], codeUrls: ["https://github.com/team/repo", "javascript:alert(1)", "https://user:password@example.org"],
  };
  const evidence = buildAssessmentEvidence(story);
  assert.deepEqual(evidence.job, { id: "41", href: "/automation?run=41#run-41" });
  assert.equal(evidence.recordedInput, "matches-current");
  assert.equal(evidence.score, 8);
  assert.equal(evidence.machineResult?.score, 6.5);
  assert.deepEqual(evidence.steps[1].quote, { field: "summary", start: 0, end: output.evidence.length, quote: output.evidence });
  assert.deepEqual(evidence.indexed.topics[0].matches.map((match) => match.location?.quote ?? null), ["evaluation", "Models", null]);
  assert.deepEqual(evidence.indexed.code, ["https://github.com/team/repo"]);
  const alias = buildAssessmentEvidence({ ...story, summary: "I wrote it with help from Claude.", orgs: [{ id: "anthropic", label: "Anthropic" }] });
  assert.deepEqual(alias.indexed.organizations[0], { id: "anthropic", label: "Anthropic", location: { field: "summary", quote: "Claude" } });
  const changed = buildAssessmentEvidence({ ...story, url: "https://example.org/another-version" });
  assert.equal(changed.recordedInput, "changed");
  assert.equal(changed.steps[1].quote, null);
  const legacy = buildAssessmentEvidence({ ...story, aiTrail: [] });
  assert.equal(legacy.job, null);
  assert.equal(legacy.recordedInput, "not-recorded");
});

test("receipt IDs are bounded positive bigint strings; legacy trail survives invalid optional fields", () => {
  for (const id of ["abc", "0", "01", ["1", "2"], "9223372036854775808"]) assert.equal(ScheduledRunIdSchema.safeParse(id).success, false);
  assert.equal(ScheduledRunIdSchema.safeParse("9223372036854775807").success, true);
  const [step] = parsePublicAssessmentTrail([{ tier: 0, model: null, verdict: "relevant", confidence: .9, scheduledRunId: "abc", inputFingerprint: "bad" }]);
  assert.equal(step.verdict, "relevant");
  assert.equal(step.scheduledRunId, undefined);
});
