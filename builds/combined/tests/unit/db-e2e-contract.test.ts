import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import "next/dist/server/node-environment-baseline";

const here = dirname(fileURLToPath(import.meta.url));
for (const candidate of [
  join(here, "..", "..", ".env.development.local"),
  join(here, "..", "..", "..", "..", ".env.development.local"),
]) {
  if (!process.env.DATABASE_URL && !process.env.POSTGRES_URL && existsSync(candidate)) {
    process.loadEnvFile(candidate);
  }
}

// Force isolated synthetic test schema on Neon so live si_combined & public.* are never touched (Constitution IV).
process.env.DB_SCHEMA = `si_combined_test_${process.pid}_${Date.now()}`;
process.env.JUDGE = "fixtures";

const { ensureSchema, PublicFeedBusyError, S, sql, withPublicFeedRead } = await import("../../lib/db.ts");
const { hashSessionToken, registerUser, verifyCredentials } = await import("../../lib/auth.ts");
const { fetchAllSources, seedDefaultSources } = await import("../../lib/ingest.ts");
const { setUserInteraction } = await import("../../lib/interactions.ts");
const { readInteractionRequest } = await import("../../lib/interaction-request.ts");
const { parseFeedQuery } = await import("../../lib/schemas.ts");
const {
  buildAtomFeedXml,
  buildSourcesOpmlXml,
  getReviewLedger,
  getStoryById,
  getWeeklyBrief,
  listSavedStories,
  listStories,
} = await import("../../lib/stories.ts");

import type { ParsedFeedItem } from "../../lib/feeds.ts";
import type { SourceCatalogEntry } from "../../lib/sources-data.ts";

const SYNTHETIC_SOURCES: SourceCatalogEntry[] = [
  { id: "sample-arxiv", name: "Sample arXiv", kind: "papers", feedUrl: "https://sample.test/arxiv.xml", homeUrl: "https://sample.test", roleLabel: "primary", reviewLabel: "preprint", independence: "independent", provenanceNote: "Sample", history: "none" },
  { id: "sample-lab", name: "Sample Frontier Lab", kind: "frontier-lab", feedUrl: "https://sample.test/lab.xml", homeUrl: "https://sample.test", roleLabel: "primary", reviewLabel: "lab-research", independence: "frontier-vendor", provenanceNote: "Sample", history: "none" },
  { id: "sample-safety", name: "Sample Safety Group", kind: "safety-group", feedUrl: "https://sample.test/safety.xml", homeUrl: "https://sample.test", roleLabel: "primary", reviewLabel: "safety-eval", independence: "independent", provenanceNote: "Sample", history: "none" },
  { id: "sample-research", name: "Sample Research Org", kind: "research-org", feedUrl: "https://sample.test/research.xml", homeUrl: "https://sample.test", roleLabel: "primary", reviewLabel: "forecasting-eval", independence: "independent", provenanceNote: "Sample", history: "none" },
  { id: "sample-forum-a", name: "Sample Forum A", kind: "forum", feedUrl: "https://sample.test/forum-a.xml", homeUrl: "https://sample.test", roleLabel: "primary", reviewLabel: "forum-peer", independence: "independent", provenanceNote: "Sample", history: "none" },
  { id: "sample-forum-b", name: "Sample Forum B", kind: "forum", feedUrl: "https://sample.test/forum-b.xml", homeUrl: "https://sample.test", roleLabel: "primary", reviewLabel: "forum-peer", independence: "independent", provenanceNote: "Sample", history: "none" },
  { id: "sample-news-a", name: "Sample Newsletter A", kind: "newsletter", feedUrl: "https://sample.test/news-a.xml", homeUrl: "https://sample.test", roleLabel: "secondary", reviewLabel: "curated-synthesis", independence: "independent", provenanceNote: "Sample", history: "none" },
  { id: "sample-news-b", name: "Sample Newsletter B", kind: "newsletter", feedUrl: "https://sample.test/news-b.xml", homeUrl: "https://sample.test", roleLabel: "secondary", reviewLabel: "curated-synthesis", independence: "independent", provenanceNote: "Sample", history: "none" },
  { id: "sample-down", name: "Sample Unreachable Feed", kind: "news", feedUrl: "https://sample.test/down.xml", homeUrl: "https://sample.test", roleLabel: "secondary", reviewLabel: "press-search", independence: "independent", provenanceNote: "Sample", history: "none" },
];

const FEED_DATA: Record<string, ParsedFeedItem[]> = {
  "https://sample.test/arxiv.xml": [
    {
      title: "Sample Paper: Scalable Oversight for Superhuman Agents",
      link: "https://arxiv.org/abs/2611.11111v1",
      summary: "Sample test data on scalable oversight and alignment of superintelligent models.",
      authors: "Sample Author A",
      published: new Date("2026-11-22T12:00:00Z"),
      outlet: null,
      outletUrl: null,
    },
    {
      title: "Sample Consumer AI Photo-Editing App",
      link: "https://sample.test/photo-app",
      summary: "Sample test data for a smartphone AI photo-editing app with portrait filters.",
      authors: "Sample Product Team",
      published: new Date("2026-11-22T11:30:00Z"),
      outlet: null,
      outletUrl: null,
    },
  ],
  "https://sample.test/lab.xml": [
    {
      title: "Sample Frontier Model System Card and AI Safety Evaluations",
      link: "https://sample.test/lab/system-card",
      summary: '<p>Sample test data: How we run AI safety evaluations before release.<script>alert("xss")</script></p>',
      authors: "Sample Safety Team",
      published: new Date("2026-11-21T15:00:00Z"),
      outlet: null,
      outletUrl: null,
    },
    {
      title: "Sample Thread on Alignment Research",
      link: "https://x.com/samplelab/status/999999",
      summary: "Sample test data linking to Twitter/X alignment thread.",
      authors: "Sample Account",
      published: new Date("2026-11-21T14:00:00Z"),
      outlet: null,
      outletUrl: null,
    },
  ],
  "https://sample.test/safety.xml": [
    {
      title: "Sample Mitigating Loss of Control and Deceptive Alignment",
      link: "https://sample.test/safety/loss-of-control",
      summary: "Sample test data analyzing loss of control and deceptive alignment in autonomous systems.",
      authors: "Sample Safety Researcher",
      published: new Date("2026-11-20T10:00:00Z"),
      outlet: null,
      outletUrl: null,
    },
  ],
  "https://sample.test/research.xml": [
    {
      title: "Sample Paper: Scalable Oversight for Superhuman Agents",
      link: "https://arxiv.org/pdf/2611.11111v2",
      summary: "Sample test data: independent replication of arXiv:2611.11111 scalable oversight.",
      authors: "Sample Eval Group",
      published: new Date("2026-11-22T13:00:00Z"),
      outlet: null,
      outletUrl: null,
    },
    {
      title: "Sample Survey Updating AGI Timelines and Compute Scaling",
      link: "https://sample.test/research/agi-timelines",
      summary: "Sample test data examining AGI timelines and training compute scaling laws.",
      authors: "Sample Forecaster",
      published: new Date("2026-11-19T09:00:00Z"),
      outlet: null,
      outletUrl: null,
    },
  ],
  "https://sample.test/forum-a.xml": [
    {
      title: "Sample Paper: Scalable Oversight for Superhuman Agents",
      link: "https://sample.test/forum-a/discussion-2611-11111",
      summary: "Sample test data forum review of arXiv:2611.11111 scalable oversight.",
      authors: "Sample Reviewer",
      published: new Date("2026-11-22T14:00:00Z"),
      outlet: null,
      outletUrl: null,
    },
  ],
  "https://sample.test/forum-b.xml": [
    {
      title: "Sample Mechanistic Interpretability with Sparse Autoencoders",
      link: "https://sample.test/forum-b/sae-circuits",
      summary: "Sample test data on mechanistic interpretability and sparse autoencoders.",
      authors: "Sample Interp Researcher",
      published: new Date("2026-11-18T08:00:00Z"),
      outlet: null,
      outletUrl: null,
    },
  ],
  "https://sample.test/news-a.xml": [
    {
      title: "Sample Recursive Self-Improvement and AI Research Agents",
      link: "https://sample.test/news-a/rsi-agents",
      summary: "Sample test data covering recursive self-improvement and AI research agents.",
      authors: "Sample Editor A",
      published: new Date("2026-11-17T08:00:00Z"),
      outlet: null,
      outletUrl: null,
    },
  ],
  "https://sample.test/news-b.xml": [
    {
      title: "Sample Frontier AI Regulation and Compute Governance Framework",
      link: "https://sample.test/news-b/compute-governance",
      summary: "Sample test data on frontier AI regulation and international compute governance.",
      authors: "Sample Editor B",
      published: new Date("2026-11-16T08:00:00Z"),
      outlet: null,
      outletUrl: null,
    },
  ],
};

describe("End-to-End Contract Acceptance Suite (AT-01..AT-15, AT-C3..AT-C4) on Isolated Neon Schema", () => {
  let fetchSummary: Awaited<ReturnType<typeof fetchAllSources>>;

  before(async () => {
    await ensureSchema();
    await sql`
      TRUNCATE
        ${S()}.users,
        ${S()}.sessions,
        ${S()}.sources,
        ${S()}.stories,
        ${S()}.story_topics,
        ${S()}.story_sources,
        ${S()}.story_keys,
        ${S()}.votes,
        ${S()}.saves,
        ${S()}.history_progress
      RESTART IDENTITY CASCADE
    `;
    await seedDefaultSources(SYNTHETIC_SOURCES);

    fetchSummary = await fetchAllSources({
      fetcher: async (url) => {
        if (url.endsWith("/down.xml")) {
          throw new Error("Simulated ECONNREFUSED on sample-down");
        }
        return FEED_DATA[url] ?? [];
      },
    });
  });

  after(async () => {
    await sql`DROP SCHEMA IF EXISTS ${S()} CASCADE`;
    await sql.end();
  });

  it("guards the editorial cron, records one scheduled job and keeps drafts reviewer-only", async () => {
    const { GET } = await import("../../app/api/cron/research-desk/route.ts");
    const { claimDeskDay, finishDeskDay, getPrivateDeskDraft, latestDeskReceipt } = await import("../../lib/research-desk-store.ts");
    const { DeskDraftSchema } = await import("../../lib/research-desk.ts");
    const schema = process.env.DB_SCHEMA!;
    assert.match(schema, /^si_combined_test_\d+_\d+$/);
    await sql.unsafe(readFileSync(join(here, "..", "..", "db", "research-desk.sql"), "utf8").replaceAll("__SCHEMA__", schema));
    assert.ok(fetchSummary.runId);
    const previousSecret = process.env.CRON_SECRET;
    const previousEnv = process.env.VERCEL_ENV;
    const testCredential = "local-contract-cron-fixture";
    process.env.CRON_SECRET = testCredential;
    const request = (authorized: boolean) => new Request("https://sample.test/api/cron/research-desk", { headers: authorized ? { authorization: `Bearer ${testCredential}` } : {} });
    try {
      process.env.VERCEL_ENV = "preview";
      assert.equal((await GET(request(false))).status, 401);
      assert.equal((await (await GET(request(true))).json()).state, "disabled-outside-production");
      assert.equal(await latestDeskReceipt(), null);
      process.env.VERCEL_ENV = "production";
      const results = await Promise.all([GET(request(true)), GET(request(true))]);
      assert.deepEqual((await Promise.all(results.map(async (res) => (await res.json()).state))).sort(), ["already-recorded", "skipped"]);
      assert.equal((await latestDeskReceipt())?.harvestId, fetchSummary.runId);
    } finally {
      if (previousEnv === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = previousEnv;
      if (previousSecret === undefined) delete process.env.CRON_SECRET;
      else process.env.CRON_SECRET = previousSecret;
    }
    const archivedDay = "2000-01-02";
    const draft = DeskDraftSchema.parse({ headline: "Private fixture draft", takeaway: "A fixture supports a contract test, not a research claim.", notes: [{
      storyId: "1", quote: "An example quotation from a fixture.", reportedFinding: "The excerpt reports a synthetic result.", limitation: "There is no empirical claim in the fixture.", alternativeExplanation: "Only synthetic records were considered.", nextCheck: "Follow a real source before making any conclusion.",
    }] });
    const [interrupted] = await sql`
      INSERT INTO ${S()}.research_desk_runs (day, harvest_id, policy_version, state, started_at)
      VALUES (${archivedDay}, ${fetchSummary.runId}, 'fixture', 'running', date_trunc('milliseconds', now() - interval '4 minutes'))
      RETURNING started_at
    `;
    const retries = await Promise.all(Array.from({ length: 3 }, () => claimDeskDay(archivedDay, fetchSummary.runId!)));
    const leases = retries.filter((lease) => lease !== null);
    assert.equal(leases.length, 1);
    const [startedAt] = leases;
    assert.equal(await claimDeskDay(archivedDay, fetchSummary.runId), null);
    assert.equal(await finishDeskDay(archivedDay, interrupted.started_at, { state: "failed", model: null, evidence: [], checks: [] }), false);
    assert.equal(await finishDeskDay(archivedDay, startedAt, { state: "written", model: "fixture", evidence: [], checks: [{ pass: "draft", issues: [] }], draft }), true);
    assert.equal(await claimDeskDay(archivedDay, fetchSummary.runId), null);
    assert.equal(await getPrivateDeskDraft({ tier: "free" }), null);
    assert.equal(await getPrivateDeskDraft(null), null);
    assert.deepEqual((await getPrivateDeskDraft({ tier: "reviewer" }))?.draft, draft);
  });

  it("reserves at most one remaining slot per actor and action", async () => {
    const { reserveUsage } = await import("../../lib/usage-reservations.ts");
    for (const action of ["auth_signup", "save", "vote"]) {
      const opts = { actor: "quota-fixture", action, dayLimit: 10, windowLimit: 1, windowMs: 60_000 };
      const attempts = await Promise.all(Array.from({ length: 5 }, () => reserveUsage(opts)));
      assert.equal(attempts.filter((r) => r.allowed).length, 1, action);
    }
  });

  it("keeps concurrent AI reservations within the shared cap", async () => {
    const { reserveBudget } = await import("../../lib/usage-reservations.ts");
    assert.equal(await reserveBudget(1, 5), true);
    const attempts = await Promise.all(Array.from({ length: 5 }, () => reserveBudget(4, 5)));
    assert.equal(attempts.filter(Boolean).length, 1);
    assert.equal(await reserveBudget(1, 5), false);
    const [reserved] = await sql`SELECT sum(cost_units)::int AS units FROM ${S()}.usage_events WHERE action = 'ai_judge'`;
    assert.equal(reserved.units, 5);
  });

  it("bounds analysis JSON before evaluation and shares the live GET and POST quota", async () => {
    const { GET, POST } = await import("../../app/api/analyze/route.ts");
    const { NextRequest } = await import("next/server");
    const { createRequestStoreForAPI } = await import("next/dist/server/async-storage/request-store");
    const { createWorkStore } = await import("next/dist/server/async-storage/work-store");
    const { workAsyncStorage } = await import("next/dist/server/app-render/work-async-storage.external");
    const { workUnitAsyncStorage } = await import("next/dist/server/app-render/work-unit-async-storage.external");
    const { SESSION_COOKIE } = await import("../../lib/auth.ts");
    const base = "https://sample.test/api/analyze";
    const title = "Fixture: Scalable Oversight";
    const liveUrl = `${base}?${new URLSearchParams({ title })}`;
    const visitor = { "x-real-ip": "192.0.2.41" };
    const postHeaders = { ...visitor, "content-type": "application/json" };
    const run = (handler: typeof GET, request: InstanceType<typeof NextRequest>) => {
      const store = createRequestStoreForAPI(request, request.nextUrl, { tags: [], expirationsByCacheKind: new Map() }, undefined, undefined, undefined);
      const work = createWorkStore({
        page: "/api/analyze/route", buildId: "test", deploymentId: "", previouslyRevalidatedTags: [],
        renderOpts: {
          cacheLifeProfiles: { default: { stale: 0, revalidate: 60, expire: 300 } },
          staticPageGenerationTimeout: 60, cacheComponents: false, validationLevel: "warning",
          experimental: { authInterrupts: false, useCacheTimeout: 30, durableUseCacheEntries: false },
          waitUntil: undefined, onClose: () => {}, onAfterTaskError: undefined,
        },
      });
      return workAsyncStorage.run(work, () => workUnitAsyncStorage.run(store, () => handler(request)));
    };
    const post = (body: string, headers = postHeaders) => new NextRequest(base, { method: "POST", headers, body });
    for (const body of ["{", "null", "[]", "1", JSON.stringify({ title, sources: { count: 2 } })]) {
      assert.equal((await POST(post(body))).status, 400);
    }
    const oversized = JSON.stringify({ title, summary: "é".repeat(8_192) });
    assert.ok(oversized.length < 16_384 && Buffer.byteLength(oversized) > 16_384);
    assert.equal((await POST(post(oversized))).status, 413);
    const declaredOversize = new NextRequest(base, {
      method: "POST", headers: { ...postHeaders, "content-length": "16385" }, body: JSON.stringify({ title }),
    });
    assert.equal((await POST(declaredOversize)).status, 413);

    const live = () => run(GET, new NextRequest(liveUrl, { headers: visitor }));
    const submitted = () => run(POST, post(JSON.stringify({ title, sources: "2" })));
    const read = await live();
    assert.equal(read.status, 200);
    assert.equal(read.headers.get("cache-control"), "private, no-store");
    assert.equal((await read.json()).liveInspector.input.title, title);
    const written = await submitted();
    assert.equal(written.status, 200);
    assert.equal((await written.json()).liveInspector.input.sourceCount, 2);
    for (const denied of [await live(), await submitted()]) {
      assert.equal(denied.status, 429);
      assert.equal(denied.headers.get("retry-after"), "60");
    }
    assert.equal((await GET(new Request(`${base}?view=evidence-replay&example=alignment-faking`, { headers: visitor }))).status, 200);
    assert.equal((await GET(new Request(base, { headers: visitor }))).status, 200);

    const [user] = await sql`INSERT INTO ${S()}.users (username, password_hash) VALUES ('analysis_fixture', 'unused') RETURNING id`;
    const token = "analysis-contract-session-fixture";
    await sql`INSERT INTO ${S()}.sessions (user_id, token_hash, expires_at) VALUES (${user.id}, ${hashSessionToken(token)}, now() + interval '1 hour')`;
    const signedIn = new NextRequest(liveUrl, { headers: { ...visitor, cookie: `${SESSION_COOKIE}=${token}` } });
    assert.equal((await run(GET, signedIn)).status, 200);
    const [meter] = await sql`SELECT count(*)::int AS n FROM ${S()}.usage_events WHERE action = 'analyze' AND actor = ${`u:${user.id}`}`;
    assert.equal(meter.n, 1);
  });

  it("registers with only credentials and writes no email or email domain", async () => {
    const ipHash = "credential-only-fixture";
    const result = await registerUser({ username: "credential_fixture", password: "FixturePassword123!", ipHash });
    assert.ok(result.ok);
    const [created] = await sql`SELECT email FROM ${S()}.users WHERE id = ${result.userId}`;
    const [event] = await sql`SELECT email_domain FROM ${S()}.signup_events WHERE ip_hash = ${ipHash} AND outcome = 'created'`;
    assert.equal(created.email, null);
    assert.equal(event.email_domain, null);
  });

  it("enforces signup caps across concurrent registrations and records only committed accounts", async () => {
    const { SIGNUP_POLICY } = await import("../../lib/limits.ts");
    const { getSignupVelocity } = await import("../../lib/usage.ts");
    const register = (username: string, ipHash: string) => registerUser({
      username, ipHash, password: "FixturePassword123!",
    });
    const network = await Promise.all(Array.from({ length: 6 }, (_, i) => register(`network_cap_${i}`, "network-cap")));
    assert.equal(network.filter((result) => result.ok).length, SIGNUP_POLICY.perIpPerHour);
    assert.equal(network.filter((result) => !result.ok && result.code === "rate").length, 3);
    assert.equal((await getSignupVelocity("network-cap")).ipLastHour, SIGNUP_POLICY.perIpPerHour);
    const [networkUsers] = await sql`SELECT count(*)::int AS n FROM ${S()}.users WHERE signup_ip_hash = 'network-cap'`;
    assert.equal(networkUsers.n, SIGNUP_POLICY.perIpPerHour);

    const { globalLast10Min } = await getSignupVelocity("global-cap-seed");
    await sql`
      INSERT INTO ${S()}.signup_events (ip_hash, outcome)
      SELECT 'global-cap-seed', 'created' FROM generate_series(1, ${SIGNUP_POLICY.globalPer10Min - globalLast10Min - 1}::int)
    `;
    try {
      const global = await Promise.all(Array.from({ length: 4 }, (_, i) => register(`global_cap_${i}`, `global-cap-${i}`)));
      assert.equal(global.filter((result) => result.ok).length, 1);
      assert.equal(global.filter((result) => !result.ok && result.code === "rate").length, 3);
      assert.equal((await getSignupVelocity("global-cap-seed")).globalLast10Min, SIGNUP_POLICY.globalPer10Min);
      const [globalUsers] = await sql`SELECT count(*)::int AS n FROM ${S()}.users WHERE signup_ip_hash LIKE 'global-cap-%'`;
      assert.equal(globalUsers.n, 1);
    } finally {
      await sql`DELETE FROM ${S()}.signup_events WHERE ip_hash = 'global-cap-seed'`;
    }
  });

  it("serializes live verdicts, ignores free-account votes and paginates older queue entries", async () => {
    const { listQueue, QUEUE_PAGE_SIZE, recordVerdict } = await import("../../lib/review-queue.ts");
    const [story] = await sql`
      INSERT INTO ${S()}.stories (title, url, published_at, ai_score)
      VALUES ('Review fixture', 'https://sample.test/review-fixture', now(), 5) RETURNING id
    `;
    const [queued] = await sql`
      INSERT INTO ${S()}.review_queue (story_id, origin, reason) VALUES (${story.id}, 'machine', 'fixture') RETURNING id
    `;
    const reviewers = await sql`
      INSERT INTO ${S()}.users (username, password_hash, tier)
      SELECT 'review_fixture_' || i, 'unused', 'reviewer' FROM generate_series(1, 4) AS i RETURNING id
    `;
    const [free] = await sql`INSERT INTO ${S()}.users (username, password_hash) VALUES ('free_review_fixture', 'unused') RETURNING id`;
    const vote = (id: string, queueId = queued.id) => recordVerdict({ userId: String(id), storyId: String(story.id), queueId: String(queueId), verdict: 'underrated', note: '' });
    assert.equal((await vote(free.id)).ok, false);
    await sql`INSERT INTO ${S()}.review_round_verdicts (user_id, queue_id, verdict, note) VALUES (${free.id}, ${queued.id}, 'underrated', '')`;
    await sql`INSERT INTO ${S()}.review_verdicts (user_id, story_id, verdict, note) VALUES (${reviewers[3].id}, ${story.id}, 'underrated', '')`;
    assert.equal((await vote(reviewers[0].id)).consensus, null);
    assert.equal((await vote(reviewers[1].id)).consensus, null);
    const results = await Promise.all(reviewers.slice(2).map(({ id }) => vote(id)));
    assert.equal(results.filter(({ consensus }) => consensus === 'underrated').length, 1);
    assert.equal(results.filter(({ ok }) => ok).length, 1);
    const [settled] = await sql`SELECT s.ai_score, s.ai_trail, q.status FROM ${S()}.stories s JOIN ${S()}.review_queue q ON q.story_id = s.id WHERE q.id = ${queued.id}`;
    assert.equal(Number(settled.ai_score), 6);
    assert.equal(settled.ai_trail.length, 1);
    assert.equal(settled.status, 'resolved');

    const [reopened] = await sql`
      INSERT INTO ${S()}.review_queue (story_id, origin, reason) VALUES (${story.id}, 'reader', 'second round') RETURNING id
    `;
    const openQueue = await listQueue({ userId: String(reviewers[0].id), status: "open" });
    const secondRound = openQueue.find((item) => item.queueId === String(reopened.id));
    assert.ok(secondRound);
    assert.equal(secondRound.tally.underrated, 0);
    assert.equal(secondRound.myVerdict, null);
    assert.equal((await vote(reviewers[0].id)).ok, false);
    for (const reviewer of reviewers.slice(0, 2)) {
      assert.deepEqual(await vote(reviewer.id, reopened.id), { ok: true, consensus: null });
    }
    assert.deepEqual(await vote(reviewers[2].id, reopened.id), { ok: true, consensus: 'underrated' });
    const [resettled] = await sql`SELECT ai_score, ai_trail FROM ${S()}.stories WHERE id = ${story.id}`;
    assert.equal(Number(resettled.ai_score), 6);
    assert.equal(resettled.ai_trail.length, 2);
    assert.equal(resettled.ai_trail[1].baselineScore, 5);

    await sql`UPDATE ${S()}.stories SET ai_trail = '[{"tier":3}]'::jsonb WHERE id = ${story.id}`;
    const [legacyRound] = await sql`
      INSERT INTO ${S()}.review_queue (story_id, origin, reason) VALUES (${story.id}, 'reader', 'legacy score') RETURNING id
    `;
    for (const reviewer of reviewers.slice(0, 3)) await vote(reviewer.id, legacyRound.id);
    const [legacy] = await sql`SELECT ai_score, ai_trail FROM ${S()}.stories WHERE id = ${story.id}`;
    assert.equal(Number(legacy.ai_score), 6);
    assert.equal(legacy.ai_trail[1].queueId, String(legacyRound.id));

    await sql`
      WITH fixtures AS (
        INSERT INTO ${S()}.stories (title, url, published_at)
        SELECT 'Pagination fixture', 'https://sample.test/review-page/' || i, now()
        FROM generate_series(1, ${QUEUE_PAGE_SIZE + 1}) AS i RETURNING id
      )
      INSERT INTO ${S()}.review_queue (story_id, origin, reason)
      SELECT id, 'machine', 'pagination fixture' FROM fixtures
    `;
    const first = await listQueue({ userId: null, status: 'open' });
    assert.equal(first.length, QUEUE_PAGE_SIZE + 1);
    const second = await listQueue({ userId: null, status: 'open', after: first[QUEUE_PAGE_SIZE - 1].queueId });
    assert.equal(second[0]?.queueId, first[QUEUE_PAGE_SIZE].queueId);
    assert.ok(second.every((item) => first.slice(0, QUEUE_PAGE_SIZE).every((earlier) => earlier.queueId !== item.queueId)));
    await sql`DELETE FROM ${S()}.stories WHERE url LIKE 'https://sample.test/review-page/%' OR id = ${story.id}`;
  });

  it("AT-01 & AT-06: fetches 8 working sample sources across 5+ kinds newest-first; 1 unreachable source does not break feed", async () => {
    assert.equal(fetchSummary.fetched, 8);
    assert.equal(fetchSummary.failed, 1);

    const feed = await listStories(parseFeedQuery({}));
    assert.ok(feed.stories.length >= 7);
    assert.equal(feed.activeSourceCount, 8);
    assert.ok(feed.activeKindCount >= 5);

    // Verify newest-first ordering
    const timestamps = feed.stories.map((s) => s.publishedAt.getTime());
    assert.deepEqual(timestamps, [...timestamps].sort((a, b) => b - a));

    // Verify unreachable source recorded last_error
    const [downRow] = await sql<{ last_error: string | null }[]>`
      SELECT last_error FROM ${S()}.sources WHERE id = 'sample-down'
    `;
    assert.equal(downRow.last_error, "Feed fetch or parse failed");
  });

  it("projects fixture job outcomes from stored receipts without returning raw feed errors", async () => {
    const { getAutomationSnapshot, getScheduledAssessmentRun } = await import("../../lib/automation-read.ts");
    const { GET: getAudit } = await import("../../app/api/stories/[id]/audit/route.ts");
    const { GET } = await import("../../app/api/automation/route.ts");
    const { runs, graph } = await getAutomationSnapshot();
    const receipt = runs.find((run) => run.id === fetchSummary.runId);
    assert.ok(receipt?.assessment);
    assert.equal(receipt.status, "partial");
    assert.equal(receipt.sources.find(({ sourceId }) => sourceId === "sample-down")?.ok, false);
    assert.equal(receipt.sources.find(({ sourceId }) => sourceId === "sample-arxiv")?.skipped, 1);
    assert.equal(receipt.assessment.fixture, fetchSummary.judged);
    assert.equal(receipt.assessment.attempted, receipt.assessment.judged + receipt.assessment.failed + receipt.assessment.changedBeforeWrite);
    assert.ok(graph.edges.some(({ to, from }) => to === `run:${receipt.id}` && from === "assessment"));
    assert.deepEqual(await getScheduledAssessmentRun(receipt.id), receipt);
    assert.equal(await getScheduledAssessmentRun("9223372036854775808"), null);
    const [notScheduled] = await sql<{ id: string }[]>`INSERT INTO ${S()}.harvest_runs (trigger, finished_at) VALUES ('manual', now()) RETURNING id`;
    assert.equal(await getScheduledAssessmentRun(String(notScheduled.id)), null);
    const [linked] = await sql<{ id: string }[]>`SELECT id FROM ${S()}.stories WHERE ai_trail->0->>'scheduledRunId' = ${receipt.id} LIMIT 1`;
    assert.ok(linked);
    const audit = await getAudit(new Request(`https://index.test/api/stories/${linked.id}/audit`), { params: Promise.resolve({ id: String(linked.id) }) });
    assert.equal(audit.status, 200);
    const { assessment } = await audit.json();
    assert.deepEqual(assessment.job, { id: receipt.id, href: `/automation?run=${receipt.id}#run-${receipt.id}` });
    assert.equal(assessment.recordedInput, "matches-current");
    assert.equal(assessment.score, assessment.machineResult.score);
    assert.doesNotMatch(JSON.stringify(assessment), /inputFingerprint/);
    const res = await GET();
    assert.equal(res.status, 200);
    assert.doesNotMatch(await res.text(), /ECONNREFUSED/);
  });

  it("AT-02, AT-05 & AT-15: excludes AI photo-editing app, blocks Twitter/X links, and strips <script> tags", async () => {
    const feed = await listStories(parseFeedQuery({}));
    assert.equal(feed.stories.some((s) => /photo-editing/i.test(s.title)), false);
    assert.equal(feed.stories.some((s) => /x\.com|twitter\.com/i.test(s.url)), false);

    const evalStory = feed.stories.find((s) => s.title.includes("AI Safety Evaluations"));
    assert.ok(evalStory);
    assert.equal(evalStory.summary.includes("<script"), false);
    assert.ok(evalStory.summary.includes("How we run AI safety evaluations before release."));
  });

  it("AT-03 & AT-04: groups duplicate arXiv paper across 3 sources and shows matched words 'AGI timelines'", async () => {
    const feed = await listStories(parseFeedQuery({}));

    const grouped = feed.stories.find((s) => s.title.includes("Scalable Oversight for Superhuman Agents"));
    assert.ok(grouped, "Grouped paper must exist once");
    assert.equal(grouped.sources.length, 3);

    const detail = await getStoryById(grouped.id);
    assert.ok(detail);
    assert.equal(detail.sources.length, 3);
    assert.equal(detail.why.some((w) => w.factor === "Cross-source coverage"), false);

    const timelines = feed.stories.find((s) => s.title.includes("AGI Timelines"));
    assert.ok(timelines);
    const ftTopic = timelines.rootTopics.find((t) => t.id === "forecasting-timelines");
    assert.ok(ftTopic);
    assert.ok(ftTopic.matched.includes("AGI timelines"));
  });

  it("AT-07, AT-08 & AT-09: creates accounts with scrypt hashes, refuses duplicate usernames, and verifies credentials", async () => {
    const alice = await registerUser({ username: "sample_alice", password: "SamplePass123!", ipHash: "test-ip" });
    assert.equal(alice.ok, true);
    if (!alice.ok) return;

    // Duplicate username (even with different casing) is refused
    const dup = await registerUser({ username: "SAMPLE_ALICE", password: "AnotherPass123!", ipHash: "test-ip" });
    assert.equal(dup.ok, false);
    if (!dup.ok) assert.equal(dup.code, "taken");

    // Password is never stored in plain text (REQ-011)
    const [rawUser] = await sql<{ password_hash: string }[]>`
      SELECT password_hash FROM ${S()}.users WHERE id = ${alice.userId}
    `;
    assert.ok(rawUser.password_hash.startsWith("scrypt$"));
    assert.equal(rawUser.password_hash.includes("SamplePass123!"), false);

    // Valid and invalid sign-in checks
    const validLogin = await verifyCredentials("sample_alice", "SamplePass123!");
    assert.equal(validLogin?.username, "sample_alice");
    const wrongLogin = await verifyCredentials("sample_alice", "WrongPass999!");
    assert.equal(wrongLogin, null);

    // Session token hashing
    assert.notEqual(hashSessionToken("raw-cookie-secret"), "raw-cookie-secret");
  });

  it("AT-10, AT-11 & AT-12: persists votes/saves per user and refuses cross-user tamper attempts with 403", async () => {
    const bob = await registerUser({ username: "sample_bob", password: "SamplePass456!", ipHash: "test-ip" });
    assert.equal(bob.ok, true);
    if (!bob.ok) return;

    const [aliceRow] = await sql<{ id: string }[]>`
      SELECT id FROM ${S()}.users WHERE lower(username) = 'sample_alice'
    `;
    const aliceId = String(aliceRow.id);
    const bobId = bob.userId;

    const feed = await listStories(parseFeedQuery({}));
    const story1 = feed.stories[0];
    const story2 = feed.stories[1];

    // Alice votes and saves story1; Bob saves story2
    const vote = { kind: "vote", sessionUserId: aliceId, storyId: story1.id } as const;
    const explicit = await Promise.all([setUserInteraction({ ...vote, active: true }), setUserInteraction({ ...vote, active: true })]);
    assert.deepEqual(explicit, [
      { ok: true, active: true, votesCount: 1 },
      { ok: true, active: true, votesCount: 1 },
    ]);

    await setUserInteraction({ kind: "save", sessionUserId: aliceId, storyId: story1.id, active: true });
    await setUserInteraction({ kind: "save", sessionUserId: bobId, storyId: story2.id, active: true });

    // AT-10: Alice's vote shows as Alice's
    const aliceFeed = await listStories(parseFeedQuery({}), aliceId);
    const aliceView1 = aliceFeed.stories.find((s) => s.id === story1.id)!;
    assert.equal(aliceView1.voted, true);
    assert.equal(aliceView1.votes, 1);

    // AT-11: Alice and Bob each see only their own saved stories
    const aliceSaved = await listSavedStories(aliceId);
    const bobSaved = await listSavedStories(bobId);
    assert.deepEqual(aliceSaved.map((s) => s.id), [story1.id]);
    assert.deepEqual(bobSaved.map((s) => s.id), [story2.id]);

    const concurrent = await Promise.all([setUserInteraction(vote), setUserInteraction({ ...vote, storyId: `0${story1.id}` })]);
    assert.deepEqual(concurrent.map((result) => result.ok && result.active).sort(), [false, true]);
    assert.equal((await getStoryById(story1.id, aliceId))?.voted, true);

    const aliceStory = { kind: "save", sessionUserId: aliceId, storyId: story1.id } as const;
    for (const active of [true, true, false, false]) {
      const result = await setUserInteraction({ ...aliceStory, active });
      assert.equal(result.ok, true);
      if (result.ok) assert.equal(result.active, active);
      assert.deepEqual((await listSavedStories(aliceId)).map(({ id }) => id), active ? [story1.id] : []);
    }

    // AT-12: The request boundary rejects supplied identity claims before calling the state writer.
    const blocked = await readInteractionRequest(new Request(`https://index.test/api/stories/${story2.id}/save?userId=${bobId}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ intent: "remove" }),
    }), "save");
    assert.equal(blocked.ok ? 200 : blocked.status, 403);
    assert.deepEqual((await listSavedStories(bobId)).map(({ id }) => id), [story2.id]);

    const guestView = (await listStories(parseFeedQuery({}))).stories.find(({ id }) => id === story1.id);
    assert.equal(guestView?.voted, false);
    assert.equal(guestView?.saved, false);
    assert.equal(guestView?.votes, 1);
  });

  it("sheds excess anonymous feed work without using the account query pool", async () => {
    const held = Promise.withResolvers<void>();
    const first = withPublicFeedRead(() => held.promise);
    const second = withPublicFeedRead(() => held.promise);
    try {
      await assert.rejects(() => listStories(parseFeedQuery({ q: "held" })), PublicFeedBusyError);
      await assert.rejects(() => listStories(parseFeedQuery({ q: "held" }), "1"), PublicFeedBusyError);
      const [accountQuery] = await sql`SELECT 1 AS available`;
      assert.equal(accountQuery.available, 1);
    } finally {
      held.resolve();
      await Promise.all([first, second]);
    }
    assert.ok((await listStories(parseFeedQuery({}))).stories.length > 0);
  });

  it("keeps unjudged entries below equally evidenced judged entries and pages saves without truncating exports", async () => {
    const [owner] = await sql`INSERT INTO ${S()}.users (username, password_hash) VALUES ('paging_fixture', 'unused') RETURNING id`;
    const items = await sql`INSERT INTO ${S()}.stories (title, url, published_at, in_scope, ai_score)
      SELECT 'pagingfixture ' || n, 'https://sample.test/page/' || n, now(), true, CASE WHEN n=1 THEN 7 ELSE NULL END
      FROM generate_series(1, 32) n RETURNING id, ai_score`;
    await sql`INSERT INTO ${S()}.saves (user_id, story_id) SELECT ${owner.id}, id FROM ${S()}.stories WHERE title LIKE 'pagingfixture %'`;
    const feed = await listStories(parseFeedQuery({ q: 'pagingfixture', sort: 'best' }), String(owner.id));
    assert.equal(feed.stories[0].id, String(items.find(row => row.ai_score !== null)!.id));
    assert.ok(feed.stories.every(story => story.saved));
    const first = await listSavedStories(owner.id, 1), next = await listSavedStories(owner.id, 2);
    assert.equal(first.length, 31);
    assert.equal(next.length, 2);
    assert.equal(first[30].id, next[0].id);
    assert.equal((await listSavedStories(owner.id)).length, 32);
  });

  it("records a signup policy refusal once without counting it as a new account", async () => {
    const { hashIp, getSignupVelocity } = await import('../../lib/usage.ts');
    const { POST } = await import('../../app/api/auth/signup/route.ts');
    const ip = '192.0.2.19', ipHash = hashIp(ip);
    await sql`INSERT INTO ${S()}.signup_events (ip_hash, outcome) SELECT ${ipHash}, 'created' FROM generate_series(1,3)`;
    const response = await POST(new Request('https://sample.test/api/auth/signup', { method: 'POST', headers: {
      origin: 'https://sample.test', accept: 'application/json', 'content-type': 'application/json', 'x-real-ip': ip,
    }, body: JSON.stringify({ username: 'denied_fixture', password: 'FixturePassword123!' }) }));
    assert.equal(response.status, 429);
    const refusals = await sql`SELECT reason FROM ${S()}.signup_events WHERE ip_hash=${ipHash} AND outcome='throttled'`;
    assert.equal(refusals.length, 1);
    assert.match(refusals[0].reason, /Hourly/);
    assert.equal((await getSignupVelocity(ipHash)).ipLastHour, 3);
  });

  it("matches a full title without admitting unrelated stories tagged with the same topic", async () => {
    const title = "Rare Events May Dominate Misalignment Risk";
    const [matching, unrelated, rejected] = await sql<{ id: string }[]>`
      INSERT INTO ${S()}.stories (title, url, published_at, in_scope, ai_verdict)
      VALUES (${title}, 'https://sample.test/full-title', now(), true, NULL),
        ('Unrelated topic search fixture', 'https://sample.test/unrelated-title', now(), true, NULL),
        (${title}, 'https://sample.test/rejected-title', now(), true, 'reject')
      RETURNING id::text
    `;
    await sql`INSERT INTO ${S()}.story_topics (story_id, topic_id, is_root)
      VALUES (${matching.id}, 'alignment', true), (${unrelated.id}, 'alignment', true), (${rejected.id}, 'alignment', true)`;

    const byTitle = await listStories(parseFeedQuery({ q: title }));
    assert.equal(byTitle.totalMatching, 1);
    assert.deepEqual(byTitle.stories.map(({ id }) => id), [matching.id]);

    const byAlias = await listStories(parseFeedQuery({ q: "RLHF" }));
    assert.ok(byAlias.stories.some(({ id }) => id === unrelated.id));
    assert.ok(!byAlias.stories.some(({ id }) => id === rejected.id));
  });

  it("AT-13, AT-C3 & AT-C4: filters strictly by Alignment and serves Brief, Review Ledger, Atom & OPML", async () => {
    const alignedFeed = await listStories(parseFeedQuery({ topic: "alignment" }));
    assert.ok(alignedFeed.stories.length >= 1);
    for (const s of alignedFeed.stories) {
      assert.ok(
        s.rootTopics.some((t) => t.id === "alignment"),
        `Story "${s.title}" in alignment filter lacked alignment root topic`,
      );
    }

    const brief = await getWeeklyBrief(14);
    assert.equal(brief.schemaVersion, "si-brief-v1");
    assert.ok(brief.landmarks.length > 0);

    const ledger = await getReviewLedger({});
    assert.ok(ledger.counts.total >= 7);

    const atom = await buildAtomFeedXml("https://example.org", "alignment");
    assert.ok(atom.includes('<feed xmlns="http://www.w3.org/2005/Atom">'));
    assert.match(atom, /<author><name>Superintelligence Research Index<\/name><\/author>/);
    const xml = await buildAtomFeedXml("https://example.org", parseFeedQuery({ q: "A\u0001&𐀀" }));
    assert.match(xml, /A&amp;𐀀/);
    assert.ok(!xml.includes("\u0001"));

    const opml = await buildSourcesOpmlXml();
    assert.ok(opml.includes('<opml version="2.0">'));
  });

  it("blocks overlapping harvests and rejects unauthorized or preview cron calls", async () => {
    const { GET } = await import("../../app/api/cron/fetch/route.ts");
    const { getAutomationSnapshot } = await import("../../lib/automation-read.ts");
    const oldSecret = process.env.CRON_SECRET;
    const oldEnv = process.env.VERCEL_ENV;
    const credential = "isolated-harvest-test";
    const request = (secret?: string) => new Request("https://sample.test/api/cron/fetch", { headers: secret ? { authorization: `Bearer ${secret}` } : {} });
    try {
      delete process.env.CRON_SECRET;
      assert.equal((await GET(request(credential))).status, 401);
      process.env.CRON_SECRET = credential;
      assert.equal((await GET(request())).status, 401);
      process.env.VERCEL_ENV = "preview";
      assert.equal((await (await GET(request(credential))).json()).state, "disabled-outside-production");
      assert.equal((await getAutomationSnapshot()).runs.length, 1);

      const started = Promise.withResolvers<void>();
      const resume = Promise.withResolvers<void>();
      const active = fetchAllSources({ trigger: "script", judgeLimit: 0, fetcher: async () => { started.resolve(); await resume.promise; return []; } });
      try {
        await Promise.race([started.promise, active.then(() => { throw new Error("Harvest did not reach sources"); })]);
        process.env.VERCEL_ENV = "production";
        assert.equal((await (await GET(request(credential))).json()).state, "already-running");
      } finally {
        resume.resolve();
        assert.equal((await active).state, "completed");
      }
      assert.equal((await getAutomationSnapshot()).runs.length, 1);
    } finally {
      if (oldSecret === undefined) delete process.env.CRON_SECRET;
      else process.env.CRON_SECRET = oldSecret;
      if (oldEnv === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = oldEnv;
    }
  });

  it("groups concurrent inserts of the same paper under a single story", async () => {
    const { ingestFeedItem } = await import("../../lib/ingest.ts");
    const item = { ...FEED_DATA["https://sample.test/arxiv.xml"][0], link: "https://arxiv.org/abs/2611.99999v1", title: "Concurrent fixture: mechanistic interpretability and scalable oversight" };
    const outcomes = await Promise.all([ingestFeedItem(item, "sample-arxiv"), ingestFeedItem(item, "sample-lab")]);
    assert.deepEqual(outcomes.map(({ outcome }) => outcome).sort(), ["created", "grouped"]);
    assert.equal(outcomes[0].storyId, outcomes[1].storyId);
  });
});
