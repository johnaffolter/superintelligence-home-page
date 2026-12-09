import assert from "node:assert/strict";
import { test } from "node:test";
import { analyzeStory } from "../../lib/analysis";
import { safeFeedReturn } from "../../lib/feed-return";
import { checkDeskDraft, deskEvidence, DeskDraftSchema, publicDeskSpec, safeSourceHref, selectDeskStories, type DeskDraft, type DeskInput } from "../../lib/research-desk";
import { researchDeskCatalog } from "../../lib/research-desk-catalog";
import { developDeskDraft } from "../../lib/research-desk-drafting";
import { getPrivateDeskDraft } from "../../lib/research-desk-store";
import type { SourceKind } from "../../lib/schemas";

const asOf = "2026-12-08T14:00:00.000Z";
const excerpt = "The study compares two conditions on the same benchmark. It reports a different observed result between conditions.";

function story(id: string, { aligned = false, kind = "papers", summary = excerpt, verdict = "relevant", injection = false, url = `https://example.com/studies/${id}` }: { aligned?: boolean; kind?: SourceKind; summary?: string; verdict?: string; injection?: boolean; url?: string } = {}) {
  const topic = { id: aligned ? "alignment" : "capabilities-agi", label: aligned ? "Alignment & Control" : "Capabilities", isRoot: true, matched: [], via: null };
  const rigor = analyzeStory({ title: "Fictional comparison study", summary, url, topics: [] }).paperRigor;
  return {
    id, title: `Fictional paper ${id}`, summary, url, publishedAt: new Date(asOf), inScope: true,
    aiVerdict: verdict, aiScore: 8, aiTier: 0, aiTrail: [], evidenceLevel: "Empirical results",
    paperRigor: { ...rigor, promptInjection: { ...rigor.promptInjection, fired: injection } },
    sources: [{ kind, name: "Example feed" }], topics: [topic], rootTopics: [topic],
  };
}

const note = {
  storyId: "42", quote: "The study compares two conditions on the same benchmark.",
  reportedFinding: "The excerpt reports a difference between two conditions.",
  limitation: "The excerpt does not say whether this difference holds on other benchmarks.",
  alternativeExplanation: "The task selection may account for the observed difference.",
  nextCheck: "Compare the two conditions on an independently chosen task suite.",
};
const draft = DeskDraftSchema.parse({ headline: "A comparison worth reading", takeaway: "The conditions differ in the supplied excerpt, not necessarily in other settings.", notes: [note] });
const evidence = deskEvidence([story("42")]);
const append = (updates: Partial<typeof note>): DeskDraft => ({ ...draft, notes: [{ ...note, ...updates }] });

const base: DeskInput = {
  asOf, status: "live", pool: { eligible: 34, considered: 30, recordedAssessments: 27, limit: 30 },
  stories: [], harvest: null, job: null,
};

test("desk reserves one alignment slot and ranks actual research-feed excerpts above headlines", () => {
  const stories = [story("1", { kind: "news" }), story("2"), story("3", { aligned: true }), story("4"), story("5", { summary: "" }), story("6", { aligned: true, injection: true }), story("7", { verdict: "reject" })];
  assert.deepEqual(selectDeskStories(stories).map(({ id }) => id), ["3", "2", "4"]);
  assert.deepEqual(deskEvidence(selectDeskStories(stories)).map(({ storyId }) => storyId), ["3", "2", "4"]);
});

test("public spec is catalog-valid and exports only safe links and job receipts", () => {
  const spec = publicDeskSpec({ ...base, stories: [story("42"), story("43", { url: "javascript:example" })], job: { day: "2026-12-08", state: "written", checks: 2, harvestId: "9" } });
  assert.equal(researchDeskCatalog.validate(spec).success, true);
  assert.equal(spec.elements["story-43"].props.sourceHref, null);
  assert.equal(safeSourceHref("https://reader:password@example.com"), null);
  assert.equal(safeSourceHref("//example.com"), null);
  const href = new URL(String(spec.elements["story-42"].props.indexHref), "https://index.example");
  assert.equal(href.hash, "#assessment");
  assert.equal(safeFeedReturn(href.searchParams.get("returnTo")), "/pulse#desk-story-42");
  assert.equal(spec.elements["story-42"].props.anchor, "desk-story-42");
  assert.equal(spec.elements["story-43"].props.anchor, "desk-story-43");
  spec.elements["story-42"].props.indexHref = "/stories/42?returnTo=%2Fpulse%23desk-story-43#assessment";
  assert.equal(researchDeskCatalog.validate(spec).success, false);
  assert.deepEqual(Object.keys(spec.elements.receipt.props.job as object), ["day", "message", "checks", "harvestId"]);
  assert.equal(Object.values(spec.elements).some((el) => el.on || el.props.draft), false);
});

test("an unavailable index never substitutes evidence or implies a schedule completed", () => {
  const spec = publicDeskSpec({ ...base, status: "unavailable", pool: null });
  assert.equal(researchDeskCatalog.validate(spec).success, true);
  assert.equal(spec.elements.intake.props.count, 0);
  assert.equal(spec.elements.receipt.props.job, null);
  assert.equal(spec.elements.receipt.props.harvest, null);
  assert.equal(Object.values(spec.elements).some((el) => el.type === "EvidenceCard"), false);
});

test("receipt lookup failures stay distinguishable from missing receipts in shared desk JSON", () => {
  const empty = publicDeskSpec(base);
  const unavailable = publicDeskSpec({ ...base, jobUnavailable: true, harvestUnavailable: true });
  assert.equal(researchDeskCatalog.validate(unavailable).success, true);
  assert.equal(empty.elements.receipt.props.jobUnavailable, false);
  assert.equal(unavailable.elements.receipt.props.jobUnavailable, true);
  assert.equal(unavailable.elements.receipt.props.harvestUnavailable, true);
  assert.equal(unavailable.elements.receipt.props.job, null);
  assert.equal(unavailable.elements.receipt.props.harvest, null);
});

test("the latest intake and draft can reference different runs without sharing a timestamp", () => {
  const startedAt = new Date("2026-12-08T13:00:00Z");
  const finishedAt = new Date("2026-12-08T13:23:00Z");
  const spec = publicDeskSpec({ ...base,
    harvest: { id: "42", trigger: "cron", startedAt, finishedAt, sourcesOk: 5, sourcesFailed: 1, itemsSeen: 12, created: 4, judged: 2, queuedForReview: 1 },
    job: { day: "2026-12-07", state: "held", checks: 2, harvestId: "39" },
  });
  assert.equal(researchDeskCatalog.validate(spec).success, true);
  assert.equal((spec.elements.receipt.props.harvest as { finishedAt: string }).finishedAt, finishedAt.toISOString());
  assert.deepEqual(spec.elements.receipt.props.job, { day: "2026-12-07", message: "Held by automatic checks.", checks: 2, harvestId: "39" });
});

test("the draft gate checks real excerpt attribution, full coverage, and distinct analysis", () => {
  assert.deepEqual(checkDeskDraft(draft, evidence), []);
  assert.deepEqual(checkDeskDraft(append({ storyId: "40" }), evidence), ["unknown-story", "missing-note"]);
  assert.deepEqual(checkDeskDraft(append({ quote: "The authors never ran a benchmark." }), evidence), ["unsupported-quote"]);
  assert.deepEqual(checkDeskDraft({ ...draft, notes: [note, note] }, evidence), ["duplicate-story"]);
  assert.deepEqual(checkDeskDraft(append({ limitation: note.nextCheck }), evidence), ["repeated-analysis"]);
  assert.deepEqual(checkDeskDraft({ ...draft, takeaway: "Read https://untrusted.example for details." }, evidence), ["embedded-link"]);
});

test("one revision can correct a rejected quotation; invalid revisions cannot replace a passing first draft", async () => {
  const bad = append({ quote: "This sentence was not in the indexed excerpt." });
  const repaired = await developDeskDraft(evidence, async () => true, async (prior) => {
    if (!prior) return bad;
    assert.deepEqual(prior.issues, ["unsupported-quote"]);
    return draft;
  });
  assert.deepEqual(repaired, { state: "written", draft, checks: [{ pass: "draft", issues: ["unsupported-quote"] }, { pass: "revision", issues: [] }] });
  const regressed = await developDeskDraft(evidence, async () => true, async (prior) => prior ? bad : draft);
  assert.equal(regressed.state, "written");
  assert.equal(regressed.draft, draft);
  assert.equal((await developDeskDraft(evidence, async () => true, async () => bad)).state, "held");
});

test("budget limits the number of calls, guests and free accounts cannot load drafts", async () => {
  let calls = 0;
  let reservations = 0;
  const result = await developDeskDraft(evidence, async () => ++reservations < 2, async () => { calls++; return draft; });
  assert.equal(result.state, "written");
  assert.equal(calls, 1);
  const noBudget = await developDeskDraft(evidence, async () => false, async () => { throw new Error("must not call"); });
  assert.equal(noBudget.state, "skipped");
  assert.equal(await getPrivateDeskDraft(null), null);
  assert.equal(await getPrivateDeskDraft({ tier: "free" }), null);
});
