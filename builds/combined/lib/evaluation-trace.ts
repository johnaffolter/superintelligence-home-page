import { z } from "zod";
import { ALIGNMENT_LAYERS } from "./assessment-rubric";
import type { evaluatePaperInspection } from "./paper-inspection";

export const EvaluationTraceSchema = z.strictObject({
  version: z.literal("si-evaluation-trace-v1"),
  sequence: z.literal("logic-order"),
  layers: z.array(z.strictObject({
    id: z.enum(ALIGNMENT_LAYERS.map(({ id }) => id)),
    label: z.string(),
    status: z.enum(["computed", "stopped", "not-run"]),
    outcome: z.string(),
    detail: z.string(),
  })),
});

export type EvaluationTrace = z.infer<typeof EvaluationTraceSchema>;

export function traceEvaluation({ tagged, analysis, rules, evidenceDecision }: ReturnType<typeof evaluatePaperInspection>): EvaluationTrace {
  const { baseline, cascade } = rules;
  const blocked = baseline.verdict === "reject";
  const topics = tagged.rootTopics.map(({ label }) => label);
  const path = cascade.route === "model-review";
  const findings = {
    scope: {
      status: blocked || !tagged.inScope ? "stopped" : "computed",
      outcome: blocked ? "Integrity rule stopped eligibility" : tagged.inScope ? "Matched index scope" : "Outside index scope",
      detail: blocked ? cascade.explanation : `${tagged.scopeReason}${topics.length ? ` Matched topics: ${topics.join(", ")}.` : ""}`,
    },
    evidence: {
      status: "computed",
      outcome: `${baseline.score.toFixed(1)}/10 rule-based estimate`,
      detail: `${analysis.significanceScore}/100 significance · ${analysis.rigorScore}/100 rigor · ${analysis.hypeScore}/100 hype. ${evidenceDecision.profile.label}: ${evidenceDecision.coverage.percent === null ? "no passage to check" : `${evidenceDecision.coverage.matched} of ${evidenceDecision.coverage.total} criteria matched`}. Text matches do not verify claims.`,
    },
    model: {
      status: "not-run",
      outcome: path ? "Policy would request model review" : "Policy would settle without a model",
      detail: `${cascade.explanation} No model ran in this replay.`,
    },
    review: {
      status: "not-run",
      outcome: evidenceDecision.actionLabel,
      detail: `${evidenceDecision.nextCheck} No reviewer was assigned and no index entry or rank changed.`,
    },
  } as const satisfies Record<(typeof ALIGNMENT_LAYERS)[number]["id"], Pick<EvaluationTrace["layers"][number], "status" | "outcome" | "detail">>;

  return {
    version: "si-evaluation-trace-v1",
    sequence: "logic-order",
    layers: ALIGNMENT_LAYERS.map(({ id, label }) => ({ id, label, ...findings[id] })),
  };
}
