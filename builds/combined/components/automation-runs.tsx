import type { AutomationRun } from "@/lib/automation-contract";
import { DEFAULT_SOURCES } from "@/lib/sources-data";
import styles from "@/app/automation/automation.module.css";

const sourceNames = new Map(DEFAULT_SOURCES.map((source) => [source.id, source.name]));
const utc = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
const labels: Record<AutomationRun["status"], string> = {
  complete: "Completed", partial: "Completed with exceptions", failed: "Failed before completion",
  interrupted: "No completion recorded", "in-progress": "Started · not yet complete", legacy: "Older receipt · limited detail",
};

function SourceOutcomes({ sources }: { sources: AutomationRun["sources"] }) {
  if (!sources.length) return <p>No per-source outcomes recorded.</p>;
  return (
    <ul className={styles.sourceOutcomes}>
      {sources.map((source) => (
        <li key={source.sourceId}>
          <a className="research-text-link" href={`/sources#source-${source.sourceId}`}>{sourceNames.get(source.sourceId) ?? source.sourceId}</a>
          <span>{source.ok ? `${source.items} read · ${source.created} new · ${source.grouped} grouped${source.skipped === null ? "" : ` · ${source.skipped} skipped`}${source.ingestFailed ? ` · ${source.ingestFailed} ingestion failures` : ""}` : "Fetch or parse failed"}</span>
        </li>
      ))}
    </ul>
  );
}

function RunReceipt({ run, open }: { run: AutomationRun; open: boolean }) {
  const assessment = run.assessment;
  return (
    <article className={styles.receipt} aria-labelledby={`run-${run.id}`}>
      <div className={styles.receiptHeader}>
        <h3 id={`run-${run.id}`} tabIndex={-1}>Run {run.id}</h3>
        <span className={styles.status}>{labels[run.status]}</span>
      </div>
      <p className={styles.muted}>Started <time dateTime={run.startedAt}>{utc.format(new Date(run.startedAt))} UTC</time>{run.finishedAt ? <> · Finished <time dateTime={run.finishedAt}>{utc.format(new Date(run.finishedAt))} UTC</time></> : " · No finish time recorded"}</p>
      <dl className={styles.metrics}>
        <div><dt>Feeds fetched / failed</dt><dd>{run.feedsOk} / {run.feedsFailed}</dd></div>
        <div><dt>Entries read</dt><dd>{run.itemsSeen}</dd></div>
        <div><dt>New / grouped</dt><dd>{run.created} / {run.grouped}</dd></div>
        <div><dt>Assessments recorded</dt><dd>{run.finishedAt || assessment ? run.judged : "Not recorded"}</dd></div>
      </dl>
      {assessment ? (
        <p className={styles.muted}>{assessment.attempted} attempted from the backlog · {assessment.rules} rules · {assessment.model} model · {assessment.abstained} abstained · {assessment.failed} failed · {assessment.changedBeforeWrite} no longer pending or input changed{assessment.fixture ? ` · ${assessment.fixture} fixture` : ""}.</p>
      ) : <p className={styles.muted}>{run.status === "legacy" || run.finishedAt ? "Assessment breakdown was not captured in this receipt." : "No assessment breakdown has been recorded for this run."}</p>}
      <p className={styles.muted}>Recorded phase: {run.phase ?? "not captured"}{run.finishedAt ? ` · Elapsed ${Math.max(0, Math.round((Date.parse(run.finishedAt) - Date.parse(run.startedAt)) / 1000)).toLocaleString("en-US")} seconds` : ""}.</p>
      <a className="research-text-link" href={`/automation?run=${run.id}#run-evidence`}>View linked story assessments</a>
      <details open={open}>
        <summary>{`Source outcomes for run ${run.id}`}</summary>
        <SourceOutcomes sources={run.sources} />
      </details>
    </article>
  );
}

export function AutomationRuns({ runs, selection }: { runs: AutomationRun[] | null; selection?: string | null }) {
  return (
    <section className={styles.section} aria-labelledby="automation-runs">
      <h2 className="section-heading" id="automation-runs" tabIndex={-1}>Scheduled intake jobs</h2>
      <p className={styles.muted}>These are run totals, not story verdicts. A run may assess older stories that were not fetched in that run.</p>
      {selection ? <p className={styles.notice}>{selection}</p> : null}
      {runs === null ? <p className={styles.notice}>The receipt store is unavailable. This does not mean no jobs ran.</p>
        : runs.length === 0 ? <p className={styles.notice}>No scheduled intake receipts have been recorded.</p>
          : runs.map((run, index) => <RunReceipt key={run.id} run={run} open={index === 0} />)}
    </section>
  );
}
