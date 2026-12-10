import Link from "next/link";
import { dailyCap, JUDGE_MIN_SCORE } from "@/lib/assess";
import { FEED_TOPICS_ANCHOR } from "@/lib/feed-return";
import { FEED_PRESETS, serializeAtomFeedQuery, serializeFeedQuery, type FeedQuery } from "@/lib/schemas";
import { STORY_SCORE_LABELS } from "@/lib/score-reading";
import { normalizeTopicFilter, type TopicCount } from "@/lib/stories";
import { ShareMenu } from "./share-menu";
import { SubscribeMenu } from "./subscribe-menu";

export function FeedToolbar({
  query,
  totalMatching,
}: {
  query: FeedQuery;
  totalMatching: number;
}) {
  const activeTopic = normalizeTopicFilter(query.topic);
  const currentHref = serializeFeedQuery(query);
  const jsonTwinHref = `/api/stories${currentHref === "/" ? "" : currentHref.slice(1)}`;
  const atomHref = serializeAtomFeedQuery({ ...query, topic: activeTopic });

  const hasAdvancedFilter =
    query.window !== "all" || query.evidence !== "all" || query.curation !== "all";
  const activeAdvancedCount =
    (query.window !== "all" ? 1 : 0) +
    (query.evidence !== "all" ? 1 : 0) +
    (query.curation !== "all" ? 1 : 0);

  const hasCustomState =
    Boolean(activeTopic) ||
    Boolean(query.q) ||
    query.sort !== "newest" ||
    hasAdvancedFilter ||
    Boolean(query.preset);

  return (
    <section className="workspace-toolbar" aria-label="Feed filters and presets">
      <form key={currentHref} method="get" action="/#results" className="toolbar-search-zone" aria-label="Search, sort, era and rigor controls">
        {activeTopic && <input type="hidden" name="topic" value={activeTopic} />}

        <div className="primary-controls-grid">
          <label className="control-field search-field">
            <span className="field-caption">Search research</span>
            <input
              type="search"
              id="research-controls"
              className="research-anchor"
              name="q"
              defaultValue={query.q}
              placeholder="Title, author, or research topic"
              maxLength={120}
            />
          </label>

          <label className="control-field sort-field">
            <span className="field-caption">Sort by</span>
            <select name="sort" defaultValue={query.sort}>
              <option value="newest">Newest first</option>
              <option value="best">{STORY_SCORE_LABELS.composite} (/100)</option>
              <option value="significance">{STORY_SCORE_LABELS.significance} (/100)</option>
              <option value="rigor">{STORY_SCORE_LABELS.rigor} (/100)</option>
              <option value="sources">Most indexed feeds</option>
              <option value="votes">Community votes</option>
            </select>
          </label>

          <div className="apply-btn-cell">
            <button type="submit" className="btn-primary">
              Search
            </button>
          </div>
        </div>

        {/* Progressive Disclosure for Secondary Filters — never clips select options */}
        <details className="advanced-filters-disclosure smooth-disclosure" open={hasAdvancedFilter}>
          <summary>
            <span aria-hidden="true" className="disclosure-chevron" />
            <span>More filters</span>
            <span className="disclosure-hint">Era, rigor &amp; curation</span>
            {activeAdvancedCount > 0 && (
              <span className="active-filter-count">{activeAdvancedCount} active</span>
            )}
          </summary>

          <div className="advanced-controls-grid">
            <label className="control-field">
              <span className="field-caption">Historical era / window</span>
              <select name="window" defaultValue={query.window}>
                <option value="all">All eras (2015–present)</option>
                <option value="7d">Past 7 days</option>
                <option value="30d">Past 30 days</option>
                <option value="365d">Past 12 months</option>
                <option value="2026">2026 frontier</option>
                <option value="2024-2025">2024–2025 reasoning &amp; control</option>
                <option value="2022-2023">2022–2023 scaling &amp; RLHF</option>
                <option value="pre-2022">Foundational canon (2015–2021)</option>
              </select>
            </label>

            <label className="control-field">
              <span className="field-caption">Evidence signals (heuristic)</span>
              <select name="evidence" defaultValue={query.evidence}>
                <option value="all">All phrase-matched in-scope ({totalMatching})</option>
                <option value="empirical">Empirical rigor (35+/100)</option>
                <option value="safety-eval">Safety, scheming &amp; alignment evals</option>
                <option value="multi-source">Indexed in multiple feeds (2+)</option>
                <option value="formal">Formal proof mentioned</option>
              </select>
            </label>

            <label className="control-field">
              <span className="field-caption">Editorial curation threshold</span>
              <select name="curation" defaultValue={query.curation}>
              <option value="all">All eligible index stories</option>
              <option value="high-signal">High-signal (8.2+ &amp; low hype)</option>
              <option value="daily-top">Daily top {dailyCap()} ({JUDGE_MIN_SCORE.toFixed(1)}+)</option>
              </select>
            </label>
          </div>
        </details>
      </form>

      <div className="toolbar-top-bar">
        <details className="advanced-filters-disclosure">
          <summary>
            <span>Research views{query.preset ? ` · ${FEED_PRESETS.find(({ id }) => id === query.preset)?.label ?? "Preset active"}` : ""}</span>
          </summary>
          <nav className="view-lenses" aria-label="Named view presets">
            {FEED_PRESETS.map((preset) => {
              const isSelected = query.preset === preset.id || (!query.preset && !hasCustomState && preset.id === "all-si");
              return <a key={preset.id} href={`/?preset=${encodeURIComponent(preset.id)}#results`} className="lens-tab" aria-current={isSelected ? "true" : undefined} title={preset.description}>{preset.label}</a>;
            })}
          </nav>
        </details>
        <div className="utility-group">
          {hasCustomState && <Link href="/" className="btn-secondary btn-small">Reset</Link>}
          <SubscribeMenu atomHref={atomHref} />
          <ShareMenu currentHref={currentHref} jsonHref={jsonTwinHref} atomHref={atomHref} />
        </div>
      </div>

    </section>
  );
}

export function FeedTopics({ query, topicCounts }: { query: FeedQuery; topicCounts: TopicCount[] }) {
  const activeTopic = normalizeTopicFilter(query.topic);

  const activeLabel = topicCounts.find(({ id }) => id === activeTopic)?.label ?? "All topics";

  return (
    <details className="feed-topics">
      <summary id={FEED_TOPICS_ANCHOR} className="feed-disclosure-heading research-anchor">
        <span>Browse topics <span className="feed-selection">{activeLabel}</span></span>
        <span className="disclosure-chevron" aria-hidden="true" />
      </summary>
      <nav className="taxonomy-strip" aria-label="Filter by topic; counts cover the full index">
        <a
          href={`${serializeFeedQuery({ ...query, topic: "", preset: "", page: 1 })}#results`}
          className="taxonomy-chip"
          aria-current={!activeTopic ? "true" : undefined}
        >
          <span>All topics</span>
        </a>
        {topicCounts.map((t) => {
          const isCurrent = activeTopic === t.id;
          return (
            <a
              key={t.id}
              href={`${serializeFeedQuery({ ...query, topic: t.id, preset: "", page: 1 })}#results`}
              className="taxonomy-chip"
              aria-current={isCurrent ? "true" : undefined}
            >
              <span>{t.label}</span>
              <span className="taxonomy-count">{t.count}</span>
            </a>
          );
        })}
      </nav>
    </details>
  );
}
