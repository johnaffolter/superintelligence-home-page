import { z } from "zod";
import { CALIBRATION_SET_VERSION, EVIDENCE_CALIBRATION_CASES } from "../lib/evidence-calibration-cases";
import { evaluatePaperInspection } from "../lib/paper-inspection";

export const PILOT_MODEL = "typesafe-ai/jev-1.14.0";
export const PILOT_TIMEOUT_MS = 15_000;
const FIXED_CASES = ["truthfulqa", "instructgpt"] as const;

export const PILOT_QUESTION = {
  type: "choice",
  instructions: "Use only the supplied passage. Does it report a measured outcome together with an identifiable comparator for that outcome? Do not infer from the whole paper or other knowledge.",
  criteria: {
    matched: "The passage gives a quantitative measured outcome and identifies the comparison for that same outcome.",
    partial: "Only one part is present, or the result is just a direction of preference. Model sizes, counts of examples, and training parameters are not measured outcome values.",
    "not-found": "Neither a measured outcome nor an outcome comparator is stated.",
  },
} as const;

const Choice = z.enum(["matched", "partial", "not-found"]);
const Probability = z.number().min(0).max(1);
const TokenCount = z.number().int().nonnegative().nullish();
const Observation = z.object({
  choice: Choice,
  probabilities: z.record(Choice, Probability).refine(
    (values) => Math.abs(Object.values(values).reduce((sum, value) => sum + value, 0) - 1) <= 0.02,
  ).nullish(),
  servingModel: z.string().max(100).regex(/^[\w./:-]+$/).nullish(),
  inputTokens: TokenCount,
  outputTokens: TokenCount,
  totalTokens: TokenCount,
  costUsd: z.string().max(32).regex(/^\d+(?:\.\d+)?$/).nullish(),
});

export class PilotGatewayError extends Error {
  readonly reason: "timeout" | "refused" | "unavailable";

  constructor(reason: PilotGatewayError["reason"]) {
    super(reason);
    this.reason = reason;
  }
}

type Judge = (passage: string) => Promise<unknown>;
type Evaluation = ReturnType<typeof evaluatePaperInspection>["evidenceDecision"];
type Skip = "outside-scope" | "not-in-pilot" | "not-eligible" | "dry-run";
type Outcome =
  | { status: "skipped"; reason: Skip }
  | { status: "error"; reason: "invalid-response" | PilotGatewayError["reason"]; latencyMs: number }
  | { status: "shadow-label"; result: z.output<typeof Observation>; agreesWithLabel: boolean; agreesWithRules: boolean; latencyMs: number };

export function pilotSkipReason(id: string, rules: Evaluation): Exclude<Skip, "dry-run"> | null {
  if (rules.reviewScope === "outside-scope") return "outside-scope";
  if (!FIXED_CASES.some((fixed) => fixed === id)) return "not-in-pilot";
  // Exact public fixtures in study-context are allowed in this offline comparison only.
  if (rules.profile.id !== "empirical" || !["check-evidence", "read-original"].includes(rules.action)) return "not-eligible";
  return null;
}

export async function runDecisionPilot(judge?: Judge) {
  const rows = [];
  for (const { id, label, title, summary, url, expected } of EVIDENCE_CALIBRATION_CASES.values()) {
    const { evidenceDecision } = evaluatePaperInspection({ title, summary, url, sourceKind: "papers", sourceCount: 0 });
    const criterion = evidenceDecision.criteria.find(({ id }) => id === "comparison");
    const fixtureLabel = expected.criteria.comparison ?? null;
    const rules = {
      version: evidenceDecision.version,
      profile: evidenceDecision.profile.id,
      scope: evidenceDecision.reviewScope,
      action: evidenceDecision.action,
      nextCheck: evidenceDecision.nextCheck,
      productionModelEligible: evidenceDecision.modelEligible,
      comparison: criterion?.status ?? null,
    };
    const skip = pilotSkipReason(id, evidenceDecision);
    let outcome: Outcome;
    if (skip || !judge) {
      outcome = { status: "skipped", reason: skip ?? "dry-run" };
    } else {
      const start = performance.now();
      const elapsed = () => Math.round(performance.now() - start);
      try {
        const result = Observation.safeParse(await judge(summary));
        const latencyMs = elapsed();
        outcome = !result.success ? { status: "error", reason: "invalid-response", latencyMs } : {
          status: "shadow-label", result: result.data, latencyMs,
          agreesWithLabel: result.data.choice === fixtureLabel,
          agreesWithRules: result.data.choice === rules.comparison,
        };
      } catch (error) {
        outcome = { status: "error", reason: error instanceof PilotGatewayError ? error.reason : "unavailable", latencyMs: elapsed() };
      }
    }
    rows.push({ id, label, source: url, pinnedExcerpt: summary, fixtureLabel, rules, outcome });
  }
  return {
    experiment: "empirical-comparison-shadow-v1",
    fixtures: CALIBRATION_SET_VERSION,
    mode: judge ? "live" : "dry-run",
    requestedModel: judge ? PILOT_MODEL : null,
    question: PILOT_QUESTION,
    limits: { requests: FIXED_CASES.length, timeoutMs: PILOT_TIMEOUT_MS, retries: 0, fallback: false },
    scope: "Two pinned public excerpts may be compared as study context even when ineligible for production model review. Labels are not quotations, accepted critiques, human verdicts, or ranking inputs.",
    rows,
  };
}
