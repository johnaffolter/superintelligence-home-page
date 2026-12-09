import type { Metadata } from "next";
import { AutomationRuns } from "@/components/automation-runs";
import { RouteHero } from "@/components/route-hero";
import { AUTOMATION_DATA_PATH, automationSnapshot, OPENAPI_PATH } from "@/lib/automation-contract";
import { getAutomationSnapshot } from "@/lib/automation-read";
import { SCORE_GUIDE_HREF, SCORE_LIMIT } from "@/lib/score-reading";
import styles from "./automation.module.css";

export const metadata: Metadata = { title: "Automated intake", description: "Trace how the Research Index fetches, groups, assesses and ranks research, with scheduled job receipts." };
export const dynamic = "force-dynamic";

export default async function AutomationPage() {
  const recorded = await getAutomationSnapshot().catch(() => null);
  const { graph, schedule, scoring } = recorded ?? automationSnapshot([]);
  const weights = scoring.compositeWeights;

  return (
    <>
      <RouteHero route="automation" status={`Read-only · Configured cron: ${schedule.cron} (${schedule.timeZone})`} />
      <div className={styles.content}>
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
        <AutomationRuns runs={recorded?.runs ?? null} />
        <section className={styles.section} aria-labelledby="automation-scoring">
          <h2 className="section-heading" id="automation-scoring" tabIndex={-1}>Assessment and ranking rules</h2>
          <p className={styles.muted}>Current rubric: <code>{scoring.rubricVersion}</code>. Earlier receipts may reflect prior rules.</p>
          <dl className={styles.rules}>
            <div><dt>Tier 0 · Rules</dt><dd>Scope and integrity checks run first. Clear cases settle without a model. Significance and rigor raise the rule-based assessment; hype can lower it.</dd></div>
            <div><dt>Tiers 1–2 · Model review</dt><dd>A model must cite an exact excerpt, agree with the topic rules when marking a story relevant, and meet the confidence and score checks. If the cascade cannot settle, the automated assessment stays below the shortlist threshold.</dd></div>
            <div><dt>Daily top · Eligibility</dt><dd>A story must pass the scope and verdict rules and have an assessment of at least {scoring.shortlistThreshold}/10. The daily cap still applies.</dd></div>
            <div><dt>Best composite · Ranking</dt><dd>Up to {weights.assessment} points for assessment, {weights.significance} for significance, {weights.rigor} for rigor, and up to {weights.hype} deducted for hype. An unrated story earns no assessment points; it is not given a zero assessment. Votes and feed counts do not contribute.</dd></div>
          </dl>
          <p>{SCORE_LIMIT} <a className="research-text-link" href={SCORE_GUIDE_HREF}>See the score glossary</a>.</p>
        </section>
        <nav aria-label="Automation data" className={styles.dataLinks}>
          <span>Machine-readable</span>
          <a className="research-text-link" href={AUTOMATION_DATA_PATH}>Job receipts and graph (JSON)</a>
          <a className="research-text-link" href={OPENAPI_PATH}>OpenAPI specification</a>
        </nav>
      </div>
    </>
  );
}
