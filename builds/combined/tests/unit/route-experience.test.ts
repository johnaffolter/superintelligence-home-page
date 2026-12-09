import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { join } from "node:path";
import { DIRECTORY_ROUTES, localizeRouteHref, PRESENTATION_DEMO, primaryRouteForPath, RESEARCH_ACTIONS, ROUTES, RouteExperienceSchema, routeForPath } from "../../lib/route-experience";
import { parseAnalysisLabQuery, serializeAnalysisLabQuery } from "../../lib/schemas";
import { SCORE_GUIDE_HREF } from "../../lib/score-reading";
import { resolveReadingExplanation } from "../../lib/reading-explanation";
import { getPageGuide } from "../../lib/page-guides";
import { sourceProvenanceLabels } from "../../lib/sources-data";

function pagePaths(dir = "app", path = ""): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return pagePaths(join(dir, entry.name), `${path}/${entry.name}`);
    return entry.name === "page.tsx" ? [path || "/"] : [];
  });
}

test("every Combined page has a distinct, validated experience with a reachable local action", () => {
  const expected = pagePaths().map((path) => path === "/stories/[id]" ? "/stories" : path).sort();
  assert.deepEqual(Object.values(ROUTES).map(({ path }) => path).sort(), expected);
  for (const route of Object.values(ROUTES)) {
    const parsed = RouteExperienceSchema.parse(route);
    for (const { href } of [parsed.primary, ...(parsed.related ?? [])]) {
      const path = new URL(href, `https://example.test${parsed.path}`).pathname;
      if (!href.startsWith("#") && !path.startsWith("/api/")) assert.ok(expected.includes(path), href);
    }
    const actionHrefs = [parsed.primary, ...(parsed.related ?? [])].map(({ href }) => href);
    assert.equal(new Set(actionHrefs).size, actionHrefs.length);
  }
  assert.equal(RouteExperienceSchema.safeParse({ ...ROUTES.brief, primary: { label: "Leave", href: "//other.example" } }).success, false);
});

test("section navigation distinguishes nested pages from exact routes", () => {
  assert.equal(routeForPath("/stories/340"), "story");
  assert.equal(routeForPath("/stories"), undefined);
  assert.equal(primaryRouteForPath("/stories/340"), "home");
  assert.equal(primaryRouteForPath("/analysis"), "method");
  assert.equal(primaryRouteForPath("/reviewers"), "method");
  assert.equal(routeForPath("/reviewers/unexpected"), undefined);
  assert.equal(localizeRouteHref("home", "/#results"), "#results");
  assert.equal(localizeRouteHref("brief", ROUTES.brief.primary.href), "#daily-heading");
  assert.equal(localizeRouteHref("analysis", ROUTES.analysis.primary.href), ROUTES.analysis.primary.href);
  assert.ok(DIRECTORY_ROUTES.some(([id]) => id === "presentation"));
  assert.ok(DIRECTORY_ROUTES.every(([, route]) => route.group !== "account"));
});

test("the presentation demo exposes shareable stops without changing the deck entry", () => {
  assert.equal(ROUTES.presentation.path, "/presentation");
  assert.equal(ROUTES.presentation.primary.href, PRESENTATION_DEMO.story);
  assert.deepEqual(Object.values(PRESENTATION_DEMO).map((href) => {
    const url = new URL(href, "https://example.test");
    return [url.pathname, url.searchParams.get("slide"), url.searchParams.get("view"), url.hash];
  }), [
    ["/presentation", "4", "live", "#demo-format"],
    ["/presentation", "7", "screenshots", "#feedback-view"],
    ["/presentation", "7", "benchmark", "#feedback-view"],
    ["/presentation", "8", null, "#slide-heading"],
  ]);
});

test("Explore uses the same contextual actions as the route registry", () => {
  assert.equal(getPageGuide("/sources")?.href, "#source-directory");
  assert.deepEqual(getPageGuide("/sources")?.related, ROUTES.sources.related);
  assert.equal(getPageGuide("/stories/340")?.related[0].href, "/analysis#score-guide");
  assert.equal(getPageGuide("/publish")?.related[0].href, "#newsletter");
});

test("related links share one glossary and explicit benchmark rounds round-trip", () => {
  assert.equal(SCORE_GUIDE_HREF, ROUTES.analysis.related[0].href);
  assert.equal(SCORE_GUIDE_HREF, ROUTES.story.related[0].href);
  assert.equal(RESEARCH_ACTIONS.scoringComparison.href, ROUTES.compare.related[0].href);
  assert.equal(serializeAnalysisLabQuery({ tab: "sim-loop" }), "/analysis?tab=sim-loop");
  for (const round of [0, 1, 2, 3]) {
    const href = serializeAnalysisLabQuery({ tab: "sim-loop", track: "gemma-decoder", round });
    const params = new URL(href, "https://example.test").searchParams;
    assert.equal(params.get("round"), String(round));
    assert.equal(parseAnalysisLabQuery(Object.fromEntries(params)).round, round);
  }
});

test("feed provenance names publication types without implying claim verification", () => {
  assert.deepEqual(sourceProvenanceLabels({ roleLabel: "primary", reviewLabel: "forum-peer" }), ["Primary material", "Community discussion"]);
  assert.deepEqual(sourceProvenanceLabels({ roleLabel: "secondary", reviewLabel: "curated-synthesis" }), ["Secondary coverage", "Curated summaries"]);
  assert.deepEqual(sourceProvenanceLabels({ roleLabel: "", reviewLabel: "Legacy publication label" }), ["Legacy publication label"]);
});

test("reading explanations prefer usable rules, then attested model or recorded notes, then absence", () => {
  const model = { aiReason: " Recorded note. ", aiModel: "provider/model", aiTrail: [{ tier: 1, model: "provider/model" }] };
  assert.deepEqual(resolveReadingExplanation({ ...model, scopeReason: " Matched AI Safety. " }), { origin: "rules", text: "Matched AI Safety." });
  assert.deepEqual(resolveReadingExplanation({ ...model, scopeReason: " " }), { origin: "model", text: "Recorded note." });
  assert.equal(resolveReadingExplanation({ ...model, aiTrail: [] }).origin, "recorded");
  assert.equal(resolveReadingExplanation({ ...model, aiTrail: [...model.aiTrail, { tier: 3, model: null }] }).origin, "recorded");
  assert.equal(resolveReadingExplanation({ aiReason: "Rule note.", aiModel: "tier0-goodhart-guard" }).origin, "rules");
  assert.deepEqual(resolveReadingExplanation({ ...model, aiReason: " ".repeat(3) }), { origin: "unavailable" });
  assert.deepEqual(resolveReadingExplanation({ aiReason: "x".repeat(1001) }), { origin: "unavailable" });
});
