import Link from "next/link";
import { FIRST_VISIT_GUIDES, MORE_RESEARCH_GUIDES } from "@/lib/page-guides";
import type { StoryView } from "@/lib/stories";
import { domainOf } from "@/lib/text";

const publicationDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

type FeaturedStory = Pick<StoryView, "id" | "title" | "url" | "publishedAt" | "aiReason" | "scopeReason">;

export function ResearchFrontDoor({ story, signedIn }: { story?: FeaturedStory; signedIn: boolean }) {
  const recordedReason = story?.aiReason?.trim() || story?.scopeReason?.trim();

  return (
    <>
      <section className="research-arrival" aria-labelledby="arrival-title">
        <div className="research-arrival-intro">
          <p className="research-edition-label">Superintelligence Research Index</p>
          <h1 id="arrival-title">Read the research.<br /><em>Question the signal.</em></h1>
          <p className="research-arrival-summary">Find research on AI capabilities, safety, and governance. Follow source links and see why the index included a story. No account needed.</p>
          <div className="research-arrival-actions">
            <a href="#research-controls" className="btn-primary">Browse research <span aria-hidden="true">↓</span></a>
            <Link href="/analysis?tab=worked-examples#examples-heading" prefetch={false} className="research-text-link">Check the scoring <span aria-hidden="true">→</span></Link>
          </div>
          <a href="#research-paths" className="research-text-link">Find a starting point <span aria-hidden="true">↓</span></a>
        </div>
        <article className="research-dispatch" aria-labelledby="dispatch-title">
          <p className="research-edition-label">{story ? "From the latest results" : "How to read the index"}</p>
          <h2 id="dispatch-title">{story?.title ?? "A ranking is a starting point"}</h2>
          {story && <p className="research-dispatch-meta"><time dateTime={story.publishedAt.toISOString()}>{publicationDate.format(story.publishedAt)}</time>{domainOf(story.url) && <> · {domainOf(story.url)}</>}</p>}
          <div className="research-arrival-actions">
            {story ? <>
              <a href={`/stories/${story.id}#assessment`} className="research-text-link">Inspect assessment <span aria-hidden="true">→</span></a>
              <a href={story.url} target="_blank" rel="noopener noreferrer" className="research-text-link">{domainOf(story.url) === "news.google.com" ? "Open Google News link" : "Open source"} <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></a>
            </> : <Link href="/review" prefetch={false} className="research-text-link">See how stories are assessed <span aria-hidden="true">→</span></Link>}
          </div>
          <dl className="research-dispatch-note">
            <dt>{story ? "What the index recorded" : "Method and limits"}</dt>
            <dd>{recordedReason || (story ? "No assessment or scope explanation was recorded for this item." : "Topic matches and assessment scores help you navigate the research. They don’t establish whether a claim is true.")}</dd>
            {recordedReason && <dd className="research-dispatch-meta">An indexing judgment, not independent verification.</dd>}
          </dl>
        </article>
      </section>
      <nav id="research-paths" tabIndex={-1} className="research-paths" aria-labelledby="research-paths-title">
        <h2 id="research-paths-title">Find a starting point</h2>
        <ResearchPathList guides={FIRST_VISIT_GUIDES} signedIn={signedIn} />
        <details className="research-paths-more">
          <summary>More ways to use the index</summary>
          <ResearchPathList guides={MORE_RESEARCH_GUIDES} signedIn={signedIn} />
        </details>
      </nav>
    </>
  );
}

function ResearchPathList({ guides, signedIn }: { guides: typeof FIRST_VISIT_GUIDES; signedIn: boolean }) {
  return (
    <ul>
      {guides.map((goal) => {
        const needsAccount = goal.id === "reading-list" && !signedIn;
        return (
          <li key={goal.id}>
            <Link href={needsAccount ? "/signup?returnTo=%2Fsaved" : goal.href} prefetch={false} className="research-path">
              <span className="research-path-name">{goal.title}<span aria-hidden="true">→</span></span>
              <span className="research-path-description">
                {goal.id === "reading-list" && signedIn ? "Open your private reading list or export it as CSV or JSON." : goal.description}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
