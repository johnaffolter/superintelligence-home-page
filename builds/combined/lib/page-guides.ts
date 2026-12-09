type Guide = { title: string; description: string; href: string; action: string; demo?: "publishing" | "reviewing" };

export const PERSONA_GUIDES = [
  { id: "brief", title: "Catch up on research", description: "Read the latest dated picks, then follow the items that matter to you.", href: "/brief", action: "Read the brief" },
  { id: "evidence", title: "Check the scoring", description: "Compare examples. A score helps sort stories; it does not verify a claim.", href: "/analysis?tab=worked-examples#examples-heading", action: "Open scoring examples" },
  { id: "coverage", title: "See what’s covered", description: "Check which feeds the index follows and export the source list.", href: "/sources", action: "Inspect the sources" },
  { id: "ledger", title: "See what was filtered out", description: "Read the recorded reasons for keeping or excluding stories.", href: "/review#audit-ledger", action: "Open the audit ledger" },
  { id: "reading-list", title: "Save stories for later", description: "Keep a private reading list and export it. Requires a free account.", href: "/saved", action: "Open saved stories" },
  { id: "practice", title: "Practice reviewing", description: "Try a verdict on a fictional case. Nothing changes in the live queue.", href: "/reviewers?track=curator#practice", action: "Try a practice verdict", demo: "reviewing" },
  { id: "publishing", title: "Draft a post or follow a feed", description: "Prepare a sourced draft, export a newsletter, or follow the index in a feed reader. Nothing is posted automatically.", href: "/publish", action: "Open publishing tools", demo: "publishing" },
  { id: "build", title: "Compare design decisions", description: "See what each original build did and what the combined index kept or changed.", href: "/compare#areas-heading", action: "Compare the builds" },
  { id: "pulse", title: "Read a deeper analysis", description: "See how Pulse separates source evidence from editorial judgment in a public sample.", href: "/pulse#sample", action: "Open the Pulse sample" },
] as const satisfies readonly (Guide & { id: string })[];

type PersonaGuide = (typeof PERSONA_GUIDES)[number];
const FIRST_VISIT_GOALS = new Set<PersonaGuide["id"]>(["brief", "evidence", "coverage", "reading-list"]);

export const FIRST_VISIT_GUIDES = PERSONA_GUIDES.filter(({ id }) => FIRST_VISIT_GOALS.has(id));
export const MORE_RESEARCH_GUIDES = PERSONA_GUIDES.filter(({ id }) => !FIRST_VISIT_GOALS.has(id));

const PAGE_GUIDES: Partial<Record<string, Guide>> = {
  "/": { title: "Find a story worth reading", description: "Pick a topic or search for a paper. Use Why it matters & evidence for the index notes, or Open source to read the publication.", href: "/#research-paths", action: "Choose a starting point" },
  "/presentation": { title: "Follow the project in eight slides", description: "Use Next to follow the team’s argument, or go straight to the live story on slide four. The PDF keeps the projector layout.", href: "/presentation?slide=4", action: "Jump to the live demo" },
  "/stories": { title: "Read the source, then check the assessment", description: "Separate what the publication claims from what the index recorded. A score helps sort stories; it is not a fact check.", href: "/analysis?tab=worked-examples", action: "See how scores are calculated" },
  "/brief": { title: "Catch up or share a pick", description: "Start with a daily pick or jump to the weekly digest. Open the original source before sharing a claim and use Publish for a sourced draft.", href: "/publish", action: "Open publishing tools", demo: "publishing" },
  "/publish": { title: "Turn a story into a draft", description: "Choose a story and a destination, then check the source and edit the text before posting. Use Atom for a feed reader or JSON for a tool you maintain.", href: "/publish#story-post", action: "Jump to the draft tools", demo: "publishing" },
  "/sources": { title: "See where stories come from", description: "This directory lists feeds the index is configured to check. Multiple feeds can carry the same story; that is not independent confirmation.", href: "/api/sources.opml", action: "Download the source directory (OPML)" },
  "/review": { title: "Find out why a story was included", description: "Use the audit ledger to compare filtered and accepted stories. The recorded reason explains a decision, not whether a claim is true.", href: "/reviewers?track=operator", action: "Open the moderation walkthrough" },
  "/analysis": { title: "Start with a worked example", description: "Compare two examples and note which phrases changed their scores. A matched phrase is not evidence that a claim holds.", href: "/analysis?tab=worked-examples", action: "Open worked examples" },
  "/compare": { title: "Find a design decision", description: "Read what each original build did, then look at the Combined note and the lesson. The report records design choices, not a winner.", href: "/compare#areas-heading", action: "Jump to the comparison" },
  "/limits": { title: "Find the limit for your account", description: "Match an action to your account column. The first number is the daily limit; the second is per minute. The shared AI budget is separate.", href: "/limits#quota-heading", action: "Jump to account limits" },
  "/queue": { title: "See how a story gets reviewed", description: "Anyone can read the queue. Only approved reviewers can vote on live cases. Try a fictional case first, even if the queue is empty.", href: "/reviewers?track=curator#practice", action: "Try a practice verdict", demo: "reviewing" },
  "/reviewers": { title: "Choose one task to try", description: "Pick a track based on what you want to check. Public tasks and the practice verdict do not require an account.", href: "/reviewers#review-tracks", action: "Jump to the review tracks", demo: "reviewing" },
  "/saved": { title: "Manage your private reading list", description: "Choose Save on a story to add it here. Remove from Saved takes it off your list without changing your vote. Export CSV for a spreadsheet or JSON for another tool.", href: "/#research-controls", action: "Find a story to save" },
  "/pulse": { title: "Read the featured explainer", description: "See what researchers measure and what stronger evidence of superintelligence would look like. The explainer is free; paid membership is not open.", href: "/pulse#sample", action: "Read the featured explainer" },
  "/signin": { title: "Use the right kind of access", description: "Sign in with a username and password to save or vote on stories. A reviewer pass is for the moderation sandbox, not this sign-in form.", href: "/reviewers?track=operator#reviewer-access", action: "Find reviewer pass access" },
  "/signup": { title: "Decide if you need an account", description: "You can read the index, explore evidence, and practice reviewing without an account. Join to save and vote on stories.", href: "/", action: "Browse without an account" },
};

export function getPageGuide(pathname: string): Guide | undefined {
  return PAGE_GUIDES[pathname.startsWith("/stories/") ? "/stories" : pathname];
}
