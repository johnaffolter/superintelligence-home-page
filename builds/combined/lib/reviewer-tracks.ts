import { z } from "zod";
import { RESEARCH_ACTIONS } from "./route-experience";

export const ReviewTrackSchema = z.enum(["reader", "researcher", "curator", "operator"]);
export type ReviewTrack = z.infer<typeof ReviewTrackSchema>;

type ReviewTask = { title: string; action: string; expected: string; href: string; label: string };
export const REVIEW_TRACKS: Record<ReviewTrack, { title: string; goal: string; tasks: ReviewTask[] }> = {
  reader: {
    title: "First-time reader",
    goal: "Can someone on a phone find an interesting story and get to the original?",
    tasks: [
      { title: "Find an alignment story", action: "Open the filtered feed. Try another topic and return using Back.", expected: "The active topic is apparent and Back restores your previous results.", href: "/?topic=alignment", label: "Open Alignment feed" },
      { title: "Find the original publication", action: "Use Open source to visit the publication, then return and use Why it matters & evidence to see the index’s assessment.", expected: "The publication and the in-app explanation are clearly different destinations.", href: "/", label: "Open research feed" },
    ],
  },
  researcher: {
    title: "Evidence reviewer",
    goal: "Can a skeptical reader tell what contributed to a score and what the score cannot establish?",
    tasks: [
      { title: "Inspect a worked example", action: "Compare two examples. Look for the words and scoring factors that drive the difference.", expected: "A phrase match is distinguishable from evidence for a claim.", href: RESEARCH_ACTIONS.scores.href, label: RESEARCH_ACTIONS.scores.label },
      { title: "Check provenance and portability", action: "Find an original source and download the OPML directory.", expected: "An indexed feed is not presented as independent corroboration; the export opens as an OPML file.", href: "/sources", label: "Open source directory" },
    ],
  },
  curator: {
    title: "Community curator",
    goal: "Can a reader understand review decisions and keep track of research without affecting live data during practice?",
    tasks: [
      { title: "Practice a verdict", action: "Use the fictional case below to see how matching verdicts affect the result.", expected: "Your choice changes the case, not the live queue.", href: "#practice", label: "Try the practice case" },
      { title: "Return to the queue after sign-in", action: "Open the live queue, then choose Sign in. Free accounts can vote on and save feed stories; live verdicts require an approved reviewer account.", expected: "After signing in, you return to the queue. Marked saved stories are available in Saved.", href: "/queue", label: "Open live review queue" },
    ],
  },
  operator: {
    title: "Moderation reviewer",
    goal: "Can a reviewer diagnose a bad classification and distinguish a practice action from a production change?",
    tasks: [
      { title: "Find a filtered story", action: "Open Method, choose an audit status, and compare the reason with the title.", expected: "The ledger shows what was filtered and why, without presenting a score as a fact check.", href: "/review", label: "Open public audit ledger" },
      { title: "Try an isolated override", action: "No pass needed. Return the fictional case to review, then resolve it as an operator.", expected: "Only the practice case changes; the live queue and user records are not affected.", href: "#practice", label: "Try operator controls" },
    ],
  },
};

export function reviewTrack(value: unknown): ReviewTrack {
  const result = ReviewTrackSchema.safeParse(value);
  return result.success ? result.data : "reader";
}

export function reviewerHref(track: ReviewTrack) {
  return `/reviewers?track=${track}`;
}
