export function StoryReviewHandoff({ storyId, returnTo, signedIn }: { storyId: string; returnTo: string; signedIn: boolean }) {
  const signinHref = `/signin?${new URLSearchParams({ returnTo: `${returnTo}#story-feedback` })}`;

  return <section className="reading-section" aria-labelledby="story-feedback">
    <h2 id="story-feedback" tabIndex={-1} className="slot-subcard-title research-anchor">Flag the index decision</h2>
    <p>Flag this story if its topic, rating, or source looks wrong. A flag sends the story to the live review queue; it does not immediately change its rating or prove a claim false.</p>
    {signedIn ? <details className="flag-details">
      <summary>Write a flag for this story</summary>
      <form method="post" action={`/api/stories/${storyId}/flag`} className="flag-form">
        <input type="hidden" name="returnTo" value="/queue" />
        <label htmlFor="flag-reason" className="label">What looks wrong?</label>
        <input id="flag-reason" name="reason" type="text" required minLength={4} maxLength={200} placeholder="e.g. The topic match is unrelated to AI safety." aria-describedby="flag-guidance" />
        <p id="flag-guidance" className="field-hint">Be specific. Do not include passwords, private notes, or personal details.</p>
        <button type="submit" className="btn-secondary btn-small">Send to review queue</button>
      </form>
    </details> : <a className="btn-secondary btn-small" href={signinHref}>Sign in to flag this story</a>}
    <nav aria-label="Review options" className="story-reading-links">
      <a href="/queue">Open live review queue</a>
      <a href="/reviewers?track=curator#practice">Try a fictional review</a>
    </nav>
  </section>;
}
