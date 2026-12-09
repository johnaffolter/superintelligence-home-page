import type { ReactNode } from "react";
import type { evaluatePaperInspection } from "@/lib/paper-inspection";
import type { PaperInspectionInput } from "@/lib/paper-inspection-input";
import { annotatePaperPassage, paperSignals, type PaperSignal } from "@/lib/paper-inspection-signals";
import { STORY_SCORE_LABELS } from "@/lib/score-reading";

const SIGNAL_LABELS = {
  rigor: "Methods and measurements",
  negated: "Methods explicitly absent",
  ontology: "Topics matched",
  hype: "Sweeping language",
} satisfies Record<PaperSignal["kind"], string>;

function AnnotatedPassage({ text, signals, selected }: { text: string; signals: PaperSignal[]; selected: string | null }) {
  if (!text) return <span className="muted">No passage provided.</span>;
  const chunks: ReactNode[] = [];
  let cursor = 0;
  for (const span of annotatePaperPassage(text, signals, selected)) {
    if (span.start > cursor) chunks.push(text.slice(cursor, span.start));
    chunks.push(<mark key={span.start} className={`ms-mark ms-${span.signal.kind}${selected === span.signal.key ? " is-focused" : ""}`} title={span.signal.label}>{text.slice(span.start, span.end)}</mark>);
    cursor = span.end;
  }
  return <>{chunks}{text.slice(cursor)}</>;
}

export function PaperInspectionEvidence({ input, result, selected, onSelect }: {
  input: PaperInspectionInput;
  result: ReturnType<typeof evaluatePaperInspection>;
  selected: string | null;
  onSelect: (key: string | null) => void;
}) {
  const { tagged, analysis, rules, composite } = result;
  const signals = paperSignals(result);
  const scores = [
    { label: STORY_SCORE_LABELS.preview, score: rules.baseline.score.toFixed(1), max: 10 },
    { label: STORY_SCORE_LABELS.significance, score: analysis.significanceScore, max: 100 },
    { label: STORY_SCORE_LABELS.rigor, score: analysis.rigorScore, max: 100 },
    { label: STORY_SCORE_LABELS.composite, score: composite.score, max: 100 },
  ];

  return <div className="manuscript-split">
    <div className="manuscript-sheet">
      <div className="manuscript-scope-banner" data-in-scope={tagged.inScope ? "true" : "false"}>
        <span className="scope-pill">{tagged.inScope ? "Topic in scope" : "Topic out of scope"}</span>
        <span className="scope-reason-inline">{tagged.scopeReason}</span>
      </div>
      <h3 className="manuscript-title"><AnnotatedPassage text={input.title} signals={signals} selected={selected} /></h3>
      <p className="manuscript-abstract"><AnnotatedPassage text={input.summary} signals={signals} selected={selected} /></p>
      <div className="manuscript-meta-footer">
        <span>Artifact class: <strong>{analysis.paperRigor.paperKind.label}</strong></span>
        <span>Credibility band: <strong>{analysis.paperRigor.credibilityBand}</strong></span>
        <span>Formal proof signal: <strong>{analysis.paperRigor.formalProof.label}</strong></span>
      </div>
    </div>
    <aside className="manuscript-margin" aria-label="Scoring signals">
      <div className="margin-score-grid">
        {scores.map(({ label, score, max }) => <div key={label} className="margin-stat">
          <span className="mono-kicker">{label}</span>
          <strong className="margin-stat-val">{score}<small>/{max}</small></strong>
        </div>)}
      </div>
      {signals.length === 0 ? <p className="margin-empty">No signals found in this text.</p> : null}
      {(Object.entries(SIGNAL_LABELS) as [PaperSignal["kind"], string][]).map(([kind, label]) => {
        const matches = signals.filter((signal) => signal.kind === kind);
        if (!matches.length) return null;
        return <div key={kind} className="margin-block">
          <div className="audit-col-head"><span className="mono-kicker">{label}</span></div>
          <ul className="margin-chip-list">
            {matches.map((signal) => <li key={signal.key}>
              {signal.terms.some(Boolean) ? <button type="button" aria-pressed={selected === signal.key} className={`margin-attr-btn ${kind}${selected === signal.key ? " is-focused" : ""}`} onClick={() => onSelect(selected === signal.key ? null : signal.key)}>
                <span>{signal.label}</span><span className="mono-num">{signal.detail}</span>
              </button> : <span className="margin-empty">{signal.label} · {signal.detail}</span>}
              {selected === signal.key ? <p className="margin-empty">{signal.terms.filter(Boolean).join(" · ")}</p> : null}
            </li>)}
          </ul>
        </div>;
      })}
      <details className="margin-block">
        <summary>Significance breakdown</summary>
        <ul className="waterfall-list compact">
          {analysis.why.map((factor) => <li key={factor.factor} className="waterfall-row">
            <div className="waterfall-meta"><span>{factor.factor}</span><span className="mono-num">{factor.points > 0 ? `+${factor.points}` : factor.points}</span></div>
          </li>)}
        </ul>
      </details>
    </aside>
  </div>;
}
