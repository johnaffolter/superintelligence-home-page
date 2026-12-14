"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

interface StoryActionsBarProps {
  storyId: string;
  returnTo: string;
  initialVotes: number;
  initialVoted: boolean;
  initialSaved: boolean;
  signedIn: boolean;
  showProvenanceLink?: boolean;
}

/**
 * Progressive-enhancement optimistic action bar:
 * - Preserves standard `<form method="post" action=...>` for no-JS & E2E form assertions.
 * - Intercepts clicks in JS for instant (<16ms) optimistic Vote/Save updates with zero scroll loss.
 * - Surfaces a calm slotted inline sign-in prompt on 401 instead of forcing an abrupt redirect.
 */
export function StoryActionsBar(props: StoryActionsBarProps) {
  const snapshot = [props.storyId, props.signedIn, props.initialVotes, props.initialVoted, props.initialSaved].join(":");
  return <StoryActionControls key={snapshot} {...props} />;
}

function StoryActionControls({
  storyId,
  returnTo,
  initialVotes,
  initialVoted,
  initialSaved,
  signedIn,
  showProvenanceLink = true,
}: StoryActionsBarProps) {
  const [votes, setVotes] = useState(initialVotes);
  const [voted, setVoted] = useState(initialVoted);
  const [saved, setSaved] = useState(initialSaved);
  const [pendingKind, setPendingKind] = useState<"vote" | "save" | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "auth" | "error" | "success"; message: string } | null>(null);
  const router = useRouter();
  const onSavedPage = returnTo.split("?")[0] === "/saved";
  const saveIntent = saved ? "remove" : "add";
  const storyPath = returnTo.startsWith("/stories/")
    ? returnTo
    : `/stories/${storyId}?returnTo=${encodeURIComponent(returnTo)}`;
  const accountReturn = encodeURIComponent(storyPath);

  async function handleVote(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pendingKind) return;

    const prevVoted = voted;
    const prevVotes = votes;
    const nextVoted = !prevVoted;
    setVoted(nextVoted);
    setVotes(Math.max(0, prevVotes + (nextVoted ? 1 : -1)));
    setPendingKind("vote");
    setFeedback(null);

    try {
      const res = await fetch(`/api/stories/${storyId}/vote`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ returnTo, voted: nextVoted }),
      });

      if (res.status === 401) {
        setVoted(prevVoted);
        setVotes(prevVotes);
        setFeedback({ kind: "auth", message: "Sign in again to cast a community vote." });
        return;
      }

      const data = (await res.json().catch(() => null)) as { voted?: boolean; votes?: number; error?: string } | null;
      if (!res.ok || !data) {
        setVoted(prevVoted);
        setVotes(prevVotes);
        setFeedback({ kind: "error", message: data?.error ?? "Unable to record vote right now." });
        return;
      }

      if (typeof data.voted === "boolean") setVoted(data.voted);
      if (typeof data.votes === "number") setVotes(data.votes);
      router.refresh();
    } catch {
      setVoted(prevVoted);
      setVotes(prevVotes);
      setFeedback({ kind: "error", message: "Network interruption while recording vote." });
    } finally {
      setPendingKind(null);
    }
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pendingKind) return;

    setPendingKind("save");
    setFeedback(null);

    try {
      const res = await fetch(`/api/stories/${storyId}/save`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ returnTo, intent: saveIntent }),
      });

      if (res.status === 401) {
        setFeedback({ kind: "auth", message: "Sign in again to update your private reading list." });
        return;
      }

      const data = (await res.json().catch(() => null)) as { saved?: boolean; error?: string } | null;
      if (!res.ok || typeof data?.saved !== "boolean") {
        setFeedback({ kind: "error", message: data?.error ?? "Could not update your reading list. Please try again." });
        return;
      }

      setSaved(data.saved);
      setFeedback({ kind: "success", message: data.saved ? "Added to your reading list." : "Removed from your reading list." });
      if (!data.saved && onSavedPage) {
        document.getElementById("saved-heading")?.focus();
      }
      router.refresh();
    } catch {
      setFeedback({ kind: "error", message: "Network interruption while updating your reading list. Please try again." });
    } finally {
      setPendingKind(null);
    }
  }

  if (!signedIn) {
    return (
      <div className="story-actions">
        <div className="story-actions-left">
          <Link href={`/signin?returnTo=${accountReturn}`} className="action-btn btn-small">Sign in to save to your list</Link>
          <span className="mono-num" aria-label={`${votes} community votes`}>{votes} {votes === 1 ? "vote" : "votes"}</span>
        </div>
        {showProvenanceLink && <Link href={storyPath} className="provenance-link">Full provenance →</Link>}
      </div>
    );
  }

  return (
    <>
      <div className="story-actions">
        <div className="story-actions-left">
          <form method="post" action={`/api/stories/${storyId}/vote`} onSubmit={handleVote}>
            <input type="hidden" name="returnTo" value={returnTo} />
            <input type="hidden" name="voted" value={String(!voted)} />
            <button
              type="submit"
              className="action-btn btn-small"
              aria-pressed={voted}
              disabled={pendingKind !== null}
            >
              <span aria-hidden="true">▲</span>
              <span>{voted ? "Voted" : "Vote"}</span>
              <span className="mono-num">({votes})</span>
            </button>
          </form>

          <form method="post" action={`/api/stories/${storyId}/save`} onSubmit={handleSave}>
            <input type="hidden" name="returnTo" value={returnTo} />
            <input type="hidden" name="intent" value={saveIntent} />
            <button
              type="submit"
              className="action-btn btn-small"
              disabled={pendingKind !== null || (onSavedPage && !saved)}
            >
              {pendingKind === "save" ? (saved ? "Removing…" : "Saving…") : saved || onSavedPage ? "Remove from Saved" : "Save"}
            </button>
          </form>
          {saved && !onSavedPage && <Link href="/saved" prefetch={false} className="research-text-link">View Saved</Link>}
        </div>

        {showProvenanceLink && <Link href={`/stories/${storyId}?returnTo=${encodeURIComponent(returnTo)}`} className="provenance-link">
          Full provenance →
        </Link>}
      </div>

      {feedback && (
        <div
          className={`inline-feedback-banner${feedback.kind === "error" ? " error" : feedback.kind === "success" ? " ok" : ""}`}
          role="status"
          aria-live="polite"
        >
          <span>{feedback.message}</span>
          {feedback.kind === "auth" && (
            <div className="account-feedback-actions">
              <Link href={`/signup?returnTo=${encodeURIComponent(returnTo)}`} className="btn-primary btn-small">
                Create free account
              </Link>
              <Link href={`/signin?returnTo=${encodeURIComponent(returnTo)}`} className="btn-secondary btn-small">
                Sign in
              </Link>
            </div>
          )}
        </div>
      )}
    </>
  );
}
