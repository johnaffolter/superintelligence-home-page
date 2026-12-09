import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { initSync, RelateDb } from "@relate/relate-wasm";
import { evidenceEdges, evidenceRecords, evidenceRevision, parseEvidenceQuestion, type EvidenceQuestion } from "../../app/presentation/evidence-corpus";
import { loadEvidence, runEvidenceQuestion } from "../../app/presentation/relate-evidence";

initSync({ module: readFileSync(new URL(import.meta.resolve("@relate/relate-wasm/relate_bg.wasm"))) });

test("preset inputs are allowlisted and pinned sources identify the snapshot", () => {
  assert.equal(parseEvidenceQuestion("ci"), "ci");
  assert.equal(parseEvidenceQuestion(["ci"]), "decision");
  const ids = new Set(evidenceRecords.map(({ id }) => id));
  assert.equal(ids.size, evidenceRecords.length);
  for (const edge of evidenceEdges) assert.ok(ids.has(edge.from) && ids.has(edge.to));
  for (const { source } of evidenceRecords) {
    const url = new URL(source.url);
    assert.equal(url.host, "github.com");
    assert.ok(url.pathname.endsWith(`/blob/${evidenceRevision}/${source.path}`));
    assert.match(url.hash, /^#L\d+(?:-L\d+)?$/);
  }
});

const scenarios: { question: EvidenceQuestion; anchor: string; paths: string[] }[] = [
  { question: "decision", anchor: "combined", paths: ["SUPERSEDES:baseline"] },
  { question: "relevance", anchor: "r5", paths: ["ADDRESSES_WITH:req005", "CHECKS_AGAINST:sc004"] },
  { question: "ci", anchor: "combined-ci", paths: ["COMPARE_WITH:matt-ci", "RUNS:combined-unit"] },
];

for (const { question, anchor, paths } of scenarios) {
  test(`Relate ranks and follows the expected pinned evidence for ${question}`, () => {
    const db = new RelateDb();
    try {
      loadEvidence(db);
      const result = runEvidenceQuestion(db, question);
      assert.equal(result.anchor?.id, anchor);
      assert.deepEqual(result.hops.map(({ relation, record }) => `${relation}:${record.id}`), paths);
      assert.ok(result.hops.some(({ record }) => !result.seeds.some((seed) => seed.record.id === record.id)), "the graph must recover evidence search did not return");
      assert.deepEqual(runEvidenceQuestion(db, question), result);
    } finally {
      db.free();
    }
  });
}
