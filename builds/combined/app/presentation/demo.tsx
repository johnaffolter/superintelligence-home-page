import { z } from "zod";
import { workedExampleLinks } from "@/lib/evidence-replay";
import styles from "./stage.module.css";

const media = "/presentation-media";
const ViewSchema = z.enum(["recording", "live", "screenshots"]);
export type DemoView = z.infer<typeof ViewSchema>;
export const captureOptions = [
  { id: "recording", label: "Watch demo" },
  { id: "live", label: "Try live" },
  { id: "screenshots", label: "View screenshots" },
] as const satisfies readonly { id: DemoView; label: string }[];

export function parseDemoView(value: unknown, fallback: DemoView = "recording"): DemoView {
  const parsed = ViewSchema.safeParse(value);
  return parsed.success ? parsed.data : fallback;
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
  return <div className={styles.comparison}>
    <div className={styles.comparisonPhotos}>{[
      { phase: "Before", file: "inspector-before", alt: "Five analysis navigation chips push most of the next-check card below the first screen" },
      { phase: "After", file: "inspector-after", alt: "Edit passage and Study examples sit above a complete Next check card, with explanation closed" },
    ].map(({ phase, file, alt }) => <figure key={phase} className={styles.exhibit}>
      <figcaption>{phase}</figcaption>
      <a href={`${media}/${file}.png`} aria-label={`Open the ${phase.toLowerCase()} screenshot full size`}><img src={`${media}/${file}.png`} width={390} height={844} loading="lazy" alt={alt} /></a>
    </figure>)}</div>
    <p>Same passage and 390 px viewport. The recommendation moved from 750 px to 470 px from the top. Preview measurements, not a classmate retest.</p>
  </div>;
}
