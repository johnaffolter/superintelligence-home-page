import { eq, inArray } from "drizzle-orm";
import { pgSchema, bigint, numeric, text } from "drizzle-orm/pg-core";
import { FEED_TIME_ZONE } from "./assess";
import { resolveSchemaName } from "./db";
import { buildDailyEdition, buildWeeklyDigest } from "./editorial";
import { parseFeedQuery } from "./schemas";
import { getWeeklyBrief, listStories, PAGE_SIZE } from "./stories";
import { normalizeTitle, storyKeysFor } from "./text";
import { getCombinedDrizzle } from "./usage-reservations";

export async function getResearchCandidates(now = new Date()) {
  const { stories, totalMatching } = await listStories(parseFeedQuery({ window: "7d", sort: "newest" }), undefined, now);
  return {
    stories,
    candidatePool: {
      eligible: totalMatching,
      considered: stories.length,
      recordedAssessments: stories.filter((story) => story.aiScore !== null).length,
      limit: PAGE_SIZE,
    },
  };
}

export async function getResearchIntake(now = new Date()) {
  const { stories, candidatePool } = await getResearchCandidates(now);
  return {
    origin: "neon-index" as const,
    candidatePool,
    daily: buildDailyEdition(stories, now, FEED_TIME_ZONE),
    weekly: buildWeeklyDigest(stories, now, FEED_TIME_ZONE),
  };
}

export async function getResearchBrief(now = new Date()) {
  const [brief, intake] = await Promise.all([getWeeklyBrief(14, now), getResearchIntake(now)]);
  return { ...brief, intake };
}

export type ResearchIntake = Awaited<ReturnType<typeof getResearchIntake>>;

export function describeResearchPool({ eligible, considered, recordedAssessments }: ResearchIntake["candidatePool"]) {
  return `Live database: considered ${considered} of ${eligible} eligible stories published in the past seven days, newest first. ${recordedAssessments} of the ${considered} have a recorded assessment.`;
}

type IndexReference = { id: string; title: string; hasAssessment: boolean };

export async function getWorkedExampleReference(example: { title: string; url: string }) {
  const lookup = await getResearchReferences([{ href: example.url, matchTitle: example.title }]);
  return { status: lookup.status, record: lookup.byHref.get(example.url) ?? null };
}

export async function getResearchReferences(references: readonly { href: string; matchTitle?: string }[]) {
  const inputs = references.map(({ href, matchTitle }) => ({ href, matchTitle, keys: storyKeysFor({ url: href, title: "" }) }));
  const keys = [...new Set(inputs.flatMap((input) => input.keys))];
  if (!keys.length) return { status: "live", byHref: new Map<string, IndexReference>() } as const;

  try {
    const db = await getCombinedDrizzle();
    const schema = pgSchema(resolveSchemaName());
    const storyKeys = schema.table("story_keys", {
      key: text().notNull(),
      storyId: bigint("story_id", { mode: "bigint" }).notNull(),
    });
    const stories = schema.table("stories", {
      id: bigint({ mode: "bigint" }).notNull(),
      title: text().notNull(),
      score: numeric("ai_score"),
    });
    const rows = await db.select({
      key: storyKeys.key, id: stories.id, title: stories.title, score: stories.score,
    }).from(storyKeys).innerJoin(stories, eq(stories.id, storyKeys.storyId)).where(inArray(storyKeys.key, keys));
    const byKey = new Map(rows.map((row) => [row.key, row]));
    const byHref = new Map<string, IndexReference>();
    for (const { href, keys: candidates, matchTitle } of inputs) {
      for (const key of candidates) {
        const row = byKey.get(key);
        if (!row || (matchTitle && normalizeTitle(matchTitle) !== normalizeTitle(row.title))) continue;
        byHref.set(href, { id: String(row.id), title: row.title, hasAssessment: row.score !== null });
        break;
      }
    }
    return { status: "live", byHref } as const;
  } catch (error) {
    console.error("Research Index reference lookup failed", error instanceof Error ? error.name : "UnknownError");
    return { status: "unavailable", byHref: new Map<string, IndexReference>() } as const;
  }
}
