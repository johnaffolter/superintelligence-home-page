# Response to Classmate Testing

SEIS 606 Project 2 · Team 7 · Matt Baxter and John Affolter

Classmates tested the live combined site (https://si-home-combined.vercel.app) and posted their
reports in the Canvas release thread. This draft covers the four reports from Dec 4–5 preserved in
our project records; it is not a new classmate retest. Test details are in [TEST_LOG.md](TEST_LOG.md).
The linked changes are in the repository; the live deployment of these changes has not been verified
for this response.

**Decision:** Fixed in code, Partially addressed / deferred, Deferred, or No change needed.

| Finding | From | Decision | Reason | Where it Changed |
|---------|------|----------|--------|------------------|
| A personal post was labeled "Research synthesis / analysis," but the reason was unclear. | Scott Zastrow | Fixed in code | Readers need to know that a research-analysis label can include commentary rather than a new finding. | Story assessment and label descriptions; [PR #32](https://github.com/johnaffolter/superintelligence-home-page/pull/32). |
| Add a short explanation next to the category label, including why the post received it. | Ryan Chen | Fixed in code | The assessment gives a classification reason and the brief and story page provide plain-language label descriptions. | Story assessment and brief; [PR #32](https://github.com/johnaffolter/superintelligence-home-page/pull/32). |
| The featured Essex Woods story seemed unusual; suggest labeling it "Latest indexed story." | Scott Zastrow | Fixed in code | The label clarifies that the selection is based on recency, not quality or a new research finding. | Home page: [recency explanation](https://github.com/johnaffolter/superintelligence-home-page/commit/e1f2125) and ["Latest indexed story" wording](https://github.com/johnaffolter/superintelligence-home-page/commit/78549b4). |
| The mobile page felt cluttered and confusing; suggest a friendlier beginner layout. | Francis Tran | Partially addressed / deferred | Phone story cards were tightened, but a broader beginner-focused redesign was deferred after the release. | Mobile story cards; [PR #32](https://github.com/johnaffolter/superintelligence-home-page/pull/32). The broader redesign remains open. |
| Allow saved stories to be organized into separate lists or folders. | Niamh O'Neill | Deferred | This is a new feature, deferred under the release's bug-fix-only policy. | No change yet. |
| The topic filter helped narrow the feed. | Ryan Chen | No change needed | Positive feedback on an existing feature. | No change. |
| Sign-up, browsing, search, filters, saving, export and voting worked; no issues found. | Niamh O'Neill | No change needed | Niamh reported these flows worked, including a saved story persisting after sign-out and a vote persisting after reload. | No change. |
| The site's purpose was clear. | Francis Tran, Scott Zastrow | No change needed | Both described understanding the site's purpose. | No change. |

## Before submitting

- Check the current Canvas release thread for later reports and add any missing responses.
- Confirm which revision the live Combined site serves and, if possible, ask classmates to retest the changes; do not represent either as verified without evidence.
- Have both partners review the response and the remaining items in [SUBMISSION.md](SUBMISSION.md).
