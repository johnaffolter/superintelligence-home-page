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
      <header className="guide-intro">
        <div>
          <p className="guide-kicker">Field guide / Four review tracks</p>
          <h1 className="guide-title">Review the Research Index</h1>
          <p className="guide-lede">Choose a track, try its two tasks, and compare what you expected with what happened.</p>
        </div>
        <aside className="guide-aside" aria-label="Reviewer resources">
          <p className="guide-kicker">Before you start</p>
          <p>No account is needed for public tasks. Moderation practice is separate from the live queue.</p>
          <div className="guide-aside-links">
            <a href="#demos">Watch short demos</a>
            <a href={track === "reader" ? "#class-walkthrough" : "/reviewers#class-walkthrough"}>Class walkthrough</a>
          </div>
        </aside>
      </header>
      <nav id="review-tracks" tabIndex={-1} className="guide-nav research-anchor" aria-label="Review tracks">
        {ReviewTrackSchema.options.map((id) => (
          <Link key={id} href={reviewerHref(id)} aria-current={track === id ? "page" : undefined}>
            <strong>{REVIEW_TRACKS[id].title}</strong>
          </Link>
        ))}
      </nav>
      <section className="guide-track slot-mb-lg" aria-labelledby="track-heading">
        <header className="guide-section-intro">
          <p className="guide-kicker">Selected track</p>
          <h2 id="track-heading" className="section-heading">{selected.title}</h2>
          <p className="section-lede">{selected.goal}</p>
        </header>
        <ol className="guide-tasks">
          {selected.tasks.map((task, index) => (
            <li key={task.title} className="guide-task">
              <p className="guide-kicker">Task {index + 1}</p>
              <h3>{task.title}</h3>
              <p>{task.action}</p>
              <dl><dt>What to look for</dt><dd>{task.expected}</dd></dl>
              <a className={`btn-${index === 0 ? "primary" : "secondary"} btn-small`} href={task.href}>{task.label}</a>
            </li>
          ))}
        </ol>
        <div className="guide-utilities" role="group" aria-label="Review track sharing and reset">
          <CopyLinkButton relativeHref={reviewerHref(track)} label="Copy track link" />
          <a href={`/api/reviewer-tracks?track=${track}`} className="btn-secondary btn-small">Track JSON</a>
          {track !== "reader" && <Link href="/reviewers" className="btn-ghost btn-small">Reset track</Link>}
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
