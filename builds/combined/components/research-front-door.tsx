import Link from "next/link";
import { PERSONA_GUIDES } from "@/lib/page-guides";
import type { StoryView } from "@/lib/stories";
import { domainOf } from "@/lib/text";

const publicationDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

type FeaturedStory = Pick<StoryView, "id" | "title" | "url" | "publishedAt" | "aiReason" | "scopeReason">;

export function ResearchFrontDoor({ story }: { story?: FeaturedStory }) {
  const recordedReason = story?.aiReason?.trim() || story?.scopeReason?.trim();

  return (
    <>
      <section className="research-arrival" aria-labelledby="arrival-title">
        <div className="research-arrival-intro">
          <p className="research-edition-label">Superintelligence Research Index</p>
          <h1 id="arrival-title">Read the research.<br /><em>Question the signal.</em></h1>
          <p className="research-arrival-summary">Trace advanced AI research and reporting from its indexed source to the recorded assessment. See why an item was included and what the index can&apos;t tell you.</p>
          <div className="research-arrival-actions">
            <Link href="/pulse" prefetch={false} className="btn-primary">Read Superintelligence Pulse <span aria-hidden="true">→</span></Link>
            <Link href="/brief" prefetch={false} className="research-text-link">Read the brief <span aria-hidden="true">→</span></Link>
            <a href="#research-paths" className="research-text-link">Choose a path <span aria-hidden="true">↓</span></a>
            <a href="#research-controls" className="research-text-link">Browse the index <span aria-hidden="true">↓</span></a>
          </div>
        </div>
        <article className="research-dispatch" aria-labelledby="dispatch-title">
          <p className="research-edition-label">{story ? "From the latest results" : "How to read the index"}</p>
          <h2 id="dispatch-title">{story?.title ?? "A ranking is a starting point"}</h2>
          {story && <p className="research-dispatch-meta"><time dateTime={story.publishedAt.toISOString()}>{publicationDate.format(story.publishedAt)}</time>{domainOf(story.url) && <> · {domainOf(story.url)}</>}</p>}
          <dl className="research-dispatch-note">
            <dt>{story ? "What the index recorded" : "Method and limits"}</dt>
            <dd>{recordedReason || (story ? "No assessment or scope explanation was recorded for this item." : "Topic matches and assessment scores help you navigate the research. They don’t establish whether a claim is true.")}</dd>
            {recordedReason && <dd className="research-dispatch-meta">An indexing judgment, not independent verification.</dd>}
          </dl>
          <div className="research-arrival-actions">
            {story ? <>
              <Link href={`/stories/${story.id}`} prefetch={false} className="research-text-link">Inspect assessment <span aria-hidden="true">→</span></Link>
              <a href={story.url} target="_blank" rel="noopener noreferrer" className="research-text-link">Open source link <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></a>
            </> : <Link href="/review" prefetch={false} className="research-text-link">See how stories are assessed <span aria-hidden="true">→</span></Link>}
          </div>
        </article>
      </section>
      <nav id="research-paths" tabIndex={-1} className="research-paths" aria-labelledby="research-paths-title">
        <div className="research-paths-heading">
          <h2 id="research-paths-title">What brought you here?</h2>
          <p>Start with a task, not a tour.</p>
        </div>
        <ul>
          {PERSONA_GUIDES.map((goal) => (
            <li key={goal.id}>
              <a href={goal.href} className="research-path">
                <span className="research-path-name">{goal.title}<span aria-hidden="true">→</span></span>
                <span className="research-path-description">{goal.description}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
