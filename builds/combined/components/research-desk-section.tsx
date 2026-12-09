import { ResearchDeskRenderer } from "./research-desk-renderer";
import type { getPublicResearchDesk } from "@/lib/research-desk-read";
import styles from "./research-desk.module.css";

export function ResearchDeskSection({ desk }: { desk: Awaited<ReturnType<typeof getPublicResearchDesk>> }) {
  return (
    <section id="live-desk" className={styles.desk} tabIndex={-1} aria-labelledby="research-desk-heading">
      <header>
        <h2 id="research-desk-heading">Live research desk</h2>
        <p>Up to three recent records with indexed excerpts.</p>
        <nav className={styles.links} aria-label="Research desk data and reading lists">
          <a className="research-text-link" href="/brief#daily-heading">Daily brief <span aria-hidden="true">→</span></a>
          <a className="research-text-link" href="/api/research-desk">Desk JSON <span aria-hidden="true">→</span></a>
        </nav>
      </header>
      <ResearchDeskRenderer spec={desk.spec} />
    </section>
  );
}
