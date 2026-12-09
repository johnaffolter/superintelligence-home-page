import companion from "./companion.json";
import { FullWalkthrough, parseDemoView } from "./demo";
import { PresenterNotes } from "./notes";
import { parseEvidenceQuestion } from "./evidence-corpus";
import { EvidenceExplorer } from "./evidence-explorer";
import styles from "./stage.module.css";
import { SlideStage } from "./stage";

export const metadata = { title: "Team 7 · Project presentation", description: "Matt’s eight-slide sequence, with a story walkthrough, presenter notes, and evidence references." };

const slideHref = (id: number) => `/presentation?slide=${id}#slide-heading`;

export default async function Presentation({ searchParams }: { searchParams: Promise<{ slide?: string; view?: string; evidence?: string }> }) {
  const { slide: raw, view: rawView, evidence } = await searchParams;
  const position = Math.max(0, companion.findIndex(({ id }) => String(id) === raw));
  const slide = companion[position];
  const previous = companion[position - 1];
  const next = companion[position + 1];
  const view = parseDemoView(rawView, slide.id === 7 ? "live" : "recording");

  return <article aria-labelledby="slide-heading" className={styles.deck}>
    <SlideStage key={slide.id} slide={slide} position={position + 1} view={view} />
    <nav aria-label="Slide navigation" className={styles.pagination}>
      {previous ? <a href={slideHref(previous.id)}><span aria-hidden="true">←</span> Previous slide</a> : <a href={slideHref(4)}>Jump to the demo</a>}
      {next ? <a className={styles.next} href={slideHref(next.id)}>Next slide <span aria-hidden="true">→</span></a> : <a className={styles.next} href={slideHref(1)}>Back to the start</a>}
    </nav>
    <PresenterNotes slide={slide} />
    {slide.id === 2 || slide.id === 6 ? <EvidenceExplorer key={`evidence-${slide.id}`} initialQuestion={parseEvidenceQuestion(evidence ?? (slide.id === 6 ? "relevance" : undefined))} defaultQuestion={slide.id === 6 ? "relevance" : "decision"} /> : null}
    {slide.id === 4 ? <>
      <FullWalkthrough />
      <details className={styles.notes}>
        <summary>Presenter Q&amp;A: Who selects the articles?</summary>
        <p>The team chooses the feeds. The index checks items against nine topics, groups repeated appearances, and normally shows in-scope stories newest first. The default is not an AI leaderboard; votes and the number of feeds do not add points to the optional Best sort.</p>
        <p><a href="/sources">See the selected feeds</a> · <a href="/stories/340#assessment">Inspect the story</a></p>
      </details>
    </> : null}
    {slide.id === 7 ? <p><a href="/reviewers?track=operator#practice">Try a moderation decision in the fictional sandbox →</a> No approval or changes to the live queue.</p> : null}
    <details className={`research-paths-more ${styles.jump}`}><summary>Jump to a slide</summary><ol>{companion.map((item) => <li key={item.id}><a href={slideHref(item.id)} aria-current={item.id === slide.id ? "page" : undefined}>{item.section}</a></li>)}</ol></details>
    <nav className={styles.deckFiles} aria-label="Presentation files">
      <a href="/team-7-matt-original.pptx" download>Matt&apos;s original PowerPoint</a>
      <a href="/team-7-presentation.pdf">Earlier Team 7 projector PDF</a>
      <a href="/team-7-presentation.pptx" download>Earlier Team 7 PowerPoint</a>
    </nav>
  </article>;
}
