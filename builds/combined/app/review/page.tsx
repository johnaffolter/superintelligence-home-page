import type { Metadata } from "next";
import Link from "next/link";
import { SCORE_GUIDE_HREF, STORY_SCORE_LABELS } from "@/lib/score-reading";
import { AUDIT_STATUS_LABEL, getReviewLedger, type AuditStatus } from "@/lib/stories";

export const metadata: Metadata = {
  title: "How Stories Are Chosen",
};

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const source = typeof params.source === "string" ? params.source.slice(0, 100) : "";
  const status = typeof params.status === "string" && Object.hasOwn(AUDIT_STATUS_LABEL, params.status) ? params.status : "";

  const ledger = await getReviewLedger({ q, source, status });

  return (
    <>
      <div className="feed-banner">
        <div>
          <h1 className="feed-heading">How Stories Are Chosen</h1>
          <p className="feed-subtitle">
            Search the audit ledger to see which stories were included or filtered. Scores and topic matches are heuristics, not independent verification; older assessments may use earlier rules.
          </p>
        </div>
        <a href={SCORE_GUIDE_HREF} className="btn-secondary">
          How to read index scores →
        </a>
      </div>

      <section className="panel-card slot-mb-lg" aria-labelledby="method-intro">
        <h2 id="method-intro" className="slot-subcard-title">From feed to research index</h2>
        <p>We collect entries from configured public feeds and group duplicates into one story using arXiv IDs, DOIs, normalized URLs, and titles. We match the title and summary to research topics and record a rules-based or model-assisted assessment.</p>
        <p>The full index keeps in-scope stories unless the recorded verdict is irrelevant or rejected. A story can appear there without an assessment. <Link href="/?curation=daily-top#results">Daily top</Link> is a separate view: it keeps up to {ledger.rule.cap} per Central Time publication day, with a recorded score of {ledger.rule.minimumScore.toFixed(1)}/10 or higher. It sorts by assessment, then heuristic significance, rigor, and recency.</p>
        <p>The <Link href="/brief#daily-heading">Brief</Link> and its publishing drafts use the same newest-first seven-day intake, not the Daily top ranking. None of these signals fact-check claims or prove independent corroboration.</p>
      </section>

      <h2 className="section-heading">Live database · Full corpus</h2>
      <p className="section-lede">These counts cover all stored stories and do not change with ledger filters. An assessment may be rules-based; it is not necessarily model-generated or human-reviewed.</p>
      <section className="panel-grid" aria-label="Audit totals">
        <div className="stat-card">
          <div className="stat-value">{ledger.counts.assessed}/{ledger.counts.total}</div>
          <div className="stat-label">Stored stories with a recorded assessment ({ledger.counts.modelAssessed} model-assisted)</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{ledger.counts.eligible}</div>
          <div className="stat-label">Eligible in the full index ({ledger.counts.excluded} excluded)</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{ledger.counts.shown}/{ledger.counts.shown + ledger.counts.dailyCapped}</div>
          <div className="stat-label">Selected for Daily top / qualified</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {ledger.history.doneTasks}/{ledger.history.totalTasks}
          </div>
          <div className="stat-label">2015–present archive backfill tasks completed</div>
        </div>
      </section>

      <div className="panel-card dist-bands-card">
        <strong>Recorded assessment bands (/10): </strong>
        {ledger.bands.map((b, idx) => (
          <span key={b.label} className="dist-band-item">
            {idx > 0 ? " · " : ""}
            {b.label}: <strong>{b.count}</strong>
          </span>
        ))}
      </div>

      <form id="audit-ledger" tabIndex={-1} method="get" action="/review" className="toolbar-shell research-anchor" aria-label="Filter audit ledger">
        <div className="controls-form">
          <label className="control-field search-field">
            Title contains
            <input type="search" name="q" defaultValue={q} maxLength={100} placeholder="Filter evaluated titles" />
          </label>
          <label className="control-field">
            Source
            <select name="source" defaultValue={source}>
              <option value="">All sources</option>
              {ledger.sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="control-field">
            Audit status
            <select name="status" defaultValue={status}>
              <option value="">Any status</option>
              {(Object.keys(AUDIT_STATUS_LABEL) as AuditStatus[]).map((k) => (
                <option key={k} value={k}>
                  {AUDIT_STATUS_LABEL[k]}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn-primary">
            Filter
          </button>
          {(q || source || status) && (
            <Link href="/review" className="btn-secondary">
              Reset
            </Link>
          )}
        </div>
      </form>

      <p className="section-lede">Showing {ledger.stories.length} of {ledger.matching} matching records, ordered by stored heuristic significance.</p>
      {ledger.stories.length === 0 ? (
        <p className="empty-state">No stored stories match those filters.</p>
      ) : (
        <ul className="stack-list">
          {ledger.stories.map((s) => (
            <li
              key={s.id}
              className={`stack-row${s.status === "shown" ? " highlighted" : ""}`}
            >
              <div className="stack-row-head">
                <div className="stack-row-badges">
                  {s.aiScore !== null && <span className="sig-badge">{STORY_SCORE_LABELS.assessment} {s.aiScore.toFixed(1)}/10</span>}
                  <span className="stack-row-meta">
                    {AUDIT_STATUS_LABEL[s.status]}
                  </span>
                </div>
                <span className="stack-row-meta">
                  {dateFormat.format(s.publishedAt)} · {s.sources.join(", ")}
                </span>
              </div>
              <h3 className="stack-row-title">
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.title}
                </a>
              </h3>
              <p className="stack-row-note tight">
                {(s.status === "out-of-scope" ? s.scopeReason : s.aiReason || s.scopeReason) || "No assessment explanation is recorded."} · <a href={`/stories/${s.id}#assessment`}>Open story assessment →</a>
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
