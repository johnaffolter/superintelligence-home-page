"use client";

import { useId, useState, type FormEvent } from "react";
import type { EvidenceDecision } from "@/lib/evidence-decision";
import { buildEvidenceFeedbackDraft, FEEDBACK_NOTE_LIMIT, FEEDBACK_OUTCOMES, type EvidenceFeedbackDraft, type EvidenceFeedbackRun } from "@/lib/evidence-feedback";

export function EvidenceFeedbackDraftForm({ decision, run }: { decision: EvidenceDecision; run: EvidenceFeedbackRun }) {
  const id = useId();
  const defaultCriterion = decision.basis.kind === "criterion" ? decision.basis.criterionId : "overall";
  const [criterion, setCriterion] = useState<string>(defaultCriterion);
  const [outcome, setOutcome] = useState("");
  const [note, setNote] = useState("");
  const [draft, setDraft] = useState<EvidenceFeedbackDraft | null>(null);
  const [error, setError] = useState("");
  const [copiedJson, setCopiedJson] = useState("");
  const [manualJson, setManualJson] = useState("");
  const json = draft ? JSON.stringify(draft, null, 2) : "";

  function invalidateDraft() {
    setDraft(null);
    setError("");
    setCopiedJson("");
    setManualJson("");
  }

  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    invalidateDraft();
    const result = buildEvidenceFeedbackDraft(decision, run, { criterion, outcome, note });
    if (result.ok) setDraft(result.draft);
    else setError(result.message);
  }

  async function copyJson() {
    try {
      await navigator.clipboard.writeText(json);
      setCopiedJson(json);
    } catch {
      setManualJson(json);
    }
  }

  return <details className="advanced-filters-disclosure evidence-feedback">
    <summary><span>Record what you found</span><span className="disclosure-chevron" aria-hidden="true" /></summary>
    <p>Draft feedback for this review. It is not sent, saved by the site, or used to change a rating. The export includes your note but not the title, passage, or source URL.</p>
    <form className="evidence-feedback-fields" onSubmit={prepare}>
      <label className="control-field">
        <span className="field-caption">What did you check?</span>
        <select value={criterion} onChange={(event) => { setCriterion(event.target.value); invalidateDraft(); }}>
          <option value="overall">Overall next check</option>
          {decision.coverage.percent !== null ? decision.criteria.map(({ id, label }) => <option key={id} value={id}>{label}</option>) : null}
        </select>
      </label>
      <label className="control-field">
        <span className="field-caption">What did you find?</span>
        <select required value={outcome} onChange={(event) => { setOutcome(event.target.value); invalidateDraft(); }}>
          <option value="">Choose an outcome</option>
          {Object.entries(FEEDBACK_OUTCOMES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="control-field">
        <span className="field-caption">Note {outcome === "challenge" ? "(required for a correction)" : "(optional)"}</span>
        <textarea rows={3} maxLength={FEEDBACK_NOTE_LIMIT} required={outcome === "challenge"} aria-describedby={`${id}-note`} value={note} onChange={(event) => { setNote(event.target.value); invalidateDraft(); }} />
      </label>
      <p id={`${id}-note`} className="field-hint">Up to {FEEDBACK_NOTE_LIMIT} characters. Leave out private text or account details.</p>
      <div className="perturbation-bar">
        <button type="submit" className="btn-secondary btn-small">Prepare feedback draft</button>
        <button type="reset" className="btn-ghost btn-small" onClick={() => { setCriterion(defaultCriterion); setOutcome(""); setNote(""); invalidateDraft(); }}>Reset feedback</button>
      </div>
    </form>
    {error ? <p role="alert">{error}</p> : null}
    <p role="status" className="field-hint">{draft ? copiedJson === json ? "Copied feedback JSON. Nothing was submitted." : "Feedback draft ready. Nothing was submitted." : ""}</p>
    {draft ? <>
      <div className="perturbation-bar">
        <button type="button" className="btn-secondary btn-small" onClick={copyJson}>Copy feedback JSON</button>
        <a className="btn-secondary btn-small" href={`data:application/json;charset=utf-8,${encodeURIComponent(json.toWellFormed())}`} download="evidence-feedback-draft.json">Download feedback JSON</a>
      </div>
      {manualJson === json ? <label className="control-field">
        <span className="field-caption">Clipboard unavailable. Copy this draft manually.</span>
        <textarea readOnly rows={6} value={manualJson} onFocus={(event) => event.currentTarget.select()} />
      </label> : null}
    </> : null}
  </details>;
}
