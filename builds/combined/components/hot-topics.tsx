import { serializeFeedQuery } from "@/lib/schemas";
import { activeTopics, TOPIC_ACTIVITY_DAYS, type TopicActivity } from "@/lib/topic-activity";
import { topicGraphHref } from "@/lib/topic-graph";

const asOfFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export function HotTopics({ activity, asOf, topic }: { activity: TopicActivity[]; asOf: string; topic?: string }) {
  const hot = activeTopics(activity);
  return (
    <section className="hot-topics" aria-labelledby="hot-topics-heading">
      <h2 id="hot-topics-heading">Hot topics</h2>
      <p className="feed-directory-note">Most published in the past {TOPIC_ACTIVITY_DAYS} days across the index, independent of your filters.</p>
      {hot.length ? (
        <ul>
          {hot.map(({ id, label, recent, change }) => (
            <li key={id}>
              <a href={`${serializeFeedQuery({ topic: id, window: "30d" })}#results`} className="feed-directory-entry">
                <strong>{label}</strong>
                <span className="feed-directory-note">{`${recent} ${recent === 1 ? "story" : "stories"}`} · {change === 0 ? "no change" : `${Math.abs(change)} ${change > 0 ? "more" : "fewer"}`} vs. prior {TOPIC_ACTIVITY_DAYS} days</span>
              </a>
            </li>
          ))}
        </ul>
      ) : <p className="feed-directory-note">No dated stories match this window. Browse all dates or explore topic relationships.</p>}
      <p className="feed-directory-note">As of <time dateTime={asOf}>{asOfFormat.format(new Date(asOf))} UTC</time>. Counts are coverage, not quality.</p>
      <a className="research-text-link" href={topicGraphHref(topic ? { from: topic } : {})}>Explore topic graph <span aria-hidden="true">→</span></a>
    </section>
  );
}
