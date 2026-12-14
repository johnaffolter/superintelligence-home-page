import { storyTimeline } from "@/lib/story-reading";
import { sourceProvenanceLabels } from "@/lib/sources-data";
import type { StoryDetailView } from "@/lib/stories";
import styles from "./story-trace.module.css";

const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
const dateTime = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

export function StoryTimeline({ story }: { story: StoryDetailView }) {
  return (
    <section className={styles.detailBody} aria-labelledby="coverage-heading">
      <h3 id="coverage-heading" tabIndex={-1} className="research-anchor">Recorded dates</h3>
      <ol className={styles.timeline}>
        {storyTimeline(story).map((event) => (
          <li key={event.kind}>
            <time dateTime={event.at.toISOString()}>{event.kind === "publication" ? date.format(event.at) : dateTime.format(event.at)}</time>
            <a href={event.href}>{event.label}</a>
          </li>
        ))}
      </ol>
      <p className={styles.meta}>UTC · {story.machineAssessedAt ? "Individual verdict times aren’t recorded." : "No machine assessment time recorded."}</p>
      <h4 id="feed-receipts" tabIndex={-1} className="research-anchor">{`Indexed by ${story.sources.length} ${story.sources.length === 1 ? "feed" : "feeds"}`}</h4>
      {story.sources.length ? (
        <>
          <p className={styles.meta}>Feed coverage does not establish independent reporting.</p>
          <ul className="stack-list">
            {story.sources.map((source) => {
              const url = URL.parse(source.url);
              const href = url && ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url.href : null;
              const label = source.outlet ? `${source.outlet} (via ${source.name})` : source.name;
              return <li key={source.sourceId} className="stack-row">
                <div className={styles.receipt}>
                  <div>
                    {href ? <a href={href} target="_blank" rel="noopener noreferrer">{label} <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></a> : <strong>{label}</strong>}
                    <span className={styles.meta}>{sourceProvenanceLabels(source).join(" · ")}</span>
                  </div>
                  <time className={styles.meta} dateTime={source.firstSeenAt.toISOString()}>{dateTime.format(source.firstSeenAt)} UTC</time>
                </div>
              </li>;
            })}
          </ul>
        </>
      ) : <p>No indexing feed recorded.</p>}
      <p className={styles.meta}>These are the feeds and first-seen times recorded for this story. The index does not infer a harvest job from a timestamp or feed match.</p>
      <div className="story-reading-links"><a href="/sources">Browse the source directory <span aria-hidden="true">→</span></a><a href="/automation#automation-runs">See scheduled intake receipts <span aria-hidden="true">→</span></a></div>
    </section>
  );
}
