"use client";

import type { Spec } from "@json-render/core";
import { defineRegistry, JSONUIProvider, Renderer } from "@json-render/react";
import { researchDeskCatalog } from "@/lib/research-desk-catalog";
import styles from "./research-desk.module.css";

const { registry } = defineRegistry(researchDeskCatalog, {
  components: {
    DeskStack: ({ children }) => <div className={styles.stack}>{children}</div>,
    IntakeSummary: ({ props: { status, pool, checkedAt, count } }) => (
      <div className={styles.context}>{status === "unavailable" || !pool ? (
        <p>Live intake unavailable. <a href="#sample">Read the featured explainer</a>.</p>
      ) : (
        <>
          <p>{count ? `${count} selected from ${pool.considered} recent records` : "No usable excerpts in this sample"} · {checkedAt} UTC</p>
          <details className={styles.details}>
            <summary>How records were selected</summary>
            <p>Sampled {pool.considered} of {pool.eligible} eligible records from the last seven days, newest first. {pool.recordedAssessments} sampled records had an assessment. Selection favors research feeds and detected text markers, with an alignment record first when available.</p>
          </details>
        </>
      )}</div>
    ),
    EvidenceCard: ({ props }) => (
      <article id={props.anchor} tabIndex={-1} className={styles.block}>
        <p className={styles.label}>{props.topic}</p>
        <h3>{props.title}</h3>
        <p className={styles.label}>Publication date in index: <time dateTime={props.publishedDate}>{props.publishedDate}</time>{props.indexedBy ? ` · Indexed by ${props.indexedBy}` : null}</p>
        {props.excerpt ? <blockquote className={styles.quote}><p>{props.excerpt}</p><footer>Indexed excerpt, not a verified finding</footer></blockquote> : <p>No usable excerpt in the index. Read the original before drawing a conclusion.</p>}
        <p><strong>Index label:</strong> {props.evidenceLabel} · {props.assessment}</p>
        <details className={styles.details}>
          <summary>What the index detected</summary>
          <dl>
            <div><dt>Markers detected</dt><dd>{props.markers.join(", ") || "None shown in this excerpt."}</dd></div>
            <div><dt>Markers not detected</dt><dd>{props.missing.join(", ") || "No missing markers shown here."}</dd></div>
          </dl>
          <p>Markers are text signals, not proof. An excerpt can omit methods or results that appear in the full work.</p>
        </details>
        <div className={styles.links}>
          <a className="research-text-link" href={props.indexHref} aria-label={`Read the index assessment for ${props.title}`}>Read index assessment →</a>
          {props.sourceHref ? <a className="research-text-link" href={props.sourceHref} aria-label={`Open recorded source for ${props.title}`}>Open recorded source →</a> : null}
        </div>
      </article>
    ),
    ReadingQuestion: ({ props }) => (
      <section className={styles.block}>
        <h3>{props.question}</h3>
        <ul>{props.checks.map((check) => <li key={check}>{check}</li>)}</ul>
        <a className="research-text-link" href={props.alignmentHref}>Browse Alignment &amp; Control →</a>
      </section>
    ),
    JobReceipt: ({ props: { harvest, job, harvestUnavailable, jobUnavailable } }) => (
      <section className={`${styles.block} ${styles.runLog}`} aria-labelledby="desk-run-log">
        <h3 id="desk-run-log" tabIndex={-1}>Run log</h3>
        <dl className={styles.receipts}>
          <div>
            <dt>Scheduled intake</dt>
            <dd>{harvest ? <><time dateTime={harvest.finishedAt}>{harvest.at} UTC</time><br />{harvest.created} indexed · {harvest.judged} assessed · {harvest.queued} queued</> : harvestUnavailable ? "Intake log unavailable." : "No completed run recorded."}</dd>
          </div>
          <div>
            <dt>Editorial draft</dt>
            <dd>{job ? <>{job.message}<br /><time dateTime={job.day}>{job.day}</time> UTC</> : jobUnavailable ? "Draft log unavailable." : "No draft run recorded."}</dd>
          </div>
        </dl>
        {harvest || job ? (
          <details className={styles.details}>
            <summary>Run details</summary>
            {harvest ? <p><strong>Intake run {harvest.id}:</strong> {harvest.sourcesOk} feed checks succeeded · {harvest.sourcesFailed} failed · {harvest.itemsSeen} items seen.</p> : null}
            {job ? <p><strong>Draft from intake run {job.harvestId}:</strong> {job.checks} automated check attempts. No automatic publication.</p> : null}
          </details>
        ) : null}
        <a className="research-text-link" href="/limits#runs-heading">Intake history <span aria-hidden="true">→</span></a>
      </section>
    ),
  },
});

export function ResearchDeskRenderer({ spec }: { spec: Spec }) {
  return <JSONUIProvider registry={registry}><Renderer spec={spec} registry={registry} /></JSONUIProvider>;
}
