import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { OperatorBackgroundJobs } from "@/components/operator-background-jobs";
import { CopyLinkButton } from "@/components/copy-link-button";
import { ClassWalkthrough } from "@/components/class-walkthrough";
import { DemoLibrary } from "@/components/demo-library";
import { ReviewerPractice } from "@/components/reviewer-practice";
import { readReviewPass, REVIEW_COOKIE, reviewPassesEnabled } from "@/lib/reviewer-pass.mjs";
import { REVIEW_TRACKS, reviewTrack, reviewerHref, ReviewTrackSchema } from "@/lib/reviewer-tracks";
import { activateReviewerPass, endReviewerSession } from "./actions";

export const metadata: Metadata = { title: "Review guide", description: "Guided usability, evidence and moderation checks for the Superintelligence Research Index." };

export default async function ReviewersPage({ searchParams }: { searchParams: Promise<{ track?: string; error?: string }> }) {
  const params = await searchParams;
  const track = reviewTrack(params.track);
  const selected = REVIEW_TRACKS[track];
  const pass = track === "operator" ? readReviewPass((await cookies()).get(REVIEW_COOKIE)?.value) : null;

  return (
    <>
      <div className="feed-banner">
        <div>
          <p className="eyebrow-label">Field guide · four review tracks</p>
          <h1 className="feed-heading">Review the Research Index</h1>
          <p className="feed-subtitle">Pick a track, try two tasks, and note what you expected versus what happened. No account is needed for public tasks.</p>
        </div>
      </div>
      <div className="nav-actions slot-mb-lg">
        <Link href="#demos" className="btn-secondary btn-small">Watch short demos</Link>
        <Link href={track === "reader" ? "#class-walkthrough" : "/reviewers#class-walkthrough"} className="btn-secondary btn-small">Class walkthrough</Link>
      </div>
      <nav id="review-tracks" tabIndex={-1} className="status-tabs" aria-label="Review tracks">
        {ReviewTrackSchema.options.map((id) => <Link key={id} href={reviewerHref(id)} aria-current={track === id ? "page" : undefined}>{REVIEW_TRACKS[id].title}</Link>)}
      </nav>
      <section className="panel-card slot-mb-lg" aria-labelledby="track-heading">
        <h2 id="track-heading" className="slot-subcard-title">{selected.title}</h2>
        <p>{selected.goal}</p>
        <ol className="queue-list">
          {selected.tasks.map((task) => (
            <li key={task.title} className="queue-item">
              <h3 className="queue-title">{task.title}</h3>
              <p>{task.action}</p>
              <p><strong>What to look for:</strong> {task.expected}</p>
              <Link className="btn-secondary btn-small" href={task.href}>{task.label}</Link>
            </li>
          ))}
        </ol>
        <div className="nav-actions">
          <CopyLinkButton relativeHref={reviewerHref(track)} label="Copy track link" />
          {track !== "reader" && <Link href="/reviewers" className="btn-ghost btn-small">Reset track</Link>}
          <Link href={`/api/reviewer-tracks?track=${track}`} className="btn-ghost btn-small">Track JSON</Link>
        </div>
      </section>
      {track === "curator" && <ReviewerPractice />}
      {track === "operator" ? (
        <section id="reviewer-access" className="panel-card slot-mb-lg" aria-labelledby="access-heading">
          <h2 id="access-heading" className="slot-subcard-title">Temporary reviewer access</h2>
          <p>This pass unlocks simulated moderation actions only. It does not sign you into a reader account or grant production administration.</p>
          {pass ? (
            <>
              <p>Sandbox access active until <time dateTime={new Date(pass.expires * 1000).toISOString()}>{new Date(pass.expires * 1000).toISOString().replace("T", " ").slice(0, 16)} UTC</time>.</p>
              <form action={endReviewerSession}><button type="submit" className="btn-secondary btn-small">End reviewer session</button></form>
              <Suspense fallback={<p role="status">Loading background jobs…</p>}>
                <OperatorBackgroundJobs />
              </Suspense>
              <ReviewerPractice moderation />
            </>
          ) : reviewPassesEnabled() ? (
            <form action={activateReviewerPass} className="auth-form">
              {params.error === "pass" && <p role="alert" id="pass-error" className="form-error">That pass is invalid or expired. Ask your project contact for a new pass.</p>}
              <label htmlFor="review-code">Reviewer pass</label>
              <input id="review-code" name="code" type="password" required maxLength={64} autoComplete="off" aria-describedby={params.error === "pass" ? "pass-error" : undefined} />
              <button type="submit" className="btn-primary btn-small">Open moderation sandbox</button>
            </form>
          ) : <p className="form-note">No active passes are configured on this deployment. You can still use the public audit ledger or the <Link href="/reviewers?track=curator#practice">free practice queue</Link>.</p>}
        </section>
      ) : null}
      {track === "reader" && <ClassWalkthrough />}
      <DemoLibrary />
      <section className="panel-card slot-mb-lg" aria-labelledby="feedback-heading">
        <h2 id="feedback-heading" className="slot-subcard-title">Report what you found</h2>
        <p>In your class feedback, include the track, task, device, what you expected, and what happened. Share the track link, not your password or pass.</p>
      </section>
    </>
  );
}
