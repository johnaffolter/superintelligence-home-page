import { test } from "node:test";
import assert from "node:assert/strict";
import { generateReviewPass, readReviewPass, redeemReviewPass, reviewPassesEnabled } from "../../lib/reviewer-pass.mjs";
import { REVIEW_TRACKS, ReviewTrackSchema, reviewTrack, reviewerHref } from "../../lib/reviewer-tracks";
import { limitFor } from "../../lib/limits";

import { isSameOriginAuthRequest, safeReturnPath } from "../../lib/guards";

const now = 1_800_000_000;

test("auth POSTs require a same-origin browser request", () => {
  const trusted = "https://example.test";
  const makeRequest = (headers: HeadersInit) => new Request(`${trusted}/api/auth/signin`, { method: "POST", headers });
  assert.equal(isSameOriginAuthRequest(makeRequest({ origin: trusted })), true);
  assert.equal(isSameOriginAuthRequest(makeRequest({})), false);
  assert.equal(isSameOriginAuthRequest(makeRequest({ origin: "null" })), false);
  assert.equal(isSameOriginAuthRequest(makeRequest({ origin: "https://other.test", "sec-fetch-site": "same-site" })), false);
});

test("return paths remain local after URL parsing", () => {
  assert.equal(safeReturnPath("/queue?status=resolved#review"), "/queue?status=resolved#review");
  assert.equal(safeReturnPath("/queue\n"), "/");
  assert.equal(safeReturnPath("https://other.test/"), "/");
});

test("a pass creates a distinct sandbox-only credential and expires at the exact cutoff", () => {
  const { code, grant, expires } = generateReviewPass(1, now);
  const pass = redeemReviewPass(code, grant, now);
  assert.ok(pass);
  assert.notEqual(pass.session, code);
  assert.equal(readReviewPass(code, grant, now), null);
  assert.equal(redeemReviewPass(pass.session, grant, now), null);
  assert.deepEqual(readReviewPass(pass.session, grant, expires - 1), { expires });
  assert.equal(readReviewPass(pass.session, grant, expires), null);
  assert.equal(redeemReviewPass(code, grant, expires), null);
});

test("unknown, revoked, future, modified and oversized grants fail closed", () => {
  const { code, grant, expires } = generateReviewPass(48, now);
  const other = generateReviewPass(24, now);
  const pass = redeemReviewPass(code, `${other.grant},${grant}`, now);
  assert.ok(pass);
  assert.equal(readReviewPass(pass.session, other.grant, now), null);
  assert.equal(readReviewPass(pass.session.slice(1) + "_", grant, now), null);
  assert.equal(redeemReviewPass(code, grant, now - 1), null);
  assert.equal(redeemReviewPass(code, grant.replace(String(expires), String(expires + 1)), now), null);
  assert.equal(reviewPassesEnabled("", now), false);
  assert.equal(reviewPassesEnabled("invalid", now), false);
  assert.throws(() => generateReviewPass(49, now));
});

test("tracks are bounded, linkable and have concrete expected results", () => {
  assert.equal(reviewTrack(["operator"]), "reader");
  assert.equal(reviewTrack("unexpected"), "reader");
  for (const track of ReviewTrackSchema.options) {
    assert.equal(new URL(reviewerHref(track), "https://example.com").searchParams.get("track"), track);
    assert.ok(REVIEW_TRACKS[track].tasks.every((task) => task.action && task.expected && /^[#\/]/.test(task.href)));
  }
});

test("free curators get more verdicts and exports without loosening per-minute or AI limits", () => {
  assert.deepEqual(limitFor("free", "review_verdict"), { perDay: 100, perMinute: 10 });
  assert.deepEqual(limitFor("free", "export"), { perDay: 300, perMinute: 20 });
  assert.equal(limitFor("free", "harvest_manual").perDay, 0);
  assert.equal(limitFor("free", "ai_judge").perDay, 0);
});
