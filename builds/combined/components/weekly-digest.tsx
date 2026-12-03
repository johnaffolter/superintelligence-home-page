import Link from "next/link";
import { storyPath, type WeeklyDigest } from "@/lib/editorial";

export function WeeklyDigestSection({ digest, sampleLimit }: { digest: WeeklyDigest; sampleLimit: number }) {
  const publishedDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: digest.window.timeZone });
  return (
    <section id="weekly-digest" className="panel-card daily-edition weekly-digest" aria-labelledby="weekly-heading">
      <div className="story-kicker">{digest.dateRange} · Central Time</div>
      <h2 id="weekly-heading" className="section-heading">The Weekly Editor&apos;s Digest</h2>
      <p className="section-lede">Missed a few days? Catch up with up to five reads from the past seven days, with original sources and evidence notes.</p>
      {digest.stories.length ? (
        <ol className="stack-list">
          {digest.stories.map((story) => (
            <li className="stack-row" key={story.id}>
              <span className="story-kicker">{story.topic} · <time dateTime={story.publishedAt}>{publishedDate.format(new Date(story.publishedAt))}</time></span>
              <h3 className="stack-row-title"><Link href={storyPath(story.id)}>{story.title}</Link></h3>
              <p className="story-summary">{story.excerpt || "No summary is available. Read the original source for the authors’ claims."}</p>
              <div className="stack-row-foot">
                <span>Index evidence label: {story.evidence}</span>
                <a href={story.url} target="_blank" rel="noopener noreferrer">Original source ↗</a>
              </div>
            </li>
          ))}
        </ol>
      ) : <p className="section-lede">No eligible publications in this window. <Link href="/">Browse the full index →</Link></p>}
      <p className="field-hint">This rolling selection samples up to {sampleLimit} recent index entries and prioritizes different topics before adding repeats. It is not a ranking or independent verification.</p>
      <Link href="/publish#newsletter" className="btn-secondary">Prepare the weekly newsletter →</Link>
      <details className="advanced-filters-disclosure">
        <summary>View digest JSON</summary>
        <pre className="digest-json">{JSON.stringify(digest, null, 2)}</pre>
      </details>
    </section>
  );
}
