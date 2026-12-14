# Changelog

Project-wide log of changes to the Superintelligence Homepage repo: the working agreement, spec,
constitution, contract, agent log and builds. Newest first. Each entry lists the commit(s) that
made the change. The contract also keeps its own version history in
[`CONTRACT.md`](CONTRACT.md#8-changelog).

**Adding an entry:** commit your change first, then add a row here with that commit's short hash
(`git log --oneline -1`).

| Date | Person | Change | Commit(s) |
|------|--------|--------|-----------|
| 2026-12-13 | Matt (with Claude Code) | Corrected today's dates in the test log, submission page and changelog from Dec 14 (the server's UTC date) to Dec 13. | `06bba71` |
| 2026-12-13 | Matt (with Claude Code) | Test log and submission page: CI evidence refreshed to Dec 13 with current test counts (Combined 189, Build A 24 unit and 42 acceptance, Build B 46 suites), links to the latest passing runs, and the successful production deployment of `main`. | `8b43b06` |
| 2026-12-13 | Matt (with Claude Code) | Added a PDF of the final slides (`docs/presentation/Team7-Presentation.pdf`) because GitHub can't preview .pptx; SUBMISSION.md and the README link the PDF, with the .pptx as a download. | `78aa8b7` |
| 2026-12-13 | Matt (with Claude Code) | Submission: the presentation slides link now points to Matt's final deck (`docs/presentation/Team7-Presentation.pptx`, replacing the earlier version); removed the live presentation page link; fixed two links to a misspelled repo name. | `6126b93` |
| 2026-12-13 | Matt (with Claude Code) | Test log: rechecked every Open item on the live site; 7 marked Fixed (by later changes) and 5 Deferred with reasons, so none remain Open. Corrected the commit cited for the "Latest indexed story" label in the classmate testing response. | `d20911c` |
| 2026-12-13 | John / v0 | Response to classmate testing: every evidence label now has a plain-language description on the brief and story page, with a test that fails if a label ships without one; phone story cards keep the score row on one line. Slides added to `docs/presentation/`; `SUBMISSION.md` maps each submission requirement to its evidence. | [PR #32](https://github.com/johnaffolter/superintelligence-home-page/pull/32) |
| 2026-12-09 | John / v0 | Combined: assessment evidence lineage, clearer story review and score explanations; release branch merged with the main submission records. | `5c0a923`, `f9a52b6`, `76e9db0` |
| 2026-12-08 | John / v0 | Linked the shared risk register and added Combined-specific governance checks for editorial classification, account boundaries, and release evidence. | `7f48325` |
| 2026-12-08 | John / v0 | Combined branch: enforced shared signup, vote and save limits; bounded feed reads for guests and signed-in readers; paginated Saved without truncating exports. | `910815a` |
| 2026-12-08 | John / v0 | Combined branch: clarified the research-note label after readers questioned why discussions were categorized as research. The assessment shows the index’s explanation and states that the label does not establish a research finding. | `2156162` |
| 2026-12-08 | John / v0 | Combined branch: simplified mobile navigation by collapsing reader guides and taking readers to named results. The homepage explains that the featured item is the newest, not necessarily the highest-scoring. | `e1f2125` |
| 2026-12-08 | Matt and John (with Claude Code) | Added CI for the combined build (type check and 43 tests, including AT-01 to AT-15 against a test Postgres database), a test log (`TEST_LOG.md`) with CI evidence and Matt's Dec 5–7 testing, and a response to classmate testing (`CLASSMATE_TESTING.md`). README now links both and says production deploys from `main`. | `25d28bc` |
| 2026-12-08 | Matt and John (with Claude Code) | Contract v2.1 and working agreement: either partner may push straight to main until the final submission (John agreed); contract approval can be in person or by text; the working agreement now names John's fork as where the final work lives. | `18f30aa` |
| 2026-12-08 | Matt and John (with Claude Code) | Merged Matt's repo (Matt-Baxter/superintelligence-home-page) into this fork so the final repo has the full history: the nine Build A rows below dated Nov 14–28, Matt's agent log entries, the updated 001 spec files and the Build A CI workflow. Their commit hashes are now in this repo's history. | `6a66067` |
| 2026-12-08 | Matt and John (with Claude Code) | Contract v2.0: recorded the combined build (`builds/combined/`) as the final version, replacing "pick one base and move over up to two features". Reason: each build had a strength the other lacked (Build A's key phrases, Build B's topic filters and explainable scores). The decision was made Nov 23; this records it. | `e2d7c99` |
| 2026-12-04 | John / v0 | Combined branch: removed email from signup and hardened how the app handles concurrent account creation and story interactions. | `38a75f4` |
| 2026-12-04 | John / v0 | Combined branch, team QA: fixed removal from Saved so the reading list updates without a manual reload. Repeating a removal no longer saves the story again. | `287f7c7` |
| 2026-12-03 | John / v0 | Combined branch: research navigation links now land on their intended sections and move keyboard focus to the destination. | `afd9b4b` |
| 2026-12-03 | John / v0 | Class release candidate: pagination returns to results; one-week passes unlock fictional moderation only. | `943e2f1` |
| 2026-12-03 | Combined integration | Preserved GitHub main’s unrelated files while integrating John’s Combined tree and the desktop header fix from Matt’s shared branch. | `0bb1b89`, `3832318` → `93ef1a1`, `49274e2` |
| 2026-12-03 | John / v0 | Combined research journey: clarified story provenance, reviewer guides, weekly brief and missing-source-excerpt handling. | `5eca945`, `82d90a5`, `10ecbac`, `190682d` |
| 2026-11-28 | John / v0 | Added a link to the Combined build preview in the README so readers could find the site from the repository. | `0b2cb7a` |
| 2026-11-28 | Matt (with Claude Code) | CI lab steps 4–5 (pull request 5): a contract field was renamed on purpose without updating the tests, CI failed, then the code was fixed to match the contract with the tests unchanged, and CI passed. Net change: a "Checks" section in `builds/matt/README.md`. | `c065f9a`, `afe30eb`, `c619bbd`, merged in `e8309d6` |
| 2026-11-22 | Matt (with Claude Code) | Build A: more frontier labs (Anthropic News and Research, Meta AI, xAI, Microsoft AI; DeepMind history) and a "How stories are chosen" page (`/review`) showing every story's AI score, reason and whether it's on the feed. Fixed the history fill doing only one month on a real run. Matt's agent log entry on changing sources. | `36081a7` |
| 2026-11-22 | Matt (with Claude Code) | Build A history fill: stories back to January 2023 from Google News, OpenAI, arXiv, the Alignment Forum, LessWrong, five newsletters and MIRI, through the same AI judge and daily cap; resumable via `/api/cron/history` and a nightly job. Fixed a flaky account test. | `8ba6b97` |
| 2026-11-21 | Matt (with Claude Code) | Build A: AI significance scores now have one decimal place (e.g. 8.2) for finer ranking within a day. | `6104ad7` |
| 2026-11-21 | Matt (with Claude Code) | Build A daily cap: with the AI judge on, at most 5 stories per day (the top-scoring 8+ stories), so the bar is relative to each day's news. | `f90ab81` |
| 2026-11-21 | Matt (with Claude Code) | Build A: AI significance judge (Claude Haiku 5.5 scores stories 1–10; only 8+ shown, with a labelled one-line reason; off until an API key is added) and five Google News search feeds for more outlets. Build A only; shared spec unchanged. | `6a084f7` |
| 2026-11-21 | Matt (with Claude Code) | Build A dark theme (all colors meet WCAG AA contrast). Votes and saves (User Story 3) merged to `main` and deployed to the live site. | `efc818d`, `fb3aa74` |
| 2026-11-19 | Matt (with Claude Code) | CI for Build A (GitHub Actions): ESLint linter, type check, 17 unit tests (including a check that the code's key phrases match the spec) and the 33 acceptance tests, on every pull request and every push to `main`. | `32eec30` |
| 2026-11-18 | Matt (with Claude Code) | Added Build A's live site link (https://superintelligence-home-page.vercel.app) to the README and a new `builds/matt/README.md`. | `5498bd2` |
| 2026-11-14 | Matt (with Claude Code) | Build A User Story 3 (tasks T039–T045): voting and saving, the saved page, and server-side ownership checks. All 33 acceptance tests pass (AT-01 to AT-12, AT-15). | `fb3aa74` |
| 2026-11-14 | Matt (with Claude Code) | Build A User Story 2 (tasks T028–T035): sign up, sign in, sign out, stay signed in for 30 days. All 23 acceptance tests pass (AT-01 to AT-09, AT-15). | `11e1a08` |
| 2026-11-14 | Matt (with Claude Code) | Build A's arXiv source narrowed to paper titles with core superintelligence phrases, after a real fetch showed off-topic papers matching "alignment" or "scaling laws" in other senses. | `0f1ef7e` |
| 2026-11-14 | Matt (with Claude Code) | Build A User Story 1 (tasks T019–T027): the superintelligence feed. Fetching, filtering, grouping and the feed page; all 11 acceptance tests pass (AT-01 to AT-06, AT-15). | `4451d93` |
| 2026-11-14 | Matt (with Claude Code) | Added singular and plural forms of key phrases (spec v1.4), since whole-word matching meant "frontier model" missed "frontier models". Shared rule: John's build should use the same list. | `17c1ddb` |
| 2026-11-13 | Matt (with Claude Code) | Build A setup and foundation (tasks T001–T018): Next.js project in `builds/matt/`, database schema, topic matching, 11 checked sources across 6 kinds, sample feeds and test setup. | `06f89d9` |
| 2026-11-13 | Matt (with Claude Code) | Build A plan: tests use a throwaway local database with fake data; the live Neon database is added from Vercel's Storage tab at deploy time; database package changed to `postgres` so one codebase works with both. | `2a57749` |
| 2026-11-13 | Matt (with Claude Code) | Task list for Build A via `/speckit-tasks`: 60 tasks in 8 phases, tests first for each user story, ordered so the app is live by M2 (Nov 18); manual steps marked for Matt. | `07e7153` |
| 2026-11-13 | Matt (with Claude Code) | Clarifications from planning: key phrases match as whole words, so "AGI" doesn't match "magic" (spec v1.3, REQ-003); AT-15 now expects nothing to run and the summary to read as plain text (contract v1.4). Build A fetches feeds once a day, the Vercel free plan's limit. | `55ee438` |
| 2026-11-13 | Matt (with Claude Code) | Implementation plan for Build A (Matt's Next.js build) via `/speckit-plan`: plan, research, data model, interface contract and quickstart. | `a470b5d` |
| 2026-11-13 | Matt (with Claude Code) | Set milestone dates from our Dec 9 presentation date: M1 Nov 16, M2 Nov 18, M3 Nov 22, M4 Nov 25 (contract v1.3, spec v1.2). | `5a0a612` |
| 2026-11-13 | Matt (with Claude Code) | Revised spec (v1.1) and contract (v1.2) from peer review: key phrases define what counts as superintelligence; new REQ-021 to REQ-023 (plain-text feed content, not-investment-advice notice, keyboard access) with tests AT-15 to AT-17; new risks R12 to R14; R2 deferred; RLS recommended, not required; blind relevance judging and a maintainability rubric. | `3088688` |
| 2026-11-12 | Matt (with Claude Code) | Risks & Governance updates from class discussion: row-level security (RLS) added as a mitigation for R3; R5 rewritten around superintelligence being a subjective domain with ambiguous definitions; new risks R10 (fearmongering) and R11 (not investment advice). | `68402e5` |
| 2026-11-12 | Matt (with Claude Code) | Added a **Risks & Governance** section to the spec: 9 risks across Data, People, Decisions, Code, Agents, Security and Failure, each with likelihood, impact, mitigation, owner and status. Added this changelog. | `9b32204` |
| 2026-11-11 | Matt (with Claude Code) | Contract v1.1: removed the `shared/sample-data/` folder requirement and described the test data in plain terms. | `3b59b8b` |
| 2026-11-11 | Matt | Working agreement signed by John. | `be957e9` |
| 2026-11-10 | Matt (with Claude Code) | Added Matt's first two agent log entries (written by Matt). | `f4afee1` |
| 2026-11-10 | Matt (with Claude Code) | Contract rewritten as a full bake-off contract (v1.0), following the course's Example B. | `2b318ea` |
| 2026-11-10 | Matt (with Claude Code) | Working agreement filled in from Matt's notes and John's plan doc, then gaps filled: how the final version is picked, build folders, falling behind, review rules. Constitution v1.2.0. | `a0e375b`, `44e5ba9` |
| 2026-11-09 | Matt | Working agreement signed by Matt. | `9881282` |
| 2026-11-07 | Matt (with Claude Code) | Agent log added as a human-written `AGENT_LOG.md`; added automating AI research and recursive self-improvement to the constitution's scope. | `856486f`, `3d24937` |
| 2026-11-06 | Matt | Added automating AI research and recursive self-improvement to the spec's topic list. | `2fe7240` |
| 2026-11-06 | Matt (with Claude Code) | Set up Spec Kit; wrote the constitution and shared spec; refocused both on superintelligence specifically. | `94ebc85`, `43dfd45`, `d4c0386` |
| 2026-11-05 | Matt (with Claude Code) | Added working agreement and contract templates; chose the bake-off option. | `41271ae`, `ce62849` |
| 2026-11-04 | John | First build of the app: multi-source feed, ontology tags, curation, weekly brief, agent log page. | `5d469e6` |
