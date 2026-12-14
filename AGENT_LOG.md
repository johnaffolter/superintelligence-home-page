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

## John’s transcript evidence (newest first)

These retrospective notes quote John verbatim and distinguish what he reported from what the agent checked or changed. The dates are reconstructed in UTC from the linked records, not exact message timestamps. The original human-written entries follow unchanged.

### 2026-11-28 · Combined build · Missing README link

> “I’m looking at it and I don’t see a link to the new site. Can you add it to the readme?”

- **What went wrong:** The README’s Builds table listed the two original sites but had no link to Combined.
- **How John caught it:** He was looking for the new site and could not find its link.
- **What John did:** He asked for the link to be added to the README, as quoted above.
- **What changed:** The agent added a Combined row with the development preview in [`0b2cb7a`](https://github.com/johnaffolter/superintelligence-home-page/commit/0b2cb7ab6e01c53c1df85844bed7ca16eafa017e). [`4e613eb`](https://github.com/johnaffolter/superintelligence-home-page/commit/4e613eb51e58d126ca90ac9fd359acbf7b3916e8) replaced it with the public site link later the same day.
- **Date evidence:** The direct reply’s Git record names `0b2cb7a`, committed Nov 28 at 21:58 UTC.

### 2026-11-23 · Combined build · Responsive layout and boundaries

> “you have a ton of respobsiveness and boundarie issues in the code and layouts”

- **What went wrong:** John flagged responsive layout and boundary problems. His message did not identify a specific element or screen width.
- **How John caught it:** The transcript records the issue he pointed out, but not how he spotted it or what device he used. The measurements below came from the agent.
- **What John did:** He raised the layout issue and then asked for responsive styling, logo refinement, and slotted theming: “the logo needs refinement still and the styling to be responsive and cleaner please and allow for slotted themeing and makit more aligned to beautiful and clean elements”
- **What changed:** The agent reworked the [header and tabs](https://github.com/johnaffolter/superintelligence-home-page/blob/950fa4cdf7df6d817526ed60c5d3044bceaf5699/builds/combined/app/globals.css#L289-L379) and adjusted the [Atlas diagram](https://github.com/johnaffolter/superintelligence-home-page/blob/950fa4cdf7df6d817526ed60c5d3044bceaf5699/builds/combined/components/interactive-si-atlas.tsx#L334-L348). Those edits appear in [`950fa4c`](https://github.com/johnaffolter/superintelligence-home-page/commit/950fa4cdf7df6d817526ed60c5d3044bceaf5699). Local homepage checks at 390 px and 780 px found no page-wide horizontal overflow after the edits. A [separate Dec 1 fix](https://github.com/johnaffolter/superintelligence-home-page/commit/93ef1a15936c594d6a96ec7b6ad2db1c86175e03) addressed desktop tabs overlapping the logo and Search; it does not establish which element John originally saw.
- **Date evidence:** A tool log in the same transcript records Nov 23 at 08:12 UTC, and `950fa4c` contains the matching edits and was committed that day at 15:20 UTC.

## Entries

### 2026-11-22 · John · Build: john / v0

**What the agent got wrong:**  It was not considering each of the spec types and had openspec and speckit formatting
Decided to keep a basic auth and it does not have enough application allowance once signing in, which actually is better than too much
**How I caught it:** Trying it
**What I did about it:** Will add authkit with neon if approved - relational spec TBD



### 2026-11-22 · Matt · Build: Matt / Claude Code

**What the agent got wrong:** There has been a lot of confusion about what sources to use and
they keep changing.

**How I caught it:** I paid attention to what the sources in my feed were and noticed that it seemed to vary over time more than I thought it would.

**What I did about it:** I asked Claude to identify a core list of sources that we would use (e.g. OpenAI and Anthropic's research blogs) and asked it to keep that list of sources consistent going forward.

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
