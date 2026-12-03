import Link from "next/link";
import { storyPath, type ResearchEdition } from "@/lib/editorial";

export function DailyEdition({ edition }: { edition: ResearchEdition | null }) {
  return (
    <section className="panel-card daily-edition" aria-labelledby="daily-heading">
      <div className="story-kicker">{edition?.date ?? "Past seven days"} · Publication dates in Central Time</div>
      <h2 id="daily-heading" className="section-heading">{edition?.isToday ? "What to read today" : "Latest reading list"}</h2>
      {edition ? (
        <>
          {!edition.isToday && <p className="section-lede">No eligible stories dated today. Here are the picks from the latest publication day in the index this week.</p>}
          <ol className="stack-list">
            {edition.stories.map((story, index) => (
              <li className="stack-row" key={story.id}>
                <span className="story-kicker">{index === 0 ? "Start here" : "Also worth a look"} · {story.topic}</span>
                <h3 className="stack-row-title"><Link href={storyPath(story.id)}>{story.title}</Link></h3>
                <p className="story-summary">{story.excerpt || "No summary is available. Read the original source for the authors’ claims."}</p>
                <div className="stack-row-foot">
                  <span>Index evidence label: {story.evidence}</span>
                  <a href={story.url} target="_blank" rel="noopener noreferrer">Original source ↗</a>
                </div>
              </li>
            ))}
          </ol>
          <p className="field-hint">These are the newest eligible publications from one day, not an editorial ranking or independent verification.</p>
          <Link id="publishing" href="/publish#story-post" className="btn-secondary">Prepare a post from this reading list →</Link>
        </>
      ) : <p className="section-lede">No eligible publications were found in the past seven days. <Link href="/">Explore the full index →</Link></p>}
      <p className="section-lede"><a href="/api/feed.atom?window=7d">Follow recent research in a feed reader ↗</a></p>
    </section>
  );
}
