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
    {n === 4 && <p><Link href="/stories/340#assessment">Open the live story assessment →</Link></p>}
    <p>{slide.source}</p>
    <nav aria-label="Slide navigation" className="utility-group">
      {n > 1 && <Link className="btn-secondary" href={`/presentation?slide=${n - 1}`}>Previous slide</Link>}
      {n < slides.length ? <Link className="btn-primary" href={`/presentation?slide=${n + 1}`}>Next slide →</Link> : <Link href="/presentation" className="btn-secondary">Back to the start</Link>}
    </nav>
    <p><a href="/team-7-presentation.pdf">Open projector slides (PDF)</a></p>
  </article>;
}
