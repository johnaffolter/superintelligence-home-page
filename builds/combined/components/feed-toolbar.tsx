import Link from "next/link";
import { dailyCap, JUDGE_MIN_SCORE } from "@/lib/assess";
import { FEED_TOPICS_ANCHOR } from "@/lib/feed-return";
import { BROWSE_TOPIC_GROUPS, getBrowseTopic, normalizeTopicFilter } from "@/lib/ontology";
import { FEED_PRESETS, getFeedPresetSelection, serializeAtomFeedQuery, serializeFeedQuery, type FeedQuery } from "@/lib/schemas";
import { STORY_SCORE_LABELS } from "@/lib/score-reading";
import { HIGH_SIGNAL_POLICY, type TopicCount } from "@/lib/stories";
import { ShareMenu } from "./share-menu";
import { SubscribeMenu } from "./subscribe-menu";

export function FeedToolbar({ query }: { query: FeedQuery }) {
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

  const presetSelection = getFeedPresetSelection(query);
  const hasCustomState = Boolean(activeTopic || query.q || query.preset) || query.sort !== "newest" || hasAdvancedFilter;

  return (
    <section className="workspace-toolbar" aria-label="Feed filters and presets">
      <div className="feed-choice-intro">
        <div><strong>Find what matters to you</strong><p>Search and filter the index, or start with a reading strategy.</p></div>
        <Link href="/saved" className="research-text-link">My saved stories <span aria-hidden="true">→</span></Link>
      </div>
      <nav className="feed-quick-choices" aria-label="Start with a reading strategy">
        <span>Start with</span>
        {FEED_PRESETS.filter(({ id }) => ["all-si", "best-stories", "empirical-papers"].includes(id)).map((preset) => (
          <a key={preset.id} href={`${serializeFeedQuery({ preset: preset.id })}#results`} aria-current={((presetSelection?.preset.id === preset.id && !presetSelection.modified) || (!hasCustomState && preset.id === "all-si")) ? "true" : undefined}>
            {preset.label}
          </a>
        ))}
        <span className="feed-quick-hint">Choosing a strategy replaces your current filters.</span>
      </nav>
      <details className="advanced-filters-disclosure" open={!hasCustomState}>
        <summary id="research-controls" className="research-anchor">Search, sort and filter{hasCustomState ? " · View has active choices" : ""}</summary>
      <form key={currentHref} method="get" action="/#results" className="toolbar-search-zone" aria-label="Search, sort and filter stories">
        <div className="primary-controls-grid">
          <label className="control-field search-field">
            <span className="field-caption">Search research</span>
            <input
              type="search"
              name="q"
              defaultValue={query.q}
              placeholder="Title, author, or research topic"
              maxLength={120}
            />
          </label>

          <label className="control-field topic-field">
            <span className="field-caption">Topic</span>
            <select name="topic" defaultValue={activeTopic}>
              <option value="">All topics</option>
              {BROWSE_TOPIC_GROUPS.map((group) => <optgroup key={group.id} label={group.label}>
                {group.topics.map((id) => <option key={id} value={id}>{getBrowseTopic(id)?.label ?? id}</option>)}
              </optgroup>)}
              {activeTopic && !BROWSE_TOPIC_GROUPS.some((group) => group.topics.some((id) => id === activeTopic)) && <option value={activeTopic}>{getBrowseTopic(activeTopic)?.label ?? activeTopic}</option>}
            </select>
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
              Apply view
            </button>
          </div>
        </div>

        {/* Progressive Disclosure for Secondary Filters — never clips select options */}
        <details className="advanced-filters-disclosure smooth-disclosure" open={hasAdvancedFilter}>
          <summary>
            <span aria-hidden="true" className="disclosure-chevron" />
            <span>Filters</span>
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
                <option value="all">Any evidence signal</option>
                <option value="empirical">Empirical rigor (35+/100)</option>
                <option value="safety-eval">Safety, scheming &amp; alignment evals</option>
                <option value="multi-source">Indexed in multiple feeds (2+)</option>
                <option value="formal">Formal proof mentioned</option>
              </select>
            </label>

            <div className="control-field">
              <label htmlFor="feed-curation" className="field-caption">Curation</label>
              <select name="curation" id="feed-curation" defaultValue={query.curation} aria-describedby={query.curation === "high-signal" ? "feed-curation-hint" : undefined}>
                <option value="all">No additional curation filter</option>
                <option value="high-signal">High-signal stories</option>
                <option value="daily-top">Daily top {dailyCap()} (assessment {JUDGE_MIN_SCORE.toFixed(1)}+/10)</option>
              </select>
              {query.curation === "high-signal" && <p id="feed-curation-hint" className="field-hint">Assessment ≥ {HIGH_SIGNAL_POLICY.minimumAssessment}/10, significance ≥ {HIGH_SIGNAL_POLICY.minimumSignificance}/100 without feed-count points, hype below {HIGH_SIGNAL_POLICY.hypeExclusiveMaximum}/100.</p>}
            </div>
          </div>
        </details>
      </form>
      </details>

      <div className="toolbar-top-bar">
        <details className="advanced-filters-disclosure">
          <summary>
            <span>Reading strategies{presetSelection ? ` · ${presetSelection.modified ? "Based on " : ""}${presetSelection.preset.label}` : ""}</span>
          </summary>
          <p className="feed-directory-note">Start with a preset, then refine it above. Choosing a preset replaces your current filters and sort; it does not change the shared index.</p>
          <nav aria-label="View presets">
            <ul className="feed-preset-list">
              {FEED_PRESETS.map((preset) => {
                const isCurrent = (presetSelection?.preset.id === preset.id && !presetSelection.modified) || (!hasCustomState && preset.id === "all-si");
                return <li key={preset.id}><a
                  href={`${serializeFeedQuery({ preset: preset.id })}#results`}
                  className="feed-directory-entry"
                  aria-current={isCurrent ? "true" : undefined}
                  aria-labelledby={`preset-label-${preset.id}`}
                  aria-describedby={`preset-description-${preset.id}`}
                >
                  <strong id={`preset-label-${preset.id}`}>{preset.label}</strong>
                  <span id={`preset-description-${preset.id}`} className="feed-directory-note">{preset.description}</span>
                </a></li>;
              })}
            </ul>
          </nav>
        </details>
        <div className="utility-group">
          {(hasCustomState || query.page > 1) && <Link href="/" className="btn-secondary btn-small">Reset</Link>}
          <SubscribeMenu atomHref={atomHref} />
          <ShareMenu currentHref={currentHref} jsonHref={jsonTwinHref} atomHref={atomHref} />
        </div>
      </div>

    </section>
  );
}

export function FeedTopics({ query, topicCounts }: { query: FeedQuery; topicCounts: TopicCount[] }) {
  const activeTopic = getBrowseTopic(query.topic);
  const counts = new Map(topicCounts.map(({ id, count }) => [id, count]));
  const topicHref = (id: string) => `${serializeFeedQuery({ ...query, topic: id, preset: "", page: 1 })}#results`;
  const nestedTopic = activeTopic && activeTopic.id !== activeTopic.rootId ? activeTopic : null;

  return (
    <details className="feed-topics">
      <summary id={FEED_TOPICS_ANCHOR} className="feed-disclosure-heading research-anchor">
        <span>Browse topics <span className="feed-selection">{activeTopic?.label ?? "All topics"}</span></span>
        <span className="disclosure-chevron" aria-hidden="true" />
      </summary>
      <nav className="feed-topic-nav" aria-label="Filter by topic">
        <p className="feed-directory-note">Full-index counts. Other filters stay in place.</p>
        <a href={topicHref("")} className="feed-directory-entry" aria-current={!activeTopic ? "true" : undefined}><strong>All topics</strong></a>
        <div className="feed-topic-groups">
          {BROWSE_TOPIC_GROUPS.map((group) => (
            <section key={group.id} aria-labelledby={`topic-group-${group.id}`}>
              <h2 id={`topic-group-${group.id}`}>{group.label}</h2>
              <ul>
                {group.topics.map((id) => {
                  const topic = getBrowseTopic(id)!;
                  const count = counts.get(id);
                  return <li key={id}>
                    <a href={topicHref(id)} className="feed-directory-entry" aria-current={activeTopic?.id === id ? "true" : undefined} aria-labelledby={`topic-label-${id}`} aria-describedby={`topic-description-${id}${count !== undefined ? ` topic-count-${id}` : ""}`}>
                      <span className="feed-directory-label"><strong id={`topic-label-${id}`}>{topic.label}</strong>{count !== undefined ? <span id={`topic-count-${id}`} className="taxonomy-count">{count}<span className="sr-only"> {count === 1 ? "story" : "stories"} in the full index</span></span> : null}</span>
                      <span id={`topic-description-${id}`} className="feed-directory-note">{topic.description}</span>
                    </a>
                    {nestedTopic?.rootId === id ? <a href={topicHref(nestedTopic.id)} className="feed-directory-entry feed-subtopic-entry" aria-current="true">
                      <strong>{nestedTopic.label}</strong>
                      <span className="feed-directory-note">Active subtopic</span>
                    </a> : null}
                  </li>;
                })}
              </ul>
            </section>
          ))}
        </div>
      </nav>
    </details>
  );
}
