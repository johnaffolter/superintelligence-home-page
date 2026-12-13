import { z } from "zod";
import { BEST_SCORE_POLICY } from "./analysis";
import { JUDGE_MIN_SCORE } from "./assessment-rubric";
import { FOUNDATIONAL_CANON_STORIES, WORKED_EVALUATION_EXAMPLES, type WorkedEvaluationExample } from "./canon-stories";
import { REVIEW_ACTIONS, ReviewDecisionBasisSchema } from "./evidence-decision";
import { EvaluationTraceSchema, traceEvaluation } from "./evaluation-trace";
import { evaluatePaperInspection } from "./paper-inspection";
import { normalizePaperInspection } from "./paper-inspection-input";
import { PAPER_TEXT_LIMITS, parseAnalysisViewQuery, serializeAnalysisLabQuery, SourceKindSchema, type AnalysisLabQuery, type UrlQuery } from "./schemas";

export const ANALYSIS_DATA_PATH = "/api/analyze";
export const EVIDENCE_REPLAY_VIEW = "evidence-replay";
export const EvidenceReplayCaseSchema = z.enum(WORKED_EVALUATION_EXAMPLES.map(({ id }) => id));
const sampleKey = "alignment-faking";

const canonicalByUrl = new Map(FOUNDATIONAL_CANON_STORIES.map((story) => [story.url, story]));

export function relatedPublicationDate(url: string) {
  return canonicalByUrl.get(url)?.publishedAt.slice(0, 10) ?? null;
}

export function workedExampleInput(example: WorkedEvaluationExample) {
  return normalizePaperInspection({ ...example, url: canonicalByUrl.get(example.url)?.url ?? "" });
}

export function comparisonExampleId(example: string, requested?: string) {
  const candidate = EvidenceReplayCaseSchema.safeParse(requested);
  return candidate.success && candidate.data !== example ? candidate.data : example === "cv-visual-alignment-fp" ? sampleKey : "cv-visual-alignment-fp";
}

export function resolveAnalysisView(raw: UrlQuery) {
  const { query, tab, example, harness } = parseAnalysisViewQuery(raw);
  const view = tab ?? (query.title ? "live-inspector" : harness ? "sim-loop" : EvidenceReplayCaseSchema.safeParse(example).success ? "worked-examples" : "guide");
  const selected = WORKED_EVALUATION_EXAMPLES.find(({ id }) => id === query.example) ?? WORKED_EVALUATION_EXAMPLES[0];
  const peer = EvidenceReplayCaseSchema.safeParse(query.against).data;
  const context = { example: selected.id, against: peer === selected.id ? undefined : peer };
  const links = workedExampleLinks(context.example, context.against);
  const custom = view === "live-inspector" && Boolean(query.title);
  const inspectorHref = custom ? serializeAnalysisLabQuery({ ...query, ...context, tab: "live-inspector", track: undefined, round: undefined }) : links.inspector;
  const showHarness = view === "sim-loop" && harness;
  const benchmarkHref = showHarness ? harnessHref(context, query.track, query.round) : links.benchmark;
  return { view, query, selected, context, links, custom, inspectorHref, benchmarkHref, harness: showHarness };
}

export function harnessHref(context: Pick<Partial<AnalysisLabQuery>, "example" | "against">, track: AnalysisLabQuery["track"], round: number) {
  return serializeAnalysisLabQuery({ tab: "sim-loop", ...context, track, round });
}

export function workedExampleLinks(example = sampleKey, against?: string) {
  const context = { example, against };
  return {
    guide: example === sampleKey && !against ? "/analysis" : serializeAnalysisLabQuery({ tab: "guide", ...context }),
    example: `${serializeAnalysisLabQuery({ tab: "worked-examples", ...context })}#examples-heading`,
    inspector: `${serializeAnalysisLabQuery({ tab: "live-inspector", ...context })}#evidence-decision`,
    benchmark: serializeAnalysisLabQuery({ tab: "sim-loop", ...context }),
    json: `${ANALYSIS_DATA_PATH}?${new URLSearchParams({ view: EVIDENCE_REPLAY_VIEW, example })}`,
  };
}

const reference = z.object({ href: z.string(), label: z.string() });
export const EvidenceReplaySchema = z.strictObject({
  schemaVersion: z.literal("si-evidence-replay-v1"),
  id: EvidenceReplayCaseSchema,
  origin: z.literal("fixed-sample"),
  rubricVersion: z.string(),
  title: z.string().max(PAPER_TEXT_LIMITS.title),
  input: z.object({ text: z.string().max(PAPER_TEXT_LIMITS.summary), sourceKind: SourceKindSchema, feedEntries: z.number().int().min(0).max(10) }),
  classification: z.object({
    inScope: z.boolean(), reason: z.string(), verdict: z.enum(["relevant", "irrelevant", "reject"]),
    topics: z.array(z.object({ id: z.string(), label: z.string() })),
  }),
  scores: z.object({
    estimate10: z.number().min(0).max(10), significance100: z.number().min(0).max(100),
    rigor100: z.number().min(0).max(100), hype100: z.number().min(0).max(100), compositePreview100: z.number().min(0).max(100),
    shortlistThreshold10: z.number().min(0).max(10), meetsRuleThreshold: z.boolean(), recordedAssessment10: z.null(),
  }),
  compositeVersion: z.string(),
  relatedPublicationDate: z.iso.date().nullable(),
  trace: EvaluationTraceSchema,
  evidence: z.object({
    version: z.string(), profile: z.string(), action: z.enum(Object.keys(REVIEW_ACTIONS) as (keyof typeof REVIEW_ACTIONS)[]), basis: ReviewDecisionBasisSchema, nextCheck: z.string(),
    criteria: z.array(z.object({ id: z.string(), status: z.enum(["matched", "partial", "not-found"]), essential: z.boolean() })),
    independentCorroboration: z.literal("not-checked"),
  }),
  links: z.object({ workedExample: reference, paperInspector: reference, relatedPublication: reference.nullable() }),
});

export const EvidenceReplayNotFoundSchema = z.object({ error: z.literal("Choose a published fixed example."), examples: z.array(EvidenceReplayCaseSchema) });

export function replayFixedExample(id: string | null) {
  const parsed = EvidenceReplayCaseSchema.safeParse(id);
  if (!parsed.success) return null;
  const example = WORKED_EVALUATION_EXAMPLES.find((item) => item.id === parsed.data);
  if (!example) return null;
  const input = workedExampleInput(example);
  const evaluation = evaluatePaperInspection(input);
  const { tagged, rules, analysis, composite, evidenceDecision } = evaluation;
  const links = workedExampleLinks(example.id);
  return EvidenceReplaySchema.parse({
    schemaVersion: "si-evidence-replay-v1", id: example.id, origin: "fixed-sample", rubricVersion: rules.version,
    title: input.title, input: { text: input.summary, sourceKind: input.sourceKind, feedEntries: input.sourceCount },
    classification: { inScope: tagged.inScope, reason: tagged.scopeReason, verdict: rules.baseline.verdict, topics: tagged.rootTopics },
    scores: {
      estimate10: rules.baseline.score, significance100: analysis.significanceScore, rigor100: analysis.rigorScore,
      hype100: analysis.hypeScore, compositePreview100: composite.score,
      shortlistThreshold10: JUDGE_MIN_SCORE, meetsRuleThreshold: rules.baseline.meetsScoreThreshold, recordedAssessment10: null,
    },
    compositeVersion: BEST_SCORE_POLICY.version,
    relatedPublicationDate: relatedPublicationDate(input.url),
    trace: traceEvaluation(evaluation),
    evidence: {
      version: evidenceDecision.version, profile: evidenceDecision.profile.id, action: evidenceDecision.action,
      basis: evidenceDecision.basis, nextCheck: evidenceDecision.nextCheck, criteria: evidenceDecision.criteria,
      independentCorroboration: evidenceDecision.source.independentCorroboration,
    },
    links: {
      workedExample: { href: links.example, label: "Read the worked example" },
      paperInspector: { href: links.inspector, label: "Inspect the sample" },
      relatedPublication: input.url ? { href: input.url, label: "Related publication, not verification of sample text" } : null,
    },
  });
}

export function replayThresholdNote(passes: boolean) {
  return passes
    ? `The rule-based estimate meets the ${JUDGE_MIN_SCORE}/10 shortlist threshold. This is not a live shortlist decision.`
    : `This example does not clear the rule-based threshold: it needs a relevant verdict and at least ${JUDGE_MIN_SCORE}/10.`;
}
