import { and, eq } from "drizzle-orm";
import { bigint, integer, jsonb, pgSchema, text, timestamp } from "drizzle-orm/pg-core";
import { ensureSchema, resolveSchemaName, S, sql } from "@/lib/db";
import { readHarvestCheckpoint } from "./automation-receipt";
import { ScheduledRunIdSchema } from "./schemas";
import { getCombinedDrizzle } from "./usage-reservations";

export type HarvestRun = {
  id: string;
  trigger: string;
  startedAt: Date;
  finishedAt: Date | null;
  sourcesOk: number;
  sourcesFailed: number;
  itemsSeen: number;
  created: number;
  judged: number;
  queuedForReview: number;
};

export type HarvestRunDetails = HarvestRun & { grouped: number; checkpoint: ReturnType<typeof readHarvestCheckpoint> };

export async function readScheduledHarvestRun(rawId: string): Promise<HarvestRunDetails | null> {
  const id = ScheduledRunIdSchema.safeParse(rawId);
  if (!id.success) return null;
  const db = await getCombinedDrizzle();
  const runs = pgSchema(resolveSchemaName()).table("harvest_runs", {
    id: bigint({ mode: "bigint" }).notNull(), trigger: text().notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    sourcesOk: integer("sources_ok").notNull(), sourcesFailed: integer("sources_failed").notNull(),
    itemsSeen: integer("items_seen").notNull(), created: integer().notNull(), grouped: integer().notNull(),
    judged: integer().notNull(), queuedForReview: integer("queued_for_review").notNull(), perSource: jsonb("per_source"),
  });
  const [run] = await db.select().from(runs).where(and(eq(runs.id, BigInt(id.data)), eq(runs.trigger, "cron"))).limit(1);
  if (!run) return null;
  const { perSource, ...rest } = run;
  return { ...rest, id: String(run.id), checkpoint: readHarvestCheckpoint(perSource) };
}

export async function listHarvestRuns(limit = 8, filter?: { completedCron?: boolean; cronOnly?: boolean; since?: Date }): Promise<HarvestRunDetails[]> {
  await ensureSchema();
  const rows = await sql<
    {
      id: string;
      trigger: string;
      started_at: Date;
      finished_at: Date | null;
      sources_ok: number;
      sources_failed: number;
      items_seen: number;
      created: number;
      grouped: number;
      judged: number;
      queued_for_review: number;
      per_source: unknown;
    }[]
  >`
    SELECT id, trigger, started_at, finished_at, sources_ok, sources_failed,
           items_seen, created, grouped, judged, queued_for_review, per_source
    FROM ${S()}.harvest_runs
    WHERE ${filter?.completedCron || filter?.cronOnly ? sql`trigger = 'cron'` : sql`TRUE`}
      AND ${filter?.completedCron ? sql`finished_at IS NOT NULL` : sql`TRUE`}
      AND ${filter?.since ? sql`started_at >= ${filter.since}` : sql`TRUE`}
    ORDER BY started_at DESC, id DESC
    LIMIT ${Math.min(Math.max(limit, 1), 50)}
  `;
  return rows.map((r) => ({
    id: String(r.id),
    trigger: r.trigger,
    startedAt: new Date(r.started_at),
    finishedAt: r.finished_at ? new Date(r.finished_at) : null,
    sourcesOk: r.sources_ok,
    sourcesFailed: r.sources_failed,
    itemsSeen: r.items_seen,
    created: r.created,
    grouped: r.grouped,
    judged: r.judged,
    queuedForReview: r.queued_for_review,
    checkpoint: readHarvestCheckpoint(r.per_source),
  }));
}
