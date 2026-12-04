# Superintelligence Homepage — Combined Build (`builds/combined/`)

Unified Milestone M4 synthesis combining the best of **Build A (`builds/matt/`)** and **Build B (`builds/john/`)**, closing every gap identified in the bake-off evaluation.

- **Specification:** [`../../specs/002-combined-superintelligence-homepage/spec.md`](../../specs/002-combined-superintelligence-homepage/spec.md)
- **Empirical Gap Matrix:** [`../../specs/002-combined-superintelligence-homepage/gap-matrix.md`](../../specs/002-combined-superintelligence-homepage/gap-matrix.md)
- **Architecture Plan:** [`../../specs/002-combined-superintelligence-homepage/plan.md`](../../specs/002-combined-superintelligence-homepage/plan.md)
- **Shared Core Spec:** [`../../specs/001-superintelligence-homepage/spec.md`](../../specs/001-superintelligence-homepage/spec.md)

## Key Capabilities

1. **Next.js 16.4 + React 19 + TypeScript + Zod Foundation** (from Build A) with progressive-enhancement HTML forms AND JSON API endpoints.
2. **Hierarchical Superintelligence Ontology + Context-Disambiguated Scope Gate** (unified from Build A + Build B): 9 canonical shared-spec topics, 19 child sub-topics rolling up with `via` lineage, 23 organizations, 24 benchmarks with numeric/time-horizon score extraction, 37 watched researchers, and negative disambiguation rules preventing modality-alignment and narrow applied-AI noise.
3. **Dual-Layer Significance + 3-Tier Vercel AI Gateway Cascade**: Free deterministic 0–100 point-by-point `analysis` breakdown (`Evidence`, `Coverage`, `Update Type`, `Benchmarks`, `Frontier Signals`, `Capability Areas`, `Researchers`) paired with AI SDK 6 `Tier 0 → Tier 1 → Tier 2` assessment.
4. **22 Public Sources + Resumable 2023–Present Archive Backfill**: Fault-isolated `Promise.allSettled` feed ingestion, transactional `arxiv:` > `doi:` > `url:` > `title:` deduplication, first-seen coverage-lag tracking, and cursorable archive history tasks.
5. **Defense-in-Depth Accounts & Ownership**: Salted `scrypt` password hashing, constant-time anti-enumeration login, `SHA-256` hashed session tokens in `httpOnly` cookies, auth rate-limiting + bot honeypot, baseline security headers, and strict session-scoped votes/saves (`403` on cross-user tamper attempts).
6. **Full Research & Audit Suite**: Main Feed (`/`), Topic Filter + Named Presets + URL State, Story Provenance (`/stories/[id]`), Weekly Intelligence Brief (`/brief`), Source Health & OPML (`/sources`), Public Judge Audit Ledger (`/review`), Saved Stories + JSON/CSV Export (`/saved`), and Atom 1.0 syndication (`/api/feed.atom`).

## Reviewer access

The public review guide is at `/reviewers`. Its moderation track can unlock a fictional sandbox, not a live account or production admin privileges.

A maintainer can generate an individual pass from this directory with `node scripts/issue-review-pass.mjs 24` (1–168 hours; use 168 for the one-week class sandbox). Add only the generated grant to the deployment's `REVIEW_ACCESS_GRANTS` variable, separated from other grants by commas, and redeploy. Share the raw pass privately with its intended recipient, never in a URL or issue. To revoke a pass early, remove its grant and redeploy; any previously deployed instance that still has the grant must also be retired. An expired pass needs no cleanup to stop working.

## Commands

```bash
npm install
npm run db:migrate
npm run db:seed
npm run typecheck
npm run test:unit
npm run dev
```
