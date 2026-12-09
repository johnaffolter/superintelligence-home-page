import Link from "next/link";
import { serializeFeedQuery, parseFeedQuery } from "@/lib/schemas";
import { explainRelatedStories, relatedTopicIds } from "@/lib/story-reading";
import { listStories, type StoryView } from "@/lib/stories";

const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export async function RelatedResearch({ story, returnTo }: { story: StoryView; returnTo: string }) {
  const topicIds = relatedTopicIds(story);
  if (!topicIds.length) return <p>No recorded topic match is available to suggest related reading for this story.</p>;

  try {
    for (const topicId of topicIds) {
      const { stories } = await listStories(parseFeedQuery({ topic: topicId, sort: "newest" }));
      const connections = explainRelatedStories(story, stories, topicId);
      if (!connections.length) continue;
      return (
        <>
          <p>Shared topic matches, not citations or corroboration. Dates are from the index (UTC).</p>
          <ul className="stack-list reading-connections">
            {connections.map((item) => (
              <li className="stack-row" key={item.id}>
                <Link prefetch={false} href={`/stories/${item.id}?returnTo=${encodeURIComponent(returnTo)}`}>{item.title}</Link>
                <p><time dateTime={item.publishedAt.toISOString()}>{date.format(item.publishedAt)}</time> · <strong>{item.topic}</strong><br />Matched “{item.originalPhrase}” here and “{item.relatedPhrase}” there.</p>
              </li>
            ))}
          </ul>
          <div className="story-reading-links"><Link href={`${serializeFeedQuery({ topic: topicId })}#results`}>Browse all results for {connections[0].topic}</Link></div>
        </>
      );
    }
    return <p>No other recent indexed item with a recorded match was found in these topics.</p>;
  } catch (error) {
    console.error("Related research lookup failed", error instanceof Error ? error.name : "UnknownError");
    return <p>Related research is temporarily unavailable. The story and its source links are still available.</p>;
  }
}
