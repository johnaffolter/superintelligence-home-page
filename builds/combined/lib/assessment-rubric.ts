import { z } from "zod";
import { deterministicScoreFromSignals } from "./analysis";
import { ROOT_TOPIC_IDS, type AssessmentTrailStep } from "./schemas";
import { isTwitterUrl } from "./text";

export const RUBRIC_VERSION = "si-assessment-v2";
export const JUDGE_MIN_SCORE = 8;
export const TIER1_DEFAULT_MODEL = "google/gemini-2.5-flash-lite";
export const TIER2_DEFAULT_MODEL = "openai/gpt-oss-120b";
export const FREE_TIER_MODEL = "nvidia/nemotron-3.5-lightning-free";
export const MODEL_LIMITS = { maxOutputTokens: 1024, maxRetries: 0, timeoutMs: 12_000 } as const;
export const ASSESSMENT_GATES = {
  rulesOnly: { minimumTopics: 2, minimumSignificance: 48, minimumRigor: 35, hypeExclusiveMaximum: 35 },
  minimumReportedConfidence: { tier1: 0.75, tier2: 0.8 },
  maxScoreDistanceFromBaseline: 1.5,
  unresolvedScoreCeiling: JUDGE_MIN_SCORE - 0.1,
} as const;

export const ALIGNMENT_LAYERS = [
  { id: "scope", label: "Scope & integrity", strategy: "Hard rules", description: "Reject invalid input and score overrides. Filter off-topic text before calling a model." },
  { id: "evidence", label: "Evidence & significance", strategy: "Weighted score", description: "Combine significance and rigor signals; discount hype. A text match or feed count is not independent corroboration." },
  { id: "model", label: "Model agreement", strategy: "Selective escalation", description: "Require a verbatim quote, in-scope topic agreement and sufficient model-reported confidence. A second model can resolve uncertainty, not override a conflicting valid judgment." },
  { id: "review", label: "Human oversight", strategy: "Abstention", description: "If model review was indicated but cannot settle, keep the case below the shortlist threshold and send it to the existing review queue." },
] as const;

export const GatewayJudgmentSchema = z.object({
  relevant: z.boolean(),
  score: z.number().min(1).max(10),
  confidence: z.number().min(0).max(1),
  topics: z.array(z.string()).max(ROOT_TOPIC_IDS.length),
  reason: z.string().trim().min(1).max(260),
  evidence: z.string().trim().min(8).max(300),
});

type Judgment = z.infer<typeof GatewayJudgmentSchema>;

export class GatewayAttemptError extends Error {
  readonly receipt: NonNullable<AssessmentTrailStep["gateway"]>;

  constructor(receipt: NonNullable<AssessmentTrailStep["gateway"]>) {
    super("Gateway attempt did not return a usable response");
    this.receipt = receipt;
  }
}

type ModelTier = 1 | 2;
type Model = { tier: ModelTier; id: string };

type RuleInput = {
  title: string;
  url: string;
  inScope: boolean;
  scopeReason: string;
  topicIds: readonly string[];
  significanceScore: number;
  rigorScore: number;
  hypeScore: number;
  promptInjection: boolean;
};

export const isStructurallyInvalid = ({ title, url }: Pick<RuleInput, "title" | "url">) =>
  title.trim().length < 5 || isTwitterUrl(url);

export function evaluateAssessmentRules(input: RuleInput) {
  const { inScope, significanceScore, rigorScore, hypeScore, topicIds, promptInjection } = input;
  const structural = isStructurallyInvalid(input);
  const score = structural ? 1 : deterministicScoreFromSignals(input);
  const verdict: AssessmentTrailStep["verdict"] = structural || promptInjection ? "reject" : !inScope || score < 6.5 ? "irrelevant" : "relevant";
  const ruleOnly = ASSESSMENT_GATES.rulesOnly;
  const settle = verdict === "reject" || !inScope || (topicIds.length >= ruleOnly.minimumTopics && significanceScore >= ruleOnly.minimumSignificance && rigorScore >= ruleOnly.minimumRigor && hypeScore < ruleOnly.hypeExclusiveMaximum);
  const route = settle ? "rules" : "model-review";
  const explanation = structural ? "Title or link failed the structural check."
    : promptInjection ? "Text tried to override its own score."
    : !inScope ? input.scopeReason
    : settle ? "Multiple aligned topics and sufficient rigor; no model needed."
    : "Topic breadth, significance, rigor, or hype did not meet the rules-only settlement criteria.";
  return {
    version: RUBRIC_VERSION,
    baseline: { score, verdict, meetsScoreThreshold: verdict === "relevant" && score >= JUDGE_MIN_SCORE },
    cascade: { route, explanation, unresolvedScoreCeiling: ASSESSMENT_GATES.unresolvedScoreCeiling },
    layers: ALIGNMENT_LAYERS,
    modelPolicy: {
      defaultModels: [TIER1_DEFAULT_MODEL, TIER2_DEFAULT_MODEL],
      freeModel: FREE_TIER_MODEL,
      maxOutputTokensPerCall: MODEL_LIMITS.maxOutputTokens,
      minimumReportedConfidence: ASSESSMENT_GATES.minimumReportedConfidence,
      maxScoreDistanceFromBaseline: ASSESSMENT_GATES.maxScoreDistanceFromBaseline,
      shortlistScoreThreshold: JUDGE_MIN_SCORE,
    },
    signals: { topicIds, significanceScore, rigorScore, hypeScore },
  } as const;
}

export type AssessmentRules = ReturnType<typeof evaluateAssessmentRules>;

export function assessmentModels(env: {
  ASSESS_MODEL_PROFILE?: string;
  ASSESS_TIER1_MODEL?: string;
  ASSESS_TIER2_MODEL?: string;
}): Model[] {
  if (env.ASSESS_MODEL_PROFILE?.trim().toLowerCase() === "free") return [{ tier: 1, id: FREE_TIER_MODEL }];
  const first = env.ASSESS_TIER1_MODEL?.trim() || TIER1_DEFAULT_MODEL;
  const second = env.ASSESS_TIER2_MODEL?.trim() || TIER2_DEFAULT_MODEL;
  return first === second ? [{ tier: 1, id: first }] : [{ tier: 1, id: first }, { tier: 2, id: second }];
}

const allowedTopicIds = new Set<string>(ROOT_TOPIC_IDS);

export function validateJudgment(raw: unknown, text: { title: string; summary: string }, rules: AssessmentRules) {
  const parsed = GatewayJudgmentSchema.safeParse(raw);
  if (!parsed.success) return { valid: false, note: "Invalid model response format" } as const;
  const judgment = parsed.data;
  const field = text.title.includes(judgment.evidence) ? "title" : "summary";
  const start = text[field].indexOf(judgment.evidence);
  if (start < 0) return { valid: false, note: "No exact passage in the submitted text" } as const;
  const evidenceSpan = { field, start, end: start + judgment.evidence.length } as const;
  if (judgment.topics.some((topic) => !allowedTopicIds.has(topic))) {
    return { valid: false, note: "Model returned an unknown topic" } as const;
  }
  if (judgment.relevant && !judgment.topics.some((topic) => rules.signals.topicIds.includes(topic))) {
    return { valid: false, note: "Disagreed with rules on the matched topics" } as const;
  }
  if (judgment.relevant !== (judgment.score >= 5.5)) {
    return { valid: false, note: "Model score and relevance verdict conflict" } as const;
  }
  const capped = rules.signals.hypeScore >= 55 ? Math.min(7.6, judgment.score) : judgment.score;
  return { valid: true, judgment, evidenceSpan, score: Math.round(capped * 10) / 10 } as const;
}

export async function runModelCascade({ rules, text, models, reserve, judge }: {
  rules: AssessmentRules;
  text: { title: string; summary: string };
  models: readonly Model[];
  reserve: (tier: ModelTier) => Promise<boolean>;
  judge: (model: string, tier: ModelTier) => Promise<{ output: unknown; gateway?: AssessmentTrailStep["gateway"] }>;
}) {
  const trail: AssessmentTrailStep[] = [];
  let previous: { judgment: Judgment; score: number } | undefined;
  if (rules.cascade.route !== "model-review") return { accepted: null, trail };

  for (const { tier, id: model } of models) {
    const step = { tier, model, rubricVersion: rules.version } as const;
    if (!(await reserve(tier).catch(() => false))) {
      trail.push({ ...step, status: "skipped", verdict: "unsure", confidence: 0, note: "Spend guard: model disabled, budget unavailable, or daily limit reached" });
      break;
    }
    try {
      const { output, gateway } = await judge(model, tier);
      const result = validateJudgment(output, text, rules);
      if (!result.valid) {
        trail.push({ ...step, gateway, status: "not-accepted", verdict: "unsure", confidence: 0, note: result.note });
        continue;
      }
      const { judgment, score } = result;
      const verdict = judgment.relevant ? "relevant" as const : "irrelevant" as const;
      const baseline = rules.baseline.score;
      const policy = rules.modelPolicy;
      const sufficientlyConfident = judgment.confidence >= (tier === 1 ? policy.minimumReportedConfidence.tier1 : policy.minimumReportedConfidence.tier2);
      const nearBaseline = Math.round(Math.abs(score - baseline) * 10) <= policy.maxScoreDistanceFromBaseline * 10;
      const shortlisted = judgment.relevant && score >= JUDGE_MIN_SCORE;
      const crossesThreshold = shortlisted !== rules.baseline.meetsScoreThreshold;
      const priorShortlisted = previous ? previous.judgment.relevant && previous.score >= JUDGE_MIN_SCORE : false;
      const conflicts = previous && (previous.judgment.relevant !== judgment.relevant || priorShortlisted !== shortlisted);
      const note = conflicts ? "Disagreed with the prior model on relevance or shortlist eligibility"
        : !nearBaseline ? "Disagreed materially with the rules score"
        : !sufficientlyConfident ? "Model-reported confidence below threshold"
        : crossesThreshold && !previous ? "Crossed the shortlist threshold without a second qualifying model"
        : undefined;
      trail.push({ ...step, gateway, status: note ? "not-accepted" : "accepted", score, verdict, confidence: judgment.confidence, note,
        evidenceSpan: result.evidenceSpan,
        agreedTopicIds: ROOT_TOPIC_IDS.filter((id) => judgment.topics.includes(id) && rules.signals.topicIds.includes(id)),
      });
      if (!note) return { accepted: { tier, model, verdict, score, judgment } as const, trail };
      if (nearBaseline && sufficientlyConfident && !conflicts) previous = { judgment, score };
    } catch (error) {
      const gateway = error instanceof GatewayAttemptError ? error.receipt : undefined;
      trail.push({ ...step, gateway, status: "unavailable", verdict: "unsure", confidence: 0, note: "Model unavailable or returned no valid response" });
    }
  }
  return { accepted: null, trail };
}
