# Test Log: Superintelligence Homepage (combined build)

SEIS 606 Project 2 · Team 7 · Matt Baxter and John Affolter · Fall 2026

**App:** https://si-home-combined.vercel.app (built from `builds/combined/`) ·
**Repository:** https://github.com/johnaffolter/superintelligence-home-page

## How to read this log

Each entry records what was tested, how, what happened, and what we did about it. Where it
applies, an entry cites the requirement (REQ-NNN) or acceptance test (AT-NN) it checks, from the
[shared spec](specs/001-superintelligence-homepage/spec.md) and the
[combined spec](specs/002-combined-superintelligence-homepage/spec.md).

**Status** (bold, in "What we did"): **Passed**, **Fixed**,
**Deferred** or **Won't fix**.

**Severity:** High breaks the core flow or a security boundary; Medium gives a wrong or poor
result with a workaround; Low is minor or cosmetic; "—" means it passed.

**Evidence:** automated tests in `builds/combined/tests/unit/`, `builds/matt/tests/` and
`builds/john/test/`, run by GitHub Actions under the workflow conditions described below; Matt's manual
testing of the live site, Dec 5–7; classmates' test reports in the Canvas release thread
(see [CLASSMATE_TESTING.md](CLASSMATE_TESTING.md)).

## 1. Automated tests and CI evidence

The repository has three GitHub Actions workflows. Build A is path-filtered, and Combined CI detects relevant changes before running its build-specific jobs; a workflow run does not necessarily mean every job ran.

| Workflow | What it runs | Tests |
|----------|--------------|-------|
| [Combined CI](.github/workflows/combined-ci.yml) | Type check, then the combined build's unit and acceptance tests against a throwaway Postgres database with synthetic data | 189 tests, including AT-01 to AT-15 end to end |
| [Build A CI](.github/workflows/build-a-ci.yml) | ESLint, type check, unit tests, then Playwright acceptance tests against Postgres | 24 unit, 42 acceptance |
| [CI](.github/workflows/ci.yml) (Build B) | Unit, contract and spec acceptance tests | 46 suites, all passing; spec acceptance covers 18 of 18 testable requirements |

**CI snapshot, checked December 14:** `main` was at commit `ce18f66`. Each workflow's latest run that
actually ran its tests passed, and none of the builds' code has changed since that run:
- **Combined CI:** [189 of 189 tests passed](https://github.com/johnaffolter/superintelligence-home-page/actions/runs/49191059138) at `85a93d6` (the last change to
  `builds/combined/`). Later commits change only documentation, so Combined CI
  [passed at `ce18f66`](https://github.com/johnaffolter/superintelligence-home-page/actions/runs/49204109070) without rerunning the tests.
- **Build A CI:** [24 unit and 42 acceptance tests passed](https://github.com/johnaffolter/superintelligence-home-page/actions/runs/49165415666) at `c6af1f8`;
  `builds/matt/` hasn't changed since.
- **Build B CI:** [46 of 46 suites passed](https://github.com/johnaffolter/superintelligence-home-page/actions/runs/49204108850) at `ce18f66`.

Check the [latest runs on `main`](https://github.com/johnaffolter/superintelligence-home-page/actions?query=branch%3Amain) again before submission.

Earlier, commit `529aef6` had [Build A CI](https://github.com/johnaffolter/superintelligence-home-page/actions/runs/47991482583) and
[Build B CI](https://github.com/johnaffolter/superintelligence-home-page/actions/runs/47991482616) pass, the latter on a re-run (see C3).
The classmate-testing fixes in [PR #32](https://github.com/johnaffolter/superintelligence-home-page/pull/32) were merged into `bakeoff/v0-john` and are present on `main`. Vercel's production deployment of `main` at `ce18f66` succeeded on Dec 14.

| # | What was tested | How | What happened | What we did | Severity |
|---|-----------------|-----|---------------|-------------|----------|
| C1 | CI catches a contract break (CI lab, Build A) | Renamed a contract field on purpose without updating the tests (commit `c065f9a`), in [pull request 5](https://github.com/Matt-Baxter/superintelligence-home-page/pull/5) in Matt's repo | CI failed on the renamed field, as intended | **Fixed:** changed the code back to match the contract with the tests unchanged (`afe30eb`); CI passed | — |
| C2 | The combined build's database tests in CI | Ran the combined tests without a database (Dec 8) | 37 passed, but the 6 end-to-end acceptance tests (AT-01 to AT-15) were cancelled because they need Postgres, and no workflow ran the combined tests at all | **Fixed:** added Combined CI with a Postgres service; all 43 pass | Medium |
| C3 | Build B CI after merging Matt's repo (Dec 8) | Push to `main` at `529aef6` | One suite failed with "Fixture server did not start within 10 s". Build B's code was unchanged from the last passing commit, and the suite passed locally | **Passed** on a re-run of the failed job; recorded as a timing flake, not a code failure | Low |

## 2. Functional testing

Does each feature in the spec work on the live site?

| # | What was tested | How | What happened | What we did | Severity |
|---|-----------------|-----|---------------|-------------|----------|
| F1 | Superintelligence feed from many sources, newest first (REQ-001, REQ-002; AT-01, AT-06) | Automated: 8 sample sources across 5+ kinds, one unreachable; live site browsing | Stories came back newest first; the unreachable source didn't break the feed | **Passed** | — |
| F2 | Only superintelligence stories are let in (REQ-003; AT-02) | Automated: an AI photo-editing app story must be excluded | Excluded | **Passed** | — |
| F3 | Duplicate coverage grouped into one story (REQ-004; AT-03) | Automated: the same arXiv paper from 3 sources | Shown as one story listing all 3 sources | **Passed** | — |
| F4 | Topic tags show the words that matched (REQ-005; AT-04) | Automated; live site | Each tag lists its matched words, e.g. "AGI timelines" | **Passed** | — |
| F5 | Topic filter (REQ-017; AT-13) | Automated: filter by Alignment; live site use by Matt and classmates | Only matching stories shown. Ryan Chen said the filter helped | **Passed** | — |
| F6 | Sign up, sign in, sign out (REQ-009 to REQ-012; AT-07 to AT-09) | Automated; Niamh O'Neill signed up on the live site during classmate testing | Accounts created with hashed passwords; duplicate usernames refused; the live sign-up worked | **Passed** | — |
| F7 | Sign-up asks for no personal data (REQ-012) | Checked the live sign-up form (Dec 8) | Only a username and password, no email address | **Fixed:** an earlier version asked for an email address; checked fixed on Dec 8 | Medium |
| F8 | Votes and saves, kept per user (REQ-013 to REQ-016; AT-10, AT-11) | Automated; live: Matt saved stories, then opened the Saved page | The tests show votes and saves stored per user; on the live site, the Saved page showed the stories Matt saved | **Passed** | — |
| F9 | "Not investment advice" notice on every page (REQ-022; AT-16) | Checked the live home, Brief, Pulse, Sources, Stories, Sign up and Sign in pages (Dec 8) | The notice is on every page checked | **Fixed:** added after the initial release; checked on Dec 8 | Medium |
| F10 | Significance scores agree between pages | Matt compared the Brief with each story's detail page | They didn't match: Chain of Thought Monitorability 59 vs 73, Governance of Superintelligence 54 vs 61, Measuring AI Ability to Complete Long Tasks 53 vs 67 | **Deferred:** cause found, not fixed. The Brief shows the current score without the extra points for being indexed by several feeds; the Method page shows the reason text recorded when the story was first scored, which still includes those points (e.g. 73 vs 59 for Chain of Thought Monitorability, checked Dec 14). Fixing it means re-scoring every stored story, too large a change before submission | Medium |
| F11 | Story counts agree between pages | Matt compared the Method and Research pages | Method says 300 evaluated (39 in scope, 261 filtered out); Research says 350+ matching | **Fixed** (by later changes; checked Dec 14): each page now says what it counts. Research shows 482 indexed stories; Method says it shows "502 matching records" and that this "can include excluded records" | Low |
| F12 | Brief "Topic activity" | Matt read the Brief | "Capabilities and AGI Progress" shows +87 vs a prior week of 5, far out of line with every other topic | **Fixed** (checked Dec 14): the numbers are now in line (Capabilities +44 vs a prior 52), and the section says counts "reflect indexed entries and phrase matches, not research progress" | Low |
| F13 | Brief "Notable research" scores | Matt read the Brief | The most significant stories score only 47–59 out of 100; unclear why the top of the range is never used | **Deferred:** the section now says scores are "heuristic significance, not independently verified importance", but the scale itself is unchanged. Rescaling, or using an AI judge as the main scorer as in Build A, is a next step | Low |

## 3. Edge cases and negative testing

Unexpected clicks, broken states and other failures. Found by Matt on the live site, Dec 5–7.

| # | What was tested | How | What happened | What we did | Severity |
|---|-----------------|-----|---------------|-------------|----------|
| E1 | Method → Scoring tests tabs | Selected Track B, then Track A again; separately, selected Round 3 on Track A | The page disappeared both times | **Fixed** (checked Dec 14): every track and round link now loads the page with its results | Medium |
| E2 | Worked examples → Perturbation buttons | Clicked the same buttons several times on different examples | Sometimes the text was replaced, sometimes blocks of text were stacked again and again; no consistent pattern | **Fixed** (checked Dec 14): the perturbation buttons were removed from Worked examples | Low |
| E3 | Worked examples → "Edit title and abstract live" | Edited a paper's title and abstract | The paper data could be edited from the page | **Fixed** (checked Dec 14): the button was removed. The "Check a passage" tool still lets a reader paste text to analyze, but it doesn't change any stored story | Low |
| E4 | Subscribe and Share & export buttons (Research page) | Viewed the page | Both buttons are cut off by the box they sit in; the Research views buttons are crammed together | **Fixed** (checked Dec 14): Subscribe and Share & export display in full, and the crammed Research views buttons were replaced by a "View presets" menu | Low |
| E5 | Pulse → "Create a free index account" | Clicked the button | It went to the Research page, not sign-up | **Fixed:** the button now links to `/signup` (checked on the live site, Dec 8) | Low |
| E6 | Scoring tests without pressing "View hardness rounds and decoder replay" | Opened the tab | Nothing shown until that button is pressed | **Fixed** (checked Dec 14): the Scoring tests tab now shows the benchmark results without pressing the button; only the detailed rounds stay behind it | Low |
| E7 | Signed-out visitor opens Saved | Opened `/saved` while signed out (Dec 8) | Redirected to sign in; no error | **Passed** | — |

## 4. Usability testing

People used the site without help. Full responses to classmates are in
[CLASSMATE_TESTING.md](CLASSMATE_TESTING.md).

| # | What was tested | How | What happened | What we did | Severity |
|---|-----------------|-----|---------------|-------------|----------|
| U1 | First-time use by classmates (Canvas, Dec 4–5) | Francis Tran, Scott Zastrow, Ryan Chen and Niamh O'Neill used the live site on their own | All four understood the site's purpose. Niamh signed up, browsed, searched, filtered, saved, exported and voted with no issues | **Passed** | — |
| U2 | Phone layout | Francis Tran used the site on a phone | Cluttered and hard to navigate | **Deferred:** card spacing was tightened in [PR #32](https://github.com/johnaffolter/superintelligence-home-page/pull/32); the broader beginner layout remains deferred. Live revision not checked here | Low |
| U3 | Category labels | Scott Zastrow and Ryan Chen | They requested clearer category explanations | **Fixed in code:** explanations added in [PR #32](https://github.com/johnaffolter/superintelligence-home-page/pull/32), present on `main`; live revision not checked here | Low |
| U4 | Too many links and buttons (Matt, Dec 5–7) | Matt used every tab as a first-time reader would | Many buttons only scroll half a page or repeat a tab: Browse research, Find a starting point, Weekly Digest, the Pulse scroll links, Copy link / JSON Twin, a second "Check the scoring", and "Inspect a paper", which repeats Worked examples. Overwhelming for a first-time user | **Deferred:** some were removed ("Inspect a paper" is gone, and the Research page is simpler), but removing the rest means redesigning the navigation, which is more than a bug fix after the Dec 4 release. Listed as a next step | Medium |
| U5 | Pages written for developers, not readers (Matt) | Matt read Publish and share, the feed and data links (Atom, OPML, JSON), Compare builds, the scoring tests and the Pulse thesis and membership sections | Hard to follow without a coding background; Compare builds and Worked examples show early build results from builds that were stopped early | **Deferred:** these pages are still linked from the More menu. Removing or rewriting them is a redesign, not a bug fix; listed as a next step | Medium |
| U6 | Plain-language labels (Matt) | Matt read the filters and the provenance details | Unclear names: the filter options, "tier0-ontology", "Det", and the difference between "Tier-0 rating" and "best composite" | **Deferred:** "tier0-ontology", "Det" and "Tier-0 rating" no longer appear on the scoring pages (checked Dec 14), but the filter names and "Best composite" still need plain-language explanations; listed as a next step | Low |
| U7 | Sources page (Matt) | Matt read the Sources page | Clear and well organized | **Passed.** Suggestion: show the search keywords for the targeted press searches | — |

## 5. Security probing

Run only against our own site, Dec 8.

| # | What was tested | How | What happened | What we did | Severity |
|---|-----------------|-----|---------------|-------------|----------|
| S1 | Changing another user's vote or save (REQ-016; AT-12) | Automated: user B tries to change user A's vote and save | Refused with 403 | **Passed** | — |
| S2 | Voting or saving while signed out | Sent a vote and a save request for a story straight to the live API with no session | Both refused with 401 | **Passed** | — |
| S3 | Starting a feed fetch without the secret | Called the live fetch job with no secret, then with a wrong one | Refused with 401 both times | **Passed** | — |
| S4 | Exposed keys in the page | Searched the live home, Brief, Pulse, Sources, Stories, Sign up and Sign in pages for key prefixes, database addresses and secret names | None found | **Passed** | — |
| S5 | Scripts hidden in story summaries (REQ-021; AT-15) | Automated: a feed item containing `<script>` and `<img>` tags | Shown as plain text; nothing runs | **Passed** | — |
| S6 | Twitter/X links (REQ-006; AT-05) | Automated: Twitter, X, t.co and Nitter links | All refused | **Passed** | — |
| S7 | Prompt injection in scored text | Automated: hidden look-alike characters and name-dropping meant to raise a score | Did not raise the score | **Passed** | — |
| S8 | Browser security headers | Checked the live site's response headers | HTTPS enforced (HSTS), no MIME sniffing, no framing by other sites; the content security policy is in report-only mode, so it only reports problems and doesn't block anything | **Deferred:** enforcing the policy needs testing on every page first | Low |

---

Drafted with Claude Code from the project's records (repository files, CI runs, Matt's testing
notes and classmates' reports) and checks of the live site on Dec 8; to be reviewed and edited
by Matt and John.
