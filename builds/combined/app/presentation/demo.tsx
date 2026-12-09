import { z } from "zod";
import { workedExampleLinks } from "@/lib/evidence-replay";
import { getCurationBenchmark } from "@/lib/sim-loop";
import styles from "./stage.module.css";

const media = "/presentation-media";
const CaptureViewSchema = z.enum(["recording", "live", "screenshots"]);
const FeedbackViewSchema = z.enum(["live", "screenshots", "benchmark"]);
export type DemoView = z.infer<typeof CaptureViewSchema> | z.infer<typeof FeedbackViewSchema>;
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

export const feedbackComparisonHref = "/presentation?slide=7&view=screenshots#feedback-view";

export function parseDemoView(value: unknown, slideId: number): DemoView {
  if (slideId === 7) return FeedbackViewSchema.safeParse(value).data ?? "live";
  return CaptureViewSchema.safeParse(value).data ?? "recording";
}

export function FeedbackOptions({ view }: { view: DemoView }) {
  return <nav id="feedback-view" tabIndex={-1} className={`research-anchor ${styles.options}`} aria-label="Classmate testing views">
    {feedbackOptions.map(({ id, label }) => <a key={id} href={`/presentation?slide=7&view=${id}#feedback-view`} aria-current={id === view ? "page" : undefined}>{label}</a>)}
  </nav>;
}

export function DemoOptions({ view }: { view: DemoView }) {
  return <nav id="demo-format" tabIndex={-1} className={`research-anchor ${styles.options}`} aria-label="Demo format">
    {captureOptions.map(({ id, label }) => <a key={id} href={`/presentation?slide=4&view=${id}#demo-format`} aria-current={id === view ? "page" : undefined}>{label}</a>)}
  </nav>;
}

export function DemoExhibit({ view }: { view: DemoView }) {
  if (view === "live") return <div className={styles.liveSteps}>
    <ol>
      <li><a href="/stories/340#assessment">Find the match in story 340</a><span>Live record · Look for the words “AI safety”.</span></li>
      <li><a href="/stories/340#evidence-heading">Find the original source</a><span>Live record · Read past the indexed summary.</span></li>
      <li><a href={workedExampleLinks().example}>Replay a separate scoring example</a><span>Practice only · Compare the rules estimate with the evidence check.</span></li>
    </ol>
    <p className={styles.demoNote}><a href={feedbackComparisonHref}>Show what improved in Combined</a></p>
    <p className={styles.demoNote}><a href="/automation#automation-capabilities">See what an agent can read</a> without triggering a job or changing a verdict.</p>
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
    <p>Same Alignment Faking passage, same 390 px viewport. Measured in preview, not a classmate retest.</p>
    <div className={styles.comparisonPhotos}>{[
      { phase: "Before", position: before, file: "inspector-before", alt: "Five analysis navigation chips push most of the next-check card below the first screen" },
      { phase: "After", position: after, file: "inspector-after", alt: "Edit passage and Study examples sit above a complete Next check card, with explanation closed" },
    ].map(({ phase, position, file, alt }) => <figure key={phase} className={styles.exhibit}>
      <figcaption>{phase} <span>· {position} px</span></figcaption>
      <a href={`${media}/${file}.png`} aria-label={`Open the ${phase.toLowerCase()} screenshot full size`}><img src={`${media}/${file}.png`} width={390} height={844} loading="lazy" alt={alt} /></a>
    </figure>)}</div>
    <a className={styles.demoAction} href={workedExampleLinks("alignment-faking").inspector}>Try the same passage live <span aria-hidden="true">→</span></a>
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
