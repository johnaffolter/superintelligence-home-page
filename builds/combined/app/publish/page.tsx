import type { Metadata } from "next";
import Link from "next/link";
import { EditorialDrafts } from "@/components/editorial-drafts";
import { WeeklyDigestDraft } from "@/components/weekly-digest-draft";
import { FEED_TIME_ZONE } from "@/lib/assess";
import { buildDailyEdition, buildWeeklyDigest } from "@/lib/editorial";
import { parseFeedQuery } from "@/lib/schemas";
import { listStories } from "@/lib/stories";

export const metadata: Metadata = {
  title: "Publish & Share",
  description: "Prepare sourced research posts, export a weekly newsletter, or syndicate the index with Atom and JSON.",
};

export default async function PublishPage() {
  const { stories } = await listStories(parseFeedQuery({ window: "7d" }));
  const now = new Date();
  const edition = buildDailyEdition(stories, now, FEED_TIME_ZONE);
  const digest = buildWeeklyDigest(stories, now, FEED_TIME_ZONE);

  return (
    <>
      <header className="feed-banner">
        <div>
          <h1 className="feed-heading">Publish &amp; share</h1>
          <p className="feed-subtitle">Turn recent AI research into a sourced post or weekly newsletter, or follow the index automatically in a feed reader.</p>
        </div>
        <Link href="/brief" className="btn-secondary">Read the brief →</Link>
      </header>
      <nav className="utility-group publish-jumps" aria-label="Publishing options">
        <a href="#story-post" className="btn-secondary">Share one story</a>
        <a href="#newsletter" className="btn-secondary">Weekly newsletter</a>
        <a href="#syndication" className="btn-secondary">Feeds &amp; data</a>
      </nav>
      <section id="story-post" tabIndex={-1} className="panel-card daily-edition publish-section" aria-labelledby="story-post-heading">
        <h2 className="section-heading" id="story-post-heading">Share one story</h2>
        {edition ? <EditorialDrafts edition={edition} /> : (
          <p className="section-lede">No eligible stories were published in the past seven days. <Link href="/">Browse the full index →</Link></p>
        )}
      </section>
      <section id="newsletter" className="panel-card daily-edition publish-section" aria-labelledby="newsletter-heading">
        <h2 className="section-heading" id="newsletter-heading">Send a weekly newsletter</h2>
        <p className="section-lede">{digest.dateRange} · {digest.stories.length} {digest.stories.length === 1 ? "story" : "stories"} from the rolling digest.</p>
        <WeeklyDigestDraft digest={digest} />
      </section>
      <section id="syndication" className="panel-card publish-section" aria-labelledby="syndication-heading">
        <h2 className="section-heading" id="syndication-heading">Feeds &amp; data</h2>
        <p className="section-lede">Subscribe to updates in a feed reader, import the source list, or build with the brief data.</p>
        <ul className="stack-list">
          <li className="stack-row"><a href="/api/feed.atom?window=7d" className="source-link-title">Recent research feed (Atom)</a><p className="field-hint">Add this URL to a feed reader or an automation that accepts Atom.</p></li>
          <li className="stack-row"><a href="/api/sources.opml" className="source-link-title">Source list (OPML)</a><p className="field-hint">Import the original research feeds into a reader that accepts OPML.</p></li>
          <li className="stack-row"><a href="/api/brief" className="source-link-title">Index brief data (JSON)</a><p className="field-hint">Use the machine-readable index brief in your own tool. This is not an archive of newsletter drafts.</p></li>
        </ul>
      </section>
    </>
  );
}
