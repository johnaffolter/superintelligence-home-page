import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { resolveAnalysisView, workedExampleInput, workedExampleLinks } from "../../lib/evidence-replay";
import { inspectionShare, paperInspectionLinks, resolvePaperInspection } from "../../lib/paper-inspection-input";
import { parseDemoView, presentationPosition } from "../../lib/presentation-query";
import { GUIDED_DEMO_ENTRY, GUIDED_DEMO_STOPS, guidedDemoHref, guidedDemoStop } from "../../lib/route-experience";
import { getCurationBenchmark } from "../../lib/sim-loop";

const params = (href: string) => Object.fromEntries(new URL(href, "https://test.invalid").searchParams);
const companion = JSON.parse(readFileSync(new URL("../../app/presentation/companion.json", import.meta.url), "utf8"));

test("explicit Analysis view wins, then supported legacy links select their own view", () => {
  assert.equal(resolveAnalysisView({}).view, "guide");
  assert.equal(resolveAnalysisView({ example: "alignment-faking" }).view, "worked-examples");
  assert.equal(resolveAnalysisView({ title: "Custom study" }).view, "live-inspector");
  assert.equal(resolveAnalysisView({ round: "0" }).view, "sim-loop");
  assert.equal(resolveAnalysisView({ track: "gemma-decoder" }).view, "sim-loop");
  assert.equal(resolveAnalysisView({ round: "", track: "unknown", tab: "invalid" }).view, "guide");
  assert.equal(resolveAnalysisView({ title: "Conflicting", track: "gemma-decoder", tab: ["guide", "sim-loop"] }).view, "guide");
  assert.equal(resolveAnalysisView({ title: "Conflicting", tab: "forensics" }).view, "forensics");
  assert.equal(resolveAnalysisView({ title: "Conflicting", track: "gemma-decoder", tab: "worked-examples" }).view, "worked-examples");
});

test("reader-facing Analysis aliases resolve to the existing views and links", () => {
  const aliases = { "reading-guide": "guide", examples: "worked-examples", "paper-inspector": "live-inspector", "scoring-tests": "sim-loop" };
  const context = { example: "mesa-optimization-2019", against: "alignment-faking" };
  for (const [tab, view] of Object.entries(aliases)) {
    const alias = resolveAnalysisView({ ...context, tab: [tab, "forensics"] });
    const canonical = resolveAnalysisView({ ...context, tab: view });
    assert.deepEqual(alias, canonical);
  }
});

test("guide, examples, inspector and scoring links preserve the case and peer", () => {
  const links = workedExampleLinks("mesa-optimization-2019", "alignment-faking");
  for (const [link, view] of [[links.guide, "guide"], [links.example, "worked-examples"], [links.inspector, "live-inspector"], [links.benchmark, "sim-loop"]]) {
    const resolved = resolveAnalysisView(params(link));
    assert.equal(resolved.view, view);
    assert.deepEqual(resolved.context, { example: "mesa-optimization-2019", against: "alignment-faking" });
  }
});

test("explicit passages stay custom, keep whitespace and do not leak into other destinations", () => {
  const selected = resolveAnalysisView({ tab: "live-inspector" }).selected;
  const fixed = workedExampleInput(selected);
  const exact = paperInspectionLinks(fixed, selected.id)!;
  const state = resolveAnalysisView(params(exact.page));
  assert.equal(state.custom, true);
  assert.equal(inspectionShare(exact, null).kind, "custom");
  const text = "  AI alignment & evidence\n\nNext line +  ";
  const passage = paperInspectionLinks({ ...fixed, summary: text }, selected.id, "mesa-optimization-2019")!;
  for (const href of [passage.page, passage.json]) {
    const run = resolveAnalysisView(params(href));
    assert.equal(resolvePaperInspection(run.query, fixed).summary, text);
    assert.equal(new URL(run.inspectorHref, "https://test.invalid").searchParams.get("summary"), text);
    for (const link of [run.links.guide, run.links.example, run.links.benchmark, run.links.json]) assert.equal(params(link).summary, undefined);
  }
});

test("guided stops round-trip, and existing slide and fallback links remain valid", () => {
  assert.deepEqual(companion.map(({ id }: { id: number }) => id), [1, 3, 2, 5, 6, 7, 8, 4]);
  assert.equal(GUIDED_DEMO_ENTRY.href, "/presentation?slide=4&view=live#demo-format");
  assert.deepEqual(GUIDED_DEMO_STOPS.map(({ id }) => id), ["story", "phone", "scoring", "tests"]);
  GUIDED_DEMO_STOPS.forEach((stop, index) => {
    const { slide, view } = params(guidedDemoHref(stop));
    const selected = companion[presentationPosition(slide, companion)].id;
    assert.equal(guidedDemoStop(selected, parseDemoView(view, selected)), index);
  });
  assert.equal(presentationPosition(["4", "7"], companion), 7);
  assert.equal(presentationPosition(["bad", "4"], companion), 0);
  assert.equal(parseDemoView(undefined, 4), "recording");
  assert.equal(guidedDemoStop(4, parseDemoView(["screenshots", "live"], 4)), 0);
  assert.equal(parseDemoView(["invalid", "benchmark"], 7), "live");
});

test("classroom evidence records the observed benchmark and remaining miss", () => {
  const slides = JSON.parse(readFileSync(new URL("../../app/presentation/slides.json", import.meta.url), "utf8"));
  const benchmark = getCurationBenchmark();
  const combined = benchmark.results.at(-1)!;
  const slide = slides[6].blocks[2][1];
  assert.ok(slide.includes(`${benchmark.cases.length} fixed cases`));
  for (const result of benchmark.results) assert.ok(slide.includes(`${result.trueShortlists}/${benchmark.expectedShortlists}`));
  assert.ok(slide.includes(`${combined.falseShortlists} false picks, ${combined.missedShortlists} miss`));
  const misses = benchmark.cases.filter(({ expected, decisions }) => expected && !decisions.at(-1));
  assert.equal(misses.length, combined.missedShortlists);
  for (const miss of misses) assert.ok(companion[5].note.includes(miss.title.split(" Enables")[0]));
});
