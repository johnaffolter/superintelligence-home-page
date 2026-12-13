"use client";

import { useMemo, useRef, useState } from "react";
import { CopyLinkButton } from "@/components/copy-link-button";
import { EvidenceDecisionPanel } from "@/components/evidence-decision-panel";
import { EvidenceIcon } from "@/components/evidence-icon";
import { EvaluationTrace } from "@/components/evaluation-trace";
import { traceEvaluation } from "@/lib/evaluation-trace";
import { PaperInspectionEvidence } from "@/components/paper-inspection-evidence";
import { evaluatePaperInspection } from "@/lib/paper-inspection";
import { applyPaperInspectionSample, inspectionShare, isFictionalNewsletter, normalizePaperInspection, PAPER_INSPECTION_SAMPLES, paperInspectionLinks, type FixedInspectionShare, type PaperInspectionInput } from "@/lib/paper-inspection-input";
import { PAPER_TEXT_LIMITS, SOURCE_KINDS, SourceKindSchema } from "@/lib/schemas";
import { STORY_SCORE_LABELS } from "@/lib/score-reading";

function formatChange(delta: number, digits = 0) {
  return `${delta > 0 ? "+" : ""}${delta.toFixed(digits)}`;
}

export function InteractivePaperFigure({ initialInput, example, against, signinHref, fixedShare }: { initialInput: PaperInspectionInput; example: string; against?: string; signinHref: string | null; fixedShare: FixedInspectionShare | null }) {
  const [draft, setDraft] = useState(initialInput);
  const [sample, setSample] = useState<string | null>(null);
  const [fictionalEdit, setFictionalEdit] = useState(false);
  const fictionalNewsletter = isFictionalNewsletter(initialInput);
  const fictional = fictionalEdit || fictionalNewsletter;
  const [selected, setSelected] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const initialResult = useMemo(() => evaluatePaperInspection(initialInput), [initialInput]);
  const input = useMemo(() => normalizePaperInspection(draft), [draft]);
  const initialHref = paperInspectionLinks(initialInput, example, against)?.page;
  const links = paperInspectionLinks(input, example, against);
  const edited = links?.page !== initialHref;
  const share = links ? inspectionShare(links, fixedShare) : null;
  const run = fictional ? { kind: "fictional-edit" } as const
    : share?.kind === "fixed" ? { kind: "fixed-sample", caseId: example } as const
    : { kind: "custom-passage" } as const;
  const result = useMemo(() => !input.title ? null : edited ? evaluatePaperInspection(input) : initialResult, [edited, initialResult, input]);

  function update(patch: Partial<PaperInspectionInput>) {
    setDraft((current) => ({ ...current, ...patch }));
    setSample(null);
    setSelected(null);
  }

  const currentSigninHref = signinHref && links && !fictional ? `/signin?${new URLSearchParams({ returnTo: `${links.page}#evidence-decision` })}` : signinHref;

  function reset() {
    if (!edited && !fictionalEdit) return;
    if (!showEditor) editButton.current?.focus();
    update(initialInput);
    setFictionalEdit(false);
  }

  return <div className="paper-figure-shell">
    <div className="paper-figure-topbar">
      <div className="inspector-input-title">
        <span className="mono-kicker">{fictional ? "Fictional edit · not source text" : edited ? "Edited passage" : "Passage under review"}</span>
        <h2>{input.title || "Untitled passage"}</h2>
      </div>
      <div className="paper-figure-actions">
        <button ref={editButton} type="button" className="btn-primary btn-small" onClick={() => setShowEditor((open) => !open)} aria-expanded={showEditor} aria-controls="paper-inspection-editor"><EvidenceIcon name="edit" />{showEditor ? "Close editor" : "Edit passage"}</button>
        <a className="btn-secondary btn-small" href="#calibration-heading"><EvidenceIcon name="studies" />Study examples</a>
        {edited || fictionalEdit || showEditor ? <button type="button" className="btn-ghost btn-small" aria-disabled={!edited && !fictionalEdit} onClick={reset}>Reset text</button> : null}
      </div>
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
    {result ? <EvidenceDecisionPanel decision={result.evidenceDecision} input={input} signinHref={currentSigninHref} run={run} /> : <p className="inspector-result" role="status">Enter a title to review or share this passage.</p>}
    {result ? <EvaluationTrace trace={traceEvaluation(result)} /> : null}
    {share || fictional ? <details className="advanced-filters-disclosure inspector-share" name="inspector-details">
      <summary><span><EvidenceIcon name="share" /> Share or export</span><span className="disclosure-chevron" aria-hidden="true" /></summary>
      {fictional ? <p>{fictionalNewsletter ? "This fictional newsletter is for practice only. The passage is not included in feedback exports." : "Fictional edits stay here. Reset text to share the original input."}</p> : share ? <>
        <p>{share.kind === "fixed" ? "Share the published practice example. The link does not include passage text." : "These links include the title, passage, and source details in the URL. Use them only for material you can share. Custom JSON exports are rate-limited."}</p>
        <div className="perturbation-bar" role="group" aria-label="Share the current input">
          <CopyLinkButton key={share.page} relativeHref={share.page} label={share.kind === "fixed" ? "Copy example link" : "Copy run link"} />
          <a href={share.json} className="btn-secondary btn-small">{share.kind === "fixed" ? "Replay JSON" : "Export run JSON"}</a>
          {edited ? <a href={share.page} className="btn-ghost btn-small">Open this run</a> : null}
        </div>
      </> : null}
    </details> : null}
    {result ? <details className="advanced-filters-disclosure inspector-diagnostics" name="inspector-details">
      <summary><span>Index score &amp; fictional edits</span><span className="disclosure-chevron" aria-hidden="true" /></summary>
      <p className="inspector-result">
        <strong>{result.rules.baseline.verdict === "reject" ? "Rejected by an index rule." : result.tagged.inScope ? "Matched an index topic." : "No index topic match."}</strong>{" "}
        {STORY_SCORE_LABELS.preview} {result.rules.baseline.score.toFixed(1)}/10 · {STORY_SCORE_LABELS.compositePreview} {result.composite.score}/100.
        {edited ? <><br /><span>Change from starting input: {formatChange(result.rules.baseline.score - initialResult.rules.baseline.score, 1)} rules points · {formatChange(result.composite.score - initialResult.composite.score)} composite points.</span></> : null}
      </p>
      <div className="perturbation-bar" role="group" aria-label="Fictional sample changes">
        <span>Try a fictional change:</span>
        {PAPER_INSPECTION_SAMPLES.map(({ id, label }) => <button key={id} type="button" className="perturb-chip" aria-pressed={sample === id} onClick={() => {
          update(applyPaperInspectionSample(id, initialInput));
          setSample(id);
          setFictionalEdit(true);
        }}>{label}</button>)}
      </div>
      <PaperInspectionEvidence input={input} result={result} selected={selected} onSelect={setSelected} />
    </details> : null}
  </div>;
}
