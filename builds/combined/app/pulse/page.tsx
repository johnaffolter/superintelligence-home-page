import type { Metadata } from "next";
import Link from "next/link";
import { pulseIssue } from "@/lib/pulse-editorial";
import { SCORE_GUIDE_HREF } from "@/lib/score-reading";
import styles from "./pulse.module.css";

export const metadata: Metadata = {
  title: "Superintelligence Pulse",
  robots: { index: false },
  description: "A research explainer on what would count as evidence of AI superintelligence and what today’s benchmarks actually measure.",
};

function PulseFeature() {
  return (
    <article id="sample" tabIndex={-1} aria-labelledby="pulse-issue-title" className={styles.issue}>
      <header className={styles.feature}>
        <div className={styles.featureCopy}>
          <p className={styles.kicker}>Featured explainer · AI capabilities</p>
          <h2 id="pulse-issue-title">{pulseIssue.title}</h2>
          <p>{pulseIssue.dek}</p>
          <nav aria-label="In this article" className={styles.links}>
            <a href="#research" className="research-text-link">What researchers measure <span aria-hidden="true">↓</span></a>
            <a href="#evidence" className="research-text-link">What would count <span aria-hidden="true">↓</span></a>
            <a href="#index-scores" className="research-text-link">How index scores differ <span aria-hidden="true">↓</span></a>
          </nav>
        </div>
        <aside className={styles.example} aria-label="One-task example">
          <p className={styles.kicker}>A useful distinction</p>
          <h3>{pulseIssue.example.title}</h3>
          <p>{pulseIssue.example.text}</p>
        </aside>
      </header>

      <section id="research" tabIndex={-1} aria-labelledby="pulse-research-title" className={styles.section}>
        <p className={styles.kicker}>From the sources</p>
        <h3 id="pulse-research-title">What researchers measure</h3>
        <div className={styles.findings}>
          {pulseIssue.findings.map((finding) => (
            <div key={finding.source.href}>
              <h4>{finding.title}</h4>
              <p>{finding.explanation}</p>
              <a href={finding.source.href} className="research-text-link">{finding.source.label} <span aria-hidden="true">↗</span></a>
            </div>
          ))}
        </div>
      </section>

      <section id="evidence" tabIndex={-1} aria-labelledby="pulse-evidence-title" className={styles.section}>
        <p className={styles.kicker}>Pulse’s editorial test</p>
        <h3 id="pulse-evidence-title">What would count as stronger evidence</h3>
        <dl className={styles.criteria}>
          {pulseIssue.criteria.map((criterion) => (
            <div key={criterion.label} className={styles.criterion}>
              <dt><span className={styles.kicker}>{criterion.label}</span><strong>{criterion.question}</strong></dt>
              <dd>{criterion.evidence}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.watch}><strong>What to watch next:</strong> {pulseIssue.watch}</p>
      </section>

      <section id="index-scores" tabIndex={-1} aria-labelledby="pulse-scores-title" className={styles.section}>
        <p className={styles.kicker}>Reading the Research Index</p>
        <h3 id="pulse-scores-title">An index score is not a benchmark result</h3>
        <p className={styles.watch}>A benchmark tests how an AI performs on tasks. The Research Index scores <em>stories</em> to help readers sort them. Pulse’s editorial checklist is separate from both; this explainer does not score any AI system.</p>
        <nav aria-label="Continue exploring the Research Index" className={styles.links}>
          <a href={SCORE_GUIDE_HREF} className="research-text-link">How to read index scores <span aria-hidden="true">→</span></a>
          <a href="/#results" className="research-text-link">Browse research <span aria-hidden="true">→</span></a>
          <a href="#sample" className="research-text-link">Back to the explainer <span aria-hidden="true">↑</span></a>
        </nav>
      </section>
    </article>
  );
}

export default function PulsePage() {
  return (
    <div className={styles.pulse}>
      <header className={styles.masthead}>
        <p className={styles.kicker}>The Research Index · Editorial</p>
        <h1>Superintelligence <em>Pulse</em></h1>
        <p>What can advanced AI do today, and what evidence would show that it has surpassed human experts across many fields?</p>
        <nav aria-label="Pulse sections" className={styles.links}>
          <a href="#sample" className="btn-primary">Read the featured explainer <span aria-hidden="true">↓</span></a>
          <a href="#membership" className="research-text-link">See the membership proposal</a>
        </nav>
      </header>

      <PulseFeature />

      <section id="membership" tabIndex={-1} aria-labelledby="pulse-membership-title" className={styles.membership}>
        <div>
          <p className={styles.kicker}>Proposed membership</p>
          <h2 id="pulse-membership-title">A research desk for decisions you can&apos;t outsource.</h2>
          <p>For investors, strategy teams, and operators who need to separate a capability demo from a change worth planning around.</p>
        </div>
        <div>
          <ul>
            <li><strong>Deep research:</strong> sourced theses, competing explanations, and indicators that could prove us wrong.</li>
            <li><strong>Analyst reviews:</strong> what a paper or benchmark establishes, where it falls short, and why it matters outside the lab.</li>
            <li><strong>Reader discussions:</strong> proposed analyst-led threads that take counterarguments seriously and surface questions for the next report.</li>
          </ul>
          <p>Paid membership and discussion threads are not open yet. Read the public brief or create a free Research Index account to save stories.</p>
          <div className={styles.links}>
            <Link href="/brief" className="btn-primary">Read the public brief →</Link>
            <Link href="/signup" className="btn-secondary">Create a free index account</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
