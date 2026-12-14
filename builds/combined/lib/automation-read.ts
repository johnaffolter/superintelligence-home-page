import { desc, sql } from "drizzle-orm";
import { bigint, jsonb, pgSchema, text, timestamp } from "drizzle-orm/pg-core";
import { resolveSchemaName } from "./db";
import { getCombinedDrizzle } from "./usage-reservations";
import { ScheduledRunIdSchema } from "./schemas";
import { automationSnapshot, type AutomationRun } from "./automation-contract";
import { harvestStatus } from "./automation-receipt";
import { listHarvestRuns, readScheduledHarvestRun, type HarvestRunDetails } from "./harvest-runs";

function presentRun(run: HarvestRunDetails, now: Date): AutomationRun {
  return {
    id: run.id,
    status: harvestStatus(run.checkpoint, run.startedAt, run.finishedAt, run.sourcesFailed, now),
    phase: run.checkpoint.phase,
    startedAt: run.startedAt.toISOString(),
    finishedAt: run.finishedAt?.toISOString() ?? null,
    feedsOk: run.sourcesOk, feedsFailed: run.sourcesFailed,
    itemsSeen: run.itemsSeen, created: run.created, grouped: run.grouped, judged: run.judged,
    sources: run.checkpoint.sources,
    assessment: run.checkpoint.assessment,
  };
}

export async function getAutomationSnapshot(now = new Date()) {
  const runs = await listHarvestRuns(6, { cronOnly: true });
  return automationSnapshot(runs.map((run) => presentRun(run, now)));
}

export async function getScheduledAssessmentRun(id: string, now = new Date()) {
  const run = await readScheduledHarvestRun(id);
  return run ? presentRun(run, now) : null;
}

export async function getRunStories(id: string) {
  const parsed = ScheduledRunIdSchema.safeParse(id);
  if (!parsed.success) return [];
  const db = await getCombinedDrizzle();
  const stories = pgSchema(resolveSchemaName()).table("stories", {
    id: bigint({ mode: "bigint" }).notNull(), title: text().notNull(),
    aiTrail: jsonb("ai_trail"), judgedAt: timestamp("judged_at", { withTimezone: true }),
  });
  const matches = JSON.stringify([{ scheduledRunId: parsed.data }]);
  const rows = await db.select({ id: stories.id, title: stories.title })
    .from(stories).where(sql`${stories.aiTrail} @> ${matches}::jsonb`)
    .orderBy(desc(stories.judgedAt), desc(stories.id)).limit(21);
  return rows.map((row) => ({ id: String(row.id), title: row.title }));
}
