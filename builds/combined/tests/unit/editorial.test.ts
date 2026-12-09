import assert from "node:assert/strict";
import test from "node:test";
import { buildDailyEdition, buildEditorialDraft, buildWeeklyDigest, buildWeeklyNewsletter, draftDestination, storyPath } from "../../lib/editorial";

test("social composers carry the intended link and only supported platforms receive draft text", () => {
  const story = { ...buildDailyEdition([candidate("a/b", "2026-12-02T12:00:00Z")], now, zone)!.stories[0], title: "研".repeat(400) };
  const link = `https://index.example${storyPath(story.id)}`;
  const bluesky = buildEditorialDraft("bluesky", story, "December 2, 2026", link);
  assert.ok(Array.from(bluesky).length <= 300);
  assert.equal(new URL(draftDestination("bluesky", bluesky, link)!.href).searchParams.get("text"), bluesky);
  const linkedin = new URL(draftDestination("linkedin", "Do not prefill", link)!.href);
  assert.equal(linkedin.searchParams.get("url"), link);
  assert.equal(linkedin.searchParams.has("text"), false);
  const x = new URL(draftDestination("x", `Review me\n\n${link}`, link)!.href);
  assert.equal(x.searchParams.get("text"), "Review me");
  assert.equal(x.searchParams.get("url"), link);
  assert.equal(draftDestination("instagram", "Copy only", link), null);
});

test("weekly picks span the exact rolling window, prioritize topic variety, and cap at five", () => {
  const pick = (id: string, time: string, topic: string) => ({
    ...candidate(id, time), rootTopics: [{ id: topic, label: topic }],
  });
  const digest = buildWeeklyDigest([
    pick("newest", "2026-12-02T15:00:00Z", "Evaluation"),
    pick("repeat", "2026-12-02T14:00:00Z", "Evaluation"),
    pick("repeat", "2026-12-02T14:00:00Z", "Evaluation"),
    pick("same-day", "2026-12-02T13:00:00Z", "Governance"),
    pick("previous-day", "2026-12-01T10:00:00Z", "Interpretability"),
    pick("boundary", "2026-11-25T16:00:00Z", "Policy"),
    pick("older-repeat", "2026-11-29T15:59:00Z", "Evaluation"),
    pick("too-early", "2026-11-25T15:59:59Z", "Training"),
    pick("future", "2026-12-02T16:00:01Z", "Methods"),
    { ...pick("irrelevant", "2026-12-02T15:01:00Z", "Other"), aiVerdict: "irrelevant" },
    { ...pick("rejected", "2026-12-02T15:02:00Z", "Other"), aiVerdict: "reject" },
  ], now, zone);
  assert.deepEqual(digest.stories.map(({ id }) => id), ["newest", "same-day", "previous-day", "boundary", "repeat"]);
  assert.deepEqual(digest.window, { from: "2026-11-25T16:00:00.000Z", through: now.toISOString(), timeZone: zone });
});

test("weekly digest preserves empty weeks and exports source links, not abstracts", () => {
  assert.deepEqual(buildWeeklyDigest([], now, zone).stories, []);
  const digest = buildWeeklyDigest([candidate("week/story", "2026-12-02T12:00:00Z")], now, zone);
  const newsletter = buildWeeklyNewsletter(digest, "https://index.example");
  assert.match(newsletter, /Weekly Editor’s Digest/);
  assert.match(newsletter, /https:\/\/index.example\/stories\/week%2Fstory/);
  assert.match(newsletter, /Original source: https:\/\/example.org\/paper/);
  assert.doesNotMatch(newsletter, /An evidence summary/);
});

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
  assert.equal(edition?.dateKey, "2026-12-02");
  assert.equal(edition?.isToday, true);
  assert.deepEqual(edition?.stories.map(({ id }) => id), ["fourth", "third", "second"]);
});

test("edition does not present older publications as today's picks", () => {
  const previous = buildDailyEdition([candidate("prior", "2026-12-02T05:59:00Z")], now, zone);
  assert.equal(previous?.date, "December 1, 2026");
  assert.equal(previous?.dateKey, "2026-12-01");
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
