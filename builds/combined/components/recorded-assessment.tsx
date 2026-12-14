import type { StoryDetailView } from "@/lib/stories";
import type { AssessmentEvidence } from "@/lib/assessment-evidence";
import { TOPIC_LABEL_BY_ID } from "@/lib/ontology";
import { assessmentOrigin, formatRecordedAssessment } from "@/lib/score-reading";
import type { AssessmentTrailStep } from "@/lib/schemas";
import trace from "./story-trace.module.css";

const statusLabels = {
  settled: "Rules decided",
  escalated: "Referred for model review",
  skipped: "Not called",
  accepted: "Model result accepted",
  "not-accepted": "Model result not accepted",
  unavailable: "No usable model response",
} satisfies Record<NonNullable<AssessmentTrailStep["status"]>, string>;

export function RecordedAssessment({ story, evidence }: { story: StoryDetailView; evidence: AssessmentEvidence }) {
  return <section className={trace.detailBody} aria-labelledby="cascade-heading">
    <h3 id="cascade-heading" tabIndex={-1} className="research-anchor">Stored assessment</h3>
    <p><strong>{assessmentOrigin(story)}</strong> · {formatRecordedAssessment(story.aiScore)}. This is the stored assessment, not a fresh model call or a fact check.</p>
    <p>{evidence.job ? <>Written by scheduled <a href={evidence.job.href}>assessment run {evidence.job.id}</a>. The receipt reports batch totals, not this story’s verdict.</> : <>No scheduled job ID was recorded for this story. <a href="/automation#automation-scoring">See how assessment jobs work</a>.</>}</p>
    {evidence.recordedInput === "changed" ? <p>The indexed title, summary, or URL changed after assessment. The original text is not reconstructed here.</p> :
      evidence.recordedInput === "not-recorded" ? <p>The text shown above is the current index entry. This record did not capture an input fingerprint or model quote offsets.</p> :
      <p>The <a href="#evidence-heading">current indexed title, summary, and URL</a> match the assessment input.{evidence.sourceKind ? ` Recorded source type: ${evidence.sourceKind}.` : ""}</p>}
    {evidence.machineResult ? <p>Machine outcome at write time: {formatRecordedAssessment(evidence.machineResult.score)} · {evidence.machineResult.verdict}.</p> : null}
    {evidence.steps.length ? <ol className={trace.verdicts}>
      {evidence.steps.map((step, index) => {
        const modelTier = step.tier === 1 || step.tier === 2;
        const stage = step.tier === 3 ? "Human review" : modelTier ? `Model pass ${step.tier}` : "Rules and topic matches";
        return <li key={`${step.tier}-${index}`}>
          <strong>{stage}</strong> — {step.status ? statusLabels[step.status] : `Stored verdict: ${step.verdict}`}
          {step.score !== undefined ? <p>Step score: {formatRecordedAssessment(step.score)} · Verdict: {step.verdict}</p> : null}
          {step.note ? <p>{step.note}</p> : null}
          {step.quote ? <p>Quote matched in indexed {step.quote.field}: <q>{step.quote.quote}</q>. This confirms a text match, not the claim.</p> : null}
          {step.agreedTopicIds?.length ? <p>Topics shared by this model and the rules: {step.agreedTopicIds.map((id) => TOPIC_LABEL_BY_ID.get(id) ?? id).join(", ")}.</p> : null}
          {modelTier && !step.gateway && step.status !== "skipped" ? <p>No Gateway usage receipt is stored for this step.</p> : null}
          {step.model || step.rubricVersion || step.gateway ? <details className="advanced-filters-disclosure">
            <summary>Technical details<span className="sr-only"> for {stage}</span></summary>
            <dl className="scoring-facts">
              {step.model ? <div><dt>{modelTier ? "Requested model" : "Method"}</dt><dd className={trace.model}>{step.model}</dd></div> : null}
              {step.rubricVersion ? <div><dt>Rubric version</dt><dd>{step.rubricVersion}</dd></div> : null}
              {step.ruleInputs ? <>
                <div><dt>Inputs to the rules</dt><dd>{step.ruleInputs.significanceScore}/100 significance · {step.ruleInputs.rigorScore}/100 rigor · {step.ruleInputs.hypeScore}/100 hype</dd></div>
                <div><dt>Source category at assessment</dt><dd>{step.ruleInputs.artifactKind}</dd></div>
                <div><dt>Recorded rule topics</dt><dd>{step.ruleInputs.topicIds.map((id) => TOPIC_LABEL_BY_ID.get(id) ?? id).join(", ") || "None"}</dd></div>
              </> : null}
              {step.confidence > 0 && step.tier !== 3 ? <div><dt>{modelTier ? "Model-reported confidence" : "Recorded rule confidence"}</dt><dd>{Math.round(step.confidence * 100)}%</dd></div> : null}
              {step.gateway ? <>
                {step.gateway.startedAt ? <div><dt>Attempt started</dt><dd><time dateTime={step.gateway.startedAt}>{step.gateway.startedAt}</time></dd></div> : null}
                {step.gateway.outcome ? <div><dt>Request outcome</dt><dd>{step.gateway.outcome === "response" ? "Structured response received" : step.gateway.outcome === "invalid-output" ? "Structured output could not be parsed or validated" : "No usable response"}</dd></div> : null}
                <div><dt>Attempt duration</dt><dd>{step.gateway.durationMs.toLocaleString("en-US")} ms</dd></div>
                {step.gateway.inputTokens !== undefined ? <div><dt>Input tokens</dt><dd>{step.gateway.inputTokens.toLocaleString("en-US")}</dd></div> : null}
                {step.gateway.outputTokens !== undefined ? <div><dt>Output tokens</dt><dd>{step.gateway.outputTokens.toLocaleString("en-US")}</dd></div> : null}
              </> : null}
            </dl>
          </details> : null}
        </li>;
      })}
    </ol> : <p>No step-by-step trail was recorded. The index does not infer which checks ran.</p>}
    <p className="field-hint">Verdict confidence is not a calibrated probability. Older records may not include today’s rubric version or Gateway usage.</p>
    <nav className="story-reading-links" aria-label="Recorded assessment evidence"><a href={`/api/stories/${story.id}/audit`}>Open story audit JSON</a></nav>
  </section>;
}
