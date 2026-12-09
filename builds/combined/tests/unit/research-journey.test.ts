import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { FIRST_VISIT_GUIDES, getPageGuide, MORE_RESEARCH_GUIDES, PERSONA_GUIDES } from "../../lib/page-guides";
import { SCORE_GUIDE, SCORE_GUIDE_HREF, SCORE_LIMIT, STORY_SCORE_LABELS } from "../../lib/score-reading";

test("first-visit paths prioritize reader, skeptic, coverage and account needs without losing specialist tools", () => {
  assert.deepEqual(FIRST_VISIT_GUIDES.map(({ id }) => id), ["brief", "evidence", "coverage", "reading-list"]);
  assert.deepEqual(new Set([...FIRST_VISIT_GUIDES, ...MORE_RESEARCH_GUIDES]), new Set(PERSONA_GUIDES));
});

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

test("research cards link to evidence and distinguish unverified signals", () => {
  const card = source("components/story-card.tsx");
  assert.match(card, /<Link href=\{storyHref\}>\{story.title\}<\/Link>/);
  assert.match(card, /No summary was recorded/);
  assert.match(card, /SCORE_LIMIT/);
  assert.match(card, /\$\{storyHref\}#assessment/);
  assert.match(card, /\$\{storyHref\}#decision-heading/);
  assert.match(card, /story\.formalRung !== "none"/);
});

test("story details introduce scope and feed provenance before scoring", () => {
  const story = source("app/stories/[id]/page.tsx");
  assert.ok(story.indexOf('id="assessment"') < story.indexOf('aria-labelledby="coverage-heading"'));
  assert.ok(story.indexOf('aria-labelledby="coverage-heading"') < story.indexOf('aria-labelledby="decision-heading"'));
  assert.match(story, /Why it matched[\s\S]+Why this category\?[\s\S]+STORY_SCORE_LABELS\.significance[\s\S]+What wasn&apos;t verified/);
  assert.match(story, /id="decision-heading" tabIndex=\{-1\}/);
  assert.match(story, /story\.aiScore === null \? "Not recorded"/);
  assert.match(story, /does not establish independent reporting/);
  assert.match(story, /No direct publisher URL is recorded/);
  assert.match(story, /<details[^>]*>\s*<summary>Show recorded verdicts and technical details/);
});

test("the shared guide separates story scores from capabilities and links to a focusable heading", () => {
  assert.deepEqual(SCORE_GUIDE.map(({ label, scale }) => [label, scale]), [
    [STORY_SCORE_LABELS.significance, 100], [STORY_SCORE_LABELS.rigor, 100],
    [STORY_SCORE_LABELS.composite, 100], [STORY_SCORE_LABELS.assessment, 10],
  ]);
  assert.match(SCORE_LIMIT, /do not verify claims or measure AI capabilities/);
  const anchor = SCORE_GUIDE_HREF.split("#")[1];
  assert.match(source("app/analysis/page.tsx"), new RegExp(`id="${anchor}" tabIndex=\\{\\-1\\}`));
  assert.match(source("app/pulse/page.tsx"), /href=\{SCORE_GUIDE_HREF\}/);
});

test("featured and guest account links preserve the story entry point", () => {
  const frontDoor = source("components/research-front-door.tsx");
  const bar = source("components/story-actions-bar.tsx");
  assert.ok(frontDoor.indexOf("#assessment") < frontDoor.indexOf('className="research-dispatch-note"'));
  const guestStart = bar.indexOf("if (!signedIn)");
  const guestControls = bar.slice(guestStart, bar.indexOf('<form method="post"', guestStart));
  assert.match(guestControls, /signin\?returnTo=\$\{accountReturn\}[^>]*>Sign in to vote or save/);
  assert.doesNotMatch(guestControls, /<form/);
  assert.match(source("components/auth-form.tsx"), /href=\{returnTo\}>Return to the story without an account/);
});

test("filtered empty pages offer recovery and audit controls expose pressed state", () => {
  const page = source("app/page.tsx");
  const drawer = source("components/story-audit-drawer.tsx");
  assert.match(page, /query\.page > 1/);
  assert.match(page, /query\.evidence !== "all"/);
  assert.match(page, /Reset to full research corpus/);
  assert.match(drawer, /role="group" aria-label="Explanation reading level"/);
  assert.match(drawer, /aria-pressed=\{level === "intuitive"\}/);
  assert.doesNotMatch(drawer, /role="tablist"/);
  assert.match(source("components/feed-toolbar.tsx"), /<form key=\{currentHref\}/);
});

test("the Saved list refreshes only after a confirmed change and offers a focus target", () => {
  const bar = source("components/story-actions-bar.tsx");
  const savedPage = source("app/saved/page.tsx");
  assert.match(bar, /name="intent" value=\{saveIntent\}/);
  assert.match(bar, /typeof data\?\.saved !== "boolean"[\s\S]+setSaved\(data.saved\)[\s\S]+router\.refresh\(\)/);
  assert.match(bar, /getElementById\("saved-heading"\)\?\.focus\(\)/);
  assert.match(savedPage, /id="saved-heading"[^>]*tabIndex=\{-1\}/);
});

test("each public page has contextual help and persona routes stay distinct", () => {
  for (const route of ["/", "/stories/123", "/brief", "/pulse", "/publish", "/sources", "/review", "/analysis", "/compare", "/limits", "/queue", "/reviewers", "/saved", "/signin", "/signup"]) {
    assert.ok(getPageGuide(route), route);
  }
  assert.notEqual(getPageGuide("/review")?.title, getPageGuide("/reviewers")?.title);
  assert.equal(getPageGuide("/not-a-page"), undefined);
  assert.equal(new Set(PERSONA_GUIDES.map(({ href }) => href)).size, PERSONA_GUIDES.length);
  assert.match(source("app/publish/page.tsx"), new RegExp(`id="${getPageGuide("/publish")?.href.split("#")[1]}"`));
  for (const id of ["publishing", "reviewing"]) {
    assert.equal(readFileSync(join(process.cwd(), `public/demos/${id}.mp4`)).subarray(4, 8).toString(), "ftyp");
  }
});
