import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RecordedAssessment } from "@/components/recorded-assessment";
import { RelatedResearch } from "@/components/related-research";
import { StoryScoreFacts } from "@/components/story-score-facts";
import { CompositePoints } from "@/components/score-explanation";
import { StoryActionsBar } from "@/components/story-actions-bar";
import { StoryReviewHandoff } from "@/components/story-review-handoff";
import { StoryTimeline } from "@/components/story-timeline";
import { StreamedAnchorFocus } from "@/components/streamed-anchor-focus";
import trace from "@/components/story-trace.module.css";
import { getBestStoryScoreBreakdown } from "@/lib/analysis";
import { buildAssessmentEvidence } from "@/lib/assessment-evidence";
import { getCurrentUser } from "@/lib/auth";
import { DAILY_INTAKE_HREF, WEEKLY_DIGEST_HREF } from "@/lib/editorial";
import { isFeedStoryReturn, safeFeedReturn } from "@/lib/feed-return";
import { EXPLANATION_LABEL, resolveReadingExplanation } from "@/lib/reading-explanation";
import { paperInspectionLinks } from "@/lib/paper-inspection-input";
import { getSourceReadingNote, readingTopics } from "@/lib/story-reading";
import { SCORE_GUIDE_HREF, SCORE_LIMIT } from "@/lib/score-reading";
import { getStoryById } from "@/lib/stories";
import { cleanDisplaySummary } from "@/lib/text";

const publicationDate = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const story = await getStoryById(id);
  return {
    title: story ? `${story.title} — Provenance` : "Story not found",
  };
}

export default async function StoryProvenancePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const feedReturn = safeFeedReturn(query.returnTo);
  const returnLabel = feedReturn === DAILY_INTAKE_HREF ? "daily intake"
    : feedReturn === WEEKLY_DIGEST_HREF ? "weekly digest"
    : feedReturn === "/pulse#live-desk" ? "the Pulse research desk"
    : feedReturn.startsWith("/pulse#desk-story-") ? "the Pulse story card"
    : feedReturn.startsWith("/pulse#") ? "the Pulse evidence card"
    : feedReturn.startsWith("/stories/") ? "the previous story"
    : feedReturn.startsWith("/saved") ? "saved stories"
    : isFeedStoryReturn(feedReturn) ? "the story in the feed" : "research feed";
  const user = await getCurrentUser().catch(() => null);
  const story = await getStoryById(id, user?.id);

  if (!story) notFound();

  const returnTo = `/stories/${story.id}?returnTo=${encodeURIComponent(feedReturn)}`;
  const indexedSummary = cleanDisplaySummary(story.summary);
  const evidence = buildAssessmentEvidence(story);
  const sourceUrl = evidence.indexed.sourceHref ? new URL(evidence.indexed.sourceHref) : null;
  const isNewsIndex = sourceUrl?.hostname === "news.google.com";
  const explanation = resolveReadingExplanation(story);
  const assessmentNote = resolveReadingExplanation({ ...story, scopeReason: null });
  const topicMatches = readingTopics(story.topics);
  const readingNote = getSourceReadingNote(story.url);
  const headlineOnlyReporting = isNewsIndex && !indexedSummary.text;
  const sourceKind = isNewsIndex ? "news" : story.sources[0]?.kind;
  const inspection = indexedSummary.text && !indexedSummary.wasTocBoilerplate && sourceKind ? paperInspectionLinks({
    title: story.title, summary: indexedSummary.text, url: sourceUrl?.href ?? "", sourceKind, sourceCount: story.sources.length,
  }) : null;

  const strongestMatch = topicMatches[0];

  return (
    <article className={trace.story}>
      <StreamedAnchorFocus revealDetails targets={["evidence-heading", "assessment", "decision-heading", "coverage-heading", "feed-receipts", "cascade-heading", "related-research", "story-feedback"]} />
      <a href={feedReturn} className={trace.back}>← Return to {returnLabel}</a>

      <header className={trace.header}>
        <p className={trace.meta}>
          {headlineOnlyReporting ? "Indexed news headline" : story.updateType}{" · "}
          <time dateTime={story.publishedAt.toISOString()}>{publicationDate.format(story.publishedAt)}</time> UTC
        </p>
        <h1>{story.title}</h1>
        {story.authors ? <p className={trace.meta}>{story.authors}</p> : null}
      </header>

      <section className={trace.section} aria-labelledby="evidence-heading">
        <h2 id="evidence-heading" tabIndex={-1} className="research-anchor">{indexedSummary.wasTocBoilerplate ? "Indexed section outline" : indexedSummary.text ? "Indexed summary" : "Headline only"}</h2>
        <p className={trace.excerpt}>{indexedSummary.text || "No summary was recorded. The headline alone cannot establish what the source reports."}</p>
        <div className={trace.sourceRow}>
          {sourceUrl ? <a href={sourceUrl.href} target="_blank" rel="noopener noreferrer" className={`btn-primary btn-small ${trace.sourceLink}`}>
            {isNewsIndex ? "Open Google News link" : "Read the source"} <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span>
          </a> : null}
          <p className={trace.meta}>{isNewsIndex ? "No direct publisher URL is recorded." : sourceUrl ? sourceUrl.hostname : "No usable public source link is recorded."}</p>
        </div>
        {evidence.indexed.code.length || evidence.indexed.organizations.length || evidence.indexed.people.length || evidence.indexed.benchmarks.length ? <details className="advanced-filters-disclosure">
          <summary>Indexed entities and code links</summary>
          <p>Detected references do not establish authorship, results, or a verified implementation.</p>
          {([
            ["Organizations", evidence.indexed.organizations], ["People", evidence.indexed.people], ["Benchmarks", evidence.indexed.benchmarks],
          ] as const).map(([group, entities]) => entities.length ? <ul className="stack-list" aria-label={group} key={group}>
            {entities.map(({ id, label, location }) => <li key={id}><strong>{label}</strong> — {location ? <>matched <q>{location.quote}</q> in the indexed {location.field}</> : "no matching phrase located in the displayed text"}.</li>)}
          </ul> : null)}
          {evidence.indexed.code.length ? <ul className="stack-list">{evidence.indexed.code.map((href) => <li key={href} className={trace.model}><a href={href} target="_blank" rel="noopener noreferrer">{new URL(href).hostname}{new URL(href).pathname}<span className="sr-only"> (opens in a new tab)</span></a></li>)}</ul> : null}
        </details> : null}
      </section>

      <section className={trace.section} aria-labelledby="assessment">
        <h2 id="assessment" tabIndex={-1} className="research-anchor">{story.inScope ? "Why it matched" : "Index assessment"}</h2>
        <p>{explanation.origin === "unavailable" ? `${EXPLANATION_LABEL.unavailable}.` : <><strong>{EXPLANATION_LABEL[explanation.origin]}:</strong> {explanation.text}</>}</p>
        {strongestMatch ? <p><strong>{strongestMatch.labels.join(" / ")}:</strong> matched <q>{strongestMatch.phrase}</q>.</p> : null}
        <p className={trace.meta}><strong>Category:</strong> {story.paperRigor.paperKind.label}</p>
        <p className={trace.meta}>{headlineOnlyReporting ? "This classification uses the headline, not the full reporting." : "A match does not verify the source’s claims or establish independent corroboration."}</p>
        {readingNote ? <details className="advanced-filters-disclosure">
          <summary>Pulse’s reading of the source</summary>
          <p>{readingNote.explanation}</p>
          <p><strong>Limit:</strong> {readingNote.limit}</p>
          <a href={`/pulse#${readingNote.anchor}`}>Read the analysis and primary citation</a>
        </details> : null}
      </section>

      <section className={trace.section} aria-labelledby="story-evidence">
        <h2 id="story-evidence">Evidence trail</h2>
        <details className={trace.disclosure}>
          <summary>Score breakdown</summary>
          <section className={trace.detailBody} aria-labelledby="decision-heading">
            <h3 id="decision-heading" tabIndex={-1} className="research-anchor">Index scores</h3>
            <StoryScoreFacts story={story} layout="grid" />
            <p className={trace.meta}>{SCORE_LIMIT} <a href={SCORE_GUIDE_HREF}>Read the scoring guide</a>.</p>
            <p className={trace.meta}>The shortlist uses scope and the recorded assessment, not the Best composite.</p>
            <h4>Ranking points</h4>
            <CompositePoints score={getBestStoryScoreBreakdown(story)} />
            <p className={trace.meta}>Feed counts and votes add no ranking points.</p>
            <p><strong>{story.paperRigor.paperKind.label}:</strong> {story.paperRigor.paperKind.why}</p>
            {!headlineOnlyReporting ? <p className={trace.meta}>Indexed evidence level: {story.evidenceLevel}</p> : null}
            {topicMatches.length > 0 ? <details className="advanced-filters-disclosure">
              <summary>All matched topics</summary>
              <ul className="stack-list">{evidence.indexed.topics.map(({ id, labels, matches }) => (
                <li className="stack-row slot-text-sm" key={id}><strong>{labels.join(" / ")}</strong>: {matches.map(({ phrase, location }) => location ? `“${location.quote}” (indexed ${location.field})` : `“${phrase}” (not located in the displayed text)`).join(", ")}.</li>
              ))}</ul>
            </details> : null}
            {story.paperRigor.presentMarkers.length > 0 ? <details className="advanced-filters-disclosure">
              <summary>Evidence markers in the indexed text</summary>
              <p>These excerpts show what the rules picked up, not whether the full publication supports its claims.</p>
              <ul className="stack-list">{story.paperRigor.presentMarkers.map(({ id, label, snippet }) => (
                <li className="stack-row slot-text-sm" key={id}><strong>{label}.</strong> {snippet || "No excerpt is available for this marker."}</li>
              ))}</ul>
            </details> : null}
            {story.why.length > 0 ? <details className="advanced-filters-disclosure">
              <summary>Significance contributions</summary>
              <ul className="stack-list">{story.why.map((factor, index) => (
                <li className="stack-row slot-text-sm" key={`${factor.factor}-${index}`}><strong>{factor.points > 0 ? "+" : ""}{factor.points} · {factor.factor}</strong> — {factor.detail}</li>
              ))}</ul>
            </details> : null}
          </section>
        </details>
        <details className={trace.disclosure}>
          <summary>Timeline and feed receipts</summary>
          <StoryTimeline story={story} />
        </details>
        <details className={trace.disclosure}>
          <summary>Recorded verdicts</summary>
          <RecordedAssessment story={story} evidence={evidence} />
          {assessmentNote.origin !== "unavailable" && explanation.origin !== "unavailable" && assessmentNote.text !== explanation.text ? <details className="advanced-filters-disclosure">
            <summary>Recorded assessment note</summary>
            <p>Kept as originally recorded; numbers may reflect earlier scoring rules.</p>
            <p><strong>{EXPLANATION_LABEL[assessmentNote.origin]}:</strong> {assessmentNote.text} {story.aiModel ? `(${story.aiModel})` : ""}</p>
          </details> : null}
        </details>
        {inspection ? <p className={trace.meta}><a href={`${inspection.page}#evidence-decision`}>Inspect the indexed passage</a> to run a new check, separate from the stored decision.</p> : null}
      </section>

      <section className={trace.section} aria-labelledby="related-research">
        <h2 id="related-research" tabIndex={-1} className="research-anchor">Related reading</h2>
        <RelatedResearch story={story} returnTo={feedReturn} />
      </section>

      <footer className={trace.section}>
        <StoryReviewHandoff storyId={story.id} returnTo={returnTo} signedIn={Boolean(user)} />
        <StoryActionsBar
          storyId={story.id}
          returnTo={returnTo}
          initialVotes={story.votes}
          initialVoted={story.voted}
          initialSaved={story.saved}
          signedIn={Boolean(user)}
          showProvenanceLink={false}
        />
      </footer>
    </article>
  );
}
