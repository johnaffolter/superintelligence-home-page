import { and, desc, eq, lt, sql } from "drizzle-orm";
import { bigint, date, jsonb, pgSchema, text, timestamp } from "drizzle-orm/pg-core";
import { z } from "zod";
import { resolveSchemaName } from "./db";
import { DESK_JOB_STATES, DESK_VERSION, DeskDraftSchema, DeskReviewSchema, type DeskDraft, type DeskEvidence, type DeskJobReceipt, type DeskJobState, type DeskReview } from "./research-desk";
import { getCombinedDrizzle } from "./usage-reservations";

async function deskStore() {
  const db = await getCombinedDrizzle();
  const runs = pgSchema(resolveSchemaName()).table("research_desk_runs", {
    day: date().primaryKey(),
    harvestId: bigint("harvest_id", { mode: "bigint" }).notNull(),
    policyVersion: text("policy_version").notNull(),
    state: text({ enum: DESK_JOB_STATES }).notNull(),
    model: text(),
    checks: jsonb().$type<DeskReview[]>().notNull(),
    draft: jsonb().$type<DeskDraft>(),
    evidence: jsonb().$type<DeskEvidence[]>().notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  });
  return { db, runs };
}

const DESK_LEASE_MS = 180_000;
const deskLeaseCutoff = sql`statement_timestamp() - ${DESK_LEASE_MS} * interval '1 millisecond'`;

export async function claimDeskDay(day: string, harvestId: string): Promise<Date | null> {
  const { db, runs } = await deskStore();
  const attempt = {
    harvestId: BigInt(harvestId), policyVersion: DESK_VERSION, state: "running" as const,
    model: null, checks: [], draft: null, evidence: [], finishedAt: null,
    // The attempt fence must round-trip through JavaScript Date without losing precision.
    startedAt: sql`date_trunc('milliseconds', clock_timestamp())`,
  };
  const [claimed] = await db.insert(runs).values({ day, ...attempt }).onConflictDoUpdate({
    target: runs.day, set: attempt,
    setWhere: and(eq(runs.state, "running"), lt(runs.startedAt, deskLeaseCutoff)),
  }).returning({ startedAt: runs.startedAt });
  return claimed?.startedAt ?? null;
}

type DraftCompletion = { checks: DeskReview[]; model: string | null; evidence: DeskEvidence[] } & (
  { state: "written"; draft: DeskDraft } | { state: Exclude<DeskJobState, "running" | "written">; draft?: never }
);

export async function finishDeskDay(day: string, startedAt: Date, result: DraftCompletion): Promise<boolean> {
  const { db, runs } = await deskStore();
  const [finished] = await db.update(runs).set({ ...result, draft: result.draft ?? null, finishedAt: sql`statement_timestamp()` })
    .where(and(eq(runs.day, day), eq(runs.state, "running"), eq(runs.startedAt, startedAt)))
    .returning({ day: runs.day });
  return finished !== undefined;
}

export async function previousDeskIssues(day: string) {
  const { db, runs } = await deskStore();
  const [previous] = await db.select({ checks: runs.checks }).from(runs)
    .where(and(lt(runs.day, day), eq(runs.policyVersion, DESK_VERSION))).orderBy(desc(runs.day)).limit(1);
  const checks = z.array(DeskReviewSchema).max(2).safeParse(previous?.checks);
  return checks.success ? [...new Set(checks.data.flatMap((check) => check.issues))] : [];
}

export async function latestDeskReceipt(): Promise<DeskJobReceipt | null> {
  const { db, runs } = await deskStore();
  const [row] = await db.select({
    day: runs.day, harvestId: runs.harvestId, state: runs.state, expired: lt(runs.startedAt, deskLeaseCutoff), checks: runs.checks,
  }).from(runs).orderBy(desc(runs.day)).limit(1);
  if (!row) return null;
  const checks = z.array(DeskReviewSchema).max(2).safeParse(row.checks);
  const state = row.state === "running" && row.expired ? "failed" : row.state;
  return { day: row.day, harvestId: String(row.harvestId), state, checks: checks.success ? checks.data.length : 0 };
}

export async function getPrivateDeskDraft(user: { tier: string } | null) {
  if (user?.tier !== "reviewer") return null;
  const { db, runs } = await deskStore();
  const [row] = await db.select({ day: runs.day, draft: runs.draft, model: runs.model, checks: runs.checks }).from(runs)
    .where(eq(runs.state, "written")).orderBy(desc(runs.day)).limit(1);
  const draft = DeskDraftSchema.safeParse(row?.draft);
  const checks = z.array(DeskReviewSchema).max(2).safeParse(row?.checks);
  return row && draft.success && checks.success ? { day: row.day, model: row.model, checks: checks.data, draft: draft.data } : null;
}
