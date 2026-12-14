import Link from "next/link";
import { FeedToolbar, FeedTopics } from "@/components/feed-toolbar";
import { HotTopics } from "@/components/hot-topics";
import { InteractiveSiAtlas } from "@/components/interactive-si-atlas";
import { ResearchFeedGuide, ResearchFrontDoor } from "@/components/research-front-door";
import { ResearchMethods } from "@/components/research-methods";
import { FeedScoreExamples } from "@/components/score-explanation";
import { StoryCard } from "@/components/story-card";
import { StreamedAnchorFocus } from "@/components/streamed-anchor-focus";
import { FEED_RESUME_ANCHOR, FEED_TOPICS_ANCHOR, feedStoryAnchor, resolveFeedResume } from "@/lib/feed-return";
import { getCurrentUser } from "@/lib/auth";
import { PublicFeedBusyError } from "@/lib/db";
import { getBrowseTopic, normalizeTopicFilter } from "@/lib/ontology";
import { parseFeedQuery, serializeFeedQuery } from "@/lib/schemas";
import { listStories, PAGE_SIZE } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawParams = await searchParams;
  const requestedQuery = parseFeedQuery(rawParams);
  const activeTopic = getBrowseTopic(normalizeTopicFilter(requestedQuery.topic));
  const query = { ...requestedQuery, topic: activeTopic?.id ?? "" };
  const unrecognizedTopic = Boolean(requestedQuery.topic && !activeTopic);
  const user = await getCurrentUser().catch(() => null);

  const returnTo = serializeFeedQuery(query);
  const storyReturnFallback = { prefix: "feed-story-", target: "results" };
  const feed = await listStories(query, user?.id).catch((error: unknown) => {
    if (error instanceof PublicFeedBusyError) return null;
    throw error;
  });
  if (!feed) {
    return (
      <section id="results" tabIndex={-1} className="empty-state" aria-labelledby="feed-busy-heading">
        <StreamedAnchorFocus targets={["results"]} fallback={storyReturnFallback} alias={resolveFeedResume(rawParams.resume, []) ? { from: FEED_RESUME_ANCHOR, to: "results" } : undefined} />
        <h1 id="feed-busy-heading">The research feed is busy</h1>
        <p>Your filters are still in the link. Try again in a moment.</p>
        <a href={returnTo} className="btn-secondary">Retry research feed</a>
      </section>
    );
  }
  const { stories, hasMore, totalMatching, topicCounts, topicActivity, topicActivityWindow } = feed;
  const resume = resolveFeedResume(rawParams.resume, stories.map(({ id }) => id));
  const legacyReturn = resume ? { from: FEED_RESUME_ANCHOR, to: resume.storyId ? feedStoryAnchor(resume.storyId) : "results" } : undefined;
  const activeTopicLabel = activeTopic?.label;
  const primaryTitle = activeTopicLabel ?? "Research index";

  return (
    <div className="research-feed">
      <ResearchFrontDoor title={primaryTitle} description={activeTopic?.description} topic={activeTopic?.id} filtered={returnTo !== "/"} totalMatching={totalMatching} />

      <StreamedAnchorFocus targets={["research-controls", FEED_TOPICS_ANCHOR, "results", "research-paths", ...stories.map(({ id }) => feedStoryAnchor(id))]} fallback={storyReturnFallback} alias={legacyReturn} />
      <FeedToolbar query={query} />

      <div className="feed-workspace">
        <aside className="feed-sidebar" aria-label="Explore the research index">
          <FeedTopics query={query} topicCounts={topicCounts} />
          <HotTopics activity={topicActivity} asOf={topicActivityWindow.through} topic={activeTopic?.id} />
        </aside>

        <section className="feed-results" aria-labelledby="results">
          <header className="feed-results-heading">
            <div>
              <h2 id="results" tabIndex={-1}>{activeTopicLabel ? "Matching stories" : "Research results"}</h2>
              {unrecognizedTopic ? <p>Topic not recognized. Showing all topics with your other filters still applied.</p> : null}
              <p>
                {stories.length > 0
                  ? `Showing ${(query.page - 1) * PAGE_SIZE + 1}–${(query.page - 1) * PAGE_SIZE + stories.length} of ${totalMatching} stories`
                  : `No stories on this page · ${totalMatching} matching stories`}
              </p>
            </div>
            <div className="feed-result-actions">
              {stories.length > 0 ? <label className="feed-density"><input type="checkbox" id="feed-compact" /> Hide previews</label> : null}
              <a href="#research-controls" className="research-text-link">Change filters <span aria-hidden="true">↑</span></a>
            </div>
          </header>
          {stories.length === 0 ? (
            <div className="empty-state">
              {activeTopicLabel || query.q || query.page > 1 || query.sort !== "newest" || query.window !== "all" || query.evidence !== "all" || query.curation !== "all" || query.preset ? (
                <>
                  <p className="empty-state-copy">No stories are shown on this page with these filters. Try resetting the research view.</p>
                  <Link href="/" className="btn-secondary">Reset to full research corpus</Link>
                </>
              ) : (
                <p className="slot-m-0">No superintelligence stories yet. Check back soon after the scheduled source harvest runs.</p>
              )}
            </div>
          ) : (
            <div className="story-list">
              {stories.map((story) => {
                const anchor = feedStoryAnchor(story.id);
                return <StoryCard key={story.id} story={story} returnTo={returnTo} signedIn={Boolean(user)} headingLevel={3} headingId={anchor} />;
              })}
            </div>
          )}

          {(query.page > 1 || hasMore) && (
            <nav className="pager" aria-label="Pagination">
              {query.page > 1 ? <a href={`${serializeFeedQuery({ ...query, page: query.page - 1 })}#results`} className="btn-secondary">← Previous page</a> : <span />}
              <span className="mono-kicker font-mono">Page {query.page}</span>
              {hasMore ? <a href={`${serializeFeedQuery({ ...query, page: query.page + 1 })}#results`} className="btn-secondary">Next page →</a> : <span />}
            </nav>
          )}
          {query.page === 1 ? <FeedScoreExamples stories={stories} returnTo={returnTo} /> : null}
          <nav className="feed-end-links" aria-label="Continue browsing">
            <a href="#results" className="research-text-link">Back to results <span aria-hidden="true">↑</span></a>
            <a href={`#${FEED_TOPICS_ANCHOR}`} className="research-text-link">Browse topics <span aria-hidden="true">↑</span></a>
          </nav>
        </section>
      </div>

      <ResearchFeedGuide story={returnTo === "/" ? stories[0] : undefined} signedIn={Boolean(user)} />
      <InteractiveSiAtlas topicCounts={topicCounts} defaultCollapsed />
      <ResearchMethods />
    </div>
  );
}
