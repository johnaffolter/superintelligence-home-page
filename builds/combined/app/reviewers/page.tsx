import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { Avatar } from "@/components/affect/avatar";
import { OperatorBackgroundJobs } from "@/components/operator-background-jobs";
import { CopyLinkButton } from "@/components/copy-link-button";
import { ClassWalkthrough } from "@/components/class-walkthrough";
import { DemoLibrary } from "@/components/demo-library";
import { ReviewerPractice } from "@/components/reviewer-practice";
import { RouteHero } from "@/components/route-hero";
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
      <RouteHero route="reviewers" primary={false} />
      <nav id="review-tracks" tabIndex={-1} className="guide-nav research-anchor" aria-label="Review tracks">
        {ReviewTrackSchema.options.map((id) => (
          <Link key={id} href={reviewerHref(id)} aria-current={track === id ? "page" : undefined}>
            <Avatar kind="agent" seed={`review-lens-${id}`} size={24} color="var(--brass)" className="guide-lens-mark" />
            <span>{REVIEW_TRACKS[id].title}</span>
          </Link>
        ))}
      </nav>
      <section className="guide-track slot-mb-lg" aria-labelledby="track-heading">
        <header className="guide-section-intro">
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
          <p>Try the administrator’s review workflow below without a pass. The example shows vote counts, a disputed topic match, and the controls to reopen or resolve a case. It changes only this fictional record. A reviewer pass also shows background job information; it never grants production administration.</p>
          <ReviewerPractice moderation />
          {pass ? (
            <>
              <p>Sandbox access active until <time dateTime={new Date(pass.expires * 1000).toISOString()}>{new Date(pass.expires * 1000).toISOString().replace("T", " ").slice(0, 16)} UTC</time>.</p>
              <form action={endReviewerSession}><button type="submit" className="btn-secondary btn-small">End reviewer session</button></form>
              <Suspense fallback={<p role="status">Loading background jobs…</p>}>
                <OperatorBackgroundJobs />
              </Suspense>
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
      <section className="panel-card slot-mb-lg" aria-labelledby="feedback-heading">
        <h2 id="feedback-heading" className="slot-subcard-title">Report what you found</h2>
        <p>For usability feedback, include the track, task, device, and what happened. A checklist result is not independent user research or approval. Share the track link, never a password or pass.</p>
        <ul className="stack-list">
          <li><a href="/analysis?tab=live-inspector#evidence-decision">Review a passage and prepare a feedback draft</a>. You can export it yourself; nothing goes to the live queue.</li>
          <li><a href="/">Open a story to flag its index decision</a>. Sign in on that story to send a flag to the queue.</li>
        </ul>
        <nav className="guide-resource-links" aria-label="Reviewer resources">
          <a href={track === "reader" ? "#class-walkthrough" : "/reviewers#class-walkthrough"}>Class walkthrough</a>
          <a href="#demos">Short demos</a>
        </nav>
      </section>
      {track === "reader" && <ClassWalkthrough />}
      <DemoLibrary />
    </>
  );
}
