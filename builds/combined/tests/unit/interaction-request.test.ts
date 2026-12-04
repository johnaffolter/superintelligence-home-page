import assert from "node:assert/strict";
import { test } from "node:test";
import { isSameOriginRequest, redirectTo, safeReturnPath } from "../../lib/guards.ts";
import { readInteractionRequest } from "../../lib/interaction-request.ts";
import { serializeFeedQuery } from "../../lib/schemas.ts";
import { applyStoryInteraction } from "../../lib/story-interaction-route.ts";

function request(body: string, contentType = "application/json", query = "") {
  return new Request(`https://index.test/api/stories/1/save${query}`, {
    method: "POST", headers: { "content-type": contentType }, body,
  });
}

async function status(req: Request, kind: "vote" | "save" = "save") {
  const result = await readInteractionRequest(req, kind);
  return result.ok ? 200 : result.status;
}

test("save requests require a single supported intent in a bounded payload", async () => {
  assert.deepEqual(await readInteractionRequest(request('{"intent":"add"}'), "save"), {
    ok: true, kind: "save", returnTo: "/", desiredActive: true,
  });
  assert.deepEqual(await readInteractionRequest(request("intent=remove&returnTo=%2Fsaved", "application/x-www-form-urlencoded"), "save"), {
    ok: true, kind: "save", returnTo: "/saved", desiredActive: false,
  });
  for (const body of ["", "{", "{}", "[]", '{"intent":true}', '{"intent":"toggle"}']) {
    assert.equal(await status(request(body)), 400);
  }
  assert.equal(await status(request("intent=add&intent=remove", "application/x-www-form-urlencoded")), 400);
  assert.equal(await status(request("intent=add", "text/plain")), 415);
  assert.equal(await status(request(" ".repeat(8193))), 413);
});

test("no supplied user identity is accepted across encodings", async () => {
  assert.equal(await status(request('{"intent":"add"}', "application/json", "?userId=&user_id=2")), 403);
  assert.equal(await status(request('{"intent":"add","userId":null,"user_id":"1"}')), 403);
  assert.equal(await status(request("intent=add&userId=&userId=2", "application/x-www-form-urlencoded")), 403);
});

test("vote JSON and form fields express exact state; valid legacy requests still toggle", async () => {
  for (const [body, mime, active] of [
    ['{"voted":true}', "application/json", true],
    ["voted=false", "application/x-www-form-urlencoded", false],
    ['{"returnTo":"/"}', "application/json", undefined],
  ] as const) {
    const parsed = await readInteractionRequest(request(body, mime), "vote");
    assert.deepEqual(parsed, { ok: true, kind: "vote", returnTo: "/", desiredActive: active });
  }
  assert.equal(await status(request('{"voted":"false"}'), "vote"), 400);
  assert.equal(await status(request('{"vote":false}'), "vote"), 400);
  assert.equal(await status(request("{broken"), "vote"), 400);
});

test("origin checks reject a foreign site and support the configured preview path", () => {
  const local = "https://index.test";
  assert.equal(isSameOriginRequest(new Request(local, { headers: { origin: local } })), true);
  assert.equal(isSameOriginRequest(new Request(local, { headers: { origin: "https://other.test" } })), false);
  assert.equal(isSameOriginRequest(new Request(local)), false);
  assert.equal(isSameOriginRequest(new Request("http://localhost:3300", {
    headers: { host: "index.test", origin: local, "sec-fetch-site": "same-origin" },
  })), true);
});

test("save checks origin and quota before consuming a body or changing state", async () => {
  const reported = { id: "41", username: "sample", tier: "free", hasEmail: false } as const;
  const calls: string[] = [];
  const actions: NonNullable<Parameters<typeof applyStoryInteraction>[3]> = {
    getCurrentUser: async () => { calls.push("auth"); return reported; },
    consumeQuota: async () => {
      calls.push("quota");
      return { ok: false, usedToday: 1, limit: 1, status: 429, message: "Try later" };
    },
    setUserInteraction: async () => assert.fail("Rejected requests must not write"),
  };
  const context = { params: Promise.resolve({ id: "1" }) };
  const post = (origin: string, body: string) => new Request("https://index.test/api/stories/1/save", {
    method: "POST", headers: { origin, "content-type": "application/json" }, body,
  });

  const foreign = post("https://other.test", '{"intent":"add"}');
  assert.equal((await applyStoryInteraction(foreign, context, "save", actions)).status, 403);
  assert.equal(foreign.bodyUsed, false);
  assert.deepEqual(calls, []);

  const limited = post("https://index.test", "{");
  assert.equal((await applyStoryInteraction(limited, context, "save", actions)).status, 429);
  assert.equal(limited.bodyUsed, false);
  assert.deepEqual(calls, ["auth", "quota"]);

  const allowed = { ...actions, consumeQuota: async () => ({ ok: true, usedToday: 1, limit: 2 }) as const };
  assert.equal((await applyStoryInteraction(post("https://index.test", "{}"), context, "save", allowed)).status, 400);
  assert.equal((await applyStoryInteraction(post("https://index.test", '{"intent":"add","user_id":"42"}'), context, "save", allowed)).status, 403);
  const saved = await applyStoryInteraction(post("https://index.test", '{"intent":"add"}'), context, "save", {
    ...allowed,
    setUserInteraction: async (change) => {
      assert.deepEqual(change, { kind: "save", sessionUserId: "41", storyId: "1", active: true });
      return { ok: true, active: true, votesCount: 0 };
    },
  });
  assert.deepEqual(await saved.json(), { ok: true, saved: true });
});

test("auth round-trip retains nested, encoded research filters and does not truncate unsafe paths", () => {
  const feed = serializeFeedQuery({ topic: "alignment", q: "語".repeat(120), sort: "rigor", window: "365d", evidence: "formal", page: 2 });
  const story = `/stories/1?returnTo=${encodeURIComponent(feed)}`;
  const retry = `/signin?error=credentials&returnTo=${encodeURIComponent(story)}`;
  const response = redirectTo(new Request("https://index.test/api/auth/signin"), retry);
  const actualStory = new URL(response.headers.get("location")!).searchParams.get("returnTo");
  assert.equal(safeReturnPath(actualStory), story);
  const actualFeed = new URL(actualStory!, "https://index.test").searchParams.get("returnTo");
  assert.equal(actualFeed, feed);
  for (const unsafe of ["//other.test/", "/\\other.test/", "/\n/other.test", `/?q=${"a".repeat(7000)}`]) {
    assert.equal(safeReturnPath(unsafe), "/");
  }
});
