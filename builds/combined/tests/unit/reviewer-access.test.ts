import { test } from "node:test";
import assert from "node:assert/strict";
import { generateReviewPass, readReviewPass, redeemReviewPass, reviewPassesEnabled } from "../../lib/reviewer-pass.mjs";
import { REVIEW_TRACKS, ReviewTrackSchema, reviewTrack, reviewerHref } from "../../lib/reviewer-tracks";
import { limitFor } from "../../lib/limits";

import { AUTH_BODY_MAX_BYTES, AUTH_PASSWORD_MAX, isSameOriginAuthRequest, readAuthPayload, readReviewPayload, safeReturnPath } from "../../lib/guards";
import { POST as flagStoryRoute } from "../../app/api/stories/[id]/flag/route";
import { POST as verdictRoute } from "../../app/api/review/[id]/verdict/route";
import { verifyCredentials } from "../../lib/auth";
import { POST as signOut } from "../../app/api/auth/signout/route";

test("auth payloads accept JSON objects and native forms", async () => {
  const json = await readAuthPayload(new Request("https://example.test", { method: "POST", headers: { "Content-Type": "Application/JSON; charset=UTF-8" }, body: JSON.stringify({ username: "class-mate_1", password: 123 }) }));
  assert.ok(json.ok);
  assert.equal(json.get("username"), "class-mate_1");
  assert.equal(json.get("password"), "");
  const form = await readAuthPayload(new Request("https://example.test", { method: "POST", body: new URLSearchParams({ returnTo: "/queue", password: " spaces + signs " }) }));
  assert.ok(form.ok);
  assert.equal(form.get("returnTo"), "/queue");
  assert.equal(form.get("password"), " spaces + signs ");
});

test("auth payloads return controlled errors and enforce the actual byte limit", async () => {
  const request = (body: string, headers: HeadersInit) => new Request("https://example.test", { method: "POST", body, headers });
  const headers = { "Content-Type": "application/json" };
  for (const body of ["null", "[]", '"string"', "{"]) {
    assert.match(JSON.stringify(await readAuthPayload(request(body, headers))), /"status":400/);
  }
  const size = AUTH_BODY_MAX_BYTES;
  assert.ok((await readAuthPayload(request("{}".padEnd(size), headers))).ok);
  assert.match(JSON.stringify(await readAuthPayload(request("{}".padEnd(size + 1), { ...headers, "Content-Length": "2" }))), /"status":413/);
  assert.match(JSON.stringify(await readAuthPayload(request(JSON.stringify({ password: "é".repeat(size / 2) }), headers))), /"status":413/);
  assert.match(JSON.stringify(await readAuthPayload(request("abc", { "Content-Type": "multipart/form-data" }))), /"status":415/);
});

test("oversize sign-in passwords are rejected before account lookup", async () => {
  assert.equal(await verifyCredentials("class-mate_1", "x".repeat(AUTH_PASSWORD_MAX + 1)), null);
});

test("sign-out refuses cross-origin requests before touching the session", async () => {
  const response = await signOut(new Request("https://example.test/api/auth/signout", { method: "POST", headers: { origin: "https://other.test" } }));
  assert.equal(response.status, 403);
  assert.equal(response.headers.has("set-cookie"), false);
});

test("review payloads preserve native form fields and reject ambiguous or unexpected fields", async () => {
  const allowed = ["queueId", "verdict", "note", "returnTo"];
  const form = (body: string) => new Request("https://example.test", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
  const valid = await readReviewPayload(form("queueId=12&verdict=confirm&note=clear&returnTo=%2Fqueue"), allowed);
  assert.deepEqual(valid, { ok: true, values: { queueId: "12", verdict: "confirm", note: "clear", returnTo: "/queue" } });
  const duplicate = await readReviewPayload(form("queueId=12&verdict=confirm&verdict=off_topic"), allowed);
  assert.equal(duplicate.ok, false);
  if (!duplicate.ok) assert.equal(duplicate.status, 400);
  const unexpected = await readReviewPayload(form("queueId=12&verdict=confirm&tier=reviewer"), allowed);
  assert.equal(unexpected.ok, false);
  if (!unexpected.ok) assert.equal(unexpected.status, 400);
  const json = await readReviewPayload(new Request("https://example.test", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason: "Needs review", returnTo: "/queue" }) }), ["reason", "returnTo"]);
  assert.deepEqual(json, { ok: true, values: { reason: "Needs review", returnTo: "/queue" } });
  const tooLarge = await readReviewPayload(form(`note=${"x".repeat(8192)}`), allowed);
  assert.equal(tooLarge.ok, false);
  if (!tooLarge.ok) assert.equal(tooLarge.status, 413);
});

test("review mutations reject cross-origin and missing-origin requests before authentication", async () => {
  for (const handler of [flagStoryRoute, verdictRoute]) {
    for (const headers of [new Headers({ origin: "https://other.test" }), new Headers()]) {
      const response = await handler(new Request("https://example.test/api/review/1", { method: "POST", headers }), { params: Promise.resolve({ id: "1" }) });
      assert.equal(response.status, 403);
    }
  }
});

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
  const { code, grant, expires } = generateReviewPass(168, now);
  const other = generateReviewPass(24, now);
  const pass = redeemReviewPass(code, `${other.grant},${grant}`, now);
  assert.ok(pass);
  assert.equal(readReviewPass(pass.session, other.grant, now), null);
  assert.equal(readReviewPass(pass.session.slice(1) + "_", grant, now), null);
  assert.equal(redeemReviewPass(code, grant, now - 1), null);
  assert.equal(redeemReviewPass(code, grant.replace(String(expires), String(expires + 1)), now), null);
  assert.equal(reviewPassesEnabled("", now), false);
  assert.equal(reviewPassesEnabled("invalid", now), false);
  assert.equal(expires - now, 7 * 24 * 3600);
  assert.ok(readReviewPass(pass.session, grant, expires - 1));
  assert.equal(readReviewPass(pass.session, grant, expires), null);
  assert.equal(redeemReviewPass(code, grant.replace(String(expires), String(expires + 1)), now), null);
  assert.throws(() => generateReviewPass(169, now));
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
