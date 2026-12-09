import { NextResponse } from "next/server";
import { BEST_SCORE_POLICY, BEST_SCORE_WEIGHTS } from "@/lib/analysis";
import { WORKED_EVALUATION_EXAMPLES } from "@/lib/canon-stories";
import { EVIDENCE_REPLAY_VIEW, EvidenceReplayCaseSchema, EvidenceReplayNotFoundSchema, replayFixedExample, workedExampleInput } from "@/lib/evidence-replay";
import { getWorkedExampleReference } from "@/lib/research-intake";
import { traceEvaluation } from "@/lib/evaluation-trace";
import { parseAnalysisLabQuery, SourceKindSchema } from "@/lib/schemas";
import { evaluatePaperInspection } from "@/lib/paper-inspection";
import { resolvePaperInspection, type PaperInspectionInput } from "@/lib/paper-inspection-input";
import { getCompositeBenchmark } from "@/lib/scoring-evaluation";
import { BAKEOFF_FORENSICS_ROWS, getCurationBenchmark, getSimOuterLoopReport, SI_BENCHMARK_CASES, runSiHarnessVariant } from "@/lib/sim-loop";
import { getCurrentUser } from "@/lib/auth";
import { readBoundedFields } from "@/lib/guards";
import { actorFor, consumeQuota, quotaErrorResponse } from "@/lib/usage";
import { z } from "zod";

// Machine-readable JSON twin for `/analysis` (SIM Outer-Loop + Worked Examples + Live Paper Rigor Inspector + Bake-Off Forensics).

const ANALYZE_BODY_MAX_BYTES = 16_384;
const AnalyzeInputSchema = z.object({
  title: z.string().trim().min(1),
  summary: z.string().optional(),
  url: z.string().optional(),
  kind: z.string().optional(),
  sources: z.union([z.number(), z.string().trim().min(1).transform(Number).pipe(z.number())]).optional(),
});

async function consumeAnalyzeQuota(request: Request) {
  const { actor, tier } = actorFor(await getCurrentUser(), request);
  return consumeQuota({ actor, tier, action: "analyze" });
}

function runLivePaperInspection(input: PaperInspectionInput) {
  const evaluation = evaluatePaperInspection(input);
  const { tagged, analysis, rules, composite, evidenceDecision } = evaluation;

  return {
    input,
    evidenceDecision,
    trace: traceEvaluation(evaluation),
    scope: {
      inScope: tagged.inScope,
      reason: tagged.scopeReason,
      rootTopics: tagged.rootTopics,
      allTopics: tagged.topics,
      organizations: tagged.orgs,
    },
    scores: {
      calibratedRating10: rules.baseline.score,
      bestStoryComposite100: composite.score,
      significanceScore100: analysis.significanceScore,
      rigorScore100: analysis.rigorScore,
      hypeScore100: analysis.hypeScore,
      credibilityBand: analysis.paperRigor.credibilityBand,
      formalRung: analysis.paperRigor.formalProof.rungId,
    },
    assessmentRubric: rules,
    compositeRubric: { policy: BEST_SCORE_POLICY, weights: BEST_SCORE_WEIGHTS, points: composite },
    whyBreakdown: analysis.why,
    paperRigor: analysis.paperRigor,
    benchmarks: analysis.benchmarks,
    peopleMetadataOnly: analysis.people,
  };
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  if (url.searchParams.get("view") === EVIDENCE_REPLAY_VIEW) {
    const replay = replayFixedExample(url.searchParams.get("example"));
    if (!replay) return NextResponse.json(EvidenceReplayNotFoundSchema.parse({ error: "Choose a published fixed example.", examples: EvidenceReplayCaseSchema.options }), { status: 404 });
    return NextResponse.json(replay);
  }
  const q = parseAnalysisLabQuery(Object.fromEntries(
    [...new Set(url.searchParams.keys())].map((key) => [key, url.searchParams.getAll(key)]),
  ));

  if (q.title) {
    const quota = await consumeAnalyzeQuota(request);
    if (!quota.ok) return quotaErrorResponse(quota);
  }

  const selectedExample =
    WORKED_EVALUATION_EXAMPLES.find((e) => e.id === q.example) ?? WORKED_EVALUATION_EXAMPLES[0];

  const sampleInput = workedExampleInput(selectedExample);
  const liveInput = resolvePaperInspection(q, sampleInput);

  const simReport = getSimOuterLoopReport(q.track, q.round);
  const liveInspection = runLivePaperInspection(liveInput);

  return NextResponse.json({
    schemaVersion: "si-analysis-lab-v1",
    query: q,
    evaluationNotice: "Harness cases and worked examples use fixed inputs, not the live intake. A matched index record is a separate stored assessment, not validation of the case text or scores.",
    caseCounts: { curationRegression: SI_BENCHMARK_CASES.length, workedExamples: WORKED_EVALUATION_EXAMPLES.length },
    benchmark: { curation: getCurationBenchmark(), composite: getCompositeBenchmark() },
    simOuterLoop: simReport,
    evolveVsHoldoutCases: SI_BENCHMARK_CASES.map((c) => ({
      ...c,
      h0: runSiHarnessVariant(0, c),
      h3: runSiHarnessVariant(3, c),
    })),
    selectedWorkedExample: {
      meta: { ...selectedExample, url: sampleInput.url },
      ...(q.tab === "worked-examples" ? { liveReference: sampleInput.url ? await getWorkedExampleReference(sampleInput) : { status: "not-applicable", record: null } } : {}),
      unifiedEvaluation: runLivePaperInspection(sampleInput),
    },
    liveInspector: liveInspection,
    bakeoffForensics: BAKEOFF_FORENSICS_ROWS,
  }, q.title ? { headers: { "Cache-Control": "private, no-store" } } : undefined);
}

export async function POST(request: Request): Promise<Response> {
  const fields = await readBoundedFields(request, ANALYZE_BODY_MAX_BYTES);
  if (!fields.ok) return NextResponse.json({ error: fields.message }, { status: fields.status });
  if (fields.encoding !== "json") return NextResponse.json({ error: "Use a JSON request body." }, { status: 415 });
  const parsed = AnalyzeInputSchema.safeParse({
    title: fields.getAll("title")[0],
    summary: fields.getAll("summary")[0],
    url: fields.getAll("url")[0],
    kind: fields.getAll("kind")[0],
    sources: fields.getAll("sources")[0],
  });
  if (!parsed.success) {
    const invalidTitle = parsed.error.issues.some(({ path }) => path[0] === "title");
    return NextResponse.json({ error: invalidTitle ? "title is required" : "Invalid analysis fields" }, { status: 400 });
  }

  const quota = await consumeAnalyzeQuota(request);
  if (!quota.ok) return quotaErrorResponse(quota);

  const body = parsed.data;
  const title = body.title.slice(0, 300);
  const summary = body.summary?.trim().slice(0, 2000) ?? "";
  const url = body.url?.trim().slice(0, 300) ?? "https://arxiv.org/abs/2501.00000";
  const sourceKind = SourceKindSchema.catch("papers").parse(body.kind);
  const sourceCount = Math.max(1, Math.min(10, body.sources ?? 1));

  return NextResponse.json({
    schemaVersion: "si-analysis-lab-v1",
    liveInspector: runLivePaperInspection({ title, summary, url, sourceKind, sourceCount }),
  });
}
