import { StreamedAnchorFocus } from "@/components/streamed-anchor-focus";
import companion from "./companion.json";
import { GUIDED_DEMO_ENTRY, guidedDemoStop } from "@/lib/route-experience";
import { parseDemoView, presentationPosition } from "@/lib/presentation-query";
import { FullWalkthrough } from "./demo";
import { PresenterNotes } from "./notes";
import styles from "./stage.module.css";
import { SlideStage } from "./stage";

export const metadata = { title: "Team 7 · Project presentation", description: "Matt’s eight-slide sequence, with a story walkthrough, presenter notes, and evidence references." };

const slideHref = (id: number) => `/presentation?slide=${id}#slide-navigation`;

export default async function Presentation({ searchParams }: { searchParams: Promise<{ slide?: string | string[]; view?: string | string[] }> }) {
  const { slide: raw, view: rawView } = await searchParams;
  const position = presentationPosition(raw, companion);
  const slide = companion[position];
  const previous = companion[position - 1];
  const next = companion[position + 1];
  const view = parseDemoView(rawView, slide.id);

  return <article aria-labelledby="slide-heading" className={styles.deck}>
    <StreamedAnchorFocus targets={["slide-navigation", "slide-heading", "demo-format", "demo-content", "feedback-view", "guided-tests"]} />
    <nav id="slide-navigation" tabIndex={-1} aria-label="Slide navigation" className={`research-anchor ${styles.pagination}`}>
      {previous ? <a className={styles.previous} href={slideHref(previous.id)} rel="prev"><span aria-hidden="true">←</span> Previous</a> : null}
      <details className={styles.jump}>
        <summary>Slide {position + 1} of {companion.length}<span className={styles.visuallyHidden}> · Jump to a slide</span></summary>
        <ol>{companion.map((item, index) => <li key={item.id}>
          <a href={slideHref(item.id)} aria-current={item.id === slide.id ? "page" : undefined}><span aria-hidden="true">{index + 1}.</span> {item.section}</a>
        </li>)}</ol>
      </details>
      {next ? <a className={styles.next} href={slideHref(next.id)} rel="next">Next <span aria-hidden="true">→</span></a> : <a className={styles.next} href={slideHref(companion[0].id)}>Restart <span aria-hidden="true">↺</span></a>}
    </nav>
    {guidedDemoStop(slide.id, view) < 0 ? <aside className={styles.guidedEntry} aria-label="Guided demo">
      <div><strong>Guided demo</strong><p>Trace one story, compare the changes, and close with what still needs testing.</p></div>
      <a className={styles.guidedPrimary} href={GUIDED_DEMO_ENTRY.href}>{GUIDED_DEMO_ENTRY.label} <span aria-hidden="true">→</span></a>
    </aside> : null}
    <SlideStage key={`stage-${slide.id}`} slide={slide} view={view} />
    {slide.id === 4 ? <>
      <details className={styles.notes}>
        <summary>Read the guided demo in four steps</summary>
        <ol className={styles.writtenGuide}>
          <li><strong>Trace story 340.</strong> Find “AI Safety” in the indexed summary, identify the 19/100 significance score, and open the LessWrong discussion. A phrase match does not verify the argument.</li>
          <li><strong>Compare the phone captures.</strong> Read the position of the next check in each capture. Both use the same passage and 390 px width. Neither is a classmate retest.</li>
          <li><strong>Replay scoring.</strong> Compare correct, false, and missed picks on the same public cases. Open the benchmark JSON for the exact decisions, including the remaining miss.</li>
          <li><strong>Close on proposed tests.</strong> Ask classmates to repeat the phone tasks and both partners to review 20 live stories. The fixed benchmark does not complete either check.</li>
        </ol>
      </details>
      <FullWalkthrough />
      <details className={styles.notes}>
        <summary>Presenter Q&amp;A: Who selects the articles?</summary>
        <p>The team chooses the feeds. The index checks items against nine topics, groups repeated appearances, and normally shows in-scope stories newest first. The default is not an AI leaderboard; votes and the number of feeds do not add points to the optional Best sort.</p>
        <p><a href="/sources">See the selected feeds</a> · <a href="/stories/340#assessment">Inspect the story</a></p>
      </details>
    </> : null}
    {slide.id === 4 || slide.id === 7 || slide.id === 8 ? <details className={styles.notes}>
      <summary>Optional routes for questions</summary>
      <ul className={styles.deckFiles}>
        <li><a href="/automation#automation-capabilities">Inspect automated intake</a></li>
        <li><a href="/signup">Explore free account options</a></li>
        <li><a href="/reviewers?track=operator#practice">Try fictional moderation practice</a></li>
      </ul>
      <p>Practice changes only the fictional case, not the live queue.</p>
    </details> : null}
    <PresenterNotes key={slide.id} slide={slide} />
    <details className={styles.notes}>
      <summary>Presentation downloads</summary>
      <ul className={styles.deckFiles}>
        <li><a href="/team-7-matt-original.pptx" download>Matt&apos;s original PowerPoint</a></li>
        <li><a href="/team-7-presentation.pdf">Projector PDF</a></li>
        <li><a href="/team-7-presentation.pptx" download>PowerPoint with embedded demo</a></li>
      </ul>
    </details>
  </article>;
}
