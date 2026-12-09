import { workedExampleLinks } from "@/lib/evidence-replay";
import { getCompositeBenchmark } from "@/lib/scoring-evaluation";
import { getCurationBenchmark } from "@/lib/sim-loop";

const decisionLabel = (shortlisted: boolean) => shortlisted ? "Shortlist" : "Do not shortlist";

export function ScoringBenchmark() {
  const { cases, results, expectedShortlists } = getCurationBenchmark();
  const composite = getCompositeBenchmark();
  const missed = cases.filter((item) => item.expected && item.decisions.at(-1) === false);
  return (
    <section className="panel-card reading-section slot-mb-lg" aria-labelledby="scoring-benchmark">
      <h2 id="scoring-benchmark" tabIndex={-1} className="slot-subcard-title research-anchor">Scoring benchmark</h2>
      <p>Same {cases.length} public test cases for each replay. The preset expectations mark {expectedShortlists} for the shortlist. This tests known cases; it is not a blind comparison, live model evaluation, or ranking-quality uplift.</p>
      <ul className="scoring-tiles" aria-label="Shortlist outcomes by rubric replay">
        {results.map((row) => (
          <li key={row.label}>
            <h3>{row.label}</h3>
            <dl className="scoring-facts">
              <div><dt>Correct picks</dt><dd>{row.trueShortlists}/{expectedShortlists}</dd></div>
              <div><dt>False picks</dt><dd>{row.falseShortlists}</dd></div>
              <div><dt>Missed picks</dt><dd>{row.missedShortlists}</dd></div>
            </dl>
          </li>
        ))}
      </ul>
      {missed.length ? <section aria-label="Remaining misses in Combined">
        <p><strong>Still missed by Combined:</strong> {missed.map(({ title }) => title).join("; ")}.</p>
        {missed.some(({ id }) => id === "ho-3") ? <p><a className="research-text-link" href={workedExampleLinks("sim-continual-rsi").example}>Inspect the related worked example</a>. It uses a different passage, so it is not a substitute for the benchmark result.</p> : null}
      </section> : null}
      <details className="advanced-filters-disclosure">
        <summary>See the expected and actual decisions for all {cases.length} cases</summary>
        <ul className="stack-list">
          {cases.map((item) => <li className="stack-row" key={item.id}>
            <strong>{item.title}</strong>
            <dl className="scoring-facts">
              <div><dt>Expected</dt><dd>{decisionLabel(item.expected)}</dd></div>
              {results.map(({ label }, index) => <div key={label}><dt>{label}</dt><dd>{decisionLabel(item.decisions[index])}</dd></div>)}
            </dl>
          </li>)}
        </ul>
      </details>
      <h3>Composite scale checks: {composite.filter(({ passed }) => passed).length}/{composite.length} passed</h3>
      <p>The old maximum was 90 raw points. The new display reaches 100 by rescaling the same points; the feed still sorts on unrounded raw points.</p>
      <ul className="stack-list">
        {composite.map((item) => <li key={item.label} className="stack-row">
          <strong>{item.label}</strong>
          <p>Old display: {item.previous}. New display: {item.actual}/100 (expected {item.expected}/100). {item.passed ? "Pass" : "Fail"}.</p>
        </li>)}
      </ul>
    </section>
  );
}
