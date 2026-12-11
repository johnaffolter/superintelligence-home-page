import assert from "node:assert/strict";
import { test } from "node:test";
import { feedCardReturn, relatedReturnPath, resolveFeedResume, safeFeedReturn } from "../../lib/feed-return.ts";
import { parseFeedQuery, serializeFeedQuery } from "../../lib/schemas.ts";

test("feed card return preserves filters, sort and pagination but does not change the share query", () => {
  const query = parseFeedQuery({ topic: "alignment", q: "rare events & risk", sort: "rigor", page: "2" });
  const original = serializeFeedQuery(query);
  const destination = feedCardReturn(original, "428");
  const url = new URL(destination, "https://index.example");
  assert.equal(url.hash, "#resume-result");
  assert.equal(url.searchParams.get("resume"), "428");
  assert.equal(safeFeedReturn(destination), destination);
  assert.equal(serializeFeedQuery(parseFeedQuery(url.searchParams)), original);
  assert.equal(feedCardReturn("/", "428"), "/?resume=428#resume-result");
  assert.equal(feedCardReturn(original, "bad/id"), original);
  assert.ok(relatedReturnPath("428", destination).endsWith("#related-research"));
});

test("resolve a return to the exact visible story, falling back only for a valid missing record", () => {
  assert.deepEqual(resolveFeedResume("428", ["12", "428"]), { storyId: "428" });
  assert.deepEqual(resolveFeedResume("428", ["12"]), { storyId: null });
  assert.deepEqual(resolveFeedResume("428", []), { storyId: null });
  for (const invalid of [undefined, ["428", "42"], "0", "00428", "428#other", "1".repeat(21)]) {
    assert.equal(resolveFeedResume(invalid, ["428"]), null);
  }
});

test("a related story can return to the original reading section with one safe entry point", () => {
  const back = relatedReturnPath("42", "/pulse#desk-story-42");
  assert.equal(back, "/stories/42?returnTo=%2Fpulse%23desk-story-42#related-research");
  assert.equal(safeFeedReturn(back), back);
  assert.equal(relatedReturnPath("43", back), "/stories/43#related-research");
  for (const badEntry of ["https://example.com", "//example.com", back]) {
    assert.equal(safeFeedReturn(`/stories/42?returnTo=${encodeURIComponent(badEntry)}#related-research`), "/stories/42#related-research");
  }
});

test("preserves feed filters and saved stories while rejecting external paths", () => {
  assert.equal(safeFeedReturn("/?q=alignment&sort=rigor&page=2"), "/?q=alignment&sort=rigor&page=2");
  assert.equal(safeFeedReturn("/saved"), "/saved");
  assert.equal(safeFeedReturn("/saved?page=2"), "/saved?page=2");
  assert.equal(safeFeedReturn("/pulse#desk-story-42"), "/pulse#desk-story-42");
  assert.equal(safeFeedReturn("/stories/42#related-research"), "/stories/42#related-research");
  for (const value of ["//example.com", "https://example.com", "/other", "/\\example.com", "/?" + "x".repeat(2_000), "/pulse#desk-story-42?next=foo", "/stories/42?other=/pulse#related-research", "/stories/42#assessment", "/stories/42#related-research\n", null]) {
    assert.equal(safeFeedReturn(value), "/");
  }
});
