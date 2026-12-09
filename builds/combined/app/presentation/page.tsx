import { RESEARCH_ACTIONS } from "@/lib/route-experience";
import companion from "./companion.json";
import { FullWalkthrough, parseDemoView } from "./demo";
import { PresenterNotes } from "./notes";
import styles from "./stage.module.css";
import { SlideStage } from "./stage";

export const metadata = { title: "Team 7 · Project presentation", description: "Matt’s eight-slide sequence, with a story walkthrough, presenter notes, and evidence references." };

const slideHref = (id: number) => `/presentation?slide=${id}#slide-navigation`;

export default async function Presentation({ searchParams }: { searchParams: Promise<{ slide?: string; view?: string }> }) {
  const { slide: raw, view: rawView } = await searchParams;
  const position = Math.max(0, companion.findIndex(({ id }) => String(id) === raw));
  const slide = companion[position];
  const previous = companion[position - 1];
  const next = companion[position + 1];
  const view = parseDemoView(rawView, slide.id);

  return <article aria-labelledby="slide-heading" className={styles.deck}>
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
    <SlideStage key={`stage-${slide.id}`} slide={slide} view={view} />
    {slide.id === 4 ? <>
      <FullWalkthrough />
      <details className={styles.notes}>
        <summary>Presenter Q&amp;A: Who selects the articles?</summary>
        <p>The team chooses the feeds. The index checks items against nine topics, groups repeated appearances, and normally shows in-scope stories newest first. The default is not an AI leaderboard; votes and the number of feeds do not add points to the optional Best sort.</p>
        <p><a href="/sources">See the selected feeds</a> · <a href="/stories/340#assessment">Inspect the story</a></p>
        <p><a href={RESEARCH_ACTIONS.scores.href}>Try a separate scoring example</a> · <a href="/automation#automation-capabilities">See what an agent can read</a></p>
      </details>
    </> : null}
    {slide.id === 7 ? <aside className={styles.practiceNote} aria-label="Optional moderation practice">
      <a href="/reviewers?track=operator#practice">Try moderation in the practice sandbox <span aria-hidden="true">→</span></a>
      <p>The case is fictional. Nothing changes in the live queue.</p>
    </aside> : null}
    {slide.id !== 7 || view === "live" ? <PresenterNotes key={`notes-${slide.id}`} slide={slide} /> : null}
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
