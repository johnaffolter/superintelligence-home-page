import Link from "next/link";
import { READER_GUIDE_GROUPS, type PersonaGuide } from "@/lib/page-guides";
import { EXPLANATION_LABEL, resolveReadingExplanation } from "@/lib/reading-explanation";
import type { StoryView } from "@/lib/stories";
import { domainOf } from "@/lib/text";

const publicationDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

type FeaturedStory = Pick<StoryView, "id" | "title" | "url" | "publishedAt" | "aiReason" | "scopeReason" | "aiModel" | "aiTrail">;

export function ResearchFrontDoor({ title, description, filtered, totalMatching }: { title: string; description?: string; filtered: boolean; totalMatching: number }) {
  return (
    <header className="research-arrival" aria-labelledby="arrival-title">
      <div>
        {filtered ? <p className="research-edition-label">Research index / Filtered view</p> : null}
        <h1 id="arrival-title">{title}</h1>
        <p className="research-arrival-summary">{description ?? "Browse AI research, see why stories matched, and open the original source."}</p>
      </div>
      <div className="research-arrival-nav">
        <p className="research-arrival-status">
          <span className="research-index-dot" aria-hidden="true" />
          {new Intl.NumberFormat("en-US").format(totalMatching)} {filtered ? "matching" : "indexed"} {totalMatching === 1 ? "story" : "stories"}
        </p>
        <a href="#results" className="research-text-link">Jump to results <span aria-hidden="true">↓</span></a>
      </div>
    </header>
  );
}

export function ResearchFeedGuide({ story, signedIn }: { story?: FeaturedStory; signedIn: boolean }) {
  const explanation = resolveReadingExplanation(story ?? {});

  return (
    <section className="research-feed-guide" aria-label="More ways to explore the index">
      <nav className="research-paths" aria-label="Reader guides">
        <details className="research-paths-more">
          <summary id="research-paths" className="feed-disclosure-heading research-anchor">Reader guides <span className="disclosure-chevron" aria-hidden="true" /></summary>
          {READER_GUIDE_GROUPS.map(({ id, label, guides }) => (
            <section className="research-guide-group" key={id} aria-labelledby={`reader-guide-${id}`}>
              <h2 id={`reader-guide-${id}`}>{label}</h2>
              <ResearchPathList guides={guides} signedIn={signedIn} />
            </section>
          ))}
        </details>
      </nav>
      <details className="research-dispatch">
        <summary className="feed-disclosure-heading">{story ? "Latest indexed story" : "How to read the index"} <span className="disclosure-chevron" aria-hidden="true" /></summary>
        <div className="research-dispatch-body">
          <p className="research-edition-label">{story ? "Latest story by publication date" : "How to read the index"}</p>
          <h2 id="dispatch-title" className="font-serif">{story?.title ?? "A ranking is a starting point"}</h2>
          {story && <p className="research-dispatch-meta"><time dateTime={story.publishedAt.toISOString()}>{publicationDate.format(story.publishedAt)}</time>{domainOf(story.url) && <> · {domainOf(story.url)}</>}</p>}
          <div className="research-arrival-actions">
            {story ? <>
              <a href={`/stories/${story.id}#assessment`} className="research-text-link">Inspect assessment <span aria-hidden="true">→</span></a>
              <a href={story.url} target="_blank" rel="noopener noreferrer" className="research-text-link">{domainOf(story.url) === "news.google.com" ? "Open Google News link" : "Open source"} <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></a>
            </> : <Link href="/review" prefetch={false} className="research-text-link">See how stories are assessed <span aria-hidden="true">→</span></Link>}
          </div>
          {story && <p className="research-dispatch-meta">Shown because it is newest, not because it scored highest or reports a new finding.</p>}
          <dl className="research-dispatch-note">
            <dt>{story ? EXPLANATION_LABEL[explanation.origin] : "Method and limits"}</dt>
            <dd>{explanation.origin !== "unavailable" ? explanation.text : story ? "Read the source before drawing a conclusion." : "Topic matches and assessment scores don’t establish whether a claim is true."}</dd>
            {explanation.origin !== "unavailable" && <dd className="research-dispatch-meta">An indexing judgment, not independent verification.</dd>}
          </dl>
        </div>
      </details>
    </section>
  );
}

function ResearchPathList({ guides, signedIn }: { guides: readonly PersonaGuide[]; signedIn: boolean }) {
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
