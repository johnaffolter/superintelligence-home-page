import { BEST_SCORE_POLICY, BEST_SCORE_WEIGHTS, computeBestStoryScore, detectBenchmarks } from "./analysis";
import { dailyCap, FEED_TIME_ZONE, JUDGE_MIN_SCORE } from "./assess";
export { computeBestStoryScore };
import { ensureSchema, resolveSchemaName, S, sql, withPublicFeedRead, type QuerySql } from "./db";
import { buildHistoryTasks } from "./history";
import { getOrComputeJit, scopedJitKey } from "./jit";
import { expandSearchToTopicIds, normalizeTopicFilter, ROOT_TOPICS, TOPIC_LABEL_BY_ID } from "./ontology";
import { evaluatePaperRigor } from "./paper-rigor";
import { topicActivityWindow } from "./topic-activity";
import {
  AssessmentTrailStepSchema,
  BriefSpecSchema,
  FeedPageSchema,
  MAX_FEED_PAGE,
  PaperRigorSummarySchema,
  parseFeedQuery,
  ROOT_TOPIC_IDS,
  serializeAtomFeedQuery,
  serializeFeedQuery,
  type AssessmentTrailStep,
  type BenchmarkHit,
  type BriefSpec,
  type EntityHit,
  type FeedQuery,
  type PaperRigorSummary,
  type SourceKind,
  type WhyFactor,
} from "./schemas";

// Unified Read, Best-Story Ranking, Historical Era Filtering, Provenance, Brief & Audit Layer
// (REQ-002, REQ-004, REQ-005, REQ-014, REQ-017, REQ-C03..REQ-C08).

export const PAGE_SIZE = 30;

export type StorySourceView = {
  sourceId: string;
  name: string;
  kind: SourceKind;
  url: string;
  outlet: string | null;
  roleLabel: string;
  reviewLabel: string;
  independence: string;
  firstSeenAt: Date;
  lagMinutes: number;
};

export type StoryTopicView = {
  id: string;
  label: string;
  isRoot: boolean;
  matched: string[];
  via: string | null;
};

export type StoryView = {
  id: string;
  title: string;
  url: string;
  summary: string;
  authors: string;
  publishedAt: Date;
  firstSeenAt: Date;
  inScope: boolean;
  scopeReason: string;
  significanceScore: number;
  rigorScore: number;
  hypeScore: number;
  credibilityBand: "high" | "moderate" | "preliminary" | "hype-flagged";
  formalRung: "none" | "claimed" | "statement-checked" | "outside-checked";
  paperRigor: PaperRigorSummary;
  bestScore: number;
  updateType: string;
  evidenceLevel: string;
  why: WhyFactor[];
  orgs: EntityHit[];
  benchmarks: BenchmarkHit[];
  people: EntityHit[];
  codeUrls: string[];
  aiScore: number | null;
  aiReason: string | null;
  aiModel: string | null;
  aiTier: number | null;
  aiVerdict: string | null;
  aiConfidence: number | null;
  aiTrail: AssessmentTrailStep[];
  sources: StorySourceView[];
  topics: StoryTopicView[];
  rootTopics: StoryTopicView[];
  votes: number;
  voted: boolean;
  saved: boolean;
};

const ROOT_ORDER = new Map<string, number>(ROOT_TOPIC_IDS.map((id, i) => [id, i]));

type RawStoryRow = {
  id: string;
  title: string;
  url: string;
  summary: string;
  authors: string;
  published_at: Date | string;
  first_seen_at: Date | string;
  in_scope: boolean;
  scope_reason: string;
  significance_score: number;
  rigor_score: number;
  hype_score: number;
  credibility_band: string;
  formal_rung: string;
  paper_rigor: PaperRigorSummary | Record<string, unknown> | string;
  update_type: string;
  evidence_level: string;
  why_breakdown: WhyFactor[] | string;
  orgs: EntityHit[] | string;
  benchmarks: BenchmarkHit[] | string;
  people: EntityHit[] | string;
  code_urls: string[] | string;
  ai_score: string | number | null;
  ai_reason: string | null;
  ai_model: string | null;
  ai_tier: number | null;
  ai_verdict: string | null;
  ai_confidence: string | number | null;
  ai_trail: AssessmentTrailStep[] | string;
  sources: {
    sourceId: string;
    name: string;
    kind: SourceKind;
    url: string;
    outlet: string | null;
    roleLabel: string;
    reviewLabel: string;
    independence: string;
    firstSeenAt: string;
  }[] | string;
  topics: {
    id: string;
    isRoot: boolean;
    matched: string[];
    via: string | null;
  }[] | string;
  votes: string | number;
  voted: boolean;
  saved: boolean;
};

function parseJsonColumn<T>(val: T | string | null | undefined, fallback: T): T {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return val as T;
}

export function parsePublicAssessmentTrail(raw: unknown): AssessmentTrailStep[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((value: unknown) => {
    const result = AssessmentTrailStepSchema.safeParse(value);
    if (!result.success) return [];
    const step = result.data;
    if ((step.tier === 1 || step.tier === 2) && !step.status && step.confidence === 0 && step.verdict === "unsure") {
      return [{ ...step, note: "This legacy model step did not settle the assessment. No Gateway receipt was recorded." }];
    }
    return [step];
  });
}

function hydrateStory(r: RawStoryRow): StoryView {
  const rawSources = parseJsonColumn<
    {
      sourceId: string;
      name: string;
      kind: SourceKind;
      url: string;
      outlet: string | null;
      roleLabel: string;
      reviewLabel: string;
      independence: string;
      firstSeenAt: string;
    }[]
  >(r.sources, []);
  const sortedSources = [...rawSources].sort(
    (a, b) => new Date(a.firstSeenAt).getTime() - new Date(b.firstSeenAt).getTime(),
  );
  const earliestSeenMs = sortedSources.length > 0 ? new Date(sortedSources[0].firstSeenAt).getTime() : Date.now();

  const sources: StorySourceView[] = sortedSources.map((s) => {
    const seenMs = new Date(s.firstSeenAt).getTime();
    return {
      sourceId: s.sourceId,
      name: s.name,
      kind: s.kind,
      url: s.url,
      outlet: s.outlet,
      roleLabel: s.roleLabel,
      reviewLabel: s.reviewLabel,
      independence: s.independence,
      firstSeenAt: new Date(s.firstSeenAt),
      lagMinutes: Math.max(0, Math.round((seenMs - earliestSeenMs) / 60_000)),
    };
  });

  const rawTopics = parseJsonColumn<
    {
      id: string;
      isRoot: boolean;
      matched: string[];
      via: string | null;
    }[]
  >(r.topics, []);
  const topics: StoryTopicView[] = rawTopics
    .filter((t) => TOPIC_LABEL_BY_ID.has(t.id))
    .map((t) => ({
      id: t.id,
      label: TOPIC_LABEL_BY_ID.get(t.id)!,
      isRoot: Boolean(t.isRoot),
      matched: Array.isArray(t.matched) ? t.matched : [],
      via: t.via ?? null,
    }))
    .sort((a, b) => {
      if (a.isRoot !== b.isRoot) return a.isRoot ? -1 : 1;
      return (ROOT_ORDER.get(a.id) ?? 99) - (ROOT_ORDER.get(b.id) ?? 99);
    });

  const snapshot = PaperRigorSummarySchema.safeParse(parseJsonColumn(r.paper_rigor, {}));
  const paperRigor = snapshot.success ? snapshot.data : evaluatePaperRigor({
    title: r.title,
    summary: r.summary,
    url: r.url,
    sourceKinds: sources.slice(0, 1).map((s) => s.kind),
  });

  const storedWhy = parseJsonColumn<WhyFactor[]>(r.why_breakdown, []);
  const coverageBonus = storedWhy.filter((factor) => factor.factor === "Cross-source coverage").reduce((sum, factor) => sum + factor.points, 0);
  const significanceScore = Math.max(0, Number(r.significance_score ?? 0) - coverageBonus);
  const rigorScore = Number(r.rigor_score ?? paperRigor.rigorScore);
  const hypeScore = Number(r.hype_score ?? paperRigor.hypeScore);
  const aiScore = r.ai_score === null || r.ai_score === undefined ? null : Number(r.ai_score);

  return {
    id: String(r.id),
    title: r.title,
    url: r.url,
    summary: r.summary,
    authors: r.authors,
    publishedAt: new Date(r.published_at),
    firstSeenAt: new Date(r.first_seen_at),
    inScope: Boolean(r.in_scope),
    scopeReason: r.scope_reason,
    significanceScore,
    rigorScore,
    hypeScore,
    credibilityBand: paperRigor.credibilityBand,
    formalRung: paperRigor.formalProof.rungId,
    paperRigor,
    bestScore: computeBestStoryScore({
      aiScore,
      significanceScore,
      rigorScore,
      hypeScore,
      sourceCount: Math.max(1, sources.length),
    }),
    updateType: r.update_type || "Research update",
    evidenceLevel: r.evidence_level || "Public source",
    why: storedWhy.filter((factor) => factor.factor !== "Cross-source coverage" && factor.factor !== "Machine-checked proof"),
    orgs: parseJsonColumn<EntityHit[]>(r.orgs, []),
    benchmarks: detectBenchmarks(`${r.title}\n${r.summary}`),
    people: parseJsonColumn<EntityHit[]>(r.people, []),
    codeUrls: parseJsonColumn<string[]>(r.code_urls, []),
    aiScore,
    aiReason: r.ai_reason,
    aiModel: r.ai_model,
    aiTier: r.ai_tier === null || r.ai_tier === undefined ? null : Number(r.ai_tier),
    aiVerdict: r.ai_verdict,
    aiConfidence: r.ai_confidence === null || r.ai_confidence === undefined ? null : Number(r.ai_confidence),
    aiTrail: parsePublicAssessmentTrail(parseJsonColumn(r.ai_trail, [])),
    sources,
    topics,
    rootTopics: topics.filter((t) => t.isRoot),
    votes: Number(r.votes ?? 0),
    voted: Boolean(r.voted),
    saved: Boolean(r.saved),
  };
}

function selectStoryColumns(viewerUserId: string | null, sql: QuerySql = sharedSql) {
  const S = () => sql(resolveSchemaName());
  return sql`
    s.id, s.title, s.url, s.summary, s.authors, s.published_at, s.first_seen_at,
    s.in_scope, s.scope_reason, s.significance_score, s.rigor_score, s.hype_score,
    s.credibility_band, s.formal_rung, s.paper_rigor, s.update_type, s.evidence_level,
    s.why_breakdown, s.orgs, s.benchmarks, s.people, s.code_urls,
    s.ai_score, s.ai_reason, s.ai_model, s.ai_tier, s.ai_verdict, s.ai_confidence, s.ai_trail,
    COALESCE((
      SELECT json_agg(
        json_build_object(
          'sourceId', src.id,
          'name', src.name,
          'kind', src.kind,
          'url', ss.url,
          'outlet', ss.outlet,
          'roleLabel', src.role_label,
          'reviewLabel', src.review_label,
          'independence', src.independence,
          'firstSeenAt', ss.first_seen_at
        )
        ORDER BY ss.first_seen_at ASC, src.name ASC
      )
      FROM ${S()}.story_sources ss
      JOIN ${S()}.sources src ON src.id = ss.source_id
      WHERE ss.story_id = s.id
    ), '[]'::json) AS sources,
    COALESCE((
      SELECT json_agg(
        json_build_object(
          'id', st.topic_id,
          'isRoot', st.is_root,
          'matched', st.matched,
          'via', st.via
        )
      )
      FROM ${S()}.story_topics st
      WHERE st.story_id = s.id
    ), '[]'::json) AS topics,
    (SELECT count(*) FROM ${S()}.votes v WHERE v.story_id = s.id) AS votes,
    EXISTS (SELECT 1 FROM ${S()}.votes v WHERE v.story_id = s.id AND v.user_id = ${viewerUserId}) AS voted,
    EXISTS (SELECT 1 FROM ${S()}.saves sv WHERE sv.story_id = s.id AND sv.user_id = ${viewerUserId}) AS saved
  `;
}

export type TopicCount = {
  id: string;
  label: string;
  count: number;
};

const sharedSql = sql;

function allowedVerdict(sql: QuerySql, alias: "s" | "st") {
  return sql`(${sql(alias)}.ai_verdict IS NULL OR ${sql(alias)}.ai_verdict NOT IN ('irrelevant', 'reject'))`;
}

function indexEligible(sql: QuerySql, alias: "s" | "st" = "s") {
  return sql`${sql(alias)}.in_scope = true AND ${allowedVerdict(sql, alias)}`;
}

function dailyRankedStories(sql: QuerySql) {
  const schema = sql(resolveSchemaName());
  return sql`
    SELECT st.id, row_number() OVER (
      PARTITION BY (st.published_at AT TIME ZONE ${FEED_TIME_ZONE})::date
      ORDER BY st.ai_score DESC,
        GREATEST(0, st.significance_score - COALESCE((SELECT sum((f->>'points')::numeric) FROM jsonb_array_elements(st.why_breakdown) f WHERE f->>'factor' = 'Cross-source coverage'), 0)) DESC,
        st.rigor_score DESC, st.published_at DESC, st.id DESC
    ) AS rk
    FROM ${schema}.stories st
    WHERE ${indexEligible(sql, "st")} AND st.ai_score >= ${JUDGE_MIN_SCORE}
  `;
}

export const HIGH_SIGNAL_POLICY = { minimumAssessment: 8.2, minimumSignificance: 50, hypeExclusiveMaximum: 45 } as const;

export async function listStories(query: FeedQuery, userId?: string, now = new Date()) {
  return withPublicFeedRead((tx) => queryStories(query, userId ?? null, tx, now));
}

async function queryStories(query: FeedQuery, userId: string | null, sql: QuerySql, now: Date) {
  const S = () => sql(resolveSchemaName());
  const page = Math.max(1, Math.floor(query.page || 1));
  const offset = (page - 1) * PAGE_SIZE;

  const topicId = normalizeTopicFilter(query.topic);
  const searchTerm = query.q.trim();
  const expandedTopics = searchTerm ? expandSearchToTopicIds(searchTerm) : [];

  const curationClause =
    query.curation === "daily-top"
      ? sql`AND s.id IN (
          SELECT ranked.id FROM (${dailyRankedStories(sql)}) ranked
          WHERE ranked.rk <= ${dailyCap()}
        )`
      : query.curation === "high-signal"
        ? sql`AND s.ai_score >= ${HIGH_SIGNAL_POLICY.minimumAssessment}
              AND GREATEST(0, s.significance_score - COALESCE((SELECT sum((f->>'points')::numeric) FROM jsonb_array_elements(s.why_breakdown) f WHERE f->>'factor' = 'Cross-source coverage'), 0)) >= ${HIGH_SIGNAL_POLICY.minimumSignificance}
              AND s.hype_score < ${HIGH_SIGNAL_POLICY.hypeExclusiveMaximum}`
        : sql``;

  const topicClause = topicId
    ? sql`AND EXISTS (
        SELECT 1 FROM ${S()}.story_topics stf
        WHERE stf.story_id = s.id AND stf.topic_id = ${topicId}
      )`
    : sql``;

  const rollingDays = { "7d": 7, "30d": 30, "365d": 365 } as const;
  const windowClause =
    query.window === "7d" || query.window === "30d" || query.window === "365d"
      ? sql`AND s.published_at BETWEEN ${new Date(now.getTime() - rollingDays[query.window] * 86_400_000).toISOString()}::timestamptz AND ${now.toISOString()}::timestamptz`
      : sql``;
  const eraClause =
    query.window === "2026"
      ? sql`AND s.published_at >= '2026-01-01T00:00:00Z'::timestamptz`
      : query.window === "2024-2025"
        ? sql`AND s.published_at >= '2024-01-01T00:00:00Z'::timestamptz AND s.published_at < '2026-01-01T00:00:00Z'::timestamptz`
        : query.window === "2022-2023"
          ? sql`AND s.published_at >= '2022-01-01T00:00:00Z'::timestamptz AND s.published_at < '2024-01-01T00:00:00Z'::timestamptz`
          : query.window === "pre-2022"
            ? sql`AND s.published_at < '2022-01-01T00:00:00Z'::timestamptz`
            : sql``;

  const evidenceClause =
    query.evidence === "empirical"
      ? sql`AND s.rigor_score >= 35`
      : query.evidence === "safety-eval"
        ? sql`AND (
            EXISTS (
              SELECT 1 FROM ${S()}.story_sources ss
              JOIN ${S()}.sources src ON src.id = ss.source_id
              WHERE ss.story_id = s.id AND src.kind IN ('safety-group', 'research-org')
            )
            OR (
              s.rigor_score >= 25
              AND EXISTS (
                SELECT 1 FROM ${S()}.story_topics st
                WHERE st.story_id = s.id AND st.topic_id IN ('alignment', 'safety-risk', 'interpretability')
              )
            )
          )`
        : query.evidence === "multi-source"
          ? sql`AND (SELECT count(*) FROM ${S()}.story_sources ss WHERE ss.story_id = s.id) >= 2`
          : query.evidence === "formal"
            ? sql`AND s.formal_rung <> 'none'`
            : sql``;

  const likePattern = `%${searchTerm}%`;
  const searchClause = searchTerm
    ? expandedTopics.length > 0
      ? sql`AND (
          s.title ILIKE ${likePattern}
          OR s.summary ILIKE ${likePattern}
          OR s.authors ILIKE ${likePattern}
          OR EXISTS (
            SELECT 1 FROM ${S()}.story_topics sts
            WHERE sts.story_id = s.id AND (
              sts.topic_id IN ${sql(expandedTopics)}
              OR array_to_string(sts.matched, ' ') ILIKE ${likePattern}
            )
          )
        )`
      : sql`AND (
          s.title ILIKE ${likePattern}
          OR s.summary ILIKE ${likePattern}
          OR s.authors ILIKE ${likePattern}
          OR EXISTS (
            SELECT 1 FROM ${S()}.story_topics sts
            WHERE sts.story_id = s.id AND array_to_string(sts.matched, ' ') ILIKE ${likePattern}
          )
        )`
    : sql``;

  const adjustedSignificance = sql`GREATEST(0, s.significance_score - COALESCE((SELECT sum((f->>'points')::numeric) FROM jsonb_array_elements(s.why_breakdown) f WHERE f->>'factor' = 'Cross-source coverage'), 0))`;
  // Display normalization is monotonic; keep sorting by raw points so rounded display ties never reorder stories.
  const compositeBestExpr = sql`(
    CASE WHEN s.ai_score IS NULL THEN 0 ELSE GREATEST(0, LEAST(${BEST_SCORE_WEIGHTS.assessment}::numeric, ((s.ai_score - ${BEST_SCORE_POLICY.assessmentFloor}::numeric) / ${BEST_SCORE_POLICY.assessmentRange}::numeric) * ${BEST_SCORE_WEIGHTS.assessment}::numeric)) END
    + ((${adjustedSignificance} / 100.0) * ${BEST_SCORE_WEIGHTS.significance}::numeric)
    + ((s.rigor_score / 100.0) * ${BEST_SCORE_WEIGHTS.rigor}::numeric)
    - CASE WHEN s.hype_score >= ${BEST_SCORE_POLICY.hypeThreshold} THEN ((s.hype_score - ${BEST_SCORE_POLICY.hypeFloor})::numeric / ${BEST_SCORE_POLICY.hypeRange}::numeric) * ${BEST_SCORE_WEIGHTS.hype}::numeric ELSE 0 END
  )`;
  const orderBy =
    query.sort === "best"
      ? sql`${compositeBestExpr} DESC, ${adjustedSignificance} DESC, s.published_at DESC, s.id DESC`
      : query.sort === "significance"
        ? sql`${adjustedSignificance} DESC, s.rigor_score DESC, s.published_at DESC, s.id DESC`
        : query.sort === "rigor"
          ? sql`s.rigor_score DESC, ${adjustedSignificance} DESC, s.published_at DESC, s.id DESC`
          : query.sort === "sources"
            ? sql`(SELECT count(*) FROM ${S()}.story_sources sc WHERE sc.story_id = s.id) DESC, s.significance_score DESC, s.published_at DESC`
            : query.sort === "votes"
              ? sql`(SELECT count(*) FROM ${S()}.votes vc WHERE vc.story_id = s.id) DESC, s.significance_score DESC, s.published_at DESC`
              : sql`s.published_at DESC, s.id DESC`;

  const [rows, countRows, corpusMeta] = await Promise.all([
    sql<RawStoryRow[]>`
      SELECT ${selectStoryColumns(userId, sql)}
      FROM ${S()}.stories s
      WHERE ${indexEligible(sql)}
        ${curationClause}
        ${topicClause}
        ${windowClause}
        ${eraClause}
        ${evidenceClause}
        ${searchClause}
      ORDER BY ${orderBy}
      LIMIT ${PAGE_SIZE + 1} OFFSET ${offset}
    `,
    sql<{ n: string }[]>`
      SELECT count(*)::text AS n
      FROM ${S()}.stories s
      WHERE ${indexEligible(sql)}
        ${curationClause}
        ${topicClause}
        ${windowClause}
        ${eraClause}
        ${evidenceClause}
        ${searchClause}
    `,
    getOrComputeJit(scopedJitKey(userId ? "corpus-telemetry" : "public-corpus-telemetry"), 15_000, async () => {
      const activityWindow = topicActivityWindow(now);
      const [topicCountRows, sourceStatsRows] = await Promise.all([
        sql<{ topic_id: string; n: string; recent: string; previous: string }[]>`
          SELECT st.topic_id, count(DISTINCT s.id)::text AS n,
            count(DISTINCT s.id) FILTER (WHERE s.published_at BETWEEN ${activityWindow.recentFrom}::timestamptz AND ${activityWindow.through}::timestamptz)::text AS recent,
            count(DISTINCT s.id) FILTER (WHERE s.published_at >= ${activityWindow.previousFrom}::timestamptz AND s.published_at < ${activityWindow.recentFrom}::timestamptz)::text AS previous
          FROM ${S()}.story_topics st
          JOIN ${S()}.stories s ON s.id = st.story_id
          WHERE ${indexEligible(sql)} AND st.is_root = true
          GROUP BY st.topic_id
        `,
        sql<{ sources: string; kinds: string }[]>`
          SELECT
            count(DISTINCT src.id)::text AS sources,
            count(DISTINCT src.kind)::text AS kinds
          FROM ${S()}.story_sources ss
          JOIN ${S()}.sources src ON src.id = ss.source_id
          JOIN ${S()}.stories s ON s.id = ss.story_id
          WHERE ${indexEligible(sql)}
        `,
      ]);
      const countMap = new Map(topicCountRows.map((row) => [row.topic_id, row]));
      return {
        topicCounts: ROOT_TOPICS.map(({ id, label }) => ({ id, label, count: Number(countMap.get(id)?.n ?? 0) })),
        topicActivity: ROOT_TOPICS.map(({ id, label }) => ({
          id, label, recent: Number(countMap.get(id)?.recent ?? 0), previous: Number(countMap.get(id)?.previous ?? 0),
        })),
        topicActivityWindow: activityWindow,
        activeSourceCount: Number(sourceStatsRows[0]?.sources ?? 0),
        activeKindCount: Number(sourceStatsRows[0]?.kinds ?? 0),
      };
    }),
  ]);

  return {
    stories: rows.slice(0, PAGE_SIZE).map(hydrateStory),
    hasMore: page < MAX_FEED_PAGE && rows.length > PAGE_SIZE,
    totalMatching: Number(countRows[0]?.n ?? 0),
    topicCounts: corpusMeta.topicCounts,
    topicActivity: corpusMeta.topicActivity,
    topicActivityWindow: corpusMeta.topicActivityWindow,
    activeSourceCount: corpusMeta.activeSourceCount,
    activeKindCount: corpusMeta.activeKindCount,
  };
}

export type StoryDetailView = StoryView & { machineAssessedAt: Date | null };

export async function getStoryById(storyId: string, userId?: string): Promise<StoryDetailView | null> {
  if (!/^\d{1,18}$/.test(storyId)) return null;
  await ensureSchema();
  const [row] = await sql<(RawStoryRow & { judged_at: Date | string | null })[]>`
    SELECT ${selectStoryColumns(userId ?? "0")}, s.judged_at
    FROM ${S()}.stories s
    WHERE s.id = ${storyId}
    LIMIT 1
  `;
  return row ? { ...hydrateStory(row), machineAssessedAt: row.judged_at ? new Date(row.judged_at) : null } : null;
}

export async function listSavedStories(userId: string, page?: number): Promise<StoryView[]> {
  await ensureSchema();
  const rows = await sql<RawStoryRow[]>`
    SELECT ${selectStoryColumns(userId)}
    FROM ${S()}.saves mine
    JOIN ${S()}.stories s ON s.id = mine.story_id
    WHERE mine.user_id = ${userId}
    ORDER BY mine.created_at DESC, mine.story_id DESC
    ${page === undefined ? sql`` : sql`LIMIT ${PAGE_SIZE + 1} OFFSET ${(FeedPageSchema.parse(page) - 1) * PAGE_SIZE}`}
  `;
  return rows.map(hydrateStory);
}

// Weekly Intelligence Brief synthesis (REQ-C06), validated against BriefSpecSchema.
export const BRIEF_BENCHMARK_LIMIT = 120;

export async function getWeeklyBrief(windowDays = 14, now = new Date()): Promise<BriefSpec> {
  await ensureSchema();
  const through = now.toISOString();
  const from = new Date(now.getTime() - windowDays * 86_400_000).toISOString();
  const priorFrom = new Date(now.getTime() - windowDays * 2 * 86_400_000).toISOString();

  const [totalsRow, velocityRows, landmarkRows, singleSourceRows, allRecent] = await Promise.all([
    sql<
      {
        this_week: string;
        prev_week: string;
        active_sources: string;
        multi_source: string;
        avg_sig: string | null;
      }[]
    >`
      SELECT
        count(*) FILTER (WHERE published_at BETWEEN ${from}::timestamptz AND ${through}::timestamptz)::text AS this_week,
        count(*) FILTER (
          WHERE published_at < ${from}::timestamptz
            AND published_at >= ${priorFrom}::timestamptz
        )::text AS prev_week,
        (
          SELECT count(DISTINCT ss.source_id)::text
          FROM ${S()}.story_sources ss
          JOIN ${S()}.stories st ON st.id = ss.story_id
          WHERE ${indexEligible(sql, "st")}
        ) AS active_sources,
        count(*) FILTER (
          WHERE (SELECT count(*) FROM ${S()}.story_sources ss WHERE ss.story_id = s.id) >= 2
        )::text AS multi_source,
        round(avg(GREATEST(0, s.significance_score - COALESCE((SELECT sum((f->>'points')::numeric) FROM jsonb_array_elements(s.why_breakdown) f WHERE f->>'factor' = 'Cross-source coverage'), 0))))::text AS avg_sig
      FROM ${S()}.stories s
      WHERE ${indexEligible(sql)}
    `,
    sql<{ topic_id: string; this_week: string; prev_week: string }[]>`
      SELECT
        st.topic_id,
        count(DISTINCT s.id) FILTER (WHERE s.published_at BETWEEN ${from}::timestamptz AND ${through}::timestamptz)::text AS this_week,
        count(DISTINCT s.id) FILTER (
          WHERE s.published_at < ${from}::timestamptz
            AND s.published_at >= ${priorFrom}::timestamptz
        )::text AS prev_week
      FROM ${S()}.story_topics st
      JOIN ${S()}.stories s ON s.id = st.story_id
      WHERE ${indexEligible(sql)} AND st.is_root = true
      GROUP BY st.topic_id
    `,
    sql<RawStoryRow[]>`
      SELECT ${selectStoryColumns("0")}
      FROM ${S()}.stories s
      WHERE ${indexEligible(sql)}
      ORDER BY GREATEST(0, s.significance_score - COALESCE((SELECT sum((f->>'points')::numeric) FROM jsonb_array_elements(s.why_breakdown) f WHERE f->>'factor' = 'Cross-source coverage'), 0)) DESC,
        s.rigor_score DESC, s.published_at DESC, s.id DESC
      LIMIT 8
    `,
    sql<RawStoryRow[]>`
      SELECT ${selectStoryColumns("0")}
      FROM ${S()}.stories s
      WHERE ${indexEligible(sql)}
        AND (SELECT count(*) FROM ${S()}.story_sources ss WHERE ss.story_id = s.id) = 1
      ORDER BY GREATEST(0, s.significance_score - COALESCE((SELECT sum((f->>'points')::numeric) FROM jsonb_array_elements(s.why_breakdown) f WHERE f->>'factor' = 'Cross-source coverage'), 0)) DESC,
        s.rigor_score DESC, s.published_at DESC, s.id DESC
      LIMIT 6
    `,
    sql<{ title: string; summary: string }[]>`
      SELECT s.title, s.summary FROM ${S()}.stories s WHERE ${indexEligible(sql)}
      ORDER BY s.published_at DESC, s.id DESC LIMIT ${BRIEF_BENCHMARK_LIMIT}
    `,
  ]);

  const velMap = new Map(
    velocityRows.map((r) => [r.topic_id, { tw: Number(r.this_week), pw: Number(r.prev_week) }]),
  );

  const topicVelocity = ROOT_TOPICS.map((rt) => {
    const v = velMap.get(rt.id) ?? { tw: 0, pw: 0 };
    return {
      id: rt.id,
      label: rt.label,
      thisWeek: v.tw,
      prevWeek: v.pw,
      delta: v.tw - v.pw,
    };
  });

  const hydratedLandmarks = landmarkRows.map(hydrateStory);
  const hydratedSingles = singleSourceRows.map(hydrateStory);

  const benchTally = new Map<string, { id: string; label: string; mentions: number; bestRawScore: string | null }>();
  for (const row of allRecent) {
    const list = detectBenchmarks(`${row.title}\n${row.summary}`);
    for (const b of list) {
      const prev = benchTally.get(b.id) ?? { id: b.id, label: b.label, mentions: 0, bestRawScore: null };
      prev.mentions += 1;
      if (!prev.bestRawScore && b.score?.raw) prev.bestRawScore = b.score.raw;
      benchTally.set(b.id, prev);
    }
  }

  const t = totalsRow[0];
  const spec: BriefSpec = {
    schemaVersion: "si-brief-v1",
    generatedAt: now.toISOString(),
    windowDays,
    benchmarkSample: { examined: allRecent.length, limit: BRIEF_BENCHMARK_LIMIT },
    totals: {
      storiesThisWeek: Number(t?.this_week ?? 0),
      storiesPrevWeek: Number(t?.prev_week ?? 0),
      activeSources: Number(t?.active_sources ?? 0),
      multiSourceCount: Number(t?.multi_source ?? 0),
      avgSignificance: Number(t?.avg_sig ?? 0),
    },
    topicVelocity,
    landmarks: hydratedLandmarks.map((s) => ({
      id: s.id,
      title: s.title,
      url: s.url,
      significanceScore: s.significanceScore,
      aiScore: s.aiScore,
      sourceCount: s.sources.length,
      topics: s.rootTopics.map((rt) => rt.label),
      publishedAt: s.publishedAt.toISOString(),
    })),
    singleSourceFinds: hydratedSingles.map((s) => ({
      id: s.id,
      title: s.title,
      url: s.url,
      sourceName: s.sources[0]?.name ?? "Public feed",
      significanceScore: s.significanceScore,
      publishedAt: s.publishedAt.toISOString(),
    })),
    benchmarkMentions: [...benchTally.values()].sort((a, b) => b.mentions - a.mentions).slice(0, 8),
  };

  return BriefSpecSchema.parse(spec);
}

// Sources Health & Provenance Directory (REQ-C07)
export type SourceHealthRow = {
  id: string;
  name: string;
  kind: SourceKind;
  feedUrl: string;
  homeUrl: string;
  roleLabel: string;
  reviewLabel: string;
  independence: string;
  provenanceNote: string;
  lastOkAt: Date | null;
  lastError: string | null;
  storyCount: number;
};

export async function getSourcesDirectory(): Promise<SourceHealthRow[]> {
  await ensureSchema();
  const rows = await sql<
    {
      id: string;
      name: string;
      kind: SourceKind;
      feed_url: string;
      home_url: string;
      role_label: string;
      review_label: string;
      independence: string;
      provenance_note: string;
      last_ok_at: Date | null;
      last_error: string | null;
      story_count: string;
    }[]
  >`
    SELECT
      src.id, src.name, src.kind, src.feed_url, src.home_url,
      src.role_label, src.review_label, src.independence, src.provenance_note,
      src.last_ok_at, src.last_error,
      count(DISTINCT ss.story_id)::text AS story_count
    FROM ${S()}.sources src
    LEFT JOIN ${S()}.story_sources ss ON ss.source_id = src.id
    GROUP BY src.id
    ORDER BY src.kind ASC, src.name ASC
  `;

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    kind: r.kind,
    feedUrl: r.feed_url,
    homeUrl: r.home_url,
    roleLabel: r.role_label,
    reviewLabel: r.review_label,
    independence: r.independence,
    provenanceNote: r.provenance_note,
    lastOkAt: r.last_ok_at ? new Date(r.last_ok_at) : null,
    lastError: r.last_error,
    storyCount: Number(r.story_count ?? 0),
  }));
}

// Public Audit Ledger /review (REQ-C05)
export const AUDIT_STATUS_LABEL = {
  shown: "Selected for Daily top",
  "daily-capped": "Qualified, outside the daily limit",
  "below-threshold": "Eligible in the index, below Daily top threshold",
  "out-of-scope": "Excluded by topic scope",
  "excluded-verdict": "Excluded by recorded verdict",
  unjudged: "Eligible in the index, no recorded assessment",
} as const;

export type AuditStatus = keyof typeof AUDIT_STATUS_LABEL;
export const AUDIT_PAGE_LIMIT = 120;

type LedgerRecord = {
  id: string;
  title: string;
  url: string;
  published_at: string;
  ai_score: number | null;
  ai_reason: string | null;
  scope_reason: string;
  status: AuditStatus;
  sources: string[];
};

type LedgerTotals = {
  total: number;
  assessed: number;
  modelAssessed: number;
  eligible: number;
  shown: number;
  dailyCapped: number;
  belowThreshold: number;
  excluded: number;
  band9: number;
  band8: number;
  band6: number;
  bandLow: number;
  matching: number;
  entries: LedgerRecord[];
};

export async function getReviewLedger(filters: { q?: string; source?: string; status?: string }) {
  await ensureSchema();
  const q = (filters.q ?? "").trim().slice(0, 100);
  const source = (filters.source ?? "").trim().slice(0, 100);
  const status = filters.status && Object.hasOwn(AUDIT_STATUS_LABEL, filters.status) ? filters.status : "";
  const cap = dailyCap();
  const [ledgerRows, historyRows, sourceOptions] = await Promise.all([
    sql<LedgerTotals[]>`
      WITH ranked AS (${dailyRankedStories(sql)}),
      classified AS (
        SELECT s.id, s.title, s.url, s.published_at, s.significance_score,
          s.ai_score, s.ai_reason, s.scope_reason, s.ai_tier,
          ${indexEligible(sql)} AS eligible,
          CASE
            WHEN NOT s.in_scope THEN 'out-of-scope'
            WHEN NOT (${allowedVerdict(sql, "s")}) THEN 'excluded-verdict'
            WHEN s.ai_score IS NULL THEN 'unjudged'
            WHEN s.ai_score < ${JUDGE_MIN_SCORE} THEN 'below-threshold'
            WHEN ranked.rk <= ${cap} THEN 'shown'
            ELSE 'daily-capped'
          END AS status
        FROM ${S()}.stories s LEFT JOIN ranked ON ranked.id = s.id
      ),
      matching AS (
        SELECT c.* FROM classified c
        WHERE (${q} = '' OR strpos(lower(c.title), lower(${q})) > 0)
          AND (${status} = '' OR c.status = ${status})
          AND (${source} = '' OR EXISTS (
            SELECT 1 FROM ${S()}.story_sources ss WHERE ss.story_id = c.id AND ss.source_id = ${source}
          ))
      ),
      displayed AS (
        SELECT m.id, m.title, m.url, m.published_at, m.significance_score,
          m.ai_score, m.ai_reason, m.scope_reason, m.status,
          ARRAY(SELECT src.name FROM ${S()}.story_sources ss JOIN ${S()}.sources src ON src.id = ss.source_id
            WHERE ss.story_id = m.id ORDER BY src.name) AS sources
        FROM matching m ORDER BY m.significance_score DESC, m.published_at DESC, m.id DESC
        LIMIT ${AUDIT_PAGE_LIMIT}
      )
      SELECT count(*)::int AS total,
        count(ai_score)::int AS assessed,
        count(*) FILTER (WHERE ai_score IS NOT NULL AND ai_tier IN (1, 2))::int AS "modelAssessed",
        count(*) FILTER (WHERE eligible)::int AS eligible,
        count(*) FILTER (WHERE status = 'shown')::int AS shown,
        count(*) FILTER (WHERE status = 'daily-capped')::int AS "dailyCapped",
        count(*) FILTER (WHERE status = 'below-threshold')::int AS "belowThreshold",
        count(*) FILTER (WHERE NOT eligible)::int AS excluded,
        count(*) FILTER (WHERE ai_score >= 9)::int AS "band9",
        count(*) FILTER (WHERE ai_score >= 8 AND ai_score < 9)::int AS "band8",
        count(*) FILTER (WHERE ai_score >= 6 AND ai_score < 8)::int AS "band6",
        count(*) FILTER (WHERE ai_score < 6)::int AS "bandLow",
        (SELECT count(*)::int FROM matching) AS matching,
        (SELECT coalesce(json_agg(to_jsonb(d) || jsonb_build_object('id', d.id::text)
          ORDER BY d.significance_score DESC, d.published_at DESC, d.id DESC), '[]'::json) FROM displayed d) AS entries
      FROM classified
    `,
    sql<{ done: boolean; last_error: string | null }[]>`SELECT done, last_error FROM ${S()}.history_progress`,
    sql<{ id: string; name: string }[]>`SELECT id, name FROM ${S()}.sources ORDER BY name ASC`,
  ]);
  const { entries, matching, band9, band8, band6, bandLow, ...counts } = ledgerRows[0];

  return {
    counts,
    matching,
    rule: { cap, minimumScore: JUDGE_MIN_SCORE, timeZone: FEED_TIME_ZONE },
    bands: [
      { label: "9.0 and higher", count: band9 },
      { label: "8.0 to under 9.0", count: band8 },
      { label: "6.0 to under 8.0", count: band6 },
      { label: "Below 6.0", count: bandLow },
    ],
    history: {
      totalTasks: buildHistoryTasks().length + 1, // +1 for canon:2015-2025
      doneTasks: historyRows.filter((h) => h.done).length,
      failingTasks: historyRows.filter((h) => Boolean(h.last_error)).length,
    },
    sources: sourceOptions,
    stories: entries.map((record) => ({
      id: record.id,
      title: record.title,
      url: record.url,
      publishedAt: new Date(record.published_at),
      aiScore: record.ai_score,
      aiReason: record.ai_reason,
      scopeReason: record.scope_reason,
      status: record.status,
      sources: record.sources,
    })),
  };
}

function escapeXml(s: string): string {
  return s
    .replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export async function buildAtomFeedXml(baseUrl: string, input: FeedQuery | string = ""): Promise<string> {
  const parsed = typeof input === "string" ? parseFeedQuery({ topic: input }) : input;
  const query = { ...parsed, topic: normalizeTopicFilter(parsed.topic), preset: "", page: 1 };
  const { stories } = await listStories(query);

  const topicLabel = query.topic ? TOPIC_LABEL_BY_ID.get(query.topic) : null;
  const feedTitle = query.q
    ? `Superintelligence Homepage — ${topicLabel ?? "Research"}: ${query.q}`
    : `Superintelligence Homepage — ${topicLabel ?? "Research"}`;
  const updated = stories.length
    ? new Date(Math.max(...stories.map((story) => story.publishedAt.getTime()))).toISOString()
    : new Date(0).toISOString();
  const selfHref = `${baseUrl}${serializeAtomFeedQuery(query)}`;
  const alternateHref = `${baseUrl}${serializeFeedQuery(query)}`;

  const entries = stories
    .map((s) => {
      const cats = s.rootTopics
        .map((t) => `<category term="${escapeXml(t.id)}" label="${escapeXml(t.label)}" />`)
        .join("");
      const summaryLine = `[Significance ${s.significanceScore}/100 · Rigor ${s.rigorScore}/100 · ${s.sources.map((src) => src.name).join(", ")}] ${s.summary}`;
      return [
        "  <entry>",
        `    <id>urn:si-homepage:story:${escapeXml(s.id)}</id>`,
        `    <title>${escapeXml(s.title)}</title>`,
        ...(s.authors.trim() ? [`    <author><name>${escapeXml(s.authors.trim())}</name></author>`] : []),
        `    <link href="${escapeXml(s.url)}" rel="alternate" />`,
        `    <updated>${s.publishedAt.toISOString()}</updated>`,
        `    <summary>${escapeXml(summaryLine.trim())}</summary>`,
        `    ${cats}`,
        "  </entry>",
      ].join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    '  <author><name>Superintelligence Research Index</name></author>',
    `  <id>${escapeXml(selfHref)}</id>`,
    `  <title>${escapeXml(feedTitle)}</title>`,
    `  <updated>${updated}</updated>`,
    `  <link href="${escapeXml(selfHref)}" rel="self" type="application/atom+xml" />`,
    `  <link href="${escapeXml(alternateHref)}" rel="alternate" type="text/html" />`,
    entries,
    "</feed>",
  ].join("\n");
}

export async function buildSourcesOpmlXml(): Promise<string> {
  const sources = await getSourcesDirectory();
  const outlines = sources
    .map(
      (s) =>
        `      <outline type="rss" text="${escapeXml(s.name)}" title="${escapeXml(s.name)}" category="${escapeXml(s.kind)}" xmlUrl="${escapeXml(s.feedUrl)}" htmlUrl="${escapeXml(s.homeUrl)}" />`,
    )
    .join("\n");

  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<opml version="2.0">',
    "  <head>",
    "    <title>Superintelligence Homepage Sources</title>",
    "  </head>",
    "  <body>",
    '    <outline text="Superintelligence Sources" title="Superintelligence Sources">',
    outlines,
    "    </outline>",
    "  </body>",
    "</opml>",
  ].join("\n");
}
