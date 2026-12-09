import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InteractivePaperFigure } from "@/components/interactive-paper-figure";
import { StoryActionsBar } from "@/components/story-actions-bar";
import { getCurrentUser } from "@/lib/auth";
import { safeFeedReturn } from "@/lib/feed-return";
import { SourceKindSchema } from "@/lib/schemas";
import { SCORE_GUIDE_HREF, SCORE_LIMIT, STORY_SCORE_LABELS } from "@/lib/score-reading";
import { getStoryById } from "@/lib/stories";
import { cleanDisplaySummary } from "@/lib/text";

const dateTimeFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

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
  const user = await getCurrentUser().catch(() => null);
  const story = await getStoryById(id, user?.id);

  if (!story) notFound();

  const returnTo = `/stories/${story.id}?returnTo=${encodeURIComponent(feedReturn)}`;
  const leadKind = SourceKindSchema.catch("papers").parse(story.sources[0]?.kind);
  const indexedSummary = cleanDisplaySummary(story.summary).text;
  const sourceHost = URL.parse(story.url)?.hostname;
  const isNewsIndex = sourceHost === "news.google.com";
  const isRuleBased = story.aiModel === "tier0-ontology" || story.aiModel === "tier0-ontology-fallback";
  const matchedTopics = story.topics.filter((topic) => topic.matched.length > 0);
  const headlineOnlyReporting = isNewsIndex && !indexedSummary;

  return (
    <>
      <p className="provenance-back-row">
        <Link href={feedReturn} className="mono-kicker no-underline">
          ← Return to {feedReturn.startsWith("/saved") ? "saved stories" : "research feed"}
        </Link>
      </p>

      <article className="panel-card elevated-plate slot-mb-lg">
        <div className="story-header-row slot-mb-sm">
          <div className="story-kicker">
            <span>{headlineOnlyReporting ? "Indexed news headline" : story.updateType}</span>
            {!headlineOnlyReporting && <><span className="kicker-sep" aria-hidden="true">·</span><span>{story.evidenceLevel}</span></>}
            <span className="kicker-sep">·</span>
            <time dateTime={story.publishedAt.toISOString()}>
              {dateTimeFormat.format(story.publishedAt)} UTC
            </time>
          </div>

        </div>

        <h1 className="provenance-headline">{story.title}</h1>

        {story.authors && <p className="provenance-authors">Authors: {story.authors}</p>}
        <section aria-labelledby="evidence-heading">
          <h2 id="evidence-heading" className="slot-subcard-title">What this record can tell you</h2>
          <p className="story-summary"><strong>{indexedSummary ? "Indexed summary:" : "Headline only:"}</strong> {indexedSummary || "No summary was recorded. This record does not describe the underlying claim beyond the headline."}</p>
          <p><strong>Source:</strong> {isNewsIndex ? "This Google News link may not reach the publisher. No direct publisher URL is recorded." : sourceHost ? `Recorded destination: ${sourceHost}.` : "The destination could not be identified from the recorded URL."}</p>
          <nav aria-label="On this story" className="story-reading-links">
            <a href="#assessment">Why it matched <span aria-hidden="true">↓</span></a>
            <a href="#decision-heading">Score breakdown <span aria-hidden="true">↓</span></a>
          </nav>
        </section>

        <section aria-labelledby="assessment">
          <h2 id="assessment" tabIndex={-1} className="slot-subcard-title">Assessment at a glance</h2>
          <dl className="story-assessment-summary">
            <dt>Why it matched</dt>
            <dd>{matchedTopics.length > 0 ? <>{matchedTopics.slice(0, 2).map((topic) => `${topic.label} (“${topic.matched[0]}”)`).join("; ")}. These are phrase matches, not findings.</> : (story.scopeReason || "No scope explanation recorded.")}</dd>
            <dt>Why this category?</dt>
            <dd><strong>{story.paperRigor.paperKind.label}</strong>. {story.paperRigor.paperKind.id === "research-note" && <>This broad category includes discussion posts and personal accounts; it does not establish that the author reported a research finding. </>}Index explanation: {story.paperRigor.paperKind.why}</dd>
            <dt>{STORY_SCORE_LABELS.significance}</dt>
            <dd><strong>{story.significanceScore}/100</strong>. {indexedSummary ? "Based on signals such as source type, update type, and matched topics. It does not verify the claim." : "No summary was recorded, so this score is based on limited information."} <a href="#decision-heading">See score breakdown</a>.</dd>
            <dt>What wasn&apos;t verified</dt>
            <dd>{headlineOnlyReporting ? "The index has not established what the reporting says beyond the headline or whether it documents a research advance." : "The index has not verified that the source supports its claims or that another source independently corroborates them."}</dd>
          </dl>
          <div className="provenance-primary-cta">
            <a href={story.url} target="_blank" rel="noopener noreferrer" className="btn-primary btn-small">
              {isNewsIndex ? "Open Google News link" : "Open source"} <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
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

      <section aria-labelledby="coverage-heading">
        <h2 id="coverage-heading" className="section-heading">Feed indexing ({story.sources.length} {story.sources.length === 1 ? "feed" : "feeds"})</h2>
        <p>Indexing in multiple feeds does not establish independent reporting or agreement on any claim. Source labels describe the feed, not verified independence for this story.</p>
        {story.sources.length === 0 ? <p>No indexing feed was recorded.</p> : (
          <ul className="stack-list">
            {story.sources.map((src, index) => (
              <li key={src.sourceId} className={`stack-row${index === 0 ? " highlighted" : ""}`}>
                <div className="provenance-source-row">
                  <div>
                    <a href={src.url} target="_blank" rel="noopener noreferrer" className="provenance-source-link">{src.outlet ? `${src.outlet} (via ${src.name})` : src.name} ↗</a>
                    <span className="provenance-source-meta">[{src.roleLabel} · {src.reviewLabel}]</span>
                  </div>
                  <span className="mono-kicker">{index === 0 ? `First indexed ${dateTimeFormat.format(src.firstSeenAt)} UTC` : `+${src.lagMinutes} min lag`}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel-card slot-mb-lg" aria-labelledby="decision-heading">
        <h2 id="decision-heading" tabIndex={-1} className="slot-subcard-title research-anchor">Score breakdown</h2>
        <p>{SCORE_LIMIT} <a href={SCORE_GUIDE_HREF}>How to read index scores</a>.</p>
        <dl className="story-score-grid">
          <div><dt>{STORY_SCORE_LABELS.significance}</dt><dd>{story.significanceScore}/100</dd></div>
          <div><dt>{STORY_SCORE_LABELS.rigor}</dt><dd>{story.rigorScore}/100</dd></div>
          <div><dt>{STORY_SCORE_LABELS.composite}</dt><dd>{story.bestScore}/100</dd></div>
          <div><dt>{STORY_SCORE_LABELS.assessment}</dt><dd>{story.aiScore === null ? "Not recorded" : `${story.aiScore.toFixed(1)}/10`}</dd></div>
        </dl>
        {story.aiReason && <p><strong>{isRuleBased ? "Rule-based assessment note" : "Recorded assessment note"}:</strong> {story.aiReason} {story.aiModel ? `(${story.aiModel})` : ""}</p>}
        {story.topics.length > 0 && <ul className="stack-list">{story.topics.filter((topic) => topic.matched.length > 0).map((topic) => (
          <li className="stack-row slot-text-sm" key={topic.id}><strong>{topic.label}</strong>: matched {topic.matched.join(", ")}{topic.via ? ` · via ${topic.via}` : ""}</li>
        ))}</ul>}
        {story.why.length > 0 && <><h3>Significance contributions</h3><ul className="stack-list">{story.why.map((factor, index) => (
          <li className="stack-row slot-text-sm" key={`${factor.factor}-${index}`}><strong>{factor.points > 0 ? "+" : ""}{factor.points} · {factor.factor}</strong> — {factor.detail}</li>
        ))}</ul></>}
        <p>Composite ranking combines available assessment, significance, rigor and a hype discount. Feed counts do not add points. Missing assessments contribute no assessment points; existing assessments may reflect older rules.</p>
      </section>

      {story.aiTrail.length > 0 && (
        <section className="panel-card slot-mb-lg" aria-labelledby="cascade-heading">
          <span className="mono-kicker">3-TIER EVALUATION CASCADE</span>
          <h2 id="cascade-heading" className="slot-subcard-title">
            Recorded Assessment Trail
          </h2>
          <details className="advanced-filters-disclosure">
            <summary>Show recorded verdicts and technical details</summary>
            <p>The confidence number describes how strongly a rule or model favored that verdict. It is neither a calibrated probability nor confidence that the claims are true. Human consensus is shown when recorded.</p>
            <ul className="stack-list">
              {story.aiTrail.map((step, idx) => (
                <li key={`${step.tier}-${idx}`} className="stack-row slot-text-sm">
                  <strong>Tier {step.tier}</strong> ({step.model ?? "deterministic ontology"}) →{" "}
                  <span className="landmark-seal">{step.verdict}</span> · verdict confidence{" "}
                  {Math.round(step.confidence * 100)}%{step.note ? ` · ${step.note}` : ""}
                </li>
              ))}
            </ul>
          </details>
        </section>
      )}

      <section className="slot-mb-xl" aria-labelledby="interactive-audit-heading">
        <h2 id="interactive-audit-heading" className="section-heading">Explore the scoring signals</h2>
        <details className="advanced-filters-disclosure smooth-disclosure">
          <summary>Open interactive paper inspector</summary>
          <InteractivePaperFigure initialTitle={story.title} initialSummary={story.summary} initialUrl={story.url} initialKind={leadKind} initialSources={story.sources.length || 1} editable />
        </details>
      </section>
    </>
  );
}
