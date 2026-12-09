import { EvidenceReplayCaseSchema, workedExampleLinks } from "@/lib/evidence-replay";
import { RESEARCH_ACTIONS } from "@/lib/route-experience";
import styles from "./evaluation-trace.module.css";

const repo = "https://github.com/johnaffolter/superintelligence-home-page/commit/";

const handoffs = [
  { label: "Branches → Combined", before: "The flat-keyword replay missed relevant work. The broader topic replay admitted off-topic uses of alignment, self-improving, and AGI.", after: "Combined makes scope and integrity explicit before model review. The benchmark keeps the old approaches visible instead of treating them as the current rules.", reference: { href: RESEARCH_ACTIONS.scoringComparison.href, label: "Compare the original approaches" } },
  { label: "Scoring layers → output", before: "The guide and inspector had separate scoring paths until the evaluator was shared. A displayed score still did not say whether review ran, why a case stopped, or what remained unverified.", after: "The inspector and fixed replay use the same evaluator and trace. Estimated scores, evidence matches, model routing, and human review are shown separately.", reference: { href: `${repo}79155860d2a0fdaebb3092df3a5602edacc37ca4`, label: "See the evaluator consolidation in Git" } },
  { label: "Tabs → examples and JSON", before: "The Reading guide link reset the selected case. The JSON export was a lab-wide bundle rather than a receipt for one example.", after: `The selected case and comparison travel between Analysis tabs. Each of the ${EvidenceReplayCaseSchema.options.length} practice cases has its own replay with a rubric version, source context, and trace. Edited text stays in the inspector unless you choose to share it.`, reference: { href: workedExampleLinks().json, label: "Open a single-case receipt" } },
] as const;

export function ScoringHandoff() {
  return <details className="advanced-filters-disclosure" id="scoring-handoff">
    <summary><span>What got lost between builds, tabs, and outputs?</span><span className="disclosure-chevron" aria-hidden="true" /></summary>
    <p>Most of the loss was in what reached the reader: the rules and examples were still in the repo, but their context did not always survive the next link or export.</p>
    <ol className={styles.caseList}>
      {handoffs.map(({ label, before, after, reference }) => <li key={label}>
        <details>
          <summary><strong>{label}</strong></summary>
          <dl className="story-assessment-summary">
            <div><dt>Before</dt><dd>{before}</dd></div>
            <div><dt>After</dt><dd>{after}</dd></div>
          </dl>
          <a className="research-text-link" href={reference.href}>{reference.label}</a>
        </details>
      </li>)}
    </ol>
    <p><strong>How we keep improving:</strong> When a case fails, save the exact input and expected outcome before changing the rules. Replay the same cases against both versions and check for new false or missed picks. Then use independently reviewed examples to test cases the team has not tuned against. Re-run the links and exports as well as the scorer.</p>
    <p className={styles.note}>The rescored samples and public benchmark measure replay behavior, not changes in model capability, live ranking quality, or scientific validity.</p>
  </details>;
}
