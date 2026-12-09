import type { Metadata } from "next";
import Link from "next/link";
import { RouteHero } from "@/components/route-hero";
import { ScoringHandoff } from "@/components/scoring-handoff";
import { BUILDS, COMPARISON, tallyProvenance, type ComparisonRow } from "@/lib/build-comparison";
import { RESEARCH_ACTIONS } from "@/lib/route-experience";
import { BAKEOFF_FORENSICS_ROWS } from "@/lib/sim-loop";

export const metadata: Metadata = {
  title: "What Each Build Taught Us",
  description: "Side-by-side comparison of Build A and Build B, and what the combined build added.",
};

const PICK_LABEL: Record<ComparisonRow["pickedFrom"], string> = {
  matt: "From Build A",
  john: "From Build B",
  both: "From both",
};

export default function ComparePage() {
  const tally = tallyProvenance();

  return (
    <>
      <RouteHero route="compare" status={`${COMPARISON.length} design areas compared`} />

      <details className="advanced-filters-disclosure">
        <summary>Build credits and comparison totals</summary>
      <section className="panel-grid" aria-label="Where the combined build came from">
        <div className="stat-card">
          <div className="stat-value">{tally.matt}</div>
          <div className="stat-label">Areas taken from Build A</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{tally.john}</div>
          <div className="stat-label">Areas taken from Build B</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{tally.both}</div>
          <div className="stat-label">Areas merged from both</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{COMPARISON.length}</div>
          <div className="stat-label">Areas compared</div>
        </div>
      </section>

      <section aria-labelledby="builds-heading">
        <h2 id="builds-heading" className="section-heading">The builds</h2>
        <div className="panel-grid">
          {(Object.keys(BUILDS) as (keyof typeof BUILDS)[]).map((id) => (
            <div key={id} className="panel-card">
              <p className="eyebrow-label">{BUILDS[id].name}</p>
              <p className="compare-build-author">{BUILDS[id].author}</p>
              <p className="field-hint">{BUILDS[id].tool}</p>
              <p className="field-hint">{BUILDS[id].stack}</p>
            </div>
          ))}
        </div>
      </section>

      </details>

      <section aria-labelledby="areas-heading">
        <h2 id="areas-heading" tabIndex={-1} className="section-heading research-anchor">Area by area</h2>
        <p className="section-lede">Each row records a design decision, not a ranking of the builds.</p>
        <ol className="compare-list">
          {COMPARISON.map((row) => (
            <li key={row.id} id={row.id} className="compare-row">
              <div className="compare-row-head">
                <h3 className="compare-area">{row.area}</h3>
                <span className="compare-pick">{PICK_LABEL[row.pickedFrom]}</span>
              </div>
              <dl className="compare-cols">
                <div className={row.pickedFrom === "john" ? "compare-col" : "compare-col kept"}>
                  <dt>Build A</dt>
                  <dd>{row.matt}</dd>
                </div>
                <div className={row.pickedFrom === "matt" ? "compare-col" : "compare-col kept"}>
                  <dt>Build B</dt>
                  <dd>{row.john}</dd>
                </div>
              </dl>
              <p className="compare-addition">
                <span className="label">Combined</span>
                {row.combinedAddition}
              </p>
              <p className="compare-lesson">
                <span className="label">Lesson</span>
                {row.lesson}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="scoring-methods">
        <h2 id="scoring-methods" tabIndex={-1} className="section-heading research-anchor">{RESEARCH_ACTIONS.scoringComparison.label}</h2>
        <p className="section-lede">These are decisions documented in shared acceptance tests and public examples, not independently calibrated scores.</p>
        <ScoringHandoff />
        <ol className="compare-list">
          {BAKEOFF_FORENSICS_ROWS.map((row) => (
            <li key={row.subsystem} className="compare-row">
              <h3 className="compare-area">{row.subsystem}</h3>
              <dl className="compare-cols">
                <div className="compare-col"><dt>Build A</dt><dd>{row.mattBuildA}</dd></div>
                <div className="compare-col"><dt>Build B</dt><dd>{row.johnBuildB}</dd></div>
              </dl>
              <p className="compare-addition"><span className="label">Combined</span>{row.unifiedBestPicked}</p>
              <p className="compare-lesson"><span className="label">What changed</span>{row.prunedWhatWeDropped}</p>
            </li>
          ))}
        </ol>
        <Link className="research-text-link" href={RESEARCH_ACTIONS.benchmark.href}>{RESEARCH_ACTIONS.benchmark.label}</Link>
      </section>

      <p className="form-note">
        See the additions in action: <Link href="/queue">review queue</Link>, <Link href="/limits">usage limits</Link>,{" "}
          <Link href="/review">method ledger</Link>, <Link href="/analysis">research reading guide</Link>.
      </p>
    </>
  );
}
