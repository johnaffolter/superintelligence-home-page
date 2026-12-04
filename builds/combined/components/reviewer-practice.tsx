"use client";

import { useState } from "react";

type Decision = "in-scope" | "out-of-scope";
const LABELS: Record<Decision, string> = { "in-scope": "In scope", "out-of-scope": "Out of scope" };

export function ReviewerPractice({ moderation = false }: { moderation?: boolean }) {
  const [verdict, setVerdict] = useState<Decision | null>(null);
  const [override, setOverride] = useState<Decision | "waiting" | null>(null);
  const outOfScopeVotes = 2 + Number(verdict === "out-of-scope");
  const inScopeVotes = Number(verdict === "in-scope");
  const outcome = override ?? (outOfScopeVotes === 3 ? "out-of-scope" : "waiting");

  return (
    <section id="practice" tabIndex={-1} className="panel-card slot-mb-lg research-anchor" aria-labelledby="practice-heading">
      <p className="eyebrow-label">Fictional case · resets on reload</p>
      <h2 id="practice-heading" className="slot-subcard-title">{moderation ? "Moderation sandbox" : "Practice queue"}</h2>
      <h3>Visual alignment for product photography</h3>
      <p>The title matched <strong>alignment</strong>, but the paper is about aligning photos, not advanced AI safety. Two simulated reviewers voted Out of scope. Three matching verdicts resolve this practice case.</p>
      <fieldset className="verdict-form">
        <legend>Your practice verdict</legend>
        <div className="nav-actions">
          {(Object.entries(LABELS) as [Decision, string][]).map(([value, label]) => (
            <button key={value} type="button" className="btn-secondary btn-small" aria-pressed={verdict === value} onClick={() => { setVerdict(value); setOverride(null); }}>{label}</button>
          ))}
        </div>
      </fieldset>
      {moderation && (
        <fieldset className="verdict-form">
          <legend>Operator practice actions</legend>
          <div className="nav-actions">
            <button type="button" className="btn-secondary btn-small" onClick={() => setOverride("waiting")}>Return to review</button>
            <button type="button" className="btn-secondary btn-small" onClick={() => setOverride("out-of-scope")}>Resolve as out of scope</button>
          </div>
        </fieldset>
      )}
      <p role="status" className="form-note">
        {override ? "Operator override. " : ""}
        {outcome === "waiting" ? "Waiting for review." : `Resolved: ${LABELS[outcome]}.`} {outOfScopeVotes} out-of-scope votes, {inScopeVotes} in-scope votes.
      </p>
      <button type="button" className="btn-ghost btn-small" onClick={() => { setVerdict(null); setOverride(null); }}>Reset case</button>
    </section>
  );
}
