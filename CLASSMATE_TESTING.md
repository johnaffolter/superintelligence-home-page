# Response to Classmate Testing

SEIS 606 Project 2 · Team 7 · Matt Baxter and John Affolter

Classmates tested the live combined site (https://si-home-combined.vercel.app) and posted their
reports in the Canvas release thread. Each team gets six testers; this table covers the reports
received so far (Dec 4–5) and will be updated as the rest arrive. Test details are in
[TEST_LOG.md](TEST_LOG.md).

**Decision:** Fixed, Planned (we will fix it before Dec 13), Deferred (not before the final
submission), Won't fix or No change needed.

| Finding | From | Decision | Reason | Where it changed |
|---------|------|----------|--------|------------------|
| Unclear why a personal post was labeled "Research synthesis / analysis" | Scott Zastrow | Fixed | Two testers asked the same question; readers need to know what each label means. The story page now says the label can cover a personal post, not new findings | `builds/combined/lib/label-glossary.ts`, story page |
| Add a short explanation next to each category label | Ryan Chen | Fixed | Same fix as above: one shared plain-language description per label, shown on the brief and the story page | `builds/combined/lib/label-glossary.ts`, `components/reading-list-card.tsx` |
| The featured story (Essex Woods) felt like an odd pick; suggests labeling it "Latest indexed story" | Scott Zastrow | Fixed | The lead story is chosen by recency, not quality, so the label now says exactly that | Home page lead story label |
| The mobile layout is cluttered and hard to navigate (low severity); suggests a simpler design for beginners | Francis Tran | Planned | Matched our own testing: too many links and buttons, especially on a phone. First step done: on phones each story card's links and score row are tighter, and tap targets are at least 44px. The page still carries about 270 links | `builds/combined/app/globals.css` |
| Save stories into separate lists or folders | Niamh O'Neill | Deferred | A new feature; after the Dec 4 release, code changes are bug fixes only | — |
| The topic filter helped | Ryan Chen | No change needed | A strength to keep | — |
| Sign-up, browse, search, filters, save, export and vote all worked; no issues found | Niamh O'Neill | No change needed | Confirms the main flow works end to end | — |
| Purpose of the site was clear | Francis Tran, Scott Zastrow | No change needed | | — |

*"Where it changed" gets the commit or pull request once a fix is merged.*
