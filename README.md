# Superintelligence Homepage

SEIS 606 Vibe Coding · Project 2 · John Affolter and Matthew Baxter

One place to follow progress toward advanced AI, drawn from papers, lab blogs, research organizations, forums, newsletters and academic blogs, with no dependence on any single platform. There's no Twitter/X: as a source, as a suggestion, or as a submitted link.

The plan we build against (working agreement, spec, versioned contract) is in our shared Project 2 Plan doc. Repo copies:

- [Working Agreement](WORKING_AGREEMENT.md): how we'll work together
- [Contract](CONTRACT.md): what we're building against
- [Changelog](CHANGELOG.md): project-wide changes and the commits that made them
- [Agent Log](AGENT_LOG.md): human-written entries and separately labeled transcript evidence
- [Test Log](TEST_LOG.md): what we tested, what happened, and the CI evidence
- [Response to classmate testing](CLASSMATE_TESTING.md): each finding and what we decided
- [Combined spec](specs/002-combined-superintelligence-homepage/spec.md): the final version's spec
- [Initial spec](specs/001-superintelligence-homepage/spec.md): written with Spec Kit, under the [constitution](.specify/memory/constitution.md) (prompts used: [docs/speckit-prompts.md](docs/speckit-prompts.md))
- [Risks & Governance](specs/001-superintelligence-homepage/spec.md#risks--governance): shared risk register, owners, and mitigations; see [how it applies to Combined](specs/002-combined-superintelligence-homepage/spec.md#6-risks--governance).

## Builds

| Build | Who | Folder | Site |
| --- | --- | --- | --- |
| Combined | Matt + John | [builds/combined/](builds/combined/) | [Open combined site](https://si-home-combined.vercel.app) |
| Build A | Matt (Claude Code) | [builds/matt/](builds/matt/) | https://superintelligence-home-page.vercel.app |
| Build B | John (v0) | [builds/john/](builds/john/) | https://si-homepage-build-b.vercel.app |

### Project 2 submission

[Contract §6](CONTRACT.md#6-choosing-the-final-version) records Combined as the final build: it pairs Build A's key phrases with Build B's topic filters and explainable scores. Combined uses username-only signup (REQ-012), includes an investment-advice notice (AT-16), and offers a classroom moderation sandbox that does not grant production administration.

The production branch is `main`, and the Combined feed is scheduled to refresh daily at 12:00 UTC. The live URL alone does not identify the revision it serves. Before submission, confirm the deployed SHA, update the test log with results for that revision, and record the two-partner 20-story relevance check (SC-004). Preliminary bake-off scores are not final results.

Build B's stack, deploy settings and status are in [builds/john/README.md](builds/john/README.md#build-information).

## What it does

| Feature | Detail |
| --- | --- |
| **Multi-source feed** | 11 default sources across 7 kinds (`lib/sources.json`): arXiv, Hugging Face Daily Papers, OpenAI, Google DeepMind, Google Research, Alignment Forum, Epoch AI, Import AI, BAIR, Hacker News (AI-filtered). Fetched every 30 minutes. |
| **Story grouping** | The same paper or announcement from several sources becomes one story. An arXiv id beats a URL, and a URL beats a normalized title (`lib/feeds.js`). |
| **Ontology tags that explain themselves** | 17 topics in a tree, plus 11 organizations (`lib/ontology.json`). Every tag stores the words that matched; child topics roll up to their parents. |
| **Accounts and curation** | Votes, saves, private or shared notes, public or private reading lists that others can follow, and submitted links. |
| **Weekly brief** | Top stories and per-topic activity, compared with last week. Built as a json-render spec on the server. |
| **Sources page** | Every feed, its kind, and whether its last fetch worked. Users suggest feeds; the admin (the first account) approves them. |
| **Agent log** | Each partner writes their own entries: what the agent got wrong, how they caught it, what they did. The editor keeps a writing record (active minutes, autosaves, typed vs pasted characters) shown on every entry and in the Markdown export. That record is evidence of how an entry was written, not proof. |

## json-render

The weekly brief and the agent log summary are [json-render](https://github.com/vercel-labs/json-render) specs (v0.22.0). The server builds each spec from the data and validates it against the catalog (`views/catalog.mjs`) before sending it. `GET /api/catalog` exposes the catalog's AI prompt and JSON Schema, so a model could generate new views from only the approved parts later.

## Run

```bash
npm install
npm run build        # bundle the json-render renderer
npm start            # http://localhost:3000, fetches the real feeds
npm run dev:sample   # http://localhost:3200, a throwaway database with SYNTHETIC sample feeds (no network needed)
npm test             # two-user browser test; run dev:sample first (needs Playwright)
```

Environment variables:

- `PORT`
- `DATA_DIR`: where the SQLite file lives; use a persistent volume in production.
- `FETCH_MINUTES`: default 30; `0` turns fetching off.
- `APP_TZ`: default `America/Chicago`.
- `NODE_ENV=production`: makes the session cookie `Secure`.

## Deploy (Railway or any Node 22 container host)

1. Deploy from the repo; the Dockerfile is detected.
2. Mount a volume at `/data` (the Dockerfile sets `DATA_DIR=/data`). Without it, accounts reset on every deploy.
3. Generate a public domain. Sign up first so you're the admin, then share the URL with the class.

## Tests

`test/e2e.js` drives two signed-in users through the whole app. It runs 49 checks, including:

- grouping and tagging
- votes, saves and notes kept separate per user
- refusing other users' edits on the server
- refusing Twitter/X
- drafts that only their author can see
- typed vs pasted counting
- Markdown export
- the json-render brief and its actions
- no sideways scrolling at phone width

Test data is synthetic: every sample record is labelled "Sample" and "test data". Live feeds weren't reachable from the build sandbox, so real-feed fetching still needs checking after the first deploy.
