"use client";

import { useRef, useState } from "react";
import { CopyLinkButton } from "./copy-link-button";
import { ReviewerPractice } from "./reviewer-practice";

const CHECKS = [
  { id: "vote", title: "Try both practice verdicts", action: "Choose In scope, then Out of scope.", expected: "In scope leaves the case waiting. Out of scope resolves it with three matching votes." },
  { id: "reset", title: "Reset the case", action: "Press Reset case below the tally.", expected: "The case goes back to waiting with two out-of-scope votes and neither button selected." },
  { id: "keyboard", title: "Try Search with a keyboard", action: "Open Search in the header. Press Down Arrow, then Escape.", expected: "The highlighted result changes. Escape closes Search and returns focus to the Search button." },
] as const;

type Check = (typeof CHECKS)[number]["id"];
type Result = "Matched" | "Needs attention";

export function ClassWalkthrough() {
  const [results, setResults] = useState<Partial<Record<Check, Result>>>({});
  const [notes, setNotes] = useState("");
  const [run, setRun] = useState(0);
  const [copyStatus, setCopyStatus] = useState("");
  const startRef = useRef<HTMLHeadingElement>(null);
  const reportRef = useRef<HTMLTextAreaElement>(null);
  const count = CHECKS.filter(({ id }) => results[id]).length;
  const report = [
    `Research Index · Class walkthrough (${count}/${CHECKS.length} checked)`,
    ...CHECKS.map(({ id, title }) => `${title}: ${results[id] ?? "Not tried"}`),
    ...(notes.trim() ? [`Notes: ${notes.trim()}`] : []),
  ].join("\n");

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(report);
      setCopyStatus("Feedback copied.");
    } catch {
      reportRef.current?.select();
      reportRef.current?.focus();
      setCopyStatus("Clipboard unavailable. Copy the selected text manually.");
    }
  }

  return (
    <section id="class-walkthrough" tabIndex={-1} className="research-anchor" aria-labelledby="class-title">
      <div className="panel-card slot-mb-lg">
        <p className="eyebrow-label">Class walkthrough · no account needed</p>
        <h2 id="class-title" ref={startRef} tabIndex={-1} className="slot-subcard-title">Try the reviewer flow</h2>
        <p>Run three quick checks and copy your results for class. The case is fictional. Nothing is submitted or saved when you leave or reload.</p>
        <div className="nav-actions">
          <a href="#practice" className="btn-primary btn-small">Jump to the practice case</a>
          <CopyLinkButton relativeHref="/reviewers#class-walkthrough" label="Copy class link" />
        </div>
      </div>
      <ReviewerPractice key={run} />
      <div className="panel-card slot-mb-lg">
        <h3 className="slot-subcard-title">Record your checks</h3>
        <p role="status" className="form-note">{count} of {CHECKS.length} checks recorded</p>
        <ol className="queue-list">
          {CHECKS.map(({ id, title, action, expected }) => (
            <li key={id} className="queue-item">
              <label htmlFor={`class-${id}`} className="queue-title">{title}</label>
              <p>{action}</p>
              <p><strong>Expected:</strong> {expected}</p>
              <select id={`class-${id}`} value={results[id] ?? ""} onChange={(event) => {
                const value = event.target.value;
                setResults((current) => ({ ...current, [id]: value === "Matched" || value === "Needs attention" ? value : undefined }));
                setCopyStatus("");
              }}>
                <option value="">Not tried</option>
                <option>Matched</option>
                <option>Needs attention</option>
              </select>
            </li>
          ))}
        </ol>
        <div className="auth-form">
          <label htmlFor="class-notes">Notes (optional)</label>
          <textarea id="class-notes" rows={3} maxLength={1000} placeholder="Device, browser, and what happened. Leave out passwords and passes." value={notes} onChange={(event) => { setNotes(event.target.value); setCopyStatus(""); }} />
          <label htmlFor="class-report">Feedback to share</label>
          <textarea id="class-report" ref={reportRef} rows={5} value={report} readOnly />
          <div className="nav-actions">
            <button type="button" className="btn-primary btn-small" onClick={copyReport}>Copy feedback</button>
            <button type="button" className="btn-ghost btn-small" onClick={() => {
              setResults({}); setNotes(""); setCopyStatus(""); setRun((current) => current + 1); startRef.current?.focus();
            }}>Reset walkthrough</button>
          </div>
          <p role="status" className="form-note">{copyStatus}</p>
        </div>
      </div>
    </section>
  );
}
