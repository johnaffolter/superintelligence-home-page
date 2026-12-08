import Link from "next/link";
import slides from "./slides.json";

export const metadata = { title: "Team 7 · Project presentation", description: "Eight slides on the research index, its evidence and the people who tested it." };

export default async function Presentation({ searchParams }: { searchParams: Promise<{ slide?: string }> }) {
  const raw = (await searchParams).slide;
  const n = typeof raw === 'string' && /^[1-8]$/.test(raw) ? Number(raw) : 1;
  const slide = slides[n - 1];
  return <article className="panel-card" aria-labelledby="slide-heading">
    <p className="eyebrow-label">Team 7 · Slide {n} of {slides.length} · {slide.section}</p>
    <h1 id="slide-heading" className="provenance-headline">{slide.title}</h1>
    <p className="research-dispatch-meta">{slide.speaker}</p>
    {slide.blocks.map(([label, body]) => <section key={label}><h2 className="slot-subcard-title">{label}</h2><p className="story-summary">{body}</p></section>)}
    {n === 4 && <nav className="utility-group" aria-label="Demonstrate the reader workflow"><Link href="/?topic=interpretability#results">Browse a topic</Link><Link href="/stories/340#assessment">Inspect story 340</Link><a href="/api/stories/340/audit">Read the score breakdown</a></nav>}
    {n === 7 && <p><Link href="/reviewers?track=operator#practice">Try a moderation decision in the fictional sandbox →</Link> No admin pass or live edits.</p>}
    <p>{slide.source}</p>
    <nav aria-label="Slide navigation" className="utility-group">
      {n > 1 && <Link className="btn-secondary" href={`/presentation?slide=${n - 1}`}>Previous slide</Link>}
      {n < slides.length ? <Link className="btn-primary" href={`/presentation?slide=${n + 1}`}>Next slide →</Link> : <Link href="/presentation" className="btn-secondary">Back to the start</Link>}
    </nav>
    {(n === 4 || n === slides.length) && <details className="panel-card">
      <summary>Presenter Q&amp;A: Who selects the articles, and where do the scores come from?</summary>
      <p><strong>Short answer:</strong> We choose the feeds. The index checks each title and short feed summary against nine superintelligence topics, records the matching words, and groups repeat appearances of the same story. The default feed shows in-scope stories newest first, excluding hard rejections. It is not a list of the highest AI scores.</p>
      <p><strong>Take one story:</strong> The LessWrong post “Counting Arguments for AI Doom” matched Safety &amp; risk because its summary said “AI Safety.” Its December 7 audit shows 8 points for the forum source type, 7 for a research-analysis update, and 4 for the topic: 19/100 significance. Rigor was 0 because the indexed excerpt had no detected evidence markers, not because the full article was proven weak.</p>
      <p><strong>Where AI fits:</strong> Significance and rigor are calculated by rules. There is a separate 1–10 assessment: rules can settle it, or a budget-limited model can judge the supplied text. Check the recorded tier and model before attributing a score to AI. An optional Best sort combines that assessment with significance and rigor, minus a hype penalty. Neither votes nor the number of feeds adds points to that composite.</p>
      <p><Link href="/sources">See the feed list</Link> · <Link href="/stories/340#assessment">Inspect the story</Link> · <a href="/api/stories/340/audit">See its recorded point breakdown</a></p>
    </details>}
    <details className="research-paths-more"><summary>Jump to a slide</summary><ol>{slides.map((item, i) => <li key={item.section}><Link href={`/presentation?slide=${i + 1}`} aria-current={i + 1 === n ? "page" : undefined}>{item.title}</Link></li>)}</ol></details>
    <nav className="utility-group" aria-label="Presentation files"><a href="/team-7-presentation.pdf">Projector PDF</a><a href="/team-7-presentation.pptx" download>Editable PowerPoint</a></nav>
  </article>;
}
