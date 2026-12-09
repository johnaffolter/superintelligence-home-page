import assert from "node:assert/strict";
import { test } from "node:test";
import { WORKED_EVALUATION_EXAMPLES } from "../../lib/canon-stories";
import { replayFixedExample, workedExampleInput, workedExampleLinks } from "../../lib/evidence-replay";
import { evaluatePaperInspection } from "../../lib/paper-inspection";
import { applyPaperInspectionSample, inspectionShare, normalizePaperInspection, paperInspectionLinks, resolvePaperInspection } from "../../lib/paper-inspection-input";
import { annotatePaperPassage, type PaperSignal } from "../../lib/paper-inspection-signals";
import { PAPER_TEXT_LIMITS, parseAnalysisLabQuery } from "../../lib/schemas";

const example = WORKED_EVALUATION_EXAMPLES[0];

function replay(href: string) {
  const url = new URL(href, "https://example.test");
  return resolvePaperInspection(parseAnalysisLabQuery(Object.fromEntries(url.searchParams)), example);
}

test("page and JSON links replay the edited text and its actual source metadata", () => {
  const draft = {
    ...example, title: "  Is a comparison enough?  ", summary: `  ${"x".repeat(1499)}😀 more  `,
    url: "", sourceKind: "forum" as const, sourceCount: 0,
  };
  const normalized = normalizePaperInspection(draft);
  const links = paperInspectionLinks(draft, example.id);
  assert.ok(links);
  assert.equal(normalized.summary.length, PAPER_TEXT_LIMITS.summary);
  assert.equal(normalized.summary.at(-1), "�");
  assert.deepEqual(replay(links.page), normalized);
  assert.deepEqual(replay(links.json), normalized);
  assert.deepEqual(evaluatePaperInspection(replay(links.json)), evaluatePaperInspection(normalized));
  assert.equal(paperInspectionLinks({ ...draft, title: "  " }), null);
});

test("inspector shares only exact published inputs through fixed replay", () => {
  for (const sample of WORKED_EVALUATION_EXAMPLES) {
    const against = WORKED_EVALUATION_EXAMPLES.find(({ id }) => id !== sample.id)?.id;
    const published = workedExampleLinks(sample.id, against);
    const input = workedExampleInput(sample);
    const exact = paperInspectionLinks(input, sample.id, against);
    assert.ok(exact);
    const fixed = { inputPage: exact.page, page: published.inspector, json: published.json };
    assert.deepEqual(inspectionShare(exact, fixed), { kind: "fixed", page: published.inspector, json: published.json });
    assert.equal(new URL(published.inspector, "https://example.test").searchParams.get("against"), against);
    assert.equal(replayFixedExample(sample.id)?.input.text, input.summary);

    for (const edit of [{ summary: `${input.summary} Extra.` }, { sourceCount: input.sourceCount === 0 ? 1 : 0 }]) {
      const custom = paperInspectionLinks({ ...input, ...edit }, sample.id, against);
      assert.ok(custom);
      assert.deepEqual(inspectionShare(custom, fixed), { kind: "custom", page: `${custom.page}#evidence-decision`, json: custom.json });
    }
  }
});

test("fictional samples start from the same input and can test a rejection without inventing a source", () => {
  assert.equal(applyPaperInspectionSample("add-ci", example).summary.startsWith(example.summary), true);
  const change = applyPaperInspectionSample("add-lean4", { ...example, summary: "x".repeat(1500) });
  assert.ok(change.summary.endsWith("zero sorry axioms."));
  assert.equal(change.summary.length, PAPER_TEXT_LIMITS.summary);
  const trap = applyPaperInspectionSample("cv-trap", example);
  assert.equal(trap.url, "");
  assert.equal(evaluatePaperInspection(trap).tagged.inScope, false);
  assert.deepEqual(replay(paperInspectionLinks(trap)?.page ?? ""), trap);
});

test("selected signal wins an overlap and offsets still match the original passage", () => {
  const signals: PaperSignal[] = [
    { key: "methods", kind: "rigor", label: "Methods", detail: "", terms: ["95% CI"] },
    { key: "topic", kind: "ontology", label: "Topic", detail: "", terms: ["CI (out-of-domain)"] },
  ];
  const passage = "İ: 95% CI (out-of-domain)";
  const getHit = (key: string | null) => annotatePaperPassage(passage, signals, key).map(({ start, end, signal }) => [signal.key, passage.slice(start, end)]);
  assert.deepEqual(getHit(null), [["methods", "95% CI"]]);
  assert.deepEqual(getHit("topic"), [["topic", "CI (out-of-domain)"]]);
});
