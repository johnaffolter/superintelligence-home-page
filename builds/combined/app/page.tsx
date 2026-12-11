import Link from "next/link";
import { FeedToolbar } from "@/components/feed-toolbar";
import { InteractiveSiAtlas } from "@/components/interactive-si-atlas";
import { ResearchFrontDoor } from "@/components/research-front-door";
import { ResearchMethods } from "@/components/research-methods";
import { RouteHero } from "@/components/route-hero";
import { FeedScoreExamples } from "@/components/score-explanation";
import { StoryCard } from "@/components/story-card";
import { StreamedAnchorFocus } from "@/components/streamed-anchor-focus";
import { getCurrentUser } from "@/lib/auth";
import { PublicFeedBusyError } from "@/lib/db";
import { FEED_RESUME_ANCHOR, feedCardReturn, resolveFeedResume } from "@/lib/feed-return";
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
  const resume = resolveFeedResume(rawParams.resume, stories.map(({ id }) => id));
  const resumeAtResults = resume !== null && resume.storyId === null;
  const activeTopicId = normalizeTopicFilter(query.topic);
  const activeTopicLabel = activeTopicId ? TOPIC_LABEL_BY_ID.get(activeTopicId) : null;

  return (
    <>
      {resume ? <StreamedAnchorFocus targets={[FEED_RESUME_ANCHOR]} /> : null}
      {returnTo === "/" ? <ResearchFrontDoor story={stories[0]} signedIn={Boolean(user)} /> : (
        <RouteHero route="home" title={activeTopicLabel ?? "Filtered research"} status={`${totalMatching} matching ${totalMatching === 1 ? "story" : "stories"}`} primary={{ label: "Jump to results", href: "#results" }} />
      )}

      <div id="research-controls" className="research-anchor" tabIndex={-1}>
        <FeedToolbar query={query} topicCounts={topicCounts} totalMatching={totalMatching} />
      </div>
      <p className="section-lede">Open a title for the indexed text and the reason it matched. Choose <strong>Open source</strong> to read the publication. <Link href="/review">See how stories are selected →</Link></p>

      {/* Feed Corpus */}
      <div id="results" tabIndex={-1} className="feed-results-heading">
        <h2 id={resumeAtResults ? FEED_RESUME_ANCHOR : undefined} tabIndex={resumeAtResults ? -1 : undefined} className={resumeAtResults ? "research-anchor" : undefined}>{activeTopicLabel ? `${activeTopicLabel} results` : "Research results"}</h2>
        <a href="#research-controls" className="research-text-link">Change search or topic ↑</a>
        <p>
          {stories.length > 0
            ? `Live index · Showing ${(query.page - 1) * PAGE_SIZE + 1}–${(query.page - 1) * PAGE_SIZE + stories.length} of ${totalMatching} matching stories`
            : `No stories on this page · ${totalMatching} matching stories`}
        </p>
      </div>
      {query.page === 1 ? <FeedScoreExamples stories={stories} returnTo={returnTo} /> : null}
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
            <StoryCard key={story.id} story={story} returnTo={feedCardReturn(returnTo, story.id)} titleAnchor={resume?.storyId === story.id ? FEED_RESUME_ANCHOR : undefined} signedIn={Boolean(user)} />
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
