"use client";

import { useEffect, useRef, useState } from "react";
import { EvidenceCritiqueSchema, EvidenceInputSchema, type EvidenceCritique, type EvidenceDecision, type EvidenceInput } from "@/lib/evidence-decision";

const CRITERION_STATUS = { matched: "Signals found", partial: "Some signals found", "not-found": "Not found in this text" } as const;
const OPINION_LABEL = { agree: "Agrees with the rules", challenge: "Challenges the rules", insufficient: "Insufficient text for an opinion" } as const;

type RequestState = { status: "idle" | "pending" } | { status: "error"; message: string } | { status: "success"; model: string; opinion: EvidenceCritique };

function ModelOpinion({ input, decision, signinHref }: { input: EvidenceInput; decision: EvidenceDecision; signinHref: string | null }) {
  const [state, setState] = useState<RequestState>({ status: "idle" });
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function requestOpinion() {
    if (pending.current) return;
    const parsedInput = EvidenceInputSchema.safeParse(input);
    if (!parsedInput.success) return;
    const controller = new AbortController();
    pending.current = controller;
    setState({ status: "pending" });
    try {
      const response = await fetch("/api/analyze/critique", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsedInput.data), signal: controller.signal,
      });
      const body = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) {
        setState({ status: "error", message: typeof body.error === "string" ? body.error : "No model opinion is available." });
        return;
      }
      const result = EvidenceCritiqueSchema.safeParse(body.opinion);
      if (!result.success || typeof body.model !== "string" || body.version !== decision.version) {
        setState({ status: "error", message: "No model opinion was accepted for this version of the rubric." });
        return;
      }
      setState({ status: "success", model: body.model, opinion: result.data });
    } catch {
      if (!controller.signal.aborted) setState({ status: "error", message: "The request did not finish. The rules review is still available." });
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }

  const eligible = decision.modelEligible && EvidenceInputSchema.safeParse(input).success;
  return <div className="evidence-opinion">
    <h4>Optional model opinion</h4>
    {!eligible ? <p>Not available for this input. Follow the rules review above first.</p> : <>
      <p>A request sends this title and passage to the model. Only use text you can share. The opinion is not a fact check, is not added to the index, and cannot change the rule output.</p>
      {signinHref ? <a className="btn-secondary btn-small" href={signinHref}>Sign in to request an opinion</a> : <button type="button" className="btn-secondary btn-small" disabled={state.status === "pending" || state.status === "success"} onClick={requestOpinion}>
        {state.status === "pending" ? "Requesting opinion…" : state.status === "success" ? "Opinion received" : state.status === "error" ? "Retry model opinion" : "Request model opinion"}
      </button>}
    </>}
    <div role="status">
      {state.status === "error" ? <p>{state.message}</p> : null}
      {state.status === "success" ? <>
        <p><strong>{OPINION_LABEL[state.opinion.assessment]}:</strong> {decision.criteria.find(({ id }) => id === state.opinion.criterion)?.label}. {state.opinion.rationale}</p>
        {state.opinion.passage ? <blockquote>{state.opinion.passage}</blockquote> : null}
        <p><strong>What to check:</strong> {state.opinion.nextCheck}</p>
        <p>Model: {state.model}</p>
      </> : null}
    </div>
  </div>;
}

export function EvidenceDecisionPanel({ decision, input, signinHref }: { decision: EvidenceDecision; input: EvidenceInput; signinHref: string | null }) {
  const { coverage, source } = decision;
  return <section className="evidence-decision" aria-labelledby="evidence-decision">
    <p className="mono-kicker">Evidence review · {decision.profile.label}</p>
    <h3 id="evidence-decision" className="research-anchor" tabIndex={-1}>What should you check next?</h3>
    <div className="evidence-result" role="status">
      <p><strong>{decision.actionLabel}.</strong> {decision.nextCheck}</p>
      <p>{coverage.percent === null ? "No passage to score." : <><strong>{coverage.percent}% of criteria matched</strong> ({coverage.matched} of {coverage.total}).</>} Phrase coverage is not study quality, confidence, or feed rank.</p>
    </div>
    <details className="advanced-filters-disclosure">
      <summary>Inspect criteria and source information</summary>
      <p>Only criteria with all required signals count toward coverage. A missing signal may still be present in the full publication.</p>
      {coverage.percent !== null ? <ul className="stack-list">
        {decision.criteria.map((criterion) => <li key={criterion.id} className="stack-row">
          <strong>{criterion.label}</strong> — {CRITERION_STATUS[criterion.status]}{criterion.essential ? " · affects next step" : ""}
          {criterion.matches.length ? <ul>{criterion.matches.map(({ id, label, snippet }) => <li key={id}>{label}{snippet ? <>: “{snippet}”</> : null}</li>)}</ul> : null}
          <p>{criterion.check}</p>
        </li>)}
      </ul> : null}
      <dl className="scoring-facts">
        <div><dt>Supplied source kind</dt><dd>{source.suppliedKind}</dd></div>
        <div><dt>Supplied host</dt><dd>{source.suppliedHost ?? "Not recorded"}</dd></div>
        <div><dt>Identifier in passage</dt><dd>{source.primaryReferenceHint ?? "Not found"}</dd></div>
        <div><dt>Independent corroboration</dt><dd>Not checked</dd></div>
      </dl>
      <p>An identifier is a lead, not proof of attribution. The inspector does not open URLs, check disclosures or peer review, or treat {source.indexedFeeds} indexed {source.indexedFeeds === 1 ? "feed" : "feeds"} as independent evidence.</p>
    </details>
    <ModelOpinion key={JSON.stringify(input)} input={input} decision={decision} signinHref={signinHref} />
  </section>;
}
