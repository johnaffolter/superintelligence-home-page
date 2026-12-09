import { workedExampleLinks } from "@/lib/evidence-replay";
import type { DemoView } from "@/lib/presentation-query";
import { getCurationBenchmark } from "@/lib/sim-loop";
import { GUIDED_DEMO_STOPS, guidedDemoHref, guidedDemoStop } from "@/lib/route-experience";
import styles from "./stage.module.css";

const media = "/presentation-media";
const captureOptions = [
  { id: "recording", label: "Watch demo" },
  { id: "live", label: "Try live" },
  { id: "screenshots", label: "View screenshots" },
] as const satisfies readonly { id: DemoView; label: string }[];
const feedbackOptions = [
  { id: "live", label: "Reader feedback" },
  { id: "screenshots", label: "Before and after" },
  { id: "benchmark", label: "Scoring replay" },
] as const satisfies readonly { id: DemoView; label: string }[];

export function GuidedStop({ slide, view }: { slide: number; view: DemoView }) {
  const index = guidedDemoStop(slide, view);
  const stop = GUIDED_DEMO_STOPS[index];
  if (!stop) return slide === 7 ? <h2 id="feedback-view" tabIndex={-1} className={`research-anchor ${styles.comparisonHeading}`}>Classmate notes</h2> : null;
  return <header className={styles.guidedStop}>
    <p className={styles.stepLabel}>Guided demo · {index + 1} of {GUIDED_DEMO_STOPS.length} · {stop.evidence}</p>
    <h2 id={stop.destination.anchor} tabIndex={-1} className="research-anchor">{stop.label}</h2>
    <p>{stop.limit}</p>
  </header>;
}

export function GuidedContinuation({ slide, view }: { slide: number; view: DemoView }) {
  const index = guidedDemoStop(slide, view);
  if (index < 0) return null;
  const next = GUIDED_DEMO_STOPS[index + 1];
  const deckHref = `/presentation?slide=${slide}#slide-navigation`;
  return <nav className={styles.guidedActions} aria-label="Guided demo continuation">
    <a className={styles.guidedPrimary} href={next ? guidedDemoHref(next) : deckHref}>{next ? next.label : "Return to the slide deck"} <span aria-hidden="true">→</span></a>
    {next ? <a className={styles.demoAction} href={deckHref}>Back to slide controls</a> : null}
  </nav>;
}

export function FeedbackOptions({ view }: { view: DemoView }) {
  return <details className={styles.notes}>
    <summary>Other feedback and evidence views</summary>
    <nav className={styles.options} aria-label="Feedback and evidence views">
      {feedbackOptions.map(({ id, label }) => <a key={id} href={`/presentation?slide=7&view=${id}#feedback-view`} aria-current={id === view ? "page" : undefined}>{label}</a>)}
    </nav>
  </details>;
}

export function DemoOptions({ view }: { view: DemoView }) {
  return <details className={styles.notes}>
    <summary>Story recording, screenshots, and text</summary>
    <nav className={styles.options} aria-label="Demo format">
      {captureOptions.map(({ id, label }) => <a key={id} href={`/presentation?slide=4&view=${id}#demo-format`} aria-current={id === view ? "page" : undefined}>{label}</a>)}
    </nav>
    <p>Text walkthrough: Open story 340’s assessment and find “AI Safety” in the indexed summary. The recorded significance is 19/100 (8 source type, 7 update type, 4 topic match). Use the evidence section to open LessWrong and read the discussion in context. The index does not verify the argument.</p>
  </details>;
}

export function DemoExhibit({ view }: { view: DemoView }) {
  if (view === "live") return <div className={styles.liveSteps}>
    <a href="/stories/340#assessment">Find the phrase match in story 340</a>
    <p>Look for “AI Safety”, then follow the LessWrong link in the story’s evidence section. Return here with Back to continue the demo.</p>
    <a href="/stories/340#evidence-heading">Jump to the original-source section</a>
  </div>;
  if (view === "screenshots") return <figure className={styles.exhibit}>
    <a href={`${media}/story-assessment.jpg`}><img width={1280} height={720} src={`${media}/story-assessment.jpg`} alt="Story 340’s index decision shows that AI safety was the matched phrase and says the original claims were not verified" /></a>
    <figcaption>Recorded story assessment · <a href={`${media}/story-source.jpg`}>See the original-source link</a></figcaption>
  </figure>;
  return <figure className={styles.exhibit}>
    <video controls preload="none" playsInline width={1600} height={900} poster={`${media}/walkthrough-story.jpg`} aria-label="Story 340: from the match to the original source link" src={`${media}/walkthrough-story.mp4`}><a href={`${media}/walkthrough-story.mp4`}>Download the story demo</a></video>
    <figcaption>Recorded from the running app · On-screen captions</figcaption>
  </figure>;
}

const chapters = [
  { title: "Trace the story", cue: "See the phrase that admitted story 340 and where the original lives." },
  { title: "Inspect a study", cue: "Open TruthfulQA, see the next check, then reveal the rubric’s reasons." },
  { title: "Practice moderation", cue: "Resolve and reset a fictional case without changing the live queue." },
] as const;

export function FullWalkthrough() {
  return <details className="advanced-filters-disclosure">
    <summary>Full walkthrough and chapter notes</summary>
    <div className={styles.fullWalkthrough}>
      <video controls preload="none" playsInline width={1600} height={900} poster={`${media}/walkthrough-poster.jpg`} aria-label="Three-chapter Research Index walkthrough" src={`${media}/research-index-walkthrough.mp4`} />
      <ol>{chapters.map(({ title, cue }) => <li key={title}><strong>{title}:</strong> {cue}</li>)}</ol>
      <a href={`${media}/research-index-walkthrough.mp4`} download>Download the full walkthrough</a>
    </div>
  </details>;
}

export function InspectorComparison() {
  const before = 750;
  const after = 470;
  return <section className={styles.comparison} aria-labelledby="inspector-comparison-heading">
    <h2 id="inspector-comparison-heading" className={styles.comparisonHeading}>{before - after} px earlier to the next check</h2>
    <p>Same Alignment Faking passage, same 390 px viewport. Measured on these prior preview captures.</p>
    <div className={styles.comparisonPhotos}>{[
      { phase: "Before", position: before, file: "inspector-before", alt: "Five analysis navigation chips push most of the next-check card below the first screen" },
      { phase: "After", position: after, file: "inspector-after", alt: "Edit passage and Study examples sit above a complete Next check card, with explanation closed" },
    ].map(({ phase, position, file, alt }) => <figure key={phase} className={styles.exhibit}>
      <figcaption>{phase} <span>· {position} px</span></figcaption>
      <a href={`${media}/${file}.png`} aria-label={`Open the ${phase.toLowerCase()} screenshot full size`}><img src={`${media}/${file}.png`} width={390} height={844} loading="lazy" alt={alt} /></a>
    </figure>)}</div>
    <a className={styles.demoAction} href={workedExampleLinks("alignment-faking").inspector}>Try the same passage live <span aria-hidden="true">→</span></a>
    <details className={styles.notes}>
      <summary>Earlier search-position measurement</summary>
      <p>In a separate 390 px comparison, search moved from 1,366 to 1,000 px down the page. That is a prior team measurement, not a result for this revision or a classmate retest.</p>
    </details>
  </section>;
}

export function ScoringReplayComparison() {
  const { cases, results, expectedShortlists } = getCurationBenchmark();
  const [flat, broad, combined] = results;
  const headings = ["A", "B", "Combined"];
  const rows = [
    { label: "Correct picks", values: results.map(({ trueShortlists }) => `${trueShortlists}/${expectedShortlists}`) },
    { label: "False picks", values: results.map(({ falseShortlists }) => falseShortlists) },
    { label: "Missed picks", values: results.map(({ missedShortlists }) => missedShortlists) },
  ];
  const missed = cases.filter(({ expected, decisions }) => expected && !decisions[results.length - 1]);
  const benchmark = workedExampleLinks().benchmark;
  return <section className={styles.replay} aria-labelledby="scoring-replay-heading">
    <h2 id="scoring-replay-heading" className={styles.comparisonHeading}>{combined.trueShortlists}/{expectedShortlists} correct picks in Combined</h2>
    <p>Up from {flat.trueShortlists}/{expectedShortlists} with flat keywords (A) and {broad.trueShortlists}/{expectedShortlists} with broad topic matching (B). All three rules replays use the same {cases.length} public test cases.</p>
    <table className={styles.replayTable}>
      <caption className={styles.visuallyHidden}>Shortlist outcomes by scoring rules replay</caption>
      <thead><tr><th scope="col">Outcome</th>{headings.map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
      <tbody>{rows.map(({ label, values }) => <tr key={label}><th scope="row">{label}</th>
        {values.map((value, index) => <td key={headings[index]}>{value}</td>)}
      </tr>)}</tbody>
    </table>
    {missed.length ? <p><strong>Still missed:</strong> {missed.map(({ title }) => title).join("; ")}.</p> : null}
    <p>These are preset expectations for known cases. This is not a blind test, a live ranking uplift, or evidence that a research claim is true.</p>
    <div className={styles.replayActions}>
      <a className={styles.demoAction} href={`${benchmark}#scoring-benchmark`}>Inspect all {cases.length} decisions <span aria-hidden="true">→</span></a>
      <a className={styles.demoAction} href={`/api/analyze${benchmark.slice("/analysis".length)}`}>Benchmark JSON</a>
    </div>
  </section>;
}
