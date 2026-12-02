import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

test("research cards link to evidence and distinguish unverified signals", () => {
  const card = source("components/story-card.tsx");
  assert.match(card, /<Link href=\{storyHref\}>\{story.title\}<\/Link>/);
  assert.match(card, /No summary was recorded/);
  assert.match(card, /Heuristic scores and extracted mentions are not verification/);
  assert.match(card, /story\.formalRung !== "none"/);
});

test("story details introduce scope and feed provenance before scoring", () => {
  const story = source("app/stories/[id]/page.tsx");
  assert.ok(story.indexOf("Recorded scope:") < story.indexOf('aria-labelledby="coverage-heading"'));
  assert.ok(story.indexOf('aria-labelledby="coverage-heading"') < story.indexOf('aria-labelledby="decision-heading"'));
  assert.match(story, /does not establish independent reporting/);
  assert.match(story, /No scope explanation recorded/);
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
