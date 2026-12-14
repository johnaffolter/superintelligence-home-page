# Response to Classmate Testing

SEIS 606 Project 2 · Team 7 · Matt Baxter and John Affolter

Classmates tested the live combined site (https://si-home-combined.vercel.app) and posted their
reports in the Canvas release thread. This table covers five classmate reports from Dec 4–11.
The linked changes are in the repository; this response does not verify their live deployment
or a classmate retest. Test details are in [TEST_LOG.md](TEST_LOG.md).

**Decisions:** Fixed, Already addressed, Partially addressed, Deferred, or No change needed.

| Finding | From | Decision | Reason | Where it changed |
|---------|------|----------|--------|------------------|
| Unclear why a personal post was labeled "Research synthesis / analysis" | Scott Zastrow | Fixed | Two testers asked the same question; readers need to know what each label means. The story page now says the label can cover a personal post, not new findings | [PR #32](https://github.com/johnaffolter/superintelligence-home-page/pull/32) |
| Add a short explanation next to each category label | Ryan Chen | Fixed | Same fix as above: one shared plain-language description per label, shown on the brief and the story page | [PR #32](https://github.com/johnaffolter/superintelligence-home-page/pull/32) |
| The featured story (Essex Woods) felt like an odd pick; suggests labeling it "Latest indexed story" | Scott Zastrow | Already addressed before release | The lead story is chosen by recency, not quality, so the label now says exactly that | Home page lead story label, commit [`25d28bc`](https://github.com/johnaffolter/superintelligence-home-page/commit/25d28bc) |
| The mobile layout is cluttered and hard to navigate (low severity); suggests a simpler design for beginners | Francis Tran | Partially addressed; broader redesign deferred | Matched our own testing. We fixed the worst part: on phones each story card's links and score row are tighter, and tap targets are at least 44px. A simpler beginner layout means redesigning the page, which is a new feature and out of scope after the Dec 4 release | [PR #32](https://github.com/johnaffolter/superintelligence-home-page/pull/32) (first step) |
| Save stories into separate lists or folders | Niamh O'Neill | Deferred | A new feature; after the Dec 4 release, code changes are bug fixes only | — |
| The topic filter helped | Ryan Chen | No change needed | A strength to keep | — |
| Sign-up, browse, search, filters, save, export and vote all worked; no issues found | Niamh O'Neill | No change needed | Confirms the main flow works end to end | — |
| Purpose of the site was clear | Francis Tran, Scott Zastrow | No change needed | Positive feedback on the site's purpose | — |
| Add an AI-assisted or administrator-led way to fact-check a story | Dec 11 classmate report | Deferred | This is a new review workflow. Automated scores and topic tags are not fact-checks. Any future implementation should cite the evidence for individual claims and identify who reviewed them. | No change in this release |
| The UI looked professional and account creation was a welcome option | Dec 11 classmate report | No change needed | Keep the current visual direction and optional sign-up. The report does not say the tester completed sign-up. | — |

## Before submitting

- Check Canvas for later reports and add any missing responses.
- Confirm the live Combined revision and ask for a classmate retest if possible.
- Review the remaining items in [SUBMISSION.md](SUBMISSION.md).

The featured-story label was already on `main` before the release.
