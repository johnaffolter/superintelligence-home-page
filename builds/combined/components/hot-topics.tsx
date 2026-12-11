import { serializeFeedQuery } from "@/lib/schemas";
import { activeTopics, TOPIC_ACTIVITY_DAYS, type TopicActivity } from "@/lib/topic-activity";
import { topicGraphHref } from "@/lib/topic-graph";

const asOfFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export function HotTopics({ activity, asOf, topic }: { activity: TopicActivity[]; asOf: string; topic?: string }) {
  const hot = activeTopics(activity);
  return (
    <details className="hot-topics">
      <summary className="feed-disclosure-heading">
        <span>Hot topics <span className="feed-selection">Past {TOPIC_ACTIVITY_DAYS} days · Full index</span></span>
        <span className="disclosure-chevron" aria-hidden="true" />
      </summary>
      <div className="hot-topics-body">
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
        ) : <p className="feed-directory-note">No dated stories in this window. <a href="/#results">Browse all dates</a>.</p>}
        <p className="feed-directory-note">Publication counts, not quality scores. As of <time dateTime={asOf}>{asOfFormat.format(new Date(asOf))} UTC</time>.</p>
        <a className="research-text-link" href={topicGraphHref(topic ? { from: topic } : {})}>{topic ? "Map this topic" : "Map topic relationships"} <span aria-hidden="true">→</span></a>
      </div>
    </details>
  );
}
