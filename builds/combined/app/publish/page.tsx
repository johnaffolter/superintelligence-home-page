import type { Metadata } from "next";
import Link from "next/link";
import { EditorialDrafts } from "@/components/editorial-drafts";
import { PrivateResearchDraft } from "@/components/private-research-draft";
import { WeeklyDigestDraft } from "@/components/weekly-digest-draft";
import { describeResearchPool, getResearchIntake } from "@/lib/research-intake";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Publish & Share",
  description: "Prepare sourced research posts, export a weekly newsletter, or syndicate the index with Atom and JSON.",
};

export default async function PublishPage() {
  const { daily: edition, weekly: digest, candidatePool } = await getResearchIntake();

  return (
    <>
      <header className="feed-banner">
        <div>
          <h1 className="feed-heading">Publish &amp; share</h1>
          <p className="feed-subtitle">Turn recent AI research into a sourced post or weekly newsletter, or follow the index automatically in a feed reader.</p>
        </div>
        <Link href="/brief" className="btn-secondary">Read the brief →</Link>
      </header>
      <p className="section-lede">{describeResearchPool(candidatePool)} These drafts use the same rolling reading lists as the Brief.</p>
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
          <li className="stack-row"><a href="/api/brief" className="source-link-title">Index brief data (JSON)</a><p className="field-hint">Get the rolling story selections, candidate counts, and index totals as JSON. This is not an archive of newsletter drafts.</p></li>
          <li className="stack-row"><a href="/api/research-desk" className="source-link-title">Pulse research desk (JSON)</a><p className="field-hint">Get the same structured evidence cards and job receipts as the public Pulse page. Private drafts are not exported.</p></li>
        </ul>
      </section>
      <PrivateResearchDraft />
    </>
  );
}
