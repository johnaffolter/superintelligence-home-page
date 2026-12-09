import Link from "next/link";
import { Suspense } from "react";
import { storyPath } from "@/lib/editorial";
import { relatedReturnPath } from "@/lib/feed-return";
import { serializeFeedQuery, parseFeedQuery } from "@/lib/schemas";
import { explainRelatedStories, getPulseCitation, publicationRelation, relatedTopicIds } from "@/lib/story-reading";
import { listStories, type StoryView } from "@/lib/stories";
import styles from "./story-trace.module.css";

const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export function RelatedResearch({ story, returnTo }: { story: StoryView; returnTo: string }) {
  const citation = getPulseCitation(story.url);
  return (
    <>
      {citation ? (
        <ul className="stack-list reading-connections">
          <li className="stack-row">
            <p>{citation.relationship} · <time dateTime={citation.finding.source.firstPosted}>{date.format(new Date(citation.finding.source.firstPosted))}</time> · First posted on arXiv</p>
            <a href={`/pulse#${citation.finding.anchor}`}>{citation.finding.source.label}</a>
          </li>
        </ul>
      ) : null}
      <Suspense fallback={<p className={styles.meta}>Loading topic matches…</p>}>
        <SharedTopicReading story={story} back={relatedReturnPath(story.id, returnTo)} />
      </Suspense>
    </>
  );
}

async function SharedTopicReading({ story, back }: { story: StoryView; back: string }) {
  const returnTo = encodeURIComponent(back);
  try {
    for (const topicId of relatedTopicIds(story)) {
      const { stories } = await listStories(parseFeedQuery({ topic: topicId, sort: "newest" }));
      const connections = explainRelatedStories(story, stories, topicId);
      if (!connections.length) continue;
      return (
        <>
          <h3>Shared topic: {connections[0].topic}</h3>
          <p className={styles.meta}>Index dates in UTC · Topic matches, not citations</p>
          <ul className="stack-list reading-connections">
            {connections.map((item) => (
              <li className="stack-row" key={item.id}>
                <Link prefetch={false} href={`${storyPath(item.id)}?returnTo=${returnTo}`}>{item.title}</Link>
                <p><time dateTime={item.publishedAt.toISOString()}>{date.format(item.publishedAt)}</time> · {publicationRelation(story.publishedAt, item.publishedAt)}</p>
                <details className={styles.match}>
                  <summary>Why it matches<span className="sr-only">: {item.title}</span></summary>
                  <p>This story: “{item.originalPhrase}”<br />Related story: “{item.relatedPhrase}”</p>
                </details>
              </li>
            ))}
          </ul>
          <div className="story-reading-links"><Link href={`${serializeFeedQuery({ topic: topicId })}#results`}>Browse {connections[0].topic}</Link></div>
        </>
      );
    }
    return <p className={styles.meta}>No other recent topic matches.</p>;
  } catch (error) {
    console.error("Related research lookup failed", error instanceof Error ? error.name : "UnknownError");
    return <p className={styles.meta}>Topic matches unavailable.</p>;
  }
}
