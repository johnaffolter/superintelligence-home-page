import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { describeNote, NOTE_STEPS, ReviewVerdictSchema, VERDICT_CRITERIA, VERDICT_LABEL, VerdictInputSchema } from "../../lib/review-queue";

describe("review criteria", () => {
  it("defines a label and observable criterion for every verdict, with no two criteria identical", () => {
    const criteria = new Set<string>();
    for (const verdict of ReviewVerdictSchema.options) {
      assert.ok(VERDICT_LABEL[verdict].length > 0, `${verdict} label`);
      assert.ok(VERDICT_CRITERIA[verdict].length > 20, `${verdict} criterion`);
      criteria.add(VERDICT_CRITERIA[verdict]);
    }
    assert.equal(criteria.size, ReviewVerdictSchema.options.length);
  });

  it("flags exactly which note steps are missing", () => {
    assert.deepEqual(describeNote("Permissions look wrong."), { complete: false, missing: [...NOTE_STEPS] });
    assert.deepEqual(describeNote("Expected: project only. Observed: org picker."), { complete: false, missing: ["Example", "Evidence"] });
    assert.equal(describeNote("Expected: a. Observed: b. Example: c. Evidence: d.").complete, true);
  });

  it("accepts a note on a verdict and still rejects an unknown verdict or oversized note", () => {
    const base = { queueId: "12", verdict: "overrated" as const };
    assert.equal(VerdictInputSchema.safeParse({ ...base, note: "Expected: a." }).success, true);
    assert.equal(VerdictInputSchema.safeParse({ ...base }).data?.note, "");
    assert.equal(VerdictInputSchema.safeParse({ ...base, verdict: "maybe" }).success, false);
    assert.equal(VerdictInputSchema.safeParse({ ...base, note: "x".repeat(281) }).success, false);
  });
});
