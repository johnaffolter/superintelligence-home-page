import { NextResponse } from "next/server";
import { BEST_SCORE_POLICY, BEST_SCORE_WEIGHTS } from "@/lib/analysis";
import { WORKED_EVALUATION_EXAMPLES } from "@/lib/canon-stories";
import { getWorkedExampleReference } from "@/lib/research-intake";
import { parseAnalysisLabQuery, SourceKindSchema } from "@/lib/schemas";
import { evaluatePaperInspection } from "@/lib/paper-inspection";
import { resolvePaperInspection, type PaperInspectionInput } from "@/lib/paper-inspection-input";
import { getCompositeBenchmark } from "@/lib/scoring-evaluation";
import { BAKEOFF_FORENSICS_ROWS, getCurationBenchmark, getSimOuterLoopReport, SI_BENCHMARK_CASES, runSiHarnessVariant } from "@/lib/sim-loop";
import { getCurrentUser } from "@/lib/auth";
import { actorFor, consumeQuota, quotaErrorResponse } from "@/lib/usage";

// Machine-readable JSON twin for `/analysis` (SIM Outer-Loop + Worked Examples + Live Paper Rigor Inspector + Bake-Off Forensics).

function runLivePaperInspection(input: PaperInspectionInput) {
  const { tagged, analysis, rules, composite, evidenceDecision } = evaluatePaperInspection(input);

  return {
    input,
    evidenceDecision,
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
  const q = parseAnalysisLabQuery(Object.fromEntries(
    [...new Set(url.searchParams.keys())].map((key) => [key, url.searchParams.getAll(key)]),
  ));

  const selectedExample =
    WORKED_EVALUATION_EXAMPLES.find((e) => e.id === q.example) ?? WORKED_EVALUATION_EXAMPLES[0];

  const liveInput = resolvePaperInspection(q, selectedExample);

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
      meta: selectedExample,
      ...(q.tab === "worked-examples" ? { liveReference: await getWorkedExampleReference(selectedExample) } : {}),
      unifiedEvaluation: runLivePaperInspection({
        title: selectedExample.title,
        summary: selectedExample.summary,
        url: selectedExample.url,
        sourceKind: SourceKindSchema.catch("papers").parse(selectedExample.sourceKind),
        sourceCount: selectedExample.sourceCount,
      }),
    },
    liveInspector: liveInspection,
    bakeoffForensics: BAKEOFF_FORENSICS_ROWS,
  });
}

export async function POST(request: Request): Promise<Response> {
  const { actor, tier } = actorFor(await getCurrentUser(), request);
  const quota = await consumeQuota({ actor, tier, action: "analyze" });
  if (!quota.ok) return quotaErrorResponse(quota);

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim().slice(0, 300) : "";
  const summary = typeof body.summary === "string" ? body.summary.trim().slice(0, 2000) : "";
  const url = typeof body.url === "string" ? body.url.trim().slice(0, 300) : "https://arxiv.org/abs/2501.00000";
  const sourceKind = SourceKindSchema.catch("papers").parse(body.kind);
  const sourceCount = Math.max(1, Math.min(10, Number(body.sources) || 1));

  if (!title) {
    return NextResponse.json({ error: "title is required" }, { status: 400 });
  }

  return NextResponse.json({
    schemaVersion: "si-analysis-lab-v1",
    liveInspector: runLivePaperInspection({ title, summary, url, sourceKind, sourceCount }),
  });
}
