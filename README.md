# Superintelligence Homepage

SEIS 606 Vibe Coding · Project 2 · John Affolter and Matthew Baxter

A multi-source index for following superintelligence research. The final Combined build brings together the original projects' source-selection rules, topic filters, and explainable scores.

**[Open the final site](https://si-home-combined.vercel.app)** · **[Submission index](SUBMISSION.md)** · **[Presentation slides](docs/presentation/Team7-Presentation.pdf)**

## Submission materials

- [Final specification](specs/002-combined-superintelligence-homepage/spec.md) and [original shared specification](specs/001-superintelligence-homepage/spec.md)
- [Contract and its changelog](CONTRACT.md#8-changelog), [project changelog](CHANGELOG.md), and [working agreement](WORKING_AGREEMENT.md)
- [Agent log](AGENT_LOG.md), [test log and CI evidence](TEST_LOG.md), and [response to classmate testing](CLASSMATE_TESTING.md)
- [Midpoint check](docs/midpoint/midpoint-check.md) (bake-off comparison, submitted Dec 2) and [Presentation slides](docs/presentation/Team7-Presentation.pdf)

The [submission index](SUBMISSION.md) maps each course requirement to its evidence. The site's build-comparison pages show early bake-off results from the two original builds; they are not final results.

## Builds

| Build | Folder | Site |
| --- | --- | --- |
| **Combined — final** | [builds/combined](builds/combined/) | [Combined site](https://si-home-combined.vercel.app) |
| Build A — Matt (paused Nov 23, kept for history) | [builds/matt](builds/matt/) | [Build A](https://superintelligence-home-page.vercel.app) |
| Build B — John (kept for history) | [builds/john](builds/john/) | [Build B](https://si-homepage-build-b.vercel.app) |

[Contract §6](CONTRACT.md#6-choosing-the-final-version) records the decision to submit Combined. It uses username-only signup, shows an investment-advice notice, and provides a classroom moderation sandbox without production admin access.

## Running and testing

See the [Combined build README](builds/combined/README.md) for setup and test commands. The root Express application and the two original builds are retained as project history; their setup and behavior are separate from Combined. CI passes on `main` for all three builds: [Combined](https://github.com/johnaffolter/superintelligence-home-page/actions/runs/49191059138) (type check and 189 tests), [Build A](https://github.com/johnaffolter/superintelligence-home-page/actions/runs/49165415666) and [Build B](https://github.com/johnaffolter/superintelligence-home-page/actions/runs/49204108850); details and known findings are in the [test log](TEST_LOG.md#1-automated-tests-and-ci-evidence).

The shared [risk register](specs/001-superintelligence-homepage/spec.md#risks--governance) and its [application to Combined](specs/002-combined-superintelligence-homepage/spec.md#6-risks--governance) document the project's limitations.
