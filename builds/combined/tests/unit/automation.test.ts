import assert from "node:assert/strict";
import { test } from "node:test";
import { AUTOMATION_DATA_PATH, automationOpenApi, automationSnapshot } from "../../lib/automation-contract";
import { assessmentDisposition, harvestStatus, readHarvestCheckpoint } from "../../lib/automation-receipt";
import { fetchFeed, validateFeedDocument } from "../../lib/feeds";

const legacy = { sourceId: "publisher", ok: false, items: 0, created: 0, grouped: 0, error: "private error" };
const started = new Date("2026-12-08T12:00:00.000Z");
const finished = new Date("2026-12-08T12:02:00.000Z");

test("legacy receipts redact raw errors and distinguish absent counters from zeros", () => {
  const older = readHarvestCheckpoint([legacy]);
  assert.deepEqual(older.sources[0], { sourceId: "publisher", ok: false, items: 0, created: 0, grouped: 0, skipped: null, ingestFailed: null });
  assert.equal(older.assessment, null);
  assert.equal(harvestStatus(older, started, finished, 1, finished), "partial");
  assert.equal(harvestStatus(older, started, finished, 0, finished), "legacy");
  assert.equal(harvestStatus(older, started, null, 0, started), "in-progress");
  assert.equal(harvestStatus(older, started, null, 0, new Date("2026-12-08T12:11:00.000Z")), "interrupted");
});

test("feed validation accepts empty feeds but rejects malformed documents, HTML and DTDs", () => {
  assert.doesNotThrow(() => validateFeedDocument('<feed xmlns="http://www.w3.org/2005/Atom"/>'));
  assert.doesNotThrow(() => validateFeedDocument('<rss version="2.0"><channel/></rss>'));
  for (const xml of ["<rss><channel></rss>", "<html><body>Try later</body></html>", "<!DOCTYPE feed><feed/>", ""]) {
    assert.throws(() => validateFeedDocument(xml));
  }
});

test("retrieval retries a transient upstream once but does not retry invalid XML or quota responses", async (context) => {
  const mock = context.mock.method(globalThis, "fetch", async () => new Response(""));
  mock.mock.mockImplementationOnce(async () => new Response(null, { status: 503 }));
  mock.mock.mockImplementationOnce(async () => new Response('<rss><channel/></rss>'), 1);
  assert.deepEqual(await fetchFeed("https://publisher.test/rss"), []);
  assert.equal(mock.mock.callCount(), 2);
  mock.mock.mockImplementationOnce(async () => new Response("<html/>"), 2);
  await assert.rejects(fetchFeed("https://publisher.test/rss"), /not an RSS/);
  assert.equal(mock.mock.callCount(), 3);
  mock.mock.mockImplementationOnce(async () => new Response(null, { status: 429 }), 3);
  await assert.rejects(fetchFeed("https://publisher.test/rss"), /429/);
  assert.equal(mock.mock.callCount(), 4);
});

test("OpenAPI and graph project the same read-only contract and preserve missing assessments", () => {
  const snapshot = automationSnapshot([{ id: "1", status: "legacy", phase: null, startedAt: started.toISOString(), finishedAt: finished.toISOString(), feedsOk: 1, feedsFailed: 0, itemsSeen: 0, created: 0, grouped: 0, judged: 0, sources: [], assessment: null }]);
  const nodes = new Set<string>([...snapshot.graph.stages.map((node) => node.id), ...snapshot.runs.map((run) => `run:${run.id}`)]);
  assert.ok(snapshot.graph.edges.every(({ from, to }) => nodes.has(from) && nodes.has(to)));
  assert.deepEqual(snapshot.graph.edges.filter(({ relation }) => relation === "has-receipt"), [{ from: "intake", to: "run:1", relation: "has-receipt" }]);
  const spec = automationOpenApi();
  assert.deepEqual(Object.keys(spec.paths), [AUTOMATION_DATA_PATH]);
  assert.deepEqual(Object.keys(spec.paths[AUTOMATION_DATA_PATH]), ["get"]);
  assert.ok(spec.components.schemas.AutomationSnapshot.properties);
  assert.equal(assessmentDisposition({ model: "fixture-judge", tier: 0, verdict: "relevant" }), "fixture");
  assert.equal(assessmentDisposition({ model: "tier0-ontology-fallback", tier: 0, verdict: "unsure" }), "abstained");
});
