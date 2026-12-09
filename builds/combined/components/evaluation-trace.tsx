import type { EvaluationTrace as Trace } from "@/lib/evaluation-trace";
import styles from "./evaluation-trace.module.css";

const STATUS = { computed: "Calculated", stopped: "Gate closed", "not-run": "Not run" } as const;

export function EvaluationTrace({ trace, sourceDate }: { trace: Trace; sourceDate?: string | null }) {
  return <details className={`advanced-filters-disclosure ${styles.trace}`}>
    <summary><span>Decision trace · four layers</span><span className="disclosure-chevron" aria-hidden="true" /></summary>
    <p className={styles.note}>Read left to right on a wide screen or top to bottom on a phone. This is rule order, not a timed execution log.</p>
    {sourceDate !== undefined ? <p className={styles.note}>{sourceDate ? <>Related publication · <time dateTime={sourceDate}>{sourceDate}</time></> : "No publication date is linked to this sample."}</p> : null}
    <ol className={styles.lanes} aria-label="Scoring decision stages">
      {trace.layers.map((layer, index) => <li key={layer.id} className={styles.lane}>
        <details>
          <summary>
            <span className={styles.stage}><span className={styles.index}>{index + 1}</span><span>{layer.label}</span></span>
            <strong>{layer.outcome}</strong>
            <span className={styles.status} data-status={layer.status}>{STATUS[layer.status]}</span>
          </summary>
          <p>{layer.detail}</p>
        </details>
      </li>)}
    </ol>
  </details>;
}
