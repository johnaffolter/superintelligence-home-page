import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InteractivePaperFigure } from "@/components/interactive-paper-figure";
import { StoryActionsBar } from "@/components/story-actions-bar";
import { getCurrentUser } from "@/lib/auth";
import { safeFeedReturn } from "@/lib/feed-return";
import { SourceKindSchema } from "@/lib/schemas";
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

  return (
    <>
      <p className="provenance-back-row">
        <Link href={feedReturn} className="mono-kicker no-underline">
          ← Return to {feedReturn === "/saved" ? "saved stories" : "research feed"}
        </Link>
      </p>

      <article className="panel-card elevated-plate slot-mb-lg">
        <div className="story-header-row slot-mb-sm">
          <div className="story-kicker">
            <span>{story.updateType}</span>
            <span className="kicker-sep">·</span>
            <span>{story.evidenceLevel}</span>
            <span className="kicker-sep">·</span>
            <time dateTime={story.publishedAt.toISOString()}>
              {dateTimeFormat.format(story.publishedAt)} UTC
            </time>
          </div>

          <div className="story-telemetry">
            <span className="landmark-seal">Composite {story.bestScore}/100</span>
            <span className="metric-pill">
              <span className="metric-pill-label">Sig</span>
              <strong className="metric-pill-val">{story.significanceScore}</strong>
            </span>
            <span className="metric-pill">
              <span className="metric-pill-label">Rigor</span>
              <strong className="metric-pill-val">{story.rigorScore}</strong>
            </span>
          </div>
        </div>

        <h1 className="provenance-headline">
          <a href={story.url} target="_blank" rel="noopener noreferrer" className="no-underline">
            {story.title} ↗
          </a>
        </h1>

        {story.authors && <p className="provenance-authors">Authors: {story.authors}</p>}
        {cleanDisplaySummary(story.summary).text && (
          <p className="story-summary">{cleanDisplaySummary(story.summary).text}</p>
        )}

        {story.aiScore !== null && (
          <div className="ai-assessment slot-mt-sm">
            <span className="ai-score-chip">Assessment {story.aiScore}/10</span>
            <span className="ai-reason-text">{story.aiReason}</span>
          </div>
        )}

        <div className="provenance-primary-cta">
          <a href={story.url} target="_blank" rel="noopener noreferrer" className="btn-primary btn-small">
            Read original publication ↗
          </a>
        </div>

        <StoryActionsBar
          storyId={story.id}
          returnTo={returnTo}
          initialVotes={story.votes}
          initialVoted={story.voted}
          initialSaved={story.saved}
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

      <section className="slot-mb-xl" aria-labelledby="interactive-audit-heading">
        <h2 id="interactive-audit-heading" className="section-heading slot-mt-0">
          Interactive Manuscript Attribution &amp; Rigor Audit
        </h2>
        <details className="advanced-filters-disclosure smooth-disclosure">
          <summary>Explore the interactive audit</summary>
          <InteractivePaperFigure
            initialTitle={story.title}
            initialSummary={story.summary}
            initialUrl={story.url}
            initialKind={leadKind}
            initialSources={story.sources.length || 1}
            editable={true}
          />
        </details>
      </section>

      <section className="panel-card slot-mb-lg" aria-labelledby="decision-heading">
        <span className="mono-kicker">SCORE AND EVIDENCE</span>
        <h2 id="decision-heading" className="slot-subcard-title">How this story was assessed</h2>
        <p>Significance and rigor are heuristic scores out of 100; the assessment is out of 10. Topic tags are phrase matches, not semantic claim relationships. Scores, proof indicators and claim markers are not verification; check the original text. Legacy stored scores and assessments may reflect earlier rules.</p>
        <p><strong>Scope:</strong> {story.scopeReason || "No scope explanation recorded."}</p>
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
          <p>Confidence is the assessor&apos;s estimate, not verified evidence or a calibrated probability. Human consensus is shown when recorded.</p>
          <ul className="stack-list">
            {story.aiTrail.map((step, idx) => (
              <li key={`${step.tier}-${idx}`} className="stack-row slot-text-sm">
                <strong>Tier {step.tier}</strong> ({step.model ?? "deterministic ontology"}) →{" "}
                <span className="landmark-seal">{step.verdict}</span> · confidence{" "}
                {Math.round(step.confidence * 100)}%{step.note ? ` · ${step.note}` : ""}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="coverage-heading">
        <h2 id="coverage-heading" className="section-heading">
          Feed Indexing Timeline ({story.sources.length}{" "}
          {story.sources.length === 1 ? "source" : "sources"})
        </h2>
        <p>Indexing in multiple feeds does not establish independent reporting or agreement on any claim. Source labels describe the feed, not verified independence for this story.</p>
        <ul className="stack-list">
          {story.sources.map((src, index) => (
            <li key={src.sourceId} className={`stack-row${index === 0 ? " highlighted" : ""}`}>
              <div className="provenance-source-row">
                <div>
                  <a href={src.url} target="_blank" rel="noopener noreferrer" className="provenance-source-link">
                    {src.outlet ? `${src.outlet} (via ${src.name})` : src.name} ↗
                  </a>
                  <span className="provenance-source-meta">
                    [{src.roleLabel} · {src.reviewLabel} · {src.independence}]
                  </span>
                </div>
                <span className="mono-kicker">
                  {index === 0
                    ? `First indexed ${dateTimeFormat.format(src.firstSeenAt)} UTC`
                    : `+${src.lagMinutes} min lag`}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
