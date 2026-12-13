"use client";

import { useEffect, useRef, useState } from "react";
import { EvidenceFeedbackDraftForm } from "@/components/evidence-feedback-draft";
import { EvidenceIcon } from "@/components/evidence-icon";
import { EvidenceCritiqueSchema, EvidenceInputSchema, REVIEW_BASES, type EvidenceCritique, type EvidenceDecision, type EvidenceInput } from "@/lib/evidence-decision";
import type { EvidenceFeedbackRun } from "@/lib/evidence-feedback";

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
    {!eligible ? <p>Not available for this input. The evidence review above uses rules only.</p> : <>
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

export function EvidenceDecisionPanel({ decision, input, signinHref, run }: { decision: EvidenceDecision; input: EvidenceInput; signinHref: string | null; run: EvidenceFeedbackRun }) {
  const { basis, coverage, source } = decision;
  const criterion = basis.kind === "criterion" ? decision.criteria.find(({ id }) => id === basis.criterionId) : null;
  return <section className="evidence-decision" aria-labelledby="evidence-decision">
    <div className="evidence-result" role="status">
      <h3 id="evidence-decision" className="research-anchor" tabIndex={-1}><EvidenceIcon name="next" /> Next check <span>· {decision.profile.label}</span></h3>
      <p className="evidence-next"><strong>{decision.actionLabel}</strong></p>
      <p>{decision.nextCheck}</p>
      <dl className="evidence-decision-map">
        <div><dt>Why this check</dt><dd>{criterion ? `${criterion.label} — ${CRITERION_STATUS[criterion.status]}` : REVIEW_BASES[basis.kind]}</dd></div>
        <div><dt>Evidence reviewed</dt><dd>{coverage.percent === null ? "No passage to review" : `${coverage.matched} of ${coverage.total} text criteria matched`}</dd></div>
        <div><dt>What it changes</dt><dd>Nothing in the index. This is a reading aid, not a fact check.</dd></div>
      </dl>
      {decision.reviewScope === "study-context" ? <p className="evidence-coverage">Study example · No topic match for the live index</p> : null}
    </div>
    <details className="advanced-filters-disclosure" name="inspector-details">
      <summary><span><EvidenceIcon name="evidence" /> Explain this result</span><span className="disclosure-chevron" aria-hidden="true" /></summary>
      <p>Only criteria with all required signals count toward coverage. A missing signal may still be present in the full publication.</p>
      {coverage.percent !== null ? <ul className="stack-list">
        {decision.criteria.map((criterion) => <li key={criterion.id} className="stack-row">
          <strong>{criterion.label}</strong> — {CRITERION_STATUS[criterion.status]}{criterion.essential ? " · affects next step" : ""}
          {criterion.matches.length ? <ul>{Array.from(Map.groupBy(criterion.matches, ({ snippet }) => snippet), ([snippet, matches]) => (
            <li key={snippet}>{matches.map(({ label }) => label).join(" · ")}{snippet ? <>: “{snippet}”</> : null}</li>
          ))}</ul> : null}
          <p>{criterion.check}</p>
        </li>)}
      </ul> : null}
      <dl className="scoring-facts">
        <div><dt>Supplied source kind</dt><dd>{source.suppliedKind}</dd></div>
        <div><dt>Supplied host</dt><dd>{source.suppliedHost ?? "Not recorded"}</dd></div>
        <div><dt>Identifier in passage</dt><dd>{source.primaryReferenceHint ?? "Not found"}</dd></div>
        <div><dt>Independent corroboration</dt><dd>Not checked</dd></div>
      </dl>
      <p>An identifier is a lead, not proof of attribution. The inspector does not open URLs, check disclosures, or check peer review. {source.indexedFeeds === 0 ? "No indexed feeds were supplied." : `${source.indexedFeeds} indexed ${source.indexedFeeds === 1 ? "feed is" : "feeds are"} not independent evidence.`}</p>
    </details>
    <EvidenceFeedbackDraftForm key={JSON.stringify([run, input])} decision={decision} run={run} />
    <details className="advanced-filters-disclosure" name="inspector-details">
      <summary><span>Optional model opinion</span><span className="disclosure-chevron" aria-hidden="true" /></summary>
      {run.kind === "fictional-edit" ? <p>Not available for fictional edits. Reset text to use the original input.</p> : <ModelOpinion key={JSON.stringify(input)} input={input} decision={decision} signinHref={signinHref} />}
    </details>
  </section>;
}
