import Link from "next/link";
import { DeepResearchProgress } from "@/components/deep-research-progress-clean";
import { FeedToolbar } from "@/components/feed-toolbar";
import { InteractiveSiAtlas } from "@/components/interactive-si-atlas";
import { ResearchMethods } from "@/components/research-methods";
import { StoryCard } from "@/components/story-card";
import { getCurrentUser } from "@/lib/auth";
import { TOPIC_LABEL_BY_ID } from "@/lib/ontology";
import { parseFeedQuery, serializeFeedQuery } from "@/lib/schemas";
import { listStories, normalizeTopicFilter, PAGE_SIZE } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawParams = await searchParams;
  const query = parseFeedQuery(rawParams);
  const user = await getCurrentUser().catch(() => null);

  const {
    stories,
    hasMore,
    totalMatching,
    topicCounts,
    activeSourceCount,
    activeKindCount,
  } = await listStories(query, user?.id);

  const activeTopicId = normalizeTopicFilter(query.topic);
  const activeTopicLabel = activeTopicId ? TOPIC_LABEL_BY_ID.get(activeTopicId) : null;
  const returnTo = serializeFeedQuery(query);

  return (
    <>
      {/* Institutional Editorial Masthead */}
      <div className="feed-banner">
        <div className="feed-banner-copy">
          <div className="banner-eyebrow-row">
            <span className="editorial-section-tag">Open Research Observatory</span>
            <span className="atlas-divider-dot" aria-hidden="true">/</span>
            <span className="editorial-section-meta">Research index · Methods &amp; provenance</span>
          </div>
          <h1 className="feed-heading">
            {activeTopicLabel
              ? `${activeTopicLabel}`
              : "Research on advanced AI and its risks"}
          </h1>
          <p className="feed-subtitle">
            {activeTopicLabel
              ? `Explore indexed research and reporting on ${activeTopicLabel}. Inspect the original source and the signals behind each assessment.`
              : "An index of research and reporting on AI capabilities, alignment, interpretability, evaluations, and governance. Explore the evidence, inspect the methods, and follow each result to its source."}
          </p>
          <a href="#results" className="feed-jump-link">Jump to results ↓</a>
        </div>

        <dl className="masthead-telemetry" aria-label="Live corpus telemetry">
          <div className="telemetry-cell">
            <dt>Public feeds</dt>
            <dd>{activeSourceCount}</dd>
          </div>
          <div className="telemetry-cell">
            <dt>Source classes</dt>
            <dd>{activeKindCount}</dd>
          </div>
          <div className="telemetry-cell">
            <dt>Matching stories</dt>
            <dd>{totalMatching}</dd>
          </div>
          <div className="telemetry-cell">
            <dt>Scoring method</dt>
            <dd className="telemetry-method">Heuristic</dd>
          </div>
        </dl>
      </div>

      <section aria-labelledby="research-progress-preview">
        <div className="feed-results-heading">
          <h2 id="research-progress-preview">Deep research progress preview</h2>
          <p>
            Empty-state preview only; no research job has started. Reference: {" "}
            <a href="https://transformer-circuits.pub/2024/scaling-monosemanticity/index.html">
              Scaling Monosemanticity
            </a>.
          </p>
        </div>
        <DeepResearchProgress question="Scaling Monosemanticity" status="idle" sources={[]} sections={[]} />
      </section>

      {/* Clean Progressive-Disclosure Research Workspace Toolbar */}
      <FeedToolbar query={query} topicCounts={topicCounts} totalMatching={totalMatching} />

      <ResearchMethods />

      {/* Anthropic-Style Interactive Multi-Level Field Guide & Sacred-Geometry Emblem Explorer */}
      <InteractiveSiAtlas topicCounts={topicCounts} defaultCollapsed />

      {/* Feed Corpus */}
      <div id="results" className="feed-results-heading">
        <h2>Research results</h2>
        <p>
          {stories.length > 0
            ? `Showing ${(query.page - 1) * PAGE_SIZE + 1}–${(query.page - 1) * PAGE_SIZE + stories.length} of ${totalMatching} matching stories`
            : `No stories on this page · ${totalMatching} matching stories`}
        </p>
      </div>
      {stories.length === 0 ? (
        <div className="empty-state">
          {activeTopicLabel || query.q ? (
            <>
              <p className="empty-state-copy">
                No superintelligence stories match that filter combination yet.
              </p>
              <Link href="/" className="btn-secondary">
                Reset to full research corpus
              </Link>
            </>
          ) : (
            <p className="slot-m-0">
              No superintelligence stories yet. Check back soon after the scheduled source harvest runs.
            </p>
          )}
        </div>
      ) : (
        <div className="story-list">
          {stories.map((story) => (
            <StoryCard key={story.id} story={story} returnTo={returnTo} />
          ))}
        </div>
      )}

      {(query.page > 1 || hasMore) && (
        <nav className="pager" aria-label="Pagination">
          {query.page > 1 ? (
            <Link
              href={serializeFeedQuery({ ...query, page: query.page - 1 })}
              className="btn-secondary"
            >
              ← Newer stories
            </Link>
          ) : (
            <span />
          )}
          <span className="mono-kicker">Page {query.page}</span>
          {hasMore ? (
            <Link
              href={serializeFeedQuery({ ...query, page: query.page + 1 })}
              className="btn-secondary"
            >
              Older stories →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
