import assert from "node:assert/strict";
import test from "node:test";
import { buildDailyEdition, buildEditorialDraft, storyPath } from "../../lib/editorial";

const now = new Date("2026-12-02T16:00:00Z");
const zone = "America/Chicago";
const candidate = (id: string, time: string, aiVerdict: string | null = null) => ({
  id, title: `Research ${id}`, url: "https://example.org/paper", summary: "An evidence summary.",
  publishedAt: new Date(time), evidenceLevel: "Preprint", rootTopics: [], aiVerdict,
});

test("edition uses one actual publication day, excludes future and rejected stories, and caps the list", () => {
  const edition = buildDailyEdition([
    candidate("prior", "2026-12-02T05:59:00Z"), candidate("first", "2026-12-02T06:01:00Z"),
    candidate("second", "2026-12-02T07:00:00Z"), candidate("third", "2026-12-02T08:00:00Z"),
    candidate("fourth", "2026-12-02T09:00:00Z"), candidate("reject", "2026-12-02T10:00:00Z", "reject"),
    candidate("future", "2026-12-02T17:00:00Z"), candidate("irrelevant", "2026-12-02T11:00:00Z", "irrelevant"),
  ], now, zone);
  assert.equal(edition?.date, "December 2, 2026");
  assert.equal(edition?.isToday, true);
  assert.deepEqual(edition?.stories.map(({ id }) => id), ["fourth", "third", "second"]);
});

test("edition does not present older publications as today's picks", () => {
  const previous = buildDailyEdition([candidate("prior", "2026-12-02T05:59:00Z")], now, zone);
  assert.equal(previous?.date, "December 1, 2026");
  assert.equal(previous?.isToday, false);
  assert.equal(buildDailyEdition([], now, zone), null);
});

test("drafts link back to evidence without exporting abstracts as original editorial copy", () => {
  const edition = buildDailyEdition([candidate("a/b", "2026-12-02T12:00:00Z")], now, zone)!;
  const link = `https://index.example${storyPath(edition.stories[0].id)}`;
  assert.equal(link, "https://index.example/stories/a%2Fb");
  const newsletter = buildEditorialDraft("newsletter", edition.stories[0], edition.date, link);
  assert.match(newsletter, /Original source: https:\/\/example.org\/paper/);
  assert.match(newsletter, /not independent verification/);
  assert.doesNotMatch(newsletter, /An evidence summary/);
  const x = buildEditorialDraft("x", { ...edition.stories[0], title: "研".repeat(300) }, edition.date, link);
  assert.ok(Array.from(x.slice(0, -link.length)).length * 2 + 23 < 280);
  assert.ok(x.endsWith(link));
  assert.match(buildEditorialDraft("instagram", edition.stories[0], edition.date, link), /SLIDE 2[\s\S]+CAPTION/);
});
