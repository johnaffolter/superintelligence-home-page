type Guide = { title: string; description: string; href: string; action: string; demo?: "publishing" | "reviewing" };

export const PERSONA_GUIDES = [
  { title: "Catch up on research", description: "Start with the latest reading picks and follow the links to the evidence.", href: "/brief", action: "Read the brief" },
  { title: "Check the evidence", description: "Compare worked examples to see what a score measures and what it cannot prove.", href: "/analysis?tab=worked-examples", action: "Open scoring examples" },
  { title: "Save stories for later", description: "Build a private reading list you can export. Saving requires a free account.", href: "/saved", action: "Open saved stories" },
  { title: "Practice reviewing", description: "Try a verdict on a fictional case. You don’t need an account and nothing is sent to the live queue.", href: "/reviewers?track=curator#practice", action: "Try a practice verdict", demo: "reviewing" },
  { title: "Inspect the review process", description: "See why stories were accepted or filtered. Moderation practice is separate from live decisions.", href: "/review", action: "Open the audit ledger" },
  { title: "Publish or subscribe", description: "Prepare a sourced draft, export a newsletter, or connect a feed. Nothing is posted automatically.", href: "/publish", action: "Open publishing tools", demo: "publishing" },
] as const satisfies readonly Guide[];

const PAGE_GUIDES: Partial<Record<string, Guide>> = {
  "/": { title: "Find a story worth reading", description: "Pick a topic or search for a paper. Use Why it matters & evidence for the index notes, or Open source to read the publication.", href: "/brief", action: "Start with the daily brief" },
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
  "/saved": { title: "Keep a private reading list", description: "Choose Save on a story to add it here. Once you have saved items, download CSV for a spreadsheet or JSON for another tool.", href: "/", action: "Find a story to save" },
  "/signin": { title: "Use the right kind of access", description: "Sign in with a username and password to save or vote on stories. A reviewer pass is for the moderation sandbox, not this sign-in form.", href: "/reviewers?track=operator#reviewer-access", action: "Find reviewer pass access" },
  "/signup": { title: "Decide if you need an account", description: "You can read the index, explore evidence, and practice reviewing without an account. Join to save and vote on stories.", href: "/", action: "Browse without an account" },
};

export function getPageGuide(pathname: string): Guide | undefined {
  return PAGE_GUIDES[pathname.startsWith("/stories/") ? "/stories" : pathname];
}
