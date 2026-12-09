import { z } from "zod";

const ExplanationText = z.string().trim().min(1).max(1000);
export const ReadingExplanationSchema = z.discriminatedUnion("origin", [
  z.strictObject({ origin: z.literal("rules"), text: ExplanationText }),
  z.strictObject({ origin: z.literal("model"), text: ExplanationText }),
  z.strictObject({ origin: z.literal("recorded"), text: ExplanationText }),
  z.strictObject({ origin: z.literal("unavailable") }),
]);

type ExplanationInput = {
  scopeReason?: string | null;
  aiReason?: string | null;
  aiModel?: string | null;
  aiTrail?: readonly { tier: number; model: string | null }[];
};

export const EXPLANATION_LABEL = {
  rules: "Topic rules",
  model: "Recorded AI assessment",
  recorded: "Recorded assessment",
  unavailable: "No explanation recorded",
} as const;

export function resolveReadingExplanation(input: ExplanationInput): z.infer<typeof ReadingExplanationSchema> {
  const scope = ExplanationText.safeParse(input.scopeReason);
  if (scope.success) return { origin: "rules", text: scope.data };

  const note = ExplanationText.safeParse(input.aiReason);
  if (!note.success) return { origin: "unavailable" };

  const last = input.aiTrail?.at(-1);
  const hasModelReceipt = last && (last.tier === 1 || last.tier === 2) && Boolean(last.model) && last.model === input.aiModel;
  if (hasModelReceipt) return { origin: "model", text: note.data };
  if (input.aiModel?.startsWith("tier0-")) return { origin: "rules", text: note.data };
  return { origin: "recorded", text: note.data };
}
