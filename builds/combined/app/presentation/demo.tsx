import { z } from "zod";
import { workedExampleLinks } from "@/lib/evidence-replay";
import { PRESENTATION_DEMO } from "@/lib/route-experience";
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

export function DemoHandoff({ href, label, children }: { href: string; label: string; children?: React.ReactNode }) {
  return <div className={styles.demoHandoff}>
    <a className={styles.handoffLink} href={href}>{label} <span aria-hidden="true">→</span></a>
    {children ? <p>{children}</p> : null}
  </div>;
}

export function parseDemoView(value: unknown, slideId: number): DemoView {
  if (slideId === 7) return FeedbackViewSchema.safeParse(value).data ?? "live";
  return CaptureViewSchema.safeParse(value).data ?? "recording";
}

export function FeedbackOptions({ view }: { view: DemoView }) {
  return <nav id="feedback-view" tabIndex={-1} className={`research-anchor ${styles.options}`} aria-label="Feedback and demo evidence">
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
      <li><a href="/stories/340#assessment">Show why story 340 was included</a><span>Point to “AI safety” under “How the index groups it.”</span></li>
      <li><a href="/stories/340#evidence-heading">Show the original-source link</a><span>LessWrong hosts the post. The index records why it included the post, not whether the post is right.</span></li>
    </ol>
    <p className={styles.demoNote}>Use your browser’s Back button to return. If the live record won’t load, choose <strong>Watch demo</strong> or <strong>View screenshots</strong> above.</p>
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
    <div className={styles.demoIntro}>
      <p className={styles.demoStep}>Demo · 2 of 3</p>
      <h2 id="inspector-comparison-heading" className={styles.comparisonHeading}>The next check moved up {before - after} px</h2>
      <p>Fewer controls come before the result, and the detailed explanation starts closed. The first thing to show is what the reader should check next.</p>
      <p>Same Alignment Faking sample and 390 px-wide preview. The labels show the top of the card in each capture, not time saved or a classmate retest.</p>
    </div>
    <div className={styles.comparisonPhotos}>{[
      { phase: "Before", position: before, file: "inspector-before", alt: "Five analysis navigation chips push most of the next-check card below the first screen" },
      { phase: "After", position: after, file: "inspector-after", alt: "Edit passage and Study examples sit above a complete Next check card, with explanation closed" },
    ].map(({ phase, position, file, alt }) => <figure key={phase} className={styles.exhibit}>
      <figcaption>{phase} <span>· {position} px</span></figcaption>
      <a href={`${media}/${file}.png`} aria-label={`Open the ${phase.toLowerCase()} screenshot full size`}><img src={`${media}/${file}.png`} width={390} height={844} loading="lazy" alt={alt} /></a>
    </figure>)}</div>
    <DemoHandoff href={PRESENTATION_DEMO.replay} label="Next: Show the scoring replay">
      <a className={styles.demoAction} href={workedExampleLinks("alignment-faking").inspector}>Open the same sample in the inspector</a>
    </DemoHandoff>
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
    <div className={styles.demoIntro}>
      <p className={styles.demoStep}>Demo · 3 of 3</p>
      <h2 id="scoring-replay-heading" className={styles.comparisonHeading}>Combined found {combined.trueShortlists} of {expectedShortlists} expected picks</h2>
      <p>Of {cases.length} fixed public cases, {expectedShortlists} were marked for shortlisting in advance. Flat keywords (A) found {flat.trueShortlists}; broad topic matching (B) found {broad.trueShortlists}. All three used the same cases.</p>
    </div>
    <table className={styles.replayTable}>
      <caption className={styles.visuallyHidden}>Shortlist outcomes by scoring rules replay</caption>
      <thead><tr><th scope="col">Outcome</th>{headings.map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
      <tbody>{rows.map(({ label, values }) => <tr key={label}><th scope="row">{label}</th>
        {values.map((value, index) => <td key={headings[index]}>{value}</td>)}
      </tr>)}</tbody>
    </table>
    {missed.length ? <p><strong>Still missed:</strong> {missed.map(({ title }) => title).join("; ")}.</p> : null}
    <p><strong>What to say:</strong> The next check appears higher in the paired captures, and the rules select more of the expected cases in this replay. Neither result tells us whether live ranking improved or whether a research claim is true.</p>
    <DemoHandoff href={PRESENTATION_DEMO.nextTests} label="Close with the proposed next tests">
      Retest the reading task with people and review a fresh set of live stories before making stronger claims.
    </DemoHandoff>
    <div className={styles.replayActions}>
      <a className={styles.demoAction} href={`${benchmark}#scoring-benchmark`}>Inspect all {cases.length} decisions <span aria-hidden="true">→</span></a>
      <a className={styles.demoAction} href={`/api/analyze${benchmark.slice("/analysis".length)}`}>Benchmark JSON</a>
    </div>
  </section>;
}
