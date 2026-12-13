import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DESCRIBED_LABELS, describeLabel } from "../../lib/label-glossary";

const analysisSource = readFileSync(new URL("../../lib/analysis.ts", import.meta.url), "utf8");
const emittedLabels = [...new Set([...analysisSource.matchAll(/label: "([^"]+)"/g)].map((match) => match[1]))];

test("every evidence and update-type label the analysis emits has a plain description", () => {
  assert.ok(emittedLabels.length >= 10, "expected to find the evidence ladder and update-type labels");
  const missing = emittedLabels.filter((label) => !describeLabel(label));
  assert.deepEqual(missing, [], `add these labels to lib/label-glossary.ts: ${missing.join(", ")}`);
});

test("stored-row fallbacks and the headline-only label are described", () => {
  for (const label of ["Research update", "Public source", "Indexed news headline"]) {
    assert.ok(describeLabel(label), label);
  }
});

test("descriptions stay short enough to sit under a label on a phone", () => {
  for (const label of DESCRIBED_LABELS) {
    const description = describeLabel(label) ?? "";
    assert.ok(description.length > 0 && description.length <= 90, `${label}: ${description.length} chars`);
  }
});

test("lookup ignores surrounding whitespace and returns undefined for unknown labels", () => {
  assert.equal(describeLabel("  Public source "), describeLabel("Public source"));
  assert.equal(describeLabel("Not a real label"), undefined);
});
