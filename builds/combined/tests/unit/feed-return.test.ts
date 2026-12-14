import assert from "node:assert/strict";
import { test } from "node:test";
import { feedStoryAnchor, relatedReturnPath, safeFeedReturn } from "../../lib/feed-return.ts";

test("feed cards return to the same story without dropping the reader’s filters", () => {
  const anchor = feedStoryAnchor("340");
  assert.equal(anchor, "feed-story-340");
  for (const feed of ["/", "/?topic=alignment&sort=rigor&page=2"]) {
    const back: string = `${feed}#${anchor}`;
    assert.equal(safeFeedReturn(back), back);
    const viaRelatedStory = relatedReturnPath("340", back);
    assert.equal(safeFeedReturn(viaRelatedStory), viaRelatedStory);
  }
  assert.equal(safeFeedReturn("/#feed-story-340/elsewhere"), "/");
  assert.equal(safeFeedReturn("/?topic=alignment#feed-story-340/elsewhere"), "/");
  assert.equal(safeFeedReturn("/?topic=alignment#results"), "/?topic=alignment#results");
  assert.equal(safeFeedReturn("//example.com/#feed-story-340"), "/");
});

test("topic story returns preserve the graph state without accepting external destinations", () => {
  const back = "/topic-graph?from=interpretability&to=governance-policy&method=astar#topic-stories";
  assert.equal(safeFeedReturn(back), back);
  const withView = "/topic-graph?from=interpretability&to=governance-policy&method=astar&layout=neighborhood&emphasis=focus#topic-stories";
  assert.equal(safeFeedReturn(withView), withView);
  assert.equal(safeFeedReturn(withView.replace("emphasis=focus", "emphasis=focus&next=https://example.com")), "/");
  assert.equal(safeFeedReturn(withView.replace("layout=neighborhood", "layout=unknown")), "/");
  assert.equal(safeFeedReturn("//example.com/topic-graph?from=interpretability&to=governance-policy&method=astar#topic-stories"), "/");
  assert.equal(safeFeedReturn(`${back}?next=https://example.com`), "/");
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
