import assert from "node:assert/strict";
import { test } from "node:test";
import { WORKED_EVALUATION_EXAMPLES } from "../../lib/canon-stories";
import { buildEvidenceFeedbackDraft, EvidenceFeedbackDraftSchema, FEEDBACK_NOTE_LIMIT } from "../../lib/evidence-feedback";
import { replayFixedExample, workedExampleInput } from "../../lib/evidence-replay";
import { evaluatePaperInspection } from "../../lib/paper-inspection";
import { FICTIONAL_NEWSLETTER, isFictionalNewsletter, paperInspectionLinks, resolvePaperInspection } from "../../lib/paper-inspection-input";
import { parseAnalysisLabQuery } from "../../lib/schemas";

const report = { criterion: "overall", outcome: "unresolved", note: "Check the methods section." };

for (const example of WORKED_EVALUATION_EXAMPLES) {
  test(`feedback and replay use the same decision: ${example.id}`, () => {
    const { evidenceDecision } = evaluatePaperInspection(workedExampleInput(example));
    const replay = replayFixedExample(example.id);
    assert.ok(replay);
    const result = buildEvidenceFeedbackDraft(evidenceDecision, { kind: "fixed-sample", caseId: example.id }, report);
    assert.ok(result.ok);
    assert.deepEqual(result.draft.decision, { version: replay.evidence.version, action: replay.evidence.action, basis: replay.evidence.basis });
    assert.deepEqual(result.draft.run, { kind: "fixed-sample", caseId: example.id });
    assert.equal(result.draft.status, "unsubmitted-draft");
  });
}

test("custom feedback exports only an explicit note and decision metadata", () => {
  const input = { ...FICTIONAL_NEWSLETTER, title: "Private title about AI alignment", summary: "Private passage about AI alignment", url: "https://example.org/private-url" };
  const { evidenceDecision } = evaluatePaperInspection(input);
  const result = buildEvidenceFeedbackDraft(evidenceDecision, { kind: "custom-passage" }, report);
  assert.ok(result.ok);
  const exported = JSON.stringify(result.draft);
  for (const text of [input.title, input.summary, input.url]) assert.ok(!exported.includes(text));
  assert.deepEqual(EvidenceFeedbackDraftSchema.parse(JSON.parse(exported)), result.draft);
  assert.deepEqual(result.draft.feedback, report);
});

test("feedback requires a real criterion and bounded, meaningful correction notes", () => {
  const { evidenceDecision } = evaluatePaperInspection(FICTIONAL_NEWSLETTER);
  const run = { kind: "fictional-edit" } as const;
  assert.equal(buildEvidenceFeedbackDraft(evidenceDecision, run, { ...report, criterion: "design" }).ok, false);
  assert.equal(buildEvidenceFeedbackDraft(evidenceDecision, run, { ...report, outcome: "challenge", note: "  " }).ok, false);
  assert.equal(buildEvidenceFeedbackDraft(evidenceDecision, run, { ...report, note: "a".repeat(FEEDBACK_NOTE_LIMIT + 1) }).ok, false);
  const correction = buildEvidenceFeedbackDraft(evidenceDecision, run, { ...report, outcome: "challenge", criterion: "attribution" });
  assert.ok(correction.ok);
  assert.equal(correction.draft.run.kind, "fictional-edit");
  const headline = evaluatePaperInspection({ ...FICTIONAL_NEWSLETTER, summary: "" });
  assert.equal(buildEvidenceFeedbackDraft(headline.evidenceDecision, run, { ...report, criterion: "attribution" }).ok, false);
});

test("the newsletter practice link retains fictional provenance without mislabeling custom inputs", () => {
  const links = paperInspectionLinks(FICTIONAL_NEWSLETTER, "alignment-faking");
  assert.ok(links);
  const params = new URL(links.page, "https://example.org").searchParams;
  const input = resolvePaperInspection(parseAnalysisLabQuery(Object.fromEntries(params)), FICTIONAL_NEWSLETTER);
  assert.ok(isFictionalNewsletter(input));
  assert.equal(isFictionalNewsletter({ ...input, summary: "Another passage." }), false);
});
