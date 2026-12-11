import { WORKED_EVALUATION_EXAMPLES } from "@/lib/canon-stories";
import { REVIEW_ACTIONS } from "@/lib/evidence-decision";
import { comparisonExampleId, replayFixedExample, workedExampleLinks } from "@/lib/evidence-replay";
import { STORY_SCORE_LABELS } from "@/lib/score-reading";
import styles from "./evaluation-trace.module.css";

const examples = WORKED_EVALUATION_EXAMPLES.map(({ id, shortLabel }) => ({ id, label: shortLabel.replace(/^\d+\. /, ""), replay: replayFixedExample(id)! }));
const byId = new Map(examples.map(({ replay }) => [replay.id, replay]));
const verdictLabels = { relevant: "Relevant", irrelevant: "Not relevant", reject: "Rejected" } as const;

export function ExampleComparison({ id, against }: { id: string; against?: string }) {
  const baseline = byId.get(id);
  const peer = byId.get(comparisonExampleId(id, against));
  if (!baseline || !peer) return null;
  const difference = peer.scores.estimate10 - baseline.scores.estimate10;
  return <details className="advanced-filters-disclosure" id="example-comparison" open={Boolean(against)}>
    <summary><span>Compare rescored examples · {examples.length} cases</span><span className="disclosure-chevron" aria-hidden="true" /></summary>
    <p>Both cases use {baseline.rubricVersion}. The difference compares two inputs under the same rules, not a change in scoring quality or model capability.</p>
    <div className={styles.comparison}>
      {[baseline, peer].map((replay, index) => <article className={styles.case} key={replay.id}>
        <p className="mono-kicker">{index === 0 ? "Selected case" : "Compared case"}</p>
        <h4>{replay.title}</h4>
        <dl>
          <div><dt>Index verdict</dt><dd>{verdictLabels[replay.classification.verdict]}</dd></div>
          <div><dt>{STORY_SCORE_LABELS.preview}</dt><dd>{replay.scores.estimate10.toFixed(1)}/10</dd></div>
          <div><dt>{STORY_SCORE_LABELS.compositePreview}</dt><dd>{replay.scores.compositePreview100}/100</dd></div>
        </dl>
        <p><strong>Review step:</strong> {REVIEW_ACTIONS[replay.evidence.action]}</p>
        <a href={`${workedExampleLinks(replay.id, index === 0 ? peer.id : baseline.id).inspector}`}>Inspect {index === 0 ? "selected" : "compared"} passage</a>
      </article>)}
    </div>
    <p><strong>Difference in rule-based estimate:</strong> {difference > 0 ? "+" : ""}{difference.toFixed(1)} points (compared minus selected).</p>
    <details>
      <summary>All {examples.length} results and compare links</summary>
      <ul className={styles.caseList}>
        {examples.map(({ id: item, label, replay }) => <li key={item}>
          <a href={workedExampleLinks(item, item === peer.id ? baseline.id : peer.id).example} aria-current={item === baseline.id ? "page" : undefined}>{label}</a>
          <span> · {replay.scores.estimate10.toFixed(1)}/10 · {verdictLabels[replay.classification.verdict]}</span>
          {item !== baseline.id ? <a className={styles.compareLink} href={`${workedExampleLinks(baseline.id, item).example.split("#")[0]}#example-comparison`} aria-current={item === peer.id ? "true" : undefined} aria-label={`Compare with ${label}`}>Compare</a> : null}
        </li>)}
      </ul>
    </details>
  </details>;
}
