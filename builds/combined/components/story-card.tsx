import Link from "next/link";
import { StoryActionsBar } from "@/components/story-actions-bar";
import { StoryAuditDrawer } from "@/components/story-audit-drawer";
import type { StoryView } from "@/lib/stories";
import { cleanDisplaySummary, domainOf, formatRelativeTime } from "@/lib/text";

export function StoryCard({ story, returnTo = "/" }: { story: StoryView; returnTo?: string }) {
  const domain = domainOf(story.url);
  const primarySource = story.sources[0];
  const extraFeedCount = Math.max(0, story.sources.length - 1);
  const summary = cleanDisplaySummary(story.summary);
  const storyHref = `/stories/${story.id}?returnTo=${encodeURIComponent(returnTo)}`;

  return (
    <article className="story-card">
      <div className="story-kicker">
        {primarySource && <span className="story-source-lead">{primarySource.name}</span>}
        {extraFeedCount > 0 && <span>+{extraFeedCount} indexed {extraFeedCount === 1 ? "feed" : "feeds"}</span>}
        <span className="kicker-sep" aria-hidden="true">·</span>
        <time dateTime={story.publishedAt.toISOString()} title={story.publishedAt.toUTCString()}>{formatRelativeTime(story.publishedAt)}</time>
        {domain && <><span className="kicker-sep" aria-hidden="true">·</span><span className="mono">{domain}</span></>}
      </div>
      <h2 className="story-headline"><Link href={storyHref}>{story.title}</Link></h2>
      {summary.text ? (
        <p className={`story-summary${summary.wasTocBoilerplate ? " summary-outline" : ""}`}>{summary.text}</p>
      ) : <p className="story-summary">No summary was recorded. Consult the original publication.</p>}
      {story.rootTopics.length > 0 && (
        <ul className="topics-clean" aria-label="Matched topics">
          {story.rootTopics.slice(0, 3).map((t) => <li key={t.id}><Link href={`/?topic=${encodeURIComponent(t.id)}`} prefetch={false} className="topic-pill root">{t.label}</Link></li>)}
        </ul>
      )}
      <div className="story-reading-links">
        <Link href={storyHref}>Why it matters &amp; evidence →</Link>
        <a href={story.url} target="_blank" rel="noopener noreferrer">Open source ↗</a>
      </div>
      <details className="advanced-filters-disclosure">
        <summary>More signals and links</summary>
        <p className="field-hint">Heuristic scores and extracted mentions are not verification; older assessments may use earlier rules.</p>
        <p>Significance {story.significanceScore}/100 · Rigor {story.rigorScore}/100 · Composite {story.bestScore}/100{story.aiScore !== null ? ` · Model rating ${story.aiScore}/10` : ""}</p>
        {story.aiReason && <p>Recorded assessment: {story.aiReason}{story.aiModel ? ` (${story.aiModel})` : ""}</p>}
        {story.formalRung !== "none" && <p>Proof signal: {story.paperRigor.formalProof.label} (a detected claim, not verification).</p>}
        {story.orgs.length > 0 && <p>Organizations mentioned: {story.orgs.map((o) => o.label).join(", ")}</p>}
        {story.benchmarks.length > 0 && <p>Benchmark mentions: {story.benchmarks.map((b) => `${b.label}${b.score ? ` · ${b.score.raw}` : ""}`).join(", ")}</p>}
        {story.codeUrls.map((url) => <p key={url}><a href={url} target="_blank" rel="noopener noreferrer">Code artifact ↗</a></p>)}
      </details>
      <StoryAuditDrawer storyId={story.id} storyTitle={story.title} returnTo={returnTo} />
      <StoryActionsBar storyId={story.id} returnTo={returnTo} initialVotes={story.votes} initialVoted={story.voted} initialSaved={story.saved} showProvenanceLink={false} />
    </article>
  );
}
