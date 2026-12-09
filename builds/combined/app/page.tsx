import Link from "next/link";
import { FeedToolbar } from "@/components/feed-toolbar";
import { InteractiveSiAtlas } from "@/components/interactive-si-atlas";
import { ResearchFrontDoor } from "@/components/research-front-door";
import { ResearchMethods } from "@/components/research-methods";
import { StoryCard } from "@/components/story-card";
import { getCurrentUser } from "@/lib/auth";
import { PublicFeedBusyError } from "@/lib/db";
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

  const returnTo = serializeFeedQuery(query);
  const feed = await listStories(query, user?.id).catch((error: unknown) => {
    if (error instanceof PublicFeedBusyError) return null;
    throw error;
  });
  if (!feed) {
    return (
      <section className="empty-state" aria-labelledby="feed-busy-heading">
        <h1 id="feed-busy-heading">The research feed is busy</h1>
        <p>Your filters are still in the link. Try again in a moment.</p>
        <a href={returnTo} className="btn-secondary">Retry research feed</a>
      </section>
    );
  }
  const { stories, hasMore, totalMatching, topicCounts } = feed;
  const activeTopicId = normalizeTopicFilter(query.topic);
  const activeTopicLabel = activeTopicId ? TOPIC_LABEL_BY_ID.get(activeTopicId) : null;

  return (
    <>
      {returnTo === "/" ? <ResearchFrontDoor story={stories[0]} signedIn={Boolean(user)} /> : (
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
          <div className="utility-group">
            <Link href="/brief" className="btn-primary">Read the daily brief →</Link>
            <a href="#results" className="feed-jump-link">Jump to results ↓</a>
          </div>
        </div>

      </div>
      )}

      <div id="research-controls" className="research-anchor" tabIndex={-1}>
        <FeedToolbar query={query} topicCounts={topicCounts} totalMatching={totalMatching} />
      </div>
      <p className="section-lede">Open a title for the index&apos;s assessment, or choose <strong>Open source</strong> for the publication. Scores and topic matches are not fact checks. <Link href="/review">How assessment works →</Link></p>

      {/* Feed Corpus */}
      <div id="results" tabIndex={-1} className="feed-results-heading">
        <h2>{activeTopicLabel ? `${activeTopicLabel} results` : "Research results"}</h2>
        <a href="#research-controls" className="research-text-link">Change search or topic ↑</a>
        <p>
          {stories.length > 0
            ? `Live index · Showing ${(query.page - 1) * PAGE_SIZE + 1}–${(query.page - 1) * PAGE_SIZE + stories.length} of ${totalMatching} matching stories`
            : `No stories on this page · ${totalMatching} matching stories`}
        </p>
      </div>
      {stories.length === 0 ? (
        <div className="empty-state">
          {activeTopicLabel || query.q || query.page > 1 || query.sort !== "newest" || query.window !== "all" || query.evidence !== "all" || query.curation !== "all" || query.preset ? (
            <>
              <p className="empty-state-copy">
                No stories are shown on this page with these filters. Try resetting the research view.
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
            <StoryCard key={story.id} story={story} returnTo={returnTo} signedIn={Boolean(user)} />
          ))}
        </div>
      )}

      {(query.page > 1 || hasMore) && (
        <nav className="pager" aria-label="Pagination">
          {query.page > 1 ? (
            <Link
              href={`${serializeFeedQuery({ ...query, page: query.page - 1 })}#results`}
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
              href={`${serializeFeedQuery({ ...query, page: query.page + 1 })}#results`}
              className="btn-secondary"
            >
              Older stories →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}

      <nav className="utility-group" aria-label="Return within research feed">
        <a href="#results">Top of results ↑</a>
        <a href="#research-controls">Change filters ↑</a>
      </nav>
      <InteractiveSiAtlas topicCounts={topicCounts} defaultCollapsed />
      <ResearchMethods />
    </>
  );
}
