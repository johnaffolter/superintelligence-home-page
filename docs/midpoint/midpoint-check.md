# Project 2 Midpoint Check — Superintelligence Homepage

**SEIS 606 · John Affolter and Matthew Baxter · December 2, 2026**

## Project goal

Build a research homepage that tracks progress toward AGI and superintelligence without becoming a general AI news feed. We compare two independent builds against shared requirements, then use the bake-off results to decide what to submit.

## Midpoint status

Build A (Matt) showed stronger topic relevance in the preliminary review, but lacked some required features. Build B (John) had more complete browsing and scoring explanations, but its default feed included too much general AI research. The **Combined build is a candidate, not a final selection**: it brings topic filtering and explainable story scores together, but still needs a fresh relevance sample and verification on the exact revision we will present.

| Build | Preliminary score out of 65 assessable points |
|---|---:|
| A — Matt | ~53 |
| B — John’s live build | ~46–49 |
| Combined | ~54 |

These are estimates from the shared scorecard, not our final results. The other 35 points depend on partner and class exercises: maintainability (15), human effort (10), and usability (10). The contract uses relevance as the tiebreaker when final totals are within five points.

## What we verified

The [revised Combined candidate](https://github.com/johnaffolter/superintelligence-home-page/pull/12) removes email from new registration (REQ-012) and adds a sitewide “This is not investment advice” notice (AT-16). Typechecking and the suite against an isolated Neon schema passed, including signup without email or email-domain writes. In the working preview, keyboard focus reached the signup controls, the notice appeared on the feed and signup page, and the operator walkthrough was gated. The new read-only background-job panel was not verified with an active reviewer pass. Reviewer passes are for the sandbox, not production administration.

## What remains before the final submission

1. Confirm the shared deployment branch and verify which commit the [live Combined site](https://si-home-combined.vercel.app/) serves. The midpoint fixes are in the PR; they are not claimed as deployed.
2. Rerun acceptance checks on that deployed commit and have both partners independently judge the same 20 live stories for relevance.
3. Complete the partner maintainability and effort exercises and the class usability checks. Record final scores and the rationale for the chosen build in the contract changelog after both partners sign off.

**Midpoint takeaway:** The Combined build is worth advancing to the next comparison, but neither its small numerical lead nor preview verification settles the final decision.
