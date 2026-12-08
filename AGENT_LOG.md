# Agent Log

> **Written by humans, not AI.** Every entry in this log is written by Matt or John in their own
> words. Don't ask an AI agent to write, rewrite or polish an entry, and don't write entries for
> your partner.

## What did the agent get wrong & how did you catch it?

Add a new entry at the top of the Entries section within a day of the session. Copy the template.

### Template

```markdown
### YYYY-MM-DD · Name · Build (Matt / Claude Code or John / v0)

**What the agent got wrong:**

**How I caught it:**

**What I did about it:**

**Related:** (requirement ID, commit, or pull request, if any)
```

## Entries

### 2026-11-22 · John · Build: john / v0

**What the agent got wrong:**  It was not considering each of the spec types and had openspec and speckit formatting
Decided to keep a basic auth and it does not have enough application allowance once signing in, which actually is better than too much
**How I caught it:** Trying it
**What I did about it:** Will add authkit with neon if approved - relational spec TBD



### 2026-11-22 · Matt · Build: Matt / Claude Code

**What the agent got wrong:** There has been a lot of confusion about what sources to use and
they keep changing.

**How I caught it:**

**What I did about it:**

**Related:** Build A source changes in commits `0f1ef7e` (arXiv narrowed), `6a084f7` (Google News
searches), `8ba6b97` (history fill), `36081a7` (Anthropic, Meta, xAI, Microsoft AI,
DeepMind history)

### 2026-11-06 · Matt · Build: Matt / Claude Code

**What the agent got wrong:** The initial spec was about general AI news, but this website is
intended to focus on superintelligence specifically, so I had to clarify that to the AI and redo
the spec to focus on superintelligence development specifically.

**How I caught it:** By reading through the initial spec and realizing that the scope was off.

**What I did about it:** Reprompted the AI to recreate the spec and constitution with a focus on
superintelligence and related topics specifically, not just AI development in general.

**Related:** REQ-003; commit `d4c0386` (Focus constitution and spec on superintelligence)

### 2026-11-06 · Matt · Build: Matt / Claude Code

**What the agent got wrong:** I wanted to spread out the constitution and the spec creation into
multiple prompts, but the agent did them all in one prompt because I didn't specify that clearly.

**How I caught it:** By paying attention to the output as it was being created.

**What I did about it:** I just left it because both the constitution and the specs seemed fine
for an initial result, but I kept it in mind going forward to give the AI clear instructions for
what to do and what not to do in each prompt so that it doesn't try to one-shot too much at once.

**Related:** commit `43dfd45` (Add constitution and shared bake-off spec via Spec Kit)

## John’s transcript excerpts and related evidence

The quotes are verbatim. They are source material, not new entries. The transcript does not establish either session date; the dates below are commit dates.

### Missing README link

> “I’m looking at it and I don’t see a link to the new site. Can you add it to the readme?”

**Related:** [README → Builds](README.md#builds). The reply’s Git record confirms that [`0b2cb7a`](https://github.com/johnaffolter/superintelligence-home-page/commit/0b2cb7a) (Nov 28) added a **Combined** row linking to the development preview. The current row links to the public site instead.

### Responsive layout and boundaries

> “you have a ton of respobsiveness and boundarie issues in the code and layouts”

**Related:** The session’s follow-up inspected the Combined [header and navigation CSS](builds/combined/app/globals.css) (`.site-header-inner`, `.nav-link`) and [Atlas component](builds/combined/components/interactive-si-atlas.tsx). The recorded local homepage checks at 390 px and 780 px found no horizontal overflow after edits; those are agent checks, not John’s firsthand test results.

[`93ef1a1`](https://github.com/johnaffolter/superintelligence-home-page/commit/93ef1a1) (Dec 1) documents a related, specific fix: desktop navigation tabs no longer overlap the logo or Search. The original quote does not name that screen or breakpoint, so the commit is related evidence, not proof that this was the issue John saw.
