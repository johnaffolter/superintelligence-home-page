import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getFeedPresetSelection, parseFeedQuery, serializeAtomFeedQuery } from "../../lib/schemas.ts";

it("distinguishes an active preset from one overridden by the link", () => {
  assert.equal(getFeedPresetSelection(parseFeedQuery({ preset: "empirical-papers", page: "2" }))?.modified, false);
  const override = getFeedPresetSelection(parseFeedQuery({ preset: "empirical-papers", evidence: "all" }));
  assert.equal(override?.preset.id, "empirical-papers");
  assert.equal(override?.modified, true);
  assert.equal(getFeedPresetSelection(parseFeedQuery({ preset: "missing" })), null);
});

describe("Atom subscription query", () => {
  it("keeps the resolved view filters but follows the first page", () => {
    const query = parseFeedQuery({ preset: "empirical-papers", topic: "alignment", q: "oversight", window: "30d", page: "4" });
    const href = serializeAtomFeedQuery(query);
    const url = new URL(href, "https://example.org");
    const restored = parseFeedQuery(Object.fromEntries(url.searchParams));
    assert.deepEqual(restored, { ...query, preset: "", page: 1 });
    assert.equal(url.searchParams.has("preset"), false);
    assert.equal(url.searchParams.has("page"), false);
  });

  it("provides a simple URL for all research", () => {
    assert.equal(serializeAtomFeedQuery(parseFeedQuery({})), "/api/feed.atom");
  });
});
