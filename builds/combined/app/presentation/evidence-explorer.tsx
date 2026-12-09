"use client";

import { useState, useSyncExternalStore } from "react";
import { evidenceQuestions, evidenceRecords, evidenceRevision, parseEvidenceQuestion, relationshipLabel, type EvidenceQuestion, type EvidenceRecord } from "./evidence-corpus";
import type { EvidenceResult } from "./relate-evidence";
import styles from "./evidence-explorer.module.css";

type Run = { status: "idle" | "running" | "failed" } | { status: "done"; result: EvidenceResult; queries: string[] };
const subscribe = () => () => {};
const hydrated = () => true;
const notHydrated = () => false;
const questions = Object.entries(evidenceQuestions);

function sourceLink(record: Pick<EvidenceRecord, "source">) {
  return <a href={record.source.url}>{record.source.path} {record.source.lines}</a>;
}

function EvidenceCard({ label, record }: { label: string; record: Omit<EvidenceRecord, "terms"> }) {
  return <div className={styles.card}>
    <p className={styles.eyebrow}>{label} · {record.kind}</p>
    <h4>{record.title}</h4>
    <p>{record.note}</p>
    {sourceLink(record)}
  </div>;
}

function exportResult(result: EvidenceResult) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `team-7-relate-${result.question}.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export function EvidenceExplorer({ initialQuestion, defaultQuestion }: { initialQuestion: EvidenceQuestion; defaultQuestion: EvidenceQuestion }) {
  const ready = useSyncExternalStore(subscribe, hydrated, notHydrated);
  const [question, setQuestion] = useState(initialQuestion);
  const [run, setRun] = useState<Run>({ status: "idle" });
  const [notice, setNotice] = useState("");
  const [manualLink, setManualLink] = useState("");
  const busy = run.status === "running";

  function select(next: EvidenceQuestion, reset = false) {
    setQuestion(next);
    setRun({ status: "idle" });
    setNotice("");
    setManualLink("");
    const url = new URL(window.location.href);
    if (reset) url.searchParams.delete("evidence");
    else url.searchParams.set("evidence", next);
    window.history.replaceState(null, "", url);
  }

  async function runQuestion() {
    setNotice("");
    setRun({ status: "running" });
    try {
      const { replayEvidence, searchQuery, hopQuery } = await import("./relate-evidence");
      const result = await replayEvidence(question);
      setRun({ status: "done", result, queries: [searchQuery, hopQuery] });
    } catch {
      setRun({ status: "failed" });
    }
  }

  async function copyLink() {
    const url = new URL(window.location.href);
    url.searchParams.set("evidence", question);
    url.hash = "repository-evidence";
    try {
      await navigator.clipboard.writeText(url.href);
      setNotice("Link copied.");
      setManualLink("");
    } catch {
      setNotice("Clipboard unavailable. Select and copy the link below.");
      setManualLink(url.href);
    }
  }

  const result = run.status === "done" ? run.result : null;
  return <section id="repository-evidence" aria-labelledby="repository-evidence-title" tabIndex={-1} className={styles.explorer}>
    <header>
      <p className={styles.eyebrow}>Optional exhibit · Relate DB</p>
      <h2 id="repository-evidence-title">Follow a decision back to its sources</h2>
      <p>Text search finds a starting record. Relate then follows links to the evidence it connects to, even when that evidence lacks the search terms.</p>
    </header>
    <form onSubmit={(event) => { event.preventDefault(); void runQuestion(); }}>
      <label htmlFor="evidence-question">Repository question</label>
      <select id="evidence-question" value={question} disabled={!ready || busy} onChange={(event) => select(parseEvidenceQuestion(event.target.value))}>
        {questions.map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}
      </select>
      <div className={styles.actions}>
        <button type="submit" className={styles.primary} disabled={!ready || busy}>{busy ? "Running…" : "Run in Relate"}</button>
        <button type="button" disabled={!ready || busy} onClick={() => select(defaultQuestion, true)}>Reset</button>
        <button type="button" disabled={!ready || busy} onClick={() => void copyLink()}>Copy link</button>
        {result ? <button type="button" onClick={() => exportResult(result)}>Download JSON</button> : null}
      </div>
    </form>
    <p role="status" className={styles.status}>{notice || (busy ? "Loading Relate and querying the repository snapshot…" : run.status === "failed" ? "Relate could not run in this browser. Try again or open the pinned sources below." : result ? `${result.seeds.length} search ${result.seeds.length === 1 ? "match" : "matches"}; ${result.hops.length} linked evidence ${result.hops.length === 1 ? "record" : "records"}.` : "The engine loads only when you run a question.")}</p>
    {manualLink ? <input aria-label="Shareable evidence link" readOnly value={manualLink} onFocus={(event) => event.target.select()} /> : null}
    {result ? <div className={styles.results} aria-label="Relate results">
      <section aria-labelledby="evidence-seed-title">
        <h3 id="evidence-seed-title">1. Search found</h3>
        <p>Search terms: <strong>{result.terms.join(", ")}</strong>. Rarer matches carry more weight.</p>
        {result.anchor ? <EvidenceCard record={result.anchor} label="Starting record" /> : <p>No matching record.</p>}
        <details><summary>All search matches</summary><ul>{result.seeds.map(({ record, weight, matched }) => <li key={record.id}>{record.title} — {matched.join(", ")} ({weight.toFixed(2)} search weight)</li>)}</ul></details>
      </section>
      <section aria-labelledby="evidence-hop-title">
        <h3 id="evidence-hop-title">2. Graph followed</h3>
        {result.hops.length ? <ul className={styles.evidenceList}>{result.hops.map(({ relation, record }) => <li key={`${relation}:${record.id}`}><EvidenceCard label={relationshipLabel[relation]} record={record} /></li>)}</ul> : <p>No linked evidence in this sample.</p>}
      </section>
      {run.status === "done" ? <details><summary>View the two Cypher queries</summary>{run.queries.map((query) => <pre key={query}>{query}</pre>)}</details> : null}
    </div> : null}
    <footer>
      <p><strong>Evidence note:</strong> Curated excerpts from Team 7’s repository at <code>{evidenceRevision.slice(0, 7)}</code>, not a full repository index or a live audit. Links are annotated by the team’s presentation, not inferred by a model. The copy runs in this tab’s memory and does not change the site, its database, or the review queue.</p>
      <details>
        <summary>Terms and abbreviations</summary>
        <dl>
          <dt>Relate DB and WebAssembly (WASM)</dt><dd>Relate is a graph database (DB). WebAssembly lets its engine run in your browser without a database server.</dd>
          <dt>Inverse document frequency (IDF)</dt><dd>A search weight that gives a term more influence when it appears in fewer records. It ranks starting points, not evidence quality.</dd>
          <dt>Anchor and graph hop</dt><dd>The anchor is the highest-ranked starting record. A hop follows one named relationship, such as “Replaced this plan,” to another record.</dd>
          <dt>Cypher, CI, and JSON</dt><dd>Cypher is a graph query language. Continuous integration (CI) automatically runs checks on code. JavaScript Object Notation (JSON) is the structured text format for this exhibit’s export.</dd>
        </dl>
      </details>
      <details><summary>Open pinned sources without running Relate</summary><ul>{evidenceRecords.map((record) => <li key={record.id}>{record.title} — {sourceLink(record)}</li>)}</ul></details>
    </footer>
  </section>;
}
