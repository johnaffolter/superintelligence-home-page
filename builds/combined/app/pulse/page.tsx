import type { Metadata } from "next";
import Link from "next/link";
import { localizeRouteHref, ROUTES } from "@/lib/route-experience";
import { ResearchDeskSection } from "@/components/research-desk-section";
import { ALIGNMENT_FEED_HREF, storyPath } from "@/lib/editorial";
import { getPublicResearchDesk } from "@/lib/research-desk-read";
import { pulseIssue, type SourceFinding } from "@/lib/pulse-editorial";
import { getResearchReferences } from "@/lib/research-intake";
import { SCORE_GUIDE_HREF } from "@/lib/score-reading";
import styles from "./pulse.module.css";

export const metadata: Metadata = {
  title: "Superintelligence Pulse",
  robots: { index: false },
  description: "A research explainer on what would count as evidence of AI superintelligence and what today’s benchmarks actually measure.",
};

const sourceDateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

export const dynamic = "force-dynamic";

type ReferenceLookup = Awaited<ReturnType<typeof getResearchReferences>>;

function StudyNotes({ finding, references }: { finding: SourceFinding; references: ReferenceLookup }) {
  const record = references.byHref.get(finding.source.href);
  const indexHref = record ? `${storyPath(record.id)}?returnTo=${encodeURIComponent(`/pulse#${finding.anchor}`)}#assessment` : null;
  return (
    <>
      <div className={styles.study}>
        <p className={styles.citation}>{finding.kind} · First posted on arXiv <time dateTime={finding.source.firstPosted}>{sourceDateFormat.format(new Date(finding.source.firstPosted))}</time></p>
        <p>{finding.explanation}</p>
        <p><strong>Limit:</strong> {finding.limit}</p>
        <a href={finding.source.href} className="research-text-link">{finding.source.label} · {finding.source.locator} <span aria-hidden="true">↗</span></a>
        <details>
          <summary>Rigor checks</summary>
          <dl>
            <div><dt>Assumption</dt><dd>{finding.assumption}</dd></div>
            <div><dt>How much weight to give it</dt><dd>{finding.confidence}</dd></div>
            <div><dt>What to check next</dt><dd>{finding.nextTest}</dd></div>
          </dl>
        </details>
        {indexHref ? <p><a href={indexHref} className="research-text-link">Open the live index record <span aria-hidden="true">→</span></a></p>
          : references.status === "unavailable" ? <p className={styles.citation}>Index lookup unavailable.</p> : null}
      </div>
    </>
  );
}

function PulseFeature({ references }: { references: ReferenceLookup }) {
  return (
    <article id="sample" tabIndex={-1} aria-labelledby="pulse-issue-title" className={styles.issue}>
      <header className={styles.feature}>
        <div className={styles.featureCopy}>
          <p className={styles.kicker}>Featured explainer · AI capabilities</p>
          <h2 id="pulse-issue-title">{pulseIssue.title}</h2>
          <p>{pulseIssue.dek}</p>
          <p>Fixed editorial explainer · Five selected papers, separate from live intake.</p>
          <nav aria-label="In this article" className={styles.links}>
            <a href="#research" className="research-text-link">What researchers measure <span aria-hidden="true">↓</span></a>
            <a href="#evidence" className="research-text-link">What would count <span aria-hidden="true">↓</span></a>
            <a href="#alignment" className="research-text-link">Alignment case study <span aria-hidden="true">↓</span></a>
            <a href="#superalignment-survey" className="research-text-link">Survey to primary study <span aria-hidden="true">↓</span></a>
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
            <div key={finding.source.href} id={finding.anchor} tabIndex={-1}>
              <h4>{finding.title}</h4>
              <StudyNotes finding={finding} references={references} />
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

      <section id="alignment" tabIndex={-1} aria-labelledby="pulse-alignment-title" className={styles.section}>
        <p className={styles.kicker}>Alignment &amp; Control · Worked study</p>
        <h3 id="pulse-alignment-title">{pulseIssue.alignment.title}</h3>
        <div className={styles.watch}><StudyNotes finding={pulseIssue.alignment} references={references} /></div>
        <nav aria-label="Continue with alignment research" className={styles.links}>
          <Link href={ALIGNMENT_FEED_HREF} className="research-text-link">Browse Alignment &amp; Control <span aria-hidden="true">→</span></Link>
          <Link href={SCORE_GUIDE_HREF} className="research-text-link">Compare with an index score <span aria-hidden="true">→</span></Link>
        </nav>
      </section>

      <section id="superalignment-survey" tabIndex={-1} aria-labelledby="pulse-survey-title" className={styles.section}>
        <p className={styles.kicker}>Scalable oversight · Reading trail</p>
        <h3 id="pulse-survey-title">From survey to primary evidence</h3>
        <div className={styles.findings}>
          <section aria-labelledby="survey-question">
            <h4 id="survey-question">{pulseIssue.oversight.survey.title}</h4>
            <StudyNotes finding={pulseIssue.oversight.survey} references={references} />
            <a href="#weak-to-strong" className="research-text-link">Follow the citation in §3.1 <span aria-hidden="true">→</span></a>
          </section>
          <section id="weak-to-strong" tabIndex={-1} aria-labelledby="primary-question">
            <h4 id="primary-question">{pulseIssue.oversight.primary.title}</h4>
            <StudyNotes finding={pulseIssue.oversight.primary} references={references} />
          </section>
        </div>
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

export default async function PulsePage() {
  const [references, desk] = await Promise.all([
    getResearchReferences([...pulseIssue.findings, pulseIssue.alignment, pulseIssue.oversight.survey, pulseIssue.oversight.primary].map(({ source }) => source)),
    getPublicResearchDesk(),
  ]);
  return (
    <div className={styles.pulse}>
      <header className={styles.masthead}>
        <p className={styles.kicker}>The Research Index · Editorial</p>
        <h1>Superintelligence <em>Pulse</em></h1>
        <nav aria-label="Pulse sections" className={styles.links}>
          <a href={localizeRouteHref("pulse", ROUTES.pulse.primary.href)} className="btn-primary">{ROUTES.pulse.primary.label} <span aria-hidden="true">↓</span></a>
          {ROUTES.pulse.related.map(({ href, label }) => <a key={href} href={localizeRouteHref("pulse", href)} className="research-text-link">{label} <span aria-hidden="true">↓</span></a>)}
          <a href="/automation#automation-runs" className="research-text-link">Automated intake jobs <span aria-hidden="true">→</span></a>
        </nav>
      </header>

      <ResearchDeskSection desk={desk} />
      <PulseFeature references={references} />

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
