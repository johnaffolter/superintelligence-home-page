import { z } from "zod";

const count = z.number().int().nonnegative();
export const SourceReceiptSchema = z.object({
  sourceId: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),
  ok: z.boolean(),
  items: count,
  created: count,
  grouped: count,
  skipped: count.nullable().default(null),
  ingestFailed: count.nullable().default(null),
});
export type SourceReceipt = z.infer<typeof SourceReceiptSchema>;

export const AssessmentReceiptSchema = z.object({
  attempted: count,
  judged: count,
  failed: count,
  changedBeforeWrite: count,
  rules: count,
  model: count,
  abstained: count,
  fixture: count,
});
export type AssessmentReceipt = z.infer<typeof AssessmentReceiptSchema>;

export const HarvestCheckpointSchema = z.object({
  version: z.literal(1),
  phase: z.enum(["intake", "assessment", "complete", "failed"]),
  sources: z.array(SourceReceiptSchema),
  assessment: AssessmentReceiptSchema.nullable(),
});
export type HarvestCheckpoint = z.infer<typeof HarvestCheckpointSchema>;

export function readHarvestCheckpoint(raw: unknown) {
  const current = HarvestCheckpointSchema.safeParse(raw);
  if (current.success) return current.data;
  const legacy = z.array(SourceReceiptSchema).safeParse(raw);
  return { version: null, phase: null, sources: legacy.success ? legacy.data : [], assessment: null } as const;
}

export function harvestStatus(checkpoint: ReturnType<typeof readHarvestCheckpoint>, startedAt: Date, finishedAt: Date | null, failedFeeds: number, now: Date) {
  if (checkpoint.phase === "failed") return "failed" as const;
  if (!finishedAt) return now.getTime() - startedAt.getTime() > 10 * 60_000 ? "interrupted" as const : "in-progress" as const;
  if (failedFeeds || checkpoint.sources.some((source) => source.ingestFailed) || checkpoint.assessment?.failed || checkpoint.assessment?.changedBeforeWrite) return "partial" as const;
  return checkpoint.version ? "complete" as const : "legacy" as const;
}

export function assessmentDisposition(result: { tier: number; verdict: string; model: string }) {
  if (result.model === "fixture-judge") return "fixture" as const;
  if (result.verdict === "unsure") return "abstained" as const;
  return result.tier === 0 ? "rules" as const : "model" as const;
}
