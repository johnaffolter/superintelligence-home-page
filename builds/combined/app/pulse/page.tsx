import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { pulseDesks, pulseIssue } from "@/lib/pulse-editorial";
import styles from "./pulse.module.css";

export const metadata: Metadata = {
  title: "Superintelligence Pulse",
  robots: { index: false },
  description: "Research reviews and independent analysis of how advanced AI could reshape industries, capital markets, and supply chains.",
};

export default function PulsePage() {
  return (
    <div className={styles.pulse}>
      <header className={styles.masthead}>
        <p className={styles.kicker}>The editorial desk of the Research Index</p>
        <h1>Superintelligence <em>Pulse</em></h1>
        <p>We review what advanced AI can actually do, then trace what it could change for companies, capital markets, and supply chains.</p>
        <nav aria-label="Pulse sections" className={styles.links}>
          <a href="#sample" className="btn-primary">Read the open deep dive <span aria-hidden="true">↓</span></a>
          <a href="#membership" className="btn-secondary">See the membership proposal</a>
        </nav>
      </header>

      <article id="sample" tabIndex={-1} aria-labelledby="pulse-issue-title" className={styles.issue}>
        <div className={styles.feature}>
          <div className={styles.featureCopy}>
            <p className={styles.kicker}>Open sample · Infrastructure</p>
            <h2 id="pulse-issue-title">{pulseIssue.title}</h2>
            <p>{pulseIssue.dek}</p>
            <nav aria-label="Jump to a research desk" className={styles.links}>
              {pulseDesks.map((desk) => <a key={desk.id} href={`#${desk.id}`} className="research-text-link">{desk.label} ↓</a>)}
            </nav>
          </div>
          <Image src="/pulse-grid.webp" alt="" width={1264} height={848} sizes="(max-width: 760px) 100vw, 45vw" className={styles.image} />
        </div>
        <div className={styles.evidence}>
          <p className={styles.kicker}>Source evidence</p>
          <p>{pulseIssue.evidence} <a href={pulseIssue.source.href}>{pulseIssue.source.label} ↗</a></p>
          <p className={styles.kicker}>Our read</p>
          <p>{pulseIssue.thesis}</p>
        </div>
        <div className={styles.desks}>
          {pulseDesks.map((desk) => (
            <section id={desk.id} key={desk.id} tabIndex={-1} aria-labelledby={`${desk.id}-title`} className={styles.desk}>
              <p className={styles.kicker}>{desk.label}</p>
              <h3 id={`${desk.id}-title`}>{desk.title}</h3>
              <p>{desk.analysis}</p>
              <p><strong>Watch:</strong> {desk.watch}</p>
            </section>
          ))}
        </div>
        <div className={styles.evidence}>
          <p className={styles.kicker}>What would change our mind</p>
          <p>{pulseIssue.countercase}</p>
          <p className={styles.kicker}>Discussion prompt</p>
          <p>{pulseIssue.question}</p>
          <Link href="/review" className="research-text-link">How the index assesses research →</Link>
        </div>
      </article>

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
