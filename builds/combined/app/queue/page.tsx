import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import {
  CONSENSUS_QUORUM,
  listQueue,
  QUEUE_PAGE_SIZE,
  queueCounts,
  ReviewVerdictSchema,
  VERDICT_LABEL,
  type QueueItem,
} from "@/lib/review-queue";

export const metadata: Metadata = {
  title: "Review Queue",
  description: "Stories the machine was unsure about, waiting for human judgment.",
};

const VERDICTS = ReviewVerdictSchema.options;
const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export default async function QueuePage({ searchParams }: { searchParams: Promise<{ status?: string; after?: string }> }) {
  const params = await searchParams;
  const status = params.status === "resolved" ? "resolved" : "open";
  const after = typeof params.after === "string" && /^\d{1,18}$/.test(params.after) ? params.after : undefined;
  const user = await getCurrentUser();
  const [rows, counts] = await Promise.all([listQueue({ userId: user?.id ?? null, status, after }), queueCounts()]);
  const items = rows.slice(0, QUEUE_PAGE_SIZE);
  const nextCursor = rows.length > QUEUE_PAGE_SIZE ? items.at(-1)?.queueId : undefined;
  const queueHref = status === "resolved" ? "/queue?status=resolved" : "/queue";
  const canVote = user?.tier === "reviewer" && status === "open";

  return (
    <>
      <div className="feed-banner">
        <div>
          <p className="eyebrow-label">Human review</p>
          <h1 className="feed-heading">Review queue</h1>
          <p className="feed-subtitle">
            See stories flagged by the scoring system or by readers. To settle a story and update its rating, a verdict needs at least {CONSENSUS_QUORUM} votes from approved reviewers and more than half of all votes.
          </p>
        </div>
      </div>

      <nav className="status-tabs" aria-label="Queue status">
        <Link href="/queue" aria-current={status === "open" ? "page" : undefined}>
          Waiting <span className="pill-count">{counts.open}</span>
        </Link>
        <Link href="/queue?status=resolved" aria-current={status === "resolved" ? "page" : undefined}>
          Settled <span className="pill-count">{counts.resolved}</span>
        </Link>
      </nav>

      {!canVote && status === "open" ? (
        <p className="form-note">
          {user ? "Only approved reviewers can submit live verdicts. " : <><Link href="/signin?returnTo=%2Fqueue">Sign in</Link> with an approved reviewer account to submit live verdicts. </>}
          Anyone can <Link href="/reviewers?track=curator#practice">try a practice verdict</Link> without an account.
        </p>
      ) : null}

      {items.length === 0 ? (
        <div className="empty-state">
          <p>{after ? "There are no stories on this page." : status === "open" ? "Nothing is waiting for review." : "No stories have been settled yet."}</p>
          {!after && (status === "open"
            ? <Link href="/queue?status=resolved" className="btn-secondary">See settled stories</Link>
            : <Link href="/queue" className="btn-secondary">See waiting stories</Link>)}
        </div>
      ) : (
        <ol className="queue-list">
          {items.map((item) => (
            <QueueRow key={item.queueId} item={item} canVote={canVote} />
          ))}
        </ol>
      )}
      {after || nextCursor ? (
        <nav className="status-tabs" aria-label="Queue pages">
          {after ? <Link href={queueHref}>Back to first page</Link> : null}
          {nextCursor ? <Link href={`${queueHref}${status === "resolved" ? "&" : "?"}after=${nextCursor}`}>Next page</Link> : null}
        </nav>
      ) : null}
    </>
  );
}

function QueueRow({ item, canVote }: { item: QueueItem; canVote: boolean }) {
  const matchingVotes = Math.max(...VERDICTS.map((verdict) => item.tally[verdict]));
  return (
    <li className="queue-item">
      <div className="story-top-meta">
        <span className="source-kind-tag">{item.origin === "machine" ? "Flagged by scorer" : "Flagged by reader"}</span>
        <span>{item.sourceName}</span>
        <span>{dateFormat.format(item.createdAt)}</span>
        <span className="mono">Score {item.aiScore ?? "n/a"}</span>
      </div>
      <h2 className="queue-title">
        <Link href={`/stories/${item.storyId}`}>{item.title}</Link>
      </h2>
      <p className="queue-reason">
        <span className="label">Why</span>
        {item.reason}
      </p>

      <ul className="verdict-tally" aria-label={`Most matching approved verdicts: ${matchingVotes}; at least ${CONSENSUS_QUORUM} and a majority required`}>
        {VERDICTS.map((v) => (
          <li key={v} className={item.myVerdict === v ? "mine" : undefined}>
            <span>{VERDICT_LABEL[v]}</span>
            <span className="mono">{item.tally[v]}</span>
          </li>
        ))}
      </ul>

      {canVote ? (
        <form method="post" action={`/api/review/${item.storyId}/verdict`} className="verdict-form">
        <input type="hidden" name="queueId" value={item.queueId} />
          <input type="hidden" name="returnTo" value="/queue" />
          <fieldset>
            <legend className="sr-only">Your verdict for {item.title}</legend>
            {VERDICTS.map((v) => (
              <button
                key={v}
                type="submit"
                name="verdict"
                value={v}
                className={item.myVerdict === v ? "btn-primary btn-small" : "btn-secondary btn-small"}
                aria-pressed={item.myVerdict === v}
              >
                {VERDICT_LABEL[v]}
              </button>
            ))}
          </fieldset>
        </form>
      ) : null}
    </li>
  );
}
