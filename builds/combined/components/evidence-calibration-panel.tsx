import { CALIBRATION_SET_VERSION, EVIDENCE_CALIBRATION_CASES } from "@/lib/evidence-calibration-cases";
import { EVIDENCE_PROFILE_LABELS, REVIEW_ACTIONS } from "@/lib/evidence-decision";
import { evaluatePaperInspection } from "@/lib/paper-inspection";
import { paperInspectionLinks } from "@/lib/paper-inspection-input";

const cases = EVIDENCE_CALIBRATION_CASES.map(({ title, summary, url, ...study }) => {
  const input = { title, summary, url, sourceKind: "papers", sourceCount: 0 } as const;
  const { evidenceDecision: actual } = evaluatePaperInspection(input);
  const { expected } = study;
  const criteriaMatched = Object.entries(expected.criteria).every(([id, status]) => actual.criteria.some((criterion) => criterion.id === id && criterion.status === status));
  return {
    ...study, url, actual, href: paperInspectionLinks(input)?.page ?? "/analysis?tab=live-inspector",
    agrees: actual.profile.id === expected.profile && actual.action === expected.action && criteriaMatched,
  };
});

export function EvidenceCalibrationPanel() {
  const matched = cases.filter(({ agrees }) => agrees).length;
  return <section className="calibration-panel" aria-labelledby="calibration-heading">
    <div className="calibration-intro">
      <h2 id="calibration-heading" className="section-heading research-anchor" tabIndex={-1}>Study examples</h2>
      <p><strong>{matched} of {cases.length} match project labels.</strong> Not an independent test.</p>
    </div>
      <ul className="calibration-list">
        {cases.map(({ id, label, citation, url, href, actual, expected, agrees }) => <li key={id}>
          <div className="calibration-study-head"><h3>{label}</h3><span>{agrees ? "Matches label" : "Differs from label"}</span></div>
          <p className="calibration-citation">{citation}</p>
          <p className="calibration-citation">{EVIDENCE_PROFILE_LABELS[expected.profile]} · {REVIEW_ACTIONS[expected.action]}</p>
          <div className="calibration-links">
            <a className="btn-secondary btn-small" href={`${href}#evidence-decision`}>Inspect {label}</a>
            <a href={url}>Original<span className="sr-only"> publication: {label}</span></a>
          </div>
          <details className="study-label-details">
            <summary>Why this label?<span className="sr-only"> {label}</span></summary>
            <p>{expected.rationale}</p>
            {agrees ? null : <p><strong>Rules:</strong> {actual.profile.label} · {actual.actionLabel}.</p>}
          </details>
        </li>)}
      </ul>
      <details className="advanced-filters-disclosure">
        <summary>How these examples are labeled</summary>
        <p>A case matches when the review profile, next step, and each labeled criterion agree. These are project-authored labels for selected abstract passages, not author ratings, peer review, or an independent holdout. No model ran.</p>
        <p className="calibration-citation">{CALIBRATION_SET_VERSION} · {cases[0].actual.version}</p>
      </details>
  </section>;
}
