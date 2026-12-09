import { analyzeStory } from "./analysis";
import { assessStory } from "./assess";
import { assessmentDisposition, type AssessmentReceipt, type HarvestCheckpoint, type SourceReceipt } from "./automation-receipt";
import { assessmentInputFingerprint } from "./assessment-evidence";
import { readSpendSettings } from "./limits";
import { ensureSchema, S, sql } from "./db";
import { fetchFeed, type ParsedFeedItem } from "./feeds";
import { invalidateJitSchema } from "./jit";
import { tagText } from "./ontology";
import type { SourceKind } from "./schemas";
import { ADDITIONAL_PUBLISHER_FEEDS, DEFAULT_SOURCES, type SourceCatalogEntry } from "./sources-data";
import { extractCodeUrls, htmlToText, isTwitterUrl, storyKeysFor, truncate } from "./text";

// Transactional Multi-Source Ingest, Cross-Source Deduplication & Assessment Pipeline
// (REQ-001..REQ-008, REQ-021, REQ-C01..REQ-C04).

export type IngestOutcome = "created" | "grouped" | "skipped";

export async function seedDefaultSources(customSources?: SourceCatalogEntry[]): Promise<void> {
  await ensureSchema();
  const list = customSources ?? DEFAULT_SOURCES;
  for (const s of list) {
    if (isTwitterUrl(s.feedUrl) || isTwitterUrl(s.homeUrl)) continue;
    await sql`
      INSERT INTO ${S()}.sources (
        id, name, kind, feed_url, home_url, role_label, review_label, independence, provenance_note
      )
      VALUES (
        ${s.id}, ${s.name}, ${s.kind}, ${s.feedUrl}, ${s.homeUrl},
        ${s.roleLabel}, ${s.reviewLabel}, ${s.independence}, ${s.provenanceNote}
      )
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        kind = EXCLUDED.kind,
        feed_url = EXCLUDED.feed_url,
        home_url = EXCLUDED.home_url,
        role_label = EXCLUDED.role_label,
        review_label = EXCLUDED.review_label,
        independence = EXCLUDED.independence,
        provenance_note = EXCLUDED.provenance_note
    `;
  }
  invalidateJitSchema();
}

export async function ingestFeedItem(
  item: ParsedFeedItem,
  sourceId: string,
  seenAt: Date = new Date(),
): Promise<{ outcome: IngestOutcome; storyId?: string }> {
  const link = (item.link || "").trim();

  // REQ-006 / AT-05: Never Twitter/X/Nitter
  if (!link || isTwitterUrl(link) || (item.outletUrl && isTwitterUrl(item.outletUrl))) {
    return { outcome: "skipped" };
  }
  if (!/^https?:\/\//i.test(link)) {
    return { outcome: "skipped" };
  }

  // REQ-021 / AT-15 & REQ-007: Plain text only; summary <= 300 chars
  const title = htmlToText(item.title);
  if (!title || title.length < 4) return { outcome: "skipped" };

  const summary = truncate(htmlToText(item.summary), 300);
  const authors = truncate(htmlToText(item.authors), 200);
  const codeUrls = extractCodeUrls(`${item.summary ?? ""} ${link}`);

  // REQ-003 & REQ-005: Match superintelligence ontology & disambiguated scope gate
  const tagged = tagText(title, summary);
  if (tagged.rootTopics.length === 0) {
    return { outcome: "skipped" };
  }

  const publishedAt = item.published ?? seenAt;
  const keys = storyKeysFor({ url: link, title, summary });
  if (keys.length === 0) return { outcome: "skipped" };

  const txResult = await sql.begin(async (tx) => {
    const schema = S();
    // A unique key alone can leave a duplicate story behind when two workers create it concurrently.
    const lockKeys = keys.map((key) => `${process.env.DB_SCHEMA || "si_combined"}:story:${key}`);
    await tx`
      SELECT pg_advisory_xact_lock(hashtextextended(lock_key, 0))
      FROM unnest(${lockKeys}::text[]) AS locks(lock_key)
      ORDER BY lock_key COLLATE "C"
    `;

    // REQ-004 / AT-03: Priority lookup arxiv:<id> > doi:<id> > url:<norm> > title:<norm>
    const existing = await tx<{ story_id: string }[]>`
      SELECT story_id
      FROM ${schema}.story_keys
      WHERE key IN ${tx(keys)}
      ORDER BY CASE
        WHEN key LIKE 'arxiv:%' THEN 0
        WHEN key LIKE 'doi:%' THEN 1
        WHEN key LIKE 'url:%' THEN 2
        ELSE 3
      END
      LIMIT 1
    `;

    let storyId: string;
    let outcome: IngestOutcome;

    if (existing.length > 0) {
      storyId = String(existing[0].story_id);
      outcome = "grouped";
      await tx`
        UPDATE ${schema}.stories
        SET
          published_at = LEAST(published_at, ${publishedAt}),
          summary = CASE WHEN char_length(summary) < ${summary.length} THEN ${summary} ELSE summary END,
          authors = CASE WHEN authors = '' AND ${authors} <> '' THEN ${authors} ELSE authors END,
          in_scope = (in_scope OR ${tagged.inScope})
        WHERE id = ${storyId}
      `;
    } else {
      const [inserted] = await tx<{ id: string }[]>`
        INSERT INTO ${schema}.stories (
          title, url, summary, authors, published_at, first_seen_at,
          in_scope, scope_reason, orgs, code_urls
        )
        VALUES (
          ${title}, ${link}, ${summary}, ${authors}, ${publishedAt}, ${seenAt},
          ${tagged.inScope}, ${tagged.scopeReason},
          ${tx.json(tagged.orgs)}, ${tx.json(codeUrls)}
        )
        RETURNING id
      `;
      storyId = String(inserted.id);
      outcome = "created";
    }

    await tx`
      INSERT INTO ${schema}.story_sources (story_id, source_id, url, outlet, first_seen_at)
      VALUES (${storyId}, ${sourceId}, ${link}, ${item.outlet ?? null}, ${seenAt})
      ON CONFLICT (story_id, source_id) DO UPDATE SET
        first_seen_at = LEAST(${schema}.story_sources.first_seen_at, EXCLUDED.first_seen_at),
        outlet = COALESCE(${schema}.story_sources.outlet, EXCLUDED.outlet)
    `;

    for (const t of tagged.topics) {
      await tx`
        INSERT INTO ${schema}.story_topics (story_id, topic_id, is_root, matched, via)
        VALUES (${storyId}, ${t.id}, ${t.isRoot}, ${t.matched}, ${t.via})
        ON CONFLICT (story_id, topic_id) DO UPDATE SET
          matched = ARRAY(SELECT DISTINCT unnest(${schema}.story_topics.matched || EXCLUDED.matched)),
          via = COALESCE(${schema}.story_topics.via, EXCLUDED.via)
      `;
    }

    for (const key of keys) {
      await tx`
        INSERT INTO ${schema}.story_keys (key, story_id)
        VALUES (${key}, ${storyId})
        ON CONFLICT (key) DO NOTHING
      `;
    }

    // Recompute deterministic 0–100 significance, 8-marker rigor, hype & formal verification with updated coverage
    const [storyRow] = await tx<{ title: string; summary: string; authors: string; url: string }[]>`
      SELECT title, summary, authors, url FROM ${schema}.stories WHERE id = ${storyId}
    `;
    const covRows = await tx<{ kind: SourceKind }[]>`
      SELECT src.kind
      FROM ${schema}.story_sources ss
      JOIN ${schema}.sources src ON src.id = ss.source_id
      WHERE ss.story_id = ${storyId}
      ORDER BY ss.first_seen_at, src.id
    `;

    const currentTag = tagText(storyRow.title, storyRow.summary);
    const analysis = analyzeStory({
      title: storyRow.title,
      summary: storyRow.summary,
      authors: storyRow.authors,
      url: storyRow.url,
      topics: currentTag.topics,
      sourceKinds: covRows.slice(0, 1).map((c) => c.kind),
    });

    await tx`
      UPDATE ${schema}.stories
      SET
        in_scope = ${currentTag.inScope},
        scope_reason = ${currentTag.scopeReason},
        significance_score = ${analysis.significanceScore},
        rigor_score = ${analysis.rigorScore},
        hype_score = ${analysis.hypeScore},
        credibility_band = ${analysis.paperRigor.credibilityBand},
        formal_rung = ${analysis.paperRigor.formalProof.rungId},
        paper_rigor = ${tx.json(analysis.paperRigor)},
        update_type = ${analysis.updateType.label},
        evidence_level = ${analysis.evidenceLevel.label},
        why_breakdown = ${tx.json(analysis.why)},
        orgs = ${tx.json(currentTag.orgs)},
        benchmarks = ${tx.json(analysis.benchmarks)},
        people = ${tx.json(analysis.people)}
      WHERE id = ${storyId}
    `;

    return { outcome, storyId };
  });

  invalidateJitSchema();
  return txResult;
}

// Prioritizes in-scope high-significance & high-rigor stories BEFORE mere recency so foundational pre-2023
// papers are never starved behind low-signal daily chatter during historical archive backfill.
export async function judgePendingStories(
  limit = 60,
  scheduledRunId?: string,
): Promise<AssessmentReceipt & { queued: number }> {
  await ensureSchema();
  const rows = await sql<
    {
      id: string;
      title: string;
      summary: string;
      url: string;
      significance_score: number;
      sources: string[];
      source_kinds: SourceKind[];
    }[]
  >`
    SELECT
      s.id,
      s.title,
      s.summary,
      s.url,
      s.significance_score,
      COALESCE(
        ARRAY(
          SELECT src.name
          FROM ${S()}.story_sources ss
          JOIN ${S()}.sources src ON src.id = ss.source_id
          WHERE ss.story_id = s.id
          ORDER BY ss.first_seen_at, src.id
        ),
        '{}'
      ) AS sources,
      COALESCE(
        ARRAY(
          SELECT src.kind
          FROM ${S()}.story_sources ss
          JOIN ${S()}.sources src ON src.id = ss.source_id
          WHERE ss.story_id = s.id
          ORDER BY ss.first_seen_at, src.id
          LIMIT 1
        ),
        '{}'
      ) AS source_kinds
    FROM ${S()}.stories s
    WHERE s.judged_at IS NULL
    ORDER BY s.in_scope DESC, s.significance_score DESC, s.rigor_score DESC, s.published_at DESC, s.id ASC
    LIMIT ${limit}
  `;

  const receipt = { attempted: rows.length, judged: 0, failed: 0, queued: 0, changedBeforeWrite: 0, rules: 0, model: 0, abstained: 0, fixture: 0 };
  const concurrency = 5;

  for (let i = 0; i < rows.length; i += concurrency) {
    await Promise.all(rows.slice(i, i + concurrency).map(async (row) => {
      try {
        const res = await assessStory({ title: row.title, summary: row.summary, url: row.url, sources: row.sources, sourceKinds: row.source_kinds });
        const trail = res.trail.map((step) => step.tier !== 0 ? step : {
          ...step, scheduledRunId, inputFingerprint: assessmentInputFingerprint(row),
          inputSourceKind: row.source_kinds[0], inputFeedCount: row.sources.length,
          machineResult: { score: res.score, verdict: res.verdict },
        });
        const result = await sql.begin(async (tx) => {
          const [recorded] = await tx`
            UPDATE ${S()}.stories
            SET ai_score = ${res.score}, ai_reason = ${res.reason}, ai_model = ${res.model}, ai_tier = ${res.tier},
                ai_verdict = ${res.verdict}, ai_confidence = ${res.confidence}, ai_trail = ${tx.json(trail)}, judged_at = now()
            WHERE id = ${row.id} AND judged_at IS NULL AND title = ${row.title} AND summary = ${row.summary}
              AND url = ${row.url} AND significance_score = ${row.significance_score}
            RETURNING id
          `;
          if (!recorded) return { recorded: false, queued: false };

          const reason = needsHumanReview(res, Number(row.significance_score));
          if (!reason) return { recorded: true, queued: false };
          const inserted = await tx`
            INSERT INTO ${S()}.review_queue (story_id, origin, reason)
            VALUES (${row.id}, 'machine', ${reason})
            ON CONFLICT DO NOTHING
            RETURNING id
          `;
          return { recorded: true, queued: inserted.length > 0 };
        });
        if (!result.recorded) {
          receipt.changedBeforeWrite++;
          return;
        }
        receipt.judged++;
        receipt[assessmentDisposition(res)]++;
        if (result.queued) receipt.queued++;
      } catch (error) {
        receipt.failed++;
        console.error("Assessment write failed", row.id, error instanceof Error ? error.name : "UnknownError");
      }
    }));
  }

  return receipt;
}

// Human-in-the-loop routing: the machine sends a story to people when it is unsure, when tiers
// disagreed, or when the spend guard forced a deterministic fallback on a significant item.
export function needsHumanReview(
  res: { verdict: string; confidence: number; trail: { note?: string }[] },
  significance: number,
): string | null {
  if (res.verdict === "unsure") return "Machine verdict was unsure";
  if (res.trail.some((t) => t.note?.startsWith("Disagreed"))) return "A model disagreed with the rules or a prior model";
  if (res.trail.some((t) => t.note?.startsWith("Spend guard")) && significance >= 60) {
    return "Significant story scored without AI (spend guard)";
  }
  if (res.verdict === "relevant" && res.confidence < 0.6) return `Low confidence (${Math.round(res.confidence * 100)}%)`;
  return null;
}

export type FetchAllSummary = {
  runId: string | null;
  state: "completed" | "already-running";
  fetched: number;
  failed: number;
  created: number;
  grouped: number;
  judged: number;
  queued: number;
};

async function claimHarvest(trigger: string, checkpoint: HarvestCheckpoint): Promise<string | null> {
  return sql.begin(async (tx) => {
    const scope = `${process.env.DB_SCHEMA || "si_combined"}:harvest`;
    await tx`SELECT pg_advisory_xact_lock(hashtextextended(${scope}, 0))`;
    const [run] = await tx<{ id: string }[]>`
      INSERT INTO ${S()}.harvest_runs (trigger, per_source)
      SELECT ${trigger}, ${tx.json(checkpoint)}
      WHERE NOT EXISTS (
        SELECT 1 FROM ${S()}.harvest_runs
        WHERE finished_at IS NULL AND started_at >= now() - interval '10 minutes'
          AND per_source->>'phase' IS DISTINCT FROM 'failed'
      )
      RETURNING id
    `;
    return run ? String(run.id) : null;
  });
}

async function saveHarvest(runId: string, checkpoint: HarvestCheckpoint, queued = 0) {
  const totals = checkpoint.sources.reduce((sum, source) => ({
    fetched: sum.fetched + Number(source.ok), failed: sum.failed + Number(!source.ok),
    items: sum.items + source.items, created: sum.created + source.created, grouped: sum.grouped + source.grouped,
  }), { fetched: 0, failed: 0, items: 0, created: 0, grouped: 0 });
  const judged = checkpoint.assessment?.judged ?? 0;
  await sql`
    UPDATE ${S()}.harvest_runs
    SET finished_at = CASE WHEN ${checkpoint.phase === "complete"} THEN now() ELSE NULL END,
        sources_ok = ${totals.fetched}, sources_failed = ${totals.failed}, items_seen = ${totals.items},
        created = ${totals.created}, grouped = ${totals.grouped}, judged = ${judged},
        queued_for_review = ${queued}, per_source = ${sql.json(checkpoint)}
    WHERE id = ${runId}
  `;
  return { fetched: totals.fetched, failed: totals.failed, created: totals.created, grouped: totals.grouped, judged, queued };
}

export async function fetchAllSources(opts?: {
  fetcher?: (url: string) => Promise<ParsedFeedItem[]>;
  judgeLimit?: number;
  trigger?: "cron" | "manual" | "script";
}): Promise<FetchAllSummary> {
  const spend = readSpendSettings();
  await ensureSchema();
  const checkpoint: HarvestCheckpoint = { version: 1, phase: "intake", sources: [], assessment: null };
  const trigger = opts?.trigger ?? "cron";
  const runId = await claimHarvest(trigger, checkpoint);
  if (!runId) return { runId: null, state: "already-running", fetched: 0, failed: 0, created: 0, grouped: 0, judged: 0, queued: 0 };

  try {
    const listSources = () => sql<{ id: string; feed_url: string }[]>`SELECT id, feed_url FROM ${S()}.sources ORDER BY id`;
    let sourceRows = await listSources();
    if (sourceRows.length === 0 && !opts?.fetcher) {
      await seedDefaultSources();
      sourceRows = await listSources();
    } else if (!opts?.fetcher) {
      const existing = new Set(sourceRows.map((source) => source.id));
      const missing = ADDITIONAL_PUBLISHER_FEEDS.filter((source) => !existing.has(source.id));
      if (missing.length) {
        await seedDefaultSources(missing);
        sourceRows = await listSources();
      }
    }

    const runFetch = opts?.fetcher ?? ((url: string) => fetchFeed(url, spend.maxItemsPerSource));
    const parallelFeeds = 8;
    for (let start = 0; start < sourceRows.length; start += parallelFeeds) {
      const batch = sourceRows.slice(start, start + parallelFeeds);
      const fetched = await Promise.allSettled(batch.map((source) => Promise.resolve().then(() => runFetch(source.feed_url))));
      for (const [index, source] of batch.entries()) {
        const result = fetched[index];
        const receipt: SourceReceipt = { sourceId: source.id, ok: result.status === "fulfilled", items: 0, created: 0, grouped: 0, skipped: 0, ingestFailed: 0 };
        if (result.status === "rejected") {
          console.warn("Feed fetch or parse failed", source.id, result.reason instanceof Error ? result.reason.name : "UnknownError");
          await sql`UPDATE ${S()}.sources SET last_error = 'Feed fetch or parse failed' WHERE id = ${source.id}`;
        } else {
          const items = result.value.slice(0, spend.maxItemsPerSource);
          receipt.items = items.length;
          for (const item of items) {
            try {
              const { outcome } = await ingestFeedItem(item, source.id);
              if (receipt[outcome] !== null) receipt[outcome]++;
            } catch (error) {
              receipt.ingestFailed = (receipt.ingestFailed ?? 0) + 1;
              console.error("Ingest item error", source.id, error instanceof Error ? error.name : "UnknownError");
            }
          }
          const warning = receipt.ingestFailed ? "Feed fetched; some entries could not be indexed" : null;
          await sql`UPDATE ${S()}.sources SET last_ok_at = now(), last_error = ${warning} WHERE id = ${source.id}`;
        }
        checkpoint.sources.push(receipt);
      }
      await saveHarvest(runId, checkpoint);
    }

    checkpoint.phase = "assessment";
    await saveHarvest(runId, checkpoint);
    const { queued, ...assessment } = await judgePendingStories(
      Math.min(opts?.judgeLimit ?? 80, spend.maxJudgePerHarvest),
      trigger === "cron" ? runId : undefined,
    );
    checkpoint.assessment = assessment;
    checkpoint.phase = "complete";
    return { runId, state: "completed", ...await saveHarvest(runId, checkpoint, queued) };
  } catch (error) {
    checkpoint.phase = "failed";
    await saveHarvest(runId, checkpoint).catch(() => {});
    throw error;
  }
}
