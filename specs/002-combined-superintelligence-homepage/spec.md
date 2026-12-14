# Feature Specification: Combined Superintelligence Homepage (`builds/combined/`)

**Feature Directory:** `specs/002-combined-superintelligence-homepage/`  
**Target Workspace:** `builds/combined/`  
**Created:** 2026-11-23  
**Last updated:** 2026-12-13 (checked against the code and the live site)  
**Governing Documents:** `.specify/memory/constitution.md` (v1.2.0), `specs/001-superintelligence-homepage/spec.md`, `CONTRACT.md` (v2.1; v2.0 chose this combined build as the final version).

---

## 1. Overview

`builds/combined/` is the unified Milestone M4 synthesis of **Build A (`builds/matt/`)** and **Build B (`builds/john/`)**. It implements the shared specification's requirements (`REQ-001` through `REQ-023`) and acceptance tests (`AT-01` through `AT-17`), except that keyboard-only use (`REQ-023`, `AT-17`) was not verified on this build (risk R6), while combining the strongest architectural, ontological, analytical, archival, security, and usability capabilities from both builds and closing every empirical gap found during the head-to-head bake-off evaluation.

---

## 2. Traceability to Shared Core Requirements (`REQ-001`..`REQ-023`)

Every shared requirement from `specs/001-superintelligence-homepage/spec.md` is mandatory; this is how the combined build meets each one:

- **REQ-001 (Multi-source scheduled fetch):** Automatically fetches from at least 8 public superintelligence sources across at least 5 source kinds (`papers`, `frontier-lab`, `safety-group`, `research-org`, `forum`, `newsletter`, plus `news` search feeds; 21 sources across 7 kinds were active on the live site on Dec 13, 2026).
- **REQ-002 (Feed presentation):** Displays superintelligence stories newest-first (default) or ranked by significance/votes/coverage, showing title, covering sources, superintelligence topics, matched words, and direct link to original.
- **REQ-003 (Superintelligence-only scope gate):** Admits only items genuinely relevant to superintelligence using canonical key-phrase matching + hierarchical ontology rollup + context-disambiguated scope gating (filtering out general AI product news, photo-editing apps, retail AI, and narrow applied-ML false positives).
- **REQ-004 (Cross-source deduplication & grouping):** Groups duplicate coverage of the same paper or announcement into a single story via priority identity keys (`arxiv:<id>` > `doi:<id>` > `url:<normalized>` > `title:<normalized>`), listing every covering source with outlet attribution and first-seen lag.
- **REQ-005 (Explainable topic tags):** Displays each matched superintelligence topic alongside the exact words/phrases that triggered it (plus `via <subtopic>` lineage when rolled up from a finer ontology node).
- **REQ-006 (Zero Twitter/X):** Never uses Twitter/X/Nitter as a source, never ingests items linking to or originating from Twitter/X, and rejects Twitter/X URLs across all endpoints.
- **REQ-007 (Link out, no full-text hosting):** Links story titles directly to original public URLs and truncates plain-text summaries to at most 300 characters.
- **REQ-008 (Fault-isolated source fetching):** Fetches sources with `Promise.allSettled` and per-source timeouts; an unreachable or malformed feed logs `last_error` without blocking the rest of the feed.
- **REQ-009..REQ-012 (Safe, minimal accounts):** Unique case-insensitive username (`3–30` chars `[A-Za-z0-9_-]`) + password (`>= 8` chars) hashed with salted `scrypt`, timing-safe anti-enumeration sign-in, 30-day `httpOnly` session cookies backed by `SHA-256` token hashes in Postgres, and zero personal data beyond username and password hash.
- **REQ-013..REQ-016 (Per-user votes & saves with server-enforced ownership):** At most one vote and one save per user per story, toggleable via progressive-enhancement form POST or JSON fetch, surviving sign-out and redeploys, strictly derived from session identity, and explicitly refusing (`403 Forbidden`) any request attempting to mutate another user's vote or save (`AT-12`).
- **REQ-017 & REQ-018 (Topic filtering & responsive mobile layout):** First-class topic filtering across all 9 canonical superintelligence topics on desktop and phone (`390px` viewport) with `0px` horizontal scrolling.
- **REQ-019 & REQ-020 (Public deployment & human-written `AGENT_LOG.md`):** Deployable on Vercel + Neon Postgres within free tiers; `AGENT_LOG.md` remains strictly human-authored.
- **REQ-021 (Plain text only):** Feed text is stripped of HTML and scripts before display (`AT-15`).
- **REQ-022 (Not investment advice):** Every page shows the "for information only, not investment advice" notice (`AT-16`; checked on the live site, test log F9).
- **REQ-023 (Keyboard access):** Every action is meant to work with a keyboard alone (`AT-17`), but this was not tested on the combined build (risk R6, deferred).

---

## 3. Combined Synthesis Requirements (`REQ-C01`..`REQ-C10`)

To capture the best capabilities of both builds and close every bake-off gap, `builds/combined/` adds:

- **REQ-C01 (Hierarchical Ontology with Context Disambiguation):** Unifies Build A's exact spec key phrases with Build B's 28-topic hierarchy, 23 frontier organizations, 24 benchmarks (with nearby numeric/horizon score extraction), and 37 watched researchers—paired with negative context guards that block geometric/modality `"alignment"`, non-AI `"safety"`/`"governance"`, and narrow domain-application noise.
- **REQ-C02 (Dual-Layer Explainable Significance & 3-Tier AI Cascade):** Computes a free, deterministic 0–100 point-by-point significance score for every story (`Evidence tier`, `Update type`, `Frontier signals`, `Empirical rigor`, `Machine-checked proof`, `Benchmarks`, `Superintelligence domains`, minus a `Hype` discount; named researchers are recorded but add no points), AND supports an optional 3-tier assessment cascade (`Tier 0` deterministic rules → `Tier 1` fast AI Gateway model → `Tier 2` stronger model via Vercel AI Gateway, plus `fixtures` test mode) producing a 1.0–10.0 significance rating and a short rationale. The AI tiers are optional and capped by a daily budget; on Dec 9, 2026, 403 of the 409 live stories were rated by the Tier 0 rules and 6 by the Tier 1 model.
- **REQ-C03 (Story Provenance & Breakdown Page `/stories/[id]`):** Provides an internal provenance view for every story displaying its full coverage timeline (each source, kind, provenance badge, first-seen timestamp, and lag from earliest report), point-by-point significance breakdown, ontology lineage (`matched` terms + `via` child rollups), extracted benchmarks/orgs, and AI assessment trail—while keeping the main `<h2>` card title linked directly to the external source (`REQ-007`).
- **REQ-C04 (Resumable 2023–Present Historical Archive Backfill):** Carries forward Build A's cursorable, rate-limit-aware archive tasks (`history_progress` table) across arXiv monthly windows, Alignment Forum / LessWrong GraphQL monthly top posts, Substack archives, paged feeds, and full lab feeds.
- **REQ-C05 (Public Audit Ledger `/review`):** Carries forward Build A's "How stories are chosen" transparency page showing total ingested stories, shown vs. daily-capped vs. below-threshold counts, score distribution bands, archive backfill completion, and searchable story audit rows.
- **REQ-C06 (Executive Weekly Brief `/brief`):** Carries forward Build B's brief, now a Daily Research Brief with a weekly digest, summarizing top stories, 14-day vs. prior-14-day topic activity, single-source high-significance finds, and benchmark mentions—exposed both as an interactive page and a validated JSON view spec (`/api/brief`).
- **REQ-C07 (Sources Health & Provenance Directory `/sources`):** Displays all active sources grouped by kind with static source-type labels (`primary`/`secondary`, `peer-reviewed`/`preprint`/`lab`/`forum`/`newsletter`/`news`), fetch health (`last_ok_at`, `last_error`), story counts, and one-click OPML download (`/api/sources.opml`).
- **REQ-C08 (Stateless URL Workspace, Named Presets & Machine-Readable Twins):** Encodes active feed filters (`topic`, `q`, `sort`, `window`, `preset`, `curation`, `page`) in URL search params validated by Zod with `.catch()` fallbacks, provides one-click named presets (`Full index`, `High-signal stories`, `Ranked alignment`, `Rigor signals`, `Foundations through 2021`, `Daily shortlist`), `Reset` + `Copy link`, plus JSON (`/api/stories`), Atom 1.0 (`/api/feed.atom`), OPML (`/api/sources.opml`), and authenticated user saves export (`/api/export?format=json|csv`).
- **REQ-C09 (Defense-in-Depth Security & Plain-Text Sanitization):** Enforces HTML/script/image stripping on all ingested titles and summaries (`REQ-021` / `AT-15`), `next.config.ts` security headers, per-IP auth rate limiting, bot honeypot validation, reserved username checks, safe same-origin `returnTo` redirects, and explicit `403` rejection when a request attempts to target another user's `userId`.
- **REQ-C10 (Tri-Theme Editorial Research Aesthetic):** Supports three themes, `Paper` (light), `Obsidian` (dark) and `Atelier` (slate), with a gold accent reserved for the brand mark and primary actions, accessible contrast and `44px` mobile tap targets.

---

## 4. Acceptance Scenarios (Given / When / Then)

All 17 contract acceptance tests (`AT-01`..`AT-17`) and the combined build's own gates (`AT-C1`..`AT-C4`):

1. **AT-01 (Multi-source newest-first):** Given sample feeds from 8+ working sources across 5+ kinds are fetched, When a visitor opens `/`, Then stories from all 8 working sources appear sorted newest-first.
2. **AT-02 (General AI excluded):** Given sample data contains an AI photo-editing app release, When a visitor views `/`, Then that item does not appear.
3. **AT-03 (Duplicate paper grouped):** Given the same arXiv paper appears across three sources, When a visitor views `/`, Then it appears once listing all three sources.
4. **AT-04 (Explainable topic & matched words):** Given a story mentions `"AGI timelines"`, When a visitor views it on `/` or `/stories/[id]`, Then it displays `Forecasting & timelines` and `(matched: AGI timelines)`.
5. **AT-05 (No Twitter/X):** Given a feed contains a link to `x.com` or `twitter.com`, When ingested and viewed, Then the item is skipped and zero Twitter/X links exist on the page.
6. **AT-06 (Fault isolation):** Given one sample source is unreachable, When `/api/cron/fetch` runs, Then `failed === 1`, `sources.last_error` is recorded, and all other sources' stories load normally.
7. **AT-07 (Sign-up):** Given an unused username on `/signup`, When submitted with an 8+ char password, Then the account is created and the header shows `Signed in as <username>`.
8. **AT-08 (Duplicate username refused):** Given an existing username (any casing), When submitted on `/signup`, Then sign-up is refused with a clear message and no duplicate row is created.
9. **AT-09 (Persistent session):** Given a signed-in user, When they return with their 30-day `httpOnly` session cookie, Then they remain signed in.
10. **AT-10 (Vote persistence):** Given User A votes on a story, signs out, and signs back in, Then the vote count and `Remove vote` (`aria-pressed="true"`) state persist.
11. **AT-11 (Private per-user saves):** Given User A and User B save different stories, When each opens `/saved`, Then each sees only their own saved stories.
12. **AT-12 (Cross-user tamper refusal):** Given User A sends a POST to `/api/stories/[id]/vote` or `/save` attempting to specify `userId=<User B's id>`, Then the server returns `403` and User B's vote/save state is unchanged.
13. **AT-13 (Topic filter + 390px phone layout):** Given stories across multiple topics, When a reader selects `Alignment` (`/?topic=alignment`) at `390x844` mobile viewport, Then only Alignment stories appear and `documentElement.scrollWidth <= window.innerWidth` (`0px` sideways overflow).
14. **AT-14 (Sub-2-minute onboarding):** Given a new visitor opens `/`, Then the feed is immediately readable, and sign-up is two clicks away: the header's `Sign in` link, then `Create account`.
15. **AT-15 (XSS / HTML stripping):** Given a feed item summary contains `<script>` or `<img src="...">`, When rendered, Then tags are stripped to plain text and zero scripts/images execute.
16. **AT-16 (Not investment advice):** Given a visitor opens any page, Then it shows the "for information only, not investment advice" notice.
17. **AT-17 (Keyboard only):** Given a reader uses only the keyboard, When they filter by topic, sign in, vote and save, Then every action works with a visible focus outline. *Not tested on the combined build (risk R6).*
18. **AT-C1 (False-positive disambiguation):** Given papers titled `"Cross-Modal Visual Alignment for Video Generation"` or `"Self-Improving Neural Networks for Medical Image Segmentation"`, When evaluated by the ontology scope gate, Then they are rejected as applied/geometric false positives and do not pollute `?topic=alignment` or `/`.
19. **AT-C2 (Sub-topic lineage rollup):** Given a paper about `"Mechanistic circuits and chain-of-thought monitoring in frontier models"`, When tagged, Then `Chain-of-thought monitoring` rolls up to `Interpretability` with both direct matched words and `via` lineage preserved.
20. **AT-C3 (Story provenance & Weekly Brief):** Given multi-source stories exist, When a reader opens `/stories/[id]` or `/brief`, Then coverage lag, significance factor points, and weekly topic velocity render accurately.
21. **AT-C4 (Audit ledger `/review` & portability):** Given ingested stories and a signed-in user with saved items, When visiting `/review`, `/api/feed.atom`, `/api/sources.opml`, or `/api/export?format=json`, Then each returns valid, user-scoped or public data with zero leakage.

---

## 5. Success Criteria

Status checked on Dec 13, 2026.

| Criterion | Status | Evidence |
|-----------|--------|----------|
| SC-001 (sign up and read the feed in under 2 minutes, no help) | Partly met | Classmates signed up and used the site without help (test log U1); the time wasn't measured |
| SC-002 (8+ sources across 5+ kinds) | Met | 21 active sources across 7 kinds on the live site |
| SC-003, SC-005, SC-006 (scope, duplicates, matched words) | Met on synthetic data | `AT-02` to `AT-04` pass in CI |
| SC-004 (9 of 10 stories in a live sample of 20 judged on topic by both partners) | Deferred | An agent's draft pass found 11 of 20 clearly in scope; the partners' verdicts were not recorded (see §6, R5) |
| SC-007 (votes and saves survive sign-out and redeploys) | Met for sign-out | `AT-10` and `AT-11` pass in CI; persistence across a redeploy wasn't tested separately |
| SC-008 (every requirement has a passing acceptance test) | Met, except `REQ-023` | Keyboard-only use (`AT-17`) wasn't tested (risk R6) |
| SC-C01 (combined rules pick the right stories in the fixed benchmark) | Partly met | Target was 100%. On the site's 14 fixed benchmark cases, the combined rules made 7 of 8 correct picks, 0 false picks and missed 1 (the Scoring tests page) |
| SC-C02 (no sideways scrolling at 390x844) | Met | 0px overflow on `/`, `/?topic=alignment`, `/stories/[id]`, `/brief`, `/sources`, `/review`, `/saved` (redirects to sign-in when signed out), `/signin` and `/signup` on the live site |
| SC-C03 (no type errors; tests pass against Postgres) | Met | Type check and [189 of 189 tests passed in CI](https://github.com/johnaffolter/superintelligence-home-page/actions/runs/49191059138) against a throwaway Postgres database |

## 6. Risks & Governance

The [shared risk register](../001-superintelligence-homepage/spec.md#risks--governance) remains the source of record for risk IDs, owners, mitigations, and statuses; its statuses were updated on Dec 13, 2026 for this build. The three risks below matter most for the Combined submission. Results come from the [test log](../../TEST_LOG.md) (IDs such as S1); a control or test fixture existing in the code is not counted as proof that it works on the public deployment unless the test log says it was checked there.

- **R5 · Editorial classification (high likelihood, medium impact).** A keyword match can admit off-topic stories or miss relevant work that uses different language. **In place:** every story shows its matched words, topics and a link to the source, so readers can judge for themselves; a tag or score is not a scientific finding (AT-02, AT-04; test log F2, F4). **Deferred:** the 20-story live relevance check (SC-004). An agent's draft pass found 11 of 20 stories clearly in scope, 5 out of scope and 4 needing more text, below the target of 18; the partners' own verdicts were not recorded, so the check is not claimed as complete.
- **R3 · Account and moderation boundaries.** **In place:** guests cannot vote or save; the live site refused signed-out vote and save requests when we tested it on Dec 8 (test log S2). Signed-in users can change only their own votes and saves (AT-12; S1). **Not checked separately:** whether classroom practice can affect the live moderation queue.
- **R8 · Release authority.** **In place:** the partners' decision to submit the combined build is recorded in the contract (v2.0, Section 6), separately from CI and deployment evidence. On Dec 13, CI passed for `main` at `ce18f66`, and Vercel's production deployment of that same revision succeeded (test log, Section 1). The live-site checks in the test log were made against the public URL (Dec 8 and Dec 13).
