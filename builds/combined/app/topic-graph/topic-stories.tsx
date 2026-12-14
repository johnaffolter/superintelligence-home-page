import Link from "next/link";
import { paperThumbnailUrl } from "@/lib/paper-thumbnail";
import { parseFeedQuery, serializeFeedQuery } from "@/lib/schemas";
import { listStories } from "@/lib/stories";
import { topicGraphHref, type GraphState } from "@/lib/topic-graph";
import { feedExcerpt, formatRelativeTime } from "@/lib/text";
import styles from "./topic-graph.module.css";
import { PaperThumbnail } from "./paper-thumbnail";

export async function TopicStories({ state, label }: { state: GraphState; label: string }) {
  const query = parseFeedQuery({ topic: state.from });
  const feedHref = `${serializeFeedQuery(query)}#results`;
  const returnTo = `${topicGraphHref(state)}#topic-stories`;
  const feed = await listStories(query).catch(() => null);

  return <section className={styles.storySection} aria-labelledby="topic-stories">
    <div className={styles.storyIntro}>
      <div>
        <p className={styles.eyebrow}>From the research index</p>
        <h2 id="topic-stories" tabIndex={-1} className="research-anchor">Stories about {label}</h2>
        <p>Recent indexed stories matched to this topic. Summaries come from indexed text; previews show a publication crop when available.</p>
      </div>
      <a className="research-text-link" href={feedHref}>See all {label} stories <span aria-hidden="true">→</span></a>
    </div>
    {!feed ? <p className={styles.note}>Stories are temporarily unavailable. Try the research feed again in a moment.</p> : feed.stories.length === 0 ? <p className={styles.note}>No indexed stories currently match this topic. Explore a connected topic or visit the full research feed.</p> : <div className={styles.storyGrid}>
      {feed.stories.slice(0, 3).map((story) => {
        const excerpt = feedExcerpt(story.summary, 210);
        return <article className={styles.storyTile} key={story.id}>
          <PaperThumbnail src={paperThumbnailUrl([story.url, ...story.sources.map((source) => source.url)])} />
          <div className={styles.storyTileBody}>
            <p className={styles.storyMeta}>{story.sources[0]?.name ?? "Research index"} · <time dateTime={story.publishedAt.toISOString()}>{formatRelativeTime(story.publishedAt)}</time></p>
            <h3><Link href={`/stories/${story.id}?returnTo=${encodeURIComponent(returnTo)}`}>{story.title}</Link></h3>
            {excerpt.text && <p className={styles.storyExcerpt}><strong>Indexed excerpt: </strong>{excerpt.text}</p>}
            <div className={styles.storyLinks}>
              <Link href={`/stories/${story.id}?returnTo=${encodeURIComponent(returnTo)}#evidence-heading`} className={styles.storyAction}>Summary &amp; source<span className="sr-only">: {story.title}</span> <span aria-hidden="true">→</span></Link>
              <Link href={`/stories/${story.id}?returnTo=${encodeURIComponent(returnTo)}#decision-heading`} className={styles.storyAction}>Score breakdown<span className="sr-only">: {story.title}</span> <span aria-hidden="true">→</span></Link>
            </div>
          </div>
        </article>;
      })}
    </div>}
  </section>;
}
