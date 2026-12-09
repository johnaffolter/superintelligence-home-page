import assert from "node:assert/strict";
import { test } from "node:test";
import { AUTOMATION_DATA_PATH, automationOpenApi, automationSnapshot } from "../../lib/automation-contract";
import { ANALYSIS_DATA_PATH, EVIDENCE_REPLAY_VIEW, EvidenceReplayCaseSchema, replayFixedExample, workedExampleLinks } from "../../lib/evidence-replay";
import { assessmentDisposition, harvestStatus, readHarvestCheckpoint } from "../../lib/automation-receipt";
import { fetchFeed, validateFeedDocument } from "../../lib/feeds";
import { WORKED_EVALUATION_EXAMPLES } from "../../lib/canon-stories";
import { traceEvaluation } from "../../lib/evaluation-trace";
import { evaluatePaperInspection } from "../../lib/paper-inspection";
import { resolvePaperInspection } from "../../lib/paper-inspection-input";
import { parseAnalysisLabQuery } from "../../lib/schemas";
import { workedExampleInput } from "../../lib/evidence-replay";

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
  assert.deepEqual(Object.keys(spec.paths), [AUTOMATION_DATA_PATH, ANALYSIS_DATA_PATH]);
  for (const capability of snapshot.capabilities) {
    const { pathname } = new URL(capability.exampleRequest, "https://example.test");
    const operation = Object.entries(spec.paths).find(([path]) => path === pathname)?.[1];
    assert.ok(operation);
    assert.deepEqual(Object.keys(operation), ["get"]);
    assert.equal(operation.get.operationId, capability.operationId);
    assert.ok(nodes.has(capability.stageId));
  }
  assert.equal(snapshot.scoring.compositePolicy.rawMaximum, 90);
  assert.ok(spec.components.schemas.AutomationSnapshot.properties);
  assert.equal(assessmentDisposition({ model: "fixture-judge", tier: 0, verdict: "relevant" }), "fixture");
  assert.equal(assessmentDisposition({ model: "tier0-ontology-fallback", tier: 0, verdict: "unsure" }), "abstained");
});

test("fixed replays preserve source boundaries and provide one case with human-readable links", () => {
  for (const id of EvidenceReplayCaseSchema.options) {
    const result = replayFixedExample(id);
    assert.ok(result);
    assert.equal(result.id, id);
    assert.equal(result.origin, "fixed-sample");
    assert.equal(result.scores.recordedAssessment10, null);
    assert.equal(result.evidence.independentCorroboration, "not-checked");
    assert.equal(result.links.workedExample.href, workedExampleLinks(id).example);
    assert.equal(new URL(workedExampleLinks(id).json, "https://example.test").searchParams.get("view"), EVIDENCE_REPLAY_VIEW);
  }
  assert.equal(replayFixedExample("not-a-case"), null);
  assert.equal(replayFixedExample(null), null);
  assert.equal(replayFixedExample("lean4-fidelity-gap")?.links.relatedPublication, null);
  assert.equal(replayFixedExample("alignment-faking")?.links.relatedPublication?.href, "https://arxiv.org/abs/2412.14093");
  assert.equal(replayFixedExample("cv-visual-alignment-fp")?.scores.meetsRuleThreshold, false);
});

test("all case links restore a comparison and inspector rules produce the same trace as the fixed receipt", () => {
  for (const example of WORKED_EVALUATION_EXAMPLES) {
    const against = WORKED_EVALUATION_EXAMPLES.find(({ id }) => id !== example.id)!.id;
    const links = workedExampleLinks(example.id, against);
    for (const [href, tab] of [[links.guide, "guide"], [links.example, "worked-examples"], [links.inspector, "live-inspector"], [links.benchmark, "sim-loop"]]) {
      const q = parseAnalysisLabQuery(Object.fromEntries(new URL(href, "https://example.test").searchParams));
      assert.equal(q.tab, tab);
      assert.equal(q.example, example.id);
      assert.equal(q.against, against);
    }
    const q = parseAnalysisLabQuery(Object.fromEntries(new URL(links.inspector, "https://example.test").searchParams));
    const result = evaluatePaperInspection(resolvePaperInspection(q, workedExampleInput(example)));
    const replay = replayFixedExample(example.id)!;
    assert.equal(result.rules.baseline.score, replay.scores.estimate10);
    assert.deepEqual(traceEvaluation(result), replay.trace);
    assert.deepEqual(replay.trace.layers.map(({ id }) => id), ["scope", "evidence", "model", "review"]);
    assert.deepEqual(replay.trace.layers.slice(2).map(({ status }) => status), ["not-run", "not-run"]);
  }
  assert.equal(replayFixedExample("cv-visual-alignment-fp")?.trace.layers[0].status, "stopped");
  assert.equal(replayFixedExample("alignment-faking")?.trace.layers[0].status, "computed");
});
