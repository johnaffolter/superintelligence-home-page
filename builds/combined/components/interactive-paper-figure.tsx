"use client";

import { useMemo, useState } from "react";
import { CopyLinkButton } from "@/components/copy-link-button";
import { EvidenceDecisionPanel } from "@/components/evidence-decision-panel";
import { PaperInspectionEvidence } from "@/components/paper-inspection-evidence";
import { evaluatePaperInspection } from "@/lib/paper-inspection";
import { applyPaperInspectionSample, normalizePaperInspection, PAPER_INSPECTION_SAMPLES, paperInspectionLinks, type PaperInspectionInput } from "@/lib/paper-inspection-input";
import { PAPER_TEXT_LIMITS, SOURCE_KINDS, SourceKindSchema } from "@/lib/schemas";

function formatChange(delta: number, digits = 0) {
  return `${delta > 0 ? "+" : ""}${delta.toFixed(digits)}`;
}

export function InteractivePaperFigure({ initialInput, example, signinHref }: { initialInput: PaperInspectionInput; example: string; signinHref: string | null }) {
  const [draft, setDraft] = useState(initialInput);
  const [sample, setSample] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const initialResult = useMemo(() => evaluatePaperInspection(initialInput), [initialInput]);
  const input = useMemo(() => normalizePaperInspection(draft), [draft]);
  const initialHref = paperInspectionLinks(initialInput, example)?.page;
  const links = paperInspectionLinks(input, example);
  const edited = links?.page !== initialHref;
  const result = useMemo(() => input.title ? evaluatePaperInspection(input) : null, [input]);

  function update(patch: Partial<PaperInspectionInput>) {
    setDraft((current) => ({ ...current, ...patch }));
    setSample(null);
    setSelected(null);
  }

  return <div className="paper-figure-shell">
    <div className="paper-figure-topbar">
      <div>
        <span className="mono-kicker brass-dot">RULES PREVIEW · NO MODEL RUN</span>
        <p className="paper-figure-sub">See what the rules matched. A match is not verification.</p>
      </div>
      <div className="paper-figure-actions">
        <button type="button" className="btn-secondary btn-small" onClick={() => setShowEditor((open) => !open)} aria-expanded={showEditor} aria-controls="paper-inspection-editor">{showEditor ? "Close text editor" : "Edit title and text"}</button>
        <button type="button" className="btn-secondary btn-small" aria-disabled={!edited && !sample} onClick={() => {
          if (!edited && !sample) return;
          update(initialInput);
        }}>Reset text</button>
      </div>
    </div>
    <p className="inspector-result" role="status">
      {result ? <>
        <strong>{!result.tagged.inScope ? "Out of scope." : result.rules.baseline.verdict === "reject" ? "Rejected by a rule." : "In scope."}</strong>{" "}
        Rules estimate {result.rules.baseline.score.toFixed(1)}/10 · Composite preview {result.composite.score}/100
        {edited ? <><br /><span>Change from starting input: {formatChange(result.rules.baseline.score - initialResult.rules.baseline.score, 1)} rules points · {formatChange(result.composite.score - initialResult.composite.score)} composite points.</span></> : null}
      </> : "Enter a title to score or share this run."}
    </p>
    <div className="perturbation-bar" role="group" aria-label="Fictional sample changes">
      <span className="mono-kicker">Try a fictional change to the starting text:</span>
      {PAPER_INSPECTION_SAMPLES.map(({ id, label }) => <button key={id} type="button" className="perturb-chip" aria-pressed={sample === id} onClick={() => {
        update(applyPaperInspectionSample(id, initialInput));
        setSample(id);
      }}>{label}</button>)}
    </div>
    <div id="paper-inspection-editor" hidden={!showEditor}>
      <div className="live-inline-editor">
        <label className="control-field"><span className="field-caption">Title</span><input type="text" value={draft.title} maxLength={PAPER_TEXT_LIMITS.title} onChange={(event) => update({ title: event.target.value })} /></label>
        <label className="control-field slot-mt-sm"><span className="field-caption">Abstract or passage</span><textarea value={draft.summary} maxLength={PAPER_TEXT_LIMITS.summary} onChange={(event) => update({ summary: event.target.value })} /></label>
        <details className="slot-mt-sm">
          <summary>Source details</summary>
          <div className="primary-controls-grid">
            <label className="control-field search-field"><span className="field-caption">Reference URL (not fetched)</span><input type="text" inputMode="url" maxLength={PAPER_TEXT_LIMITS.url} value={draft.url} onChange={(event) => update({ url: event.target.value })} /></label>
            <label className="control-field"><span className="field-caption">Source kind</span><select value={draft.sourceKind} onChange={(event) => update({ sourceKind: SourceKindSchema.parse(event.target.value) })}>{SOURCE_KINDS.map((kind) => <option key={kind} value={kind}>{kind}</option>)}</select></label>
            <label className="control-field control-field-narrow"><span className="field-caption">Indexed feeds (no score bonus)</span><input type="number" min={0} max={10} value={draft.sourceCount} onChange={(event) => update({ sourceCount: Math.max(0, Math.min(10, Math.trunc(event.target.valueAsNumber) || 0)) })} /></label>
          </div>
        </details>
      </div>
    </div>
    {links ? <div className="perturbation-bar inspector-share" role="group" aria-label="Share the current input">
      <CopyLinkButton key={links.page} relativeHref={links.page} label="Copy run link" />
      <a href={links.json} className="btn-secondary btn-small">JSON Twin</a>
      {edited ? <a href={links.page} className="btn-ghost btn-small">Open this run</a> : null}
      <span className="field-hint">Links include your current text. Do not share private material.</span>
    </div> : null}
    {result ? <>
      <EvidenceDecisionPanel decision={result.evidenceDecision} input={input} signinHref={signinHref} />
      <PaperInspectionEvidence input={input} result={result} selected={selected} onSelect={setSelected} />
    </> : null}
  </div>;
}
