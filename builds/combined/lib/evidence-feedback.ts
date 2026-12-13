import { z } from "zod";
import { REVIEW_ACTIONS, ReviewDecisionBasisSchema, type EvidenceDecision } from "./evidence-decision";

export const FEEDBACK_OUTCOMES = {
  supported: "The evidence supports the suggested next check",
  challenge: "The suggested next check needs a correction",
  unresolved: "I could not verify it",
} as const;

export const FEEDBACK_NOTE_LIMIT = 280;

const feedbackInput = z.strictObject({
  criterion: z.string(),
  outcome: z.enum(Object.keys(FEEDBACK_OUTCOMES) as (keyof typeof FEEDBACK_OUTCOMES)[]),
  note: z.string().trim().max(FEEDBACK_NOTE_LIMIT),
});

export const EvidenceFeedbackRunSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("fixed-sample"), caseId: z.string().regex(/^[a-z0-9-]{1,80}$/) }),
  z.strictObject({ kind: z.enum(["custom-passage", "fictional-edit"]) }),
]);

export type EvidenceFeedbackRun = z.infer<typeof EvidenceFeedbackRunSchema>;

export const EvidenceFeedbackDraftSchema = z.strictObject({
  schemaVersion: z.literal("si-evidence-feedback-v1"),
  status: z.literal("unsubmitted-draft"),
  run: EvidenceFeedbackRunSchema,
  decision: z.strictObject({
    version: z.string(),
    action: z.enum(Object.keys(REVIEW_ACTIONS) as (keyof typeof REVIEW_ACTIONS)[]),
    basis: ReviewDecisionBasisSchema,
  }),
  feedback: feedbackInput,
});

export function buildEvidenceFeedbackDraft(decision: EvidenceDecision, run: EvidenceFeedbackRun, input: unknown) {
  const parsed = feedbackInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Choose an outcome and keep your note within the character limit." } as const;
  const { criterion, outcome, note } = parsed.data;
  const criterionAvailable = decision.coverage.percent !== null && decision.criteria.some(({ id }) => id === criterion);
  if (criterion !== "overall" && !criterionAvailable) return { ok: false, message: "Choose a criterion from this review." } as const;
  if (outcome === "challenge" && !note) return { ok: false, message: "Add a short note explaining what needs to change." } as const;
  return {
    ok: true,
    draft: EvidenceFeedbackDraftSchema.parse({
      schemaVersion: "si-evidence-feedback-v1",
      status: "unsubmitted-draft",
      run,
      decision: { version: decision.version, action: decision.action, basis: decision.basis },
      feedback: parsed.data,
    }),
  } as const;
}

export type EvidenceFeedbackDraft = z.infer<typeof EvidenceFeedbackDraftSchema>;
