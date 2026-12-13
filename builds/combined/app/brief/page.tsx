import type { Metadata } from "next";
import Link from "next/link";
import { DailyEdition } from "@/components/daily-edition";
import { RouteHero } from "@/components/route-hero";
import { WeeklyDigestSection } from "@/components/weekly-digest";
import { PublicFeedBusyError } from "@/lib/db";
import { ALIGNMENT_FEED_HREF } from "@/lib/editorial";
import { describeResearchPool, getResearchBrief } from "@/lib/research-intake";
import { SCORE_GUIDE_HREF, STORY_SCORE_LABELS } from "@/lib/score-reading";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Daily Research Brief",
  description: "Read the daily AI research brief and weekly editor’s digest, with original sources, evidence notes, and a copyable newsletter draft.",
};

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export default async function BriefPage() {
  const brief = await getResearchBrief().catch((error: unknown) => {
    if (error instanceof PublicFeedBusyError) return null;
    throw error;
  });
  if (!brief) {
    return <>
      <RouteHero route="brief" primary={false} related={[]} />
      <section className="panel-card" aria-labelledby="brief-unavailable">
        <h2 id="brief-unavailable" className="panel-card-heading">The research brief is busy</h2>
        <p className="panel-card-lede">The latest picks could not load. Try again or browse the sources.</p>
        <nav className="story-reading-links" aria-label="Research brief recovery">
          <a href="/brief">Retry the brief</a>
          <Link href="/sources">Browse indexed feeds</Link>
        </nav>
      </section>
    </>;
  }
  const { daily, weekly, candidatePool } = brief.intake;

  return (
    <>
      <RouteHero route="brief" />
      <DailyEdition edition={daily} />
      <WeeklyDigestSection digest={weekly} />
      <details className="advanced-filters-disclosure">
        <summary>Selection and scoring notes</summary>
        <p className="section-lede">{describeResearchPool(candidatePool)}</p>
        <nav className="story-reading-links" aria-label="Research brief resources">
          <Link href="/review">How stories are chosen</Link>
          <Link href={SCORE_GUIDE_HREF}>How to read index scores</Link>
          <Link href={ALIGNMENT_FEED_HREF}>Browse Alignment &amp; Control</Link>
        </nav>
      </details>

      <section className="panel-card" aria-labelledby="brief-pulse-heading">
        <h2 id="brief-pulse-heading" className="panel-card-heading">Go deeper with Pulse</h2>
        <p className="panel-card-lede">The brief tells you what entered the reading queue. Pulse shows what the indexed evidence can support, what to check in the original, and which daily jobs actually ran.</p>
        <a href="/pulse#live-desk" className="research-text-link">Open the live research desk →</a>
      </section>

      <section aria-labelledby="landmarks-heading">
        <h2 id="landmarks-heading" className="section-heading">
            Notable research across the index
        </h2>
        <p className="section-lede">Selected from the full index by heuristic significance, not independently verified importance. Publication dates may be older.</p>
        {brief.landmarks.length === 0 ? (
          <p className="empty-state">No stories available yet.</p>
        ) : (
          <ul className="stack-list">
            {brief.landmarks.map((item) => (
              <li key={item.id} className="stack-row highlighted">
                <div className="stack-row-head">
                  <span className="sig-badge landmark">{STORY_SCORE_LABELS.significance} {item.significanceScore}/100</span>
                  <span className="stack-row-meta">
                    {item.sourceCount} indexed {item.sourceCount === 1 ? "feed" : "feeds"} ·{" "}
                    {dateFormat.format(new Date(item.publishedAt))}
                  </span>
                </div>
                <h3 className="stack-row-title">
                  <Link href={`/stories/${item.id}`}>{item.title}</Link>
                </h3>
                <div className="stack-row-foot">
                  <span>{item.topics.join(" · ")}</span>
                  <a href={item.url} target="_blank" rel="noopener noreferrer">Open source ↗</a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <details className="advanced-filters-disclosure">
        <summary>Index totals and recent count</summary>
        <p className="field-hint">The recent story count uses the stated period; the other totals and average score cover the full index. They do not establish corroboration or research progress.</p>
        <section className="panel-grid" aria-label="Index totals">
          <div className="stat-card"><div className="stat-value">{brief.totals.storiesThisWeek}</div><div className="stat-label">Stories in past {brief.windowDays} days</div></div>
          <div className="stat-card"><div className="stat-value">{brief.totals.activeSources}</div><div className="stat-label">Contributing feeds</div></div>
          <div className="stat-card"><div className="stat-value">{brief.totals.multiSourceCount}</div><div className="stat-label">Stories indexed in multiple feeds</div></div>
          <div className="stat-card"><div className="stat-value">{brief.totals.avgSignificance}/100</div><div className="stat-label">Mean heuristic significance</div></div>
        </section>
      </details>

      <section aria-labelledby="velocity-heading">
        <h2 id="velocity-heading" className="section-heading">
          Topic activity ({brief.windowDays}-day window vs. prior period)
        </h2>
        <p className="section-lede">Counts reflect indexed entries and phrase matches, not research progress or the importance of a topic.</p>
        <div className="panel-grid">
          {brief.topicVelocity.map((t) => (
            <Link
              key={t.id}
              href={`/?topic=${encodeURIComponent(t.id)}`}
              className="panel-card velocity-card"
            >
              <div className="velocity-card-title">{t.label}</div>
              <div className="velocity-card-row">
                <span className="stat-value velocity-card-val">
                  {t.thisWeek}
                </span>
                <span className={t.delta > 0 ? "velocity-delta-pos" : "velocity-delta-neg"}>
                  {t.delta > 0 ? `+${t.delta}` : t.delta} vs prior ({t.prevWeek})
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <div className="panel-grid">
        <section className="panel-card" aria-labelledby="singles-heading">
          <h2 id="singles-heading" className="panel-card-heading">
            Higher-scoring items indexed by one feed
          </h2>
          <p className="panel-card-lede">
            Higher-scoring items indexed by one feed. A single indexed feed does not mean the work was not covered elsewhere.
          </p>
          <ul className="stack-list">
            {brief.singleSourceFinds.map((s) => (
              <li key={s.id} className="stack-row">
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="source-link-title">
                  {s.title}
                </a>
                <div className="stack-row-submeta">
                  {s.sourceName} · {s.significanceScore}/100 · <Link href={`/stories/${s.id}`}>Breakdown</Link>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel-card" aria-labelledby="bench-heading">
          <h2 id="bench-heading" className="panel-card-heading">
            Detected benchmark mentions
          </h2>
          <p className="panel-card-lede">
            Scanned {brief.benchmarkSample.examined} of the newest eligible index entries (limit {brief.benchmarkSample.limit}; no date cutoff) for benchmark names and nearby numbers. These are text matches, not verified benchmark results.
          </p>
          {brief.benchmarkMentions.length === 0 ? (
            <p className="stack-row-note">No benchmark mentions detected in the sampled stories.</p>
          ) : (
            <ul className="stack-list">
              {brief.benchmarkMentions.map((b) => (
                <li key={b.id} className="stack-row bench-row">
                  <strong>{b.label}</strong>
                  <span className="stack-row-meta">
                    {b.mentions} {b.mentions === 1 ? "story" : "stories"}
                    {b.bestRawScore ? ` · ${b.bestRawScore}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
