import { localizeRouteHref, RESEARCH_ACTIONS, ROUTES, routeForPath, type RouteAction } from "./route-experience";

type Guide = { title: string; description: string; href: string; action: string; demo?: "publishing" | "reviewing" };

export const PERSONA_GUIDES = [
  { id: "brief", title: "Catch up on research", description: "Read the latest dated picks, then follow the items that matter to you.", href: "/brief", action: "Read the brief" },
  { id: "evidence", title: "Check the scoring", description: "Compare examples. A score helps sort stories; it does not verify a claim.", href: RESEARCH_ACTIONS.scores.href, action: RESEARCH_ACTIONS.scores.label },
  { id: "coverage", title: "See what’s covered", description: "Check which feeds the index follows and export the source list.", href: "/sources", action: "Inspect the sources" },
  { id: "ledger", title: "See what was filtered out", description: "Read the recorded reasons for keeping or excluding stories.", href: "/review#audit-ledger", action: "Open the audit ledger" },
  { id: "reading-list", title: "Save stories for later", description: "Keep a private reading list and export it. Requires a free account.", href: "/saved", action: "Open saved stories" },
  { id: "practice", title: "Practice reviewing", description: "Try a verdict on a fictional case. Nothing changes in the live queue.", href: "/reviewers?track=curator#practice", action: "Try a practice verdict", demo: "reviewing" },
  { id: "publishing", title: "Draft a post or follow a feed", description: "Prepare a sourced draft, export a newsletter, or follow the index in a feed reader. Nothing is posted automatically.", href: "/publish", action: "Open publishing tools", demo: "publishing" },
  { id: "build", title: "Compare design decisions", description: "See what each original build did and what the combined index kept or changed.", href: RESEARCH_ACTIONS.compare.href, action: RESEARCH_ACTIONS.compare.label },
  { id: "pulse", title: "Read a deeper analysis", description: "See how Pulse separates source evidence from editorial judgment in a public sample.", href: "/pulse#sample", action: "Open the Pulse sample" },
] as const satisfies readonly (Guide & { id: string })[];

export type PersonaGuide = (typeof PERSONA_GUIDES)[number];
const GUIDE_BY_ID = new Map(PERSONA_GUIDES.map((guide) => [guide.id, guide]));
const READER_GUIDE_SECTIONS = [
  { id: "read", label: "Read & save", entries: ["brief", "pulse", "reading-list"] },
  { id: "check", label: "Check the evidence", entries: ["evidence", "coverage", "ledger"] },
  { id: "contribute", label: "Review & share", entries: ["practice", "publishing", "build"] },
] as const satisfies readonly { id: string; label: string; entries: readonly PersonaGuide["id"][] }[];

export const READER_GUIDE_GROUPS = READER_GUIDE_SECTIONS.map(({ entries, ...section }) => ({
  ...section,
  guides: entries.map((id) => GUIDE_BY_ID.get(id)!),
}));

export function getPageGuide(pathname: string): (Guide & { related: RouteAction[] }) | undefined {
  const id = routeForPath(pathname);
  if (!id) return;
  const route = ROUTES[id];
  return {
    title: route.title,
    description: route.description,
    href: localizeRouteHref(id, route.primary.href),
    action: route.primary.label,
    related: ("related" in route ? route.related : []).map(({ href, label }) => ({ href: localizeRouteHref(id, href), label })),
    demo: "demo" in route ? route.demo : undefined,
  };
}
