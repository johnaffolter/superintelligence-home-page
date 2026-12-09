import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RecordedAssessment } from "@/components/recorded-assessment";
import { RelatedResearch } from "@/components/related-research";
import { StoryScoreFacts } from "@/components/story-score-facts";
import { CompositePoints } from "@/components/score-explanation";
import { StoryActionsBar } from "@/components/story-actions-bar";
import { StoryTimeline } from "@/components/story-timeline";
import { StreamedAnchorFocus } from "@/components/streamed-anchor-focus";
import trace from "@/components/story-trace.module.css";
import { getBestStoryScoreBreakdown } from "@/lib/analysis";
import { buildAssessmentEvidence } from "@/lib/assessment-evidence";
import { getCurrentUser } from "@/lib/auth";
import { ALIGNMENT_FEED_HREF, DAILY_INTAKE_HREF, WEEKLY_DIGEST_HREF } from "@/lib/editorial";
import { safeFeedReturn } from "@/lib/feed-return";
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
    : feedReturn.startsWith("/saved") ? "saved stories" : "research feed";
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

  return (
    <>
      <p className="provenance-back-row">
        <a href={feedReturn} className="mono-kicker no-underline">
          ← Return to {returnLabel}
        </a>
      </p>

      <article className="panel-card elevated-plate slot-mb-lg">
        <StreamedAnchorFocus targets={["assessment", "evidence-heading", "decision-heading", "cascade-heading"]} />
        <div className="story-header-row slot-mb-sm">
          <div className="story-kicker">
            <span>{headlineOnlyReporting ? "Indexed news headline" : story.updateType}</span>
            {!headlineOnlyReporting && <><span className="kicker-sep" aria-hidden="true">·</span><span>{story.evidenceLevel}</span></>}
            <span className="kicker-sep">·</span>
            <span><time dateTime={story.publishedAt.toISOString()}>{publicationDate.format(story.publishedAt)}</time> UTC</span>
          </div>
        </div>

        <h1 className="provenance-headline">{story.title}</h1>
        {story.authors && <p className="provenance-authors">Authors: {story.authors}</p>}
        <nav aria-label="In this story" className={trace.nav}>
          <a href="#evidence-heading">Source</a>
          <a href="#assessment">Index decision</a>
          <a href="#decision-heading">Scores</a>
          <a href="#coverage-heading">Timeline</a>
          <a href="#related-research">Related reading</a>
        </nav>
        <section className="reading-section" aria-labelledby="evidence-heading">
          <h2 id="evidence-heading" tabIndex={-1} className="slot-subcard-title research-anchor">What the source says</h2>
          <p className="story-summary"><strong>{indexedSummary.wasTocBoilerplate ? "Indexed section outline:" : indexedSummary.text ? "Indexed summary:" : "Headline only:"}</strong> {indexedSummary.text || "No summary was recorded. The headline alone is not enough to explain the claim or assess its evidence."}</p>
          <p>{isNewsIndex ? "This link goes to Google News. No direct publisher URL is recorded." : sourceUrl ? `Recorded source: ${sourceUrl.hostname}.` : "No usable public source link is recorded."}</p>
          {sourceUrl ? <a href={sourceUrl.href} target="_blank" rel="noopener noreferrer" className="btn-primary btn-small">
            {isNewsIndex ? "Open Google News link" : "Read the source"} <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span>
          </a> : null}
          {evidence.indexed.code.length || evidence.indexed.organizations.length || evidence.indexed.people.length || evidence.indexed.benchmarks.length ? <details className="advanced-filters-disclosure">
            <summary>Indexed entities and code links</summary>
            <p>These references were detected by the index. They do not establish authorship, a benchmark result, or a verified implementation.</p>
            {([
              ["Organizations", evidence.indexed.organizations], ["People", evidence.indexed.people], ["Benchmarks", evidence.indexed.benchmarks],
            ] as const).map(([group, entities]) => entities.length ? <ul className="stack-list" aria-label={group} key={group}>
              {entities.map(({ id, label, location }) => <li key={id}><strong>{label}</strong> — {location ? <>matched <q>{location.quote}</q> in the indexed {location.field}</> : "no matching phrase located in the displayed text"}.</li>)}
            </ul> : null)}
            {evidence.indexed.code.length ? <ul className="stack-list">{evidence.indexed.code.map((href) => <li key={href} className={trace.model}><a href={href} target="_blank" rel="noopener noreferrer">{new URL(href).hostname}{new URL(href).pathname}<span className="sr-only"> (opens in a new tab)</span></a></li>)}</ul> : null}
          </details> : null}
        </section>

        <section className="reading-section" aria-labelledby="assessment">
          <h2 id="assessment" tabIndex={-1} className="slot-subcard-title research-anchor">Why the index classified it this way</h2>
          {readingNote ? (
            <div className="reading-source-note">
              <p><strong>Pulse’s reading of this publication:</strong> {readingNote.explanation}</p>
              <p><strong>What this does not show:</strong> {readingNote.limit}</p>
              <a href={`/pulse#${readingNote.anchor}`}>Read Pulse’s analysis and primary citation</a>
            </div>
          ) : (
            <p>{headlineOnlyReporting ? "Without the article text, the index can explain why the headline matched, not what the reporting establishes." : "There is no editorial analysis for this record. The index can explain why it was classified this way, not whether its claims hold."}</p>
          )}
          <dl className="story-assessment-summary">
            <dt>Why it matched</dt>
            <dd>{explanation.origin === "unavailable" ? `${EXPLANATION_LABEL.unavailable}.` : <><strong>{EXPLANATION_LABEL[explanation.origin]}:</strong> {explanation.text}</>}</dd>
            {topicMatches.length ? <>
              <dt>How the index groups it</dt>
              <dd><ul className="reading-topic-list">{topicMatches.slice(0, 2).map(({ id, labels, phrase, meaning }) => (
                <li key={id}><strong>{labels.join(" / ")}</strong> — matched “{phrase}”. {meaning}</li>
              ))}</ul>These are phrase matches, not findings.</dd>
            </> : null}
            <dt>Why this category?</dt>
            <dd><strong>{story.paperRigor.paperKind.label}</strong>. {story.paperRigor.paperKind.why}</dd>
            <dt>What wasn&apos;t verified</dt>
            <dd>{headlineOnlyReporting ? "The index has not established what the reporting says beyond the headline." : "The index has not verified the claims in the full source or whether another source independently corroborates them."}</dd>
          </dl>
          <nav aria-label="Inspect the index decision" className="story-reading-links">
            {story.aiTrail.length > 0 ? <a href="#cascade-heading">Recorded verdicts <span aria-hidden="true">↓</span></a> : null}
            <a href="#decision-heading">Score breakdown <span aria-hidden="true">↓</span></a>
          </nav>
        </section>

        <StoryActionsBar
          storyId={story.id}
          returnTo={returnTo}
          initialVotes={story.votes}
          initialVoted={story.voted}
          initialSaved={story.saved}
          signedIn={Boolean(user)}
          showProvenanceLink={false}
        />

        {user ? (
          <details className="flag-details">
            <summary>Rating or scope looks wrong? Submit to community review queue</summary>
            <form method="post" action={`/api/stories/${story.id}/flag`} className="flag-form">
              <input type="hidden" name="returnTo" value="/queue" />
              <label htmlFor="flag-reason" className="label">
                What looks wrong
              </label>
              <input
                id="flag-reason"
                name="reason"
                type="text"
                required
                minLength={4}
                maxLength={200}
                placeholder="e.g. Narrow medical segmentation paper without AGI/alignment relevance"
              />
              <button type="submit" className="btn-secondary btn-small">
                Send to review queue
              </button>
            </form>
          </details>
        ) : null}
      </article>

      <StoryTimeline story={story} />

      <section className="panel-card slot-mb-lg reading-section" aria-labelledby="related-research">
        <h2 id="related-research" tabIndex={-1} className="slot-subcard-title research-anchor">Related reading</h2>
        <RelatedResearch story={story} returnTo={feedReturn} />
      </section>

      <section className="panel-card slot-mb-lg" aria-labelledby="decision-heading">
        <h2 id="decision-heading" tabIndex={-1} className="slot-subcard-title research-anchor">Score breakdown</h2>
        <p>{SCORE_LIMIT} <a href={SCORE_GUIDE_HREF}>How to read index scores</a>.</p>
        <StoryScoreFacts story={story} layout="grid" />
        <p className="field-hint">The shortlist uses the recorded assessment and scope, not the Best composite.</p>
        <nav className="story-reading-links" aria-label="Assessment trace"><a href="#cascade-heading">Read the verdict trail <span aria-hidden="true">↓</span></a></nav>
        <h3>How the composite adds up</h3>
        <CompositePoints score={getBestStoryScoreBreakdown(story)} />
        <p>These are the current ranking points from this index record. The historical rule inputs, model decisions, and missing receipts are listed separately under <a href="#cascade-heading">recorded verdicts</a>. Feed counts and votes add no ranking points.</p>
        {inspection ? <p><a href={`${inspection.page}#evidence-decision`}>Run the rubric on the indexed passage</a>. This opens a separate practice review, not the recorded score.</p> : null}
        {assessmentNote.origin !== "unavailable" && explanation.origin !== "unavailable" && assessmentNote.text !== explanation.text && <details className="advanced-filters-disclosure">
          <summary>Read the recorded assessment note</summary>
          <p>This note is kept as originally recorded. Its numbers may reflect earlier scoring rules.</p>
          <p><strong>{EXPLANATION_LABEL[assessmentNote.origin]}:</strong> {assessmentNote.text} {story.aiModel ? `(${story.aiModel})` : ""}</p>
        </details>}
        {topicMatches.length > 0 && <details className="advanced-filters-disclosure">
          <summary>Show all matched topics</summary>
          <ul className="stack-list">{evidence.indexed.topics.map(({ id, labels, matches }) => (
            <li className="stack-row slot-text-sm" key={id}><strong>{labels.join(" / ")}</strong>: {matches.map(({ phrase, location }) => location ? `“${location.quote}” (indexed ${location.field})` : `“${phrase}” (not located in the displayed text)`).join(", ")}.</li>
          ))}</ul>
        </details>}
        {story.paperRigor.presentMarkers.length > 0 && <details className="advanced-filters-disclosure">
          <summary>Show evidence markers in the indexed text</summary>
          <p>These excerpts show what the rules picked up, not whether the full publication supports its claims.</p>
          <ul className="stack-list">{story.paperRigor.presentMarkers.map(({ id, label, snippet }) => (
            <li className="stack-row slot-text-sm" key={id}><strong>{label}.</strong> {snippet || "No excerpt is available for this marker."}</li>
          ))}</ul>
        </details>}
        {story.why.length > 0 && <><h3>Significance contributions</h3><ul className="stack-list">{story.why.map((factor, index) => (
          <li className="stack-row slot-text-sm" key={`${factor.factor}-${index}`}><strong>{factor.points > 0 ? "+" : ""}{factor.points} · {factor.factor}</strong> — {factor.detail}</li>
        ))}</ul></>}
        <nav aria-label="Continue reading" className="story-reading-links">
          <Link href={DAILY_INTAKE_HREF}>Daily research intake →</Link>
          {story.topics.some((topic) => topic.id === "alignment") ? (
            <><Link href="/pulse#alignment">Pulse’s alignment case study →</Link><Link href={ALIGNMENT_FEED_HREF}>More Alignment &amp; Control research →</Link></>
          ) : <Link href="/pulse#sample">Pulse’s evidence explainer →</Link>}
        </nav>
      </section>

      <RecordedAssessment story={story} evidence={evidence} />

    </>
  );
}
