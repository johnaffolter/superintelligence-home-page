import Link from "next/link";
import { StoryActionsBar } from "@/components/story-actions-bar";
import { ScoreMeter } from "@/components/score-meter";
import { StoryScoreFacts } from "@/components/story-score-facts";
import { assessmentOrigin, SCORE_LIMIT, STORY_SCORE_LABELS } from "@/lib/score-reading";
import type { StoryView } from "@/lib/stories";
import { domainOf, feedExcerpt, formatRelativeTime } from "@/lib/text";

export function StoryCard({ story, returnTo = "/", signedIn, headingLevel = 2, headingId }: { story: StoryView; returnTo?: string; signedIn: boolean; headingLevel?: 2 | 3; headingId?: string }) {
  const Heading = headingLevel === 3 ? "h3" : "h2";
  const domain = domainOf(story.url);
  const primarySource = story.sources[0];
  const extraFeedCount = Math.max(0, story.sources.length - 1);
  const summary = feedExcerpt(story.summary);
  const isNewsRedirect = domain === "news.google.com";
  const readingReturn = headingId ? `${returnTo}#${headingId}` : returnTo;
  const storyHref = `/stories/${story.id}?returnTo=${encodeURIComponent(readingReturn)}`;

  return (
    <article className="story-card">
      <div className="story-kicker">
        {primarySource && <span className="story-source-lead">{primarySource.name}</span>}
        {extraFeedCount > 0 && <span>+{extraFeedCount} indexed {extraFeedCount === 1 ? "feed" : "feeds"}</span>}
        <span className="kicker-sep" aria-hidden="true">·</span>
        <time dateTime={story.publishedAt.toISOString()} title={story.publishedAt.toUTCString()}>{formatRelativeTime(story.publishedAt)}</time>
        {domain && <><span className="kicker-sep" aria-hidden="true">·</span><span className="mono">{domain}</span></>}
      </div>
      <Heading className="story-headline" id={headingId} tabIndex={headingId ? -1 : undefined}><Link href={storyHref}>{story.title}</Link></Heading>
      {summary.text ? (
        <p className="story-summary feed-excerpt" data-story-preview=""><strong>{summary.wasTocBoilerplate ? "Indexed section outline" : summary.shortened ? "Indexed excerpt" : "Indexed summary"}.</strong> {summary.text}
          {summary.shortened ? <> <a className="research-text-link" href={`${storyHref}#evidence-heading`}>Read the full indexed summary</a></> : null}
        </p>
      ) : <p className="story-summary feed-excerpt"><strong>{summary.wasTocBoilerplate ? "No readable summary." : "Headline only."}</strong> {summary.wasTocBoilerplate ? "The indexed text contained only a section list." : "No summary was recorded."}{isNewsRedirect ? " The index has no direct publisher link for this item." : null}</p>}
      {story.rootTopics.length > 0 && (
        <ul className="topics-clean" aria-label="Matched topics">
          {story.rootTopics.slice(0, 3).map((t) => <li key={t.id}><Link href={`/?topic=${encodeURIComponent(t.id)}`} prefetch={false} className="topic-pill root">{t.label}</Link></li>)}
        </ul>
      )}
      <div className="story-reading-links">
        <a href={`${storyHref}#assessment`}>{isNewsRedirect && !summary.text ? "Why this headline matched" : "Why it matched"} <span aria-hidden="true">→</span></a>
        <a href={story.url} target="_blank" rel="noopener noreferrer">{isNewsRedirect ? "Open Google News link" : "Open source"} <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></a>
      </div>
      <details className="advanced-filters-disclosure">
        <summary className="score-summary">
          <ScoreMeter label={STORY_SCORE_LABELS.composite} value={story.bestScore} max={100} />
          <span className="score-summary-action">Score details</span>
        </summary>
        <p className="field-hint">{SCORE_LIMIT}</p>
        <StoryScoreFacts story={story} />
        <p className="field-hint">Assessment method: {assessmentOrigin(story)}.</p>
        <nav className="story-reading-links" aria-label={`Score evidence for ${story.title}`}>
          <a href={`${storyHref}#decision-heading`}>See score breakdown</a>
          <a href={`${storyHref}#cascade-heading`}>See recorded verdicts</a>
        </nav>
        {story.formalRung !== "none" && <p>Proof signal: {story.paperRigor.formalProof.label} (a detected claim, not verification).</p>}
        {story.orgs.length > 0 && <p>Organizations mentioned: {story.orgs.map((o) => o.label).join(", ")}</p>}
        {story.benchmarks.length > 0 && <p>Benchmark mentions in the indexed text (not verified results): {story.benchmarks.map((b) => `${b.label}${b.score ? ` · ${b.score.raw}` : ""}`).join(", ")}</p>}
        {story.codeUrls.map((url) => <p key={url}><a href={url} target="_blank" rel="noopener noreferrer">Code artifact ↗</a></p>)}
      </details>

      <StoryActionsBar storyId={story.id} returnTo={returnTo} initialVotes={story.votes} initialVoted={story.voted} initialSaved={story.saved} signedIn={signedIn} showProvenanceLink={false} />
    </article>
  );
}
