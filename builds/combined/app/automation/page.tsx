import type { Metadata } from "next";
import { AutomationRuns } from "@/components/automation-runs";
import { RouteHero } from "@/components/route-hero";
import { ASSESSMENT_GATES } from "@/lib/assessment-rubric";
import { RULES_SCORE_POLICY } from "@/lib/analysis";
import { automationSnapshot, OPENAPI_PATH } from "@/lib/automation-contract";
import { getAutomationSnapshot, getRunStories, getScheduledAssessmentRun } from "@/lib/automation-read";
import { ScheduledRunIdSchema } from "@/lib/schemas";
import { StreamedAnchorFocus } from "@/components/streamed-anchor-focus";
import { SCORE_GUIDE_HREF, SCORE_LIMIT } from "@/lib/score-reading";
import styles from "./automation.module.css";

export const metadata: Metadata = { title: "Automated intake", description: "Trace how the Research Index fetches, groups, assesses and ranks research, with scheduled job receipts." };
export const dynamic = "force-dynamic";

export default async function AutomationPage({ searchParams }: { searchParams: Promise<{ run?: string | string[] }> }) {
  const { run } = await searchParams;
  const selection = ScheduledRunIdSchema.safeParse(run);
  const [recorded, selected] = await Promise.all([
    getAutomationSnapshot().catch(() => null),
    selection.success ? getScheduledAssessmentRun(selection.data).catch(() => undefined) : null,
  ]);
  const linkedStories = selected ? await getRunStories(selected.id).catch(() => null) : null;
  const runs = recorded?.runs ?? null;
  const receiptRuns = selected ? [selected, ...(runs ?? []).filter(({ id }) => id !== selected.id)] : runs;
  const { graph, schedule, scoring, capabilities } = recorded ?? automationSnapshot([]);
  const weights = scoring.compositeWeights;

  return (
    <>
      <RouteHero route="automation" status={`Read-only · Configured cron: ${schedule.cron} (${schedule.timeZone})`} />
      <div className={styles.content}>
        <nav aria-label="On this page" className={styles.dataLinks}>
          <a className="research-text-link" href="#automation-runs">Recent receipts</a>
          <a className="research-text-link" href="#automation-scoring">Scoring policy</a>
          <a className="research-text-link" href="#automation-capabilities">Read-only API</a>
        </nav>
        <section className={styles.section} aria-labelledby="automation-flow">
          <h2 className="section-heading" id="automation-flow">What runs automatically</h2>
          <ol className={styles.flow}>
            {graph.stages.map((stage) => (
              <li key={stage.id}>
                <h3>{stage.title}</h3>
                <p>{stage.summary}</p>
                <a className="research-text-link" href={stage.href}>{stage.linkLabel}</a>
              </li>
            ))}
          </ol>
        </section>
        {selection.success ? <StreamedAnchorFocus targets={[`run-${selection.data}`, "run-evidence"]} /> : null}
        <AutomationRuns runs={receiptRuns} selection={run === undefined ? null : selected ? `Showing linked run ${selected.id}.` : !selection.success ? "Invalid scheduled run ID." : selected === undefined ? "The linked receipt could not be read right now." : `No public scheduled receipt was found for run ${selection.data}.`} />
        {selected ? <section className={styles.section} aria-labelledby="run-evidence">
          <h2 className="section-heading research-anchor" id="run-evidence" tabIndex={-1}>Story assessments linked to run {selected.id}</h2>
          <p className={styles.muted}>Only stories whose current stored assessment names this run are shown. Reassessments can replace older trails; missing links do not prove that no assessment happened. Gateway attempt receipts, when captured, appear in each story’s recorded verdicts and are saved with its current assessment in Neon. They are not full Gateway traces: earlier attempts, overwritten assessments, full prompts, responses, and conversation threads are not stored here.</p>
          {linkedStories === null ? <p className={styles.notice}>Linked assessments are unavailable right now.</p> : linkedStories.length === 0 ? <p className={styles.notice}>No current story trails name this run.</p> : <ul className={styles.sourceOutcomes}>{linkedStories.slice(0, 20).map((story) => <li key={story.id}><a className="research-text-link" href={`/stories/${story.id}#cascade-heading`}>{story.title}</a></li>)}</ul>}
          {linkedStories && linkedStories.length > 20 ? <p className={styles.muted}>Showing the 20 most recently assessed linked stories.</p> : null}
        </section> : null}
        <section className={styles.section} aria-labelledby="automation-scoring">
          <h2 className="section-heading" id="automation-scoring" tabIndex={-1}>Assessment and ranking rules</h2>
          <p className={styles.muted}>Current rubric: <code>{scoring.rubricVersion}</code>. Earlier receipts may reflect prior rules.</p>
          <dl className={styles.rules}>
            <div><dt>Tier 0 · Rules</dt><dd>Scope and integrity checks run first. Clear cases settle without a model. Significance and rigor raise the rule-based assessment; hype can lower it.</dd></div>
            <div><dt>Tiers 1–2 · Model review</dt><dd>A model must cite an exact excerpt, agree with the topic rules when marking a story relevant, and meet the confidence and score checks. If the cascade cannot settle, the automated assessment stays below the shortlist threshold.</dd></div>
            <div><dt>Daily top · Eligibility</dt><dd>A story must pass the scope and verdict rules and have an assessment of at least {scoring.shortlistThreshold}/10. The daily cap still applies.</dd></div>
            <div><dt>Best composite · Ranking</dt><dd>Up to {weights.assessment} points for assessment, {weights.significance} for significance, {weights.rigor} for rigor, and up to {weights.hype} deducted for hype. An unrated story earns no assessment points; it is not given a zero assessment. Votes and feed counts do not contribute.</dd></div>
          </dl>
          <details className="advanced-filters-disclosure">
            <summary>Show the rules-only, model, and fallback gates</summary>
            <ol>
              <li><strong>Rules-only decision:</strong> Rejected and out-of-scope inputs stop here. Other cases settle without a model when at least {ASSESSMENT_GATES.rulesOnly.minimumTopics} topics match, significance is at least {ASSESSMENT_GATES.rulesOnly.minimumSignificance}/100, rigor is at least {ASSESSMENT_GATES.rulesOnly.minimumRigor}/100, and hype is below {ASSESSMENT_GATES.rulesOnly.hypeExclusiveMaximum}/100.</li>
              <li><strong>Calculate the rules rating:</strong> For an in-scope input that passes integrity checks, start at {RULES_SCORE_POLICY.start}, add significance divided by 100 times {RULES_SCORE_POLICY.significanceWeight}, then add rigor divided by 100 times {RULES_SCORE_POLICY.rigorWeight}. At hype of {RULES_SCORE_POLICY.hypeThreshold}/100 or above, subtract (hype minus {RULES_SCORE_POLICY.hypeOffset}) divided by 100 times {RULES_SCORE_POLICY.hypeWeight}. Round to one decimal place and limit the result to {RULES_SCORE_POLICY.minimum}–{RULES_SCORE_POLICY.maximum}.</li>
              <li><strong>Accept a model result:</strong> It must quote the submitted title or excerpt verbatim and match a rule topic if it labels a story relevant. It must report at least {ASSESSMENT_GATES.minimumReportedConfidence.tier1 * 100}% confidence at Tier 1 or {ASSESSMENT_GATES.minimumReportedConfidence.tier2 * 100}% at Tier 2, and stay within {ASSESSMENT_GATES.maxScoreDistanceFromBaseline} points of the rules rating. Changing whether a case clears the shortlist score-and-relevance gate requires a second qualifying result that agrees on both. Confidence is self-reported, not a measured probability.</li>
              <li><strong>Fall back safely:</strong> If model review cannot settle, the automated fallback records an unsure verdict and uses the rules score capped at {ASSESSMENT_GATES.unresolvedScoreCeiling.toFixed(1)}/10. A later human verdict is a separate step. A scheduled batch receipt does not by itself prove which story or model was involved.</li>
            </ol>
          </details>
          <p>{SCORE_LIMIT} <a className="research-text-link" href={SCORE_GUIDE_HREF}>See the scoring formula and worked example</a>.</p>
        </section>
        <section className={styles.section} aria-labelledby="automation-capabilities">
          <h2 className="section-heading research-anchor" id="automation-capabilities" tabIndex={-1}>Read-only API for people and agents</h2>
          <p className={styles.muted}>Read what actually ran, or reproduce a scoring example. These operations do not trigger intake or submit a verdict.</p>
          <ul className={styles.capabilities}>
            {capabilities.map((capability) => (
              <li className={styles.receipt} key={capability.operationId}>
                <header className={styles.receiptHeader}><h3>{capability.title}</h3><span className={styles.status}>{capability.origin === "fixed-sample" ? "Practice only" : "Recorded jobs"}</span></header>
                <p>{capability.summary}</p>
                <p className={styles.muted}>{capability.limit}</p>
                <nav aria-label={capability.title} className={styles.dataLinks}>
                  <a className="research-text-link" href={capability.page}>Open in the site</a>
                  <a className="research-text-link" href={capability.exampleRequest}>Open JSON</a>
                </nav>
              </li>
            ))}
          </ul>
          <a className="research-text-link" href={OPENAPI_PATH}>OpenAPI specification</a>
        </section>
      </div>
    </>
  );
}
