import { z } from "zod";

export const ROUTE_GROUPS = { read: "Read", inspect: "Inspect", tools: "Tools", account: "Account" } as const;

const text = z.string().trim().min(1);
const LocalHref = z.string().regex(/^(?:\/(?!\/)|#(?!#))[^\\\s]*$/);
const ActionSchema = z.strictObject({ label: text, href: LocalHref });
export type RouteAction = z.infer<typeof ActionSchema>;

export const RouteExperienceSchema = z.strictObject({
  path: z.string().regex(/^\/(?:[a-z-]+)?$/),
  group: z.enum(["read", "inspect", "tools", "account"]),
  label: text,
  title: text,
  description: text,
  variant: z.enum(["reading", "reference", "workspace", "custom"]),
  primary: ActionSchema,
  related: z.array(ActionSchema).max(2).optional(),
  demo: z.enum(["publishing", "reviewing"]).optional(),
});

type RouteExperience = z.infer<typeof RouteExperienceSchema>;
const action = (label: string, href: string) => ({ label, href });

const GuidedStopSchema = z.object({
  id: z.enum(["story", "phone", "scoring", "tests"]),
  label: z.string().min(1),
  evidence: z.string().min(1),
  limit: z.string().min(1),
  destination: z.discriminatedUnion("slide", [
    z.object({ slide: z.literal(4), view: z.literal("live"), anchor: z.literal("demo-format") }),
    z.object({ slide: z.literal(7), view: z.enum(["screenshots", "benchmark"]), anchor: z.literal("feedback-view") }),
    z.object({ slide: z.literal(8), view: z.literal("next-tests"), anchor: z.literal("guided-tests") }),
  ]),
});

export const GUIDED_DEMO_STOPS = z.array(GuidedStopSchema).length(4).parse([
  { id: "story", label: "Trace story 340", evidence: "Indexed story and original source", limit: "The words that matched explain inclusion, not whether the argument is right.", destination: { slide: 4, view: "live", anchor: "demo-format" } },
  { id: "phone", label: "Compare the phone captures", evidence: "Paired team captures", limit: "These are prior preview measurements, not measurements of this revision or a classmate retest.", destination: { slide: 7, view: "screenshots", anchor: "feedback-view" } },
  { id: "scoring", label: "Replay the scoring tests", evidence: "Fixed public cases", limit: "Preset expectations are not a blind test or a measure of live ranking.", destination: { slide: 7, view: "benchmark", anchor: "feedback-view" } },
  { id: "tests", label: "Close on proposed tests", evidence: "Proposed checks", limit: "The classmate retest and the 20-story review by both partners are still outstanding.", destination: { slide: 8, view: "next-tests", anchor: "guided-tests" } },
]);

export function guidedDemoHref({ destination: { slide, view, anchor } }: z.infer<typeof GuidedStopSchema>) {
  return `/presentation?slide=${slide}&view=${view}#${anchor}`;
}

export const GUIDED_DEMO_ENTRY = action("Start the guided demo", guidedDemoHref(GUIDED_DEMO_STOPS[0]));

export function guidedDemoStop(slide: number, view: string) {
  return GUIDED_DEMO_STOPS.findIndex(({ destination }) => destination.slide === slide && destination.view === (slide === 4 ? "live" : view));
}

export const RESEARCH_ACTIONS = {
  guide: action("Reading guide", "/analysis"),
  scores: action("Compare scores", "/analysis?tab=worked-examples#examples-heading"),
  inspector: action("Inspect a paper", "/analysis?tab=live-inspector"),
  benchmark: action("Scoring benchmark", "/analysis?tab=sim-loop#scoring-benchmark"),
  glossary: action("How to read index scores", "/analysis#score-guide"),
  compare: action("Compare design decisions", "/compare#areas-heading"),
  scoringComparison: action("Compare scoring methods", "/compare#scoring-methods"),
} as const;

export const ROUTES = {
  home: { path: "/", label: "Research", group: "read", variant: "custom", title: "Research on advanced AI and its risks", description: "Search by topic or keyword, then follow each story back to its source.", primary: action("Search or pick a topic", "/#research-controls") },
  brief: { path: "/brief", label: "Brief", group: "read", variant: "reading", title: "Daily Research Brief", description: "Recent publications to read, with links to their original sources.", primary: action("Read the latest picks", "/brief#daily-heading"), related: [action("Weekly digest", "/brief#weekly-digest"), action("Publishing tools", "/publish")] },
  pulse: { path: "/pulse", label: "Pulse", group: "read", variant: "custom", title: "Superintelligence Pulse", description: "Read evidence notes, editorial analysis, and recorded research runs.", primary: action("Latest research", "/pulse#live-desk"), related: [action("Featured explainer", "/pulse#sample"), action("Run log", "/pulse#desk-run-log")] },
  topicGraph: { path: "/topic-graph", label: "Topic graph", group: "read", variant: "custom", title: "Topic graph", description: "Trace relationships between research topics and compare graph methods on the same map.", primary: action("Inspect the graph result", "/topic-graph#graph-results"), related: [action("Return to research", "/#results")] },
  story: { path: "/stories", label: "Story evidence", group: "read", variant: "custom", title: "Story evidence", description: "Read the source and see why the index classified it this way.", primary: action("Why the index classified it this way", "#assessment"), related: [action("How to read index scores", "/analysis#score-guide")] },
  sources: { path: "/sources", label: "Sources", group: "inspect", variant: "reference", title: "Sources we index", description: "Check feed coverage and status. Multiple listings aren’t independent corroboration.", primary: action("Browse indexed feeds", "/sources#source-directory"), related: [action("Trace automated intake", "/automation"), action("Download source list (OPML)", "/api/sources.opml")] },
  automation: { path: "/automation", label: "Automated intake", group: "inspect", variant: "reference", title: "From sources to scored stories", description: "Follow the scheduled intake job, see how it assesses the backlog, and inspect what the latest run recorded.", primary: action("See recent jobs", "/automation#automation-runs"), related: [action("Open score rules", "/automation#automation-scoring"), action("Open source directory", "/sources")] },
  method: { path: "/review", label: "Method", group: "inspect", variant: "reference", title: "How stories are chosen", description: "See why the index includes or filters stories. Its assessments don’t verify claims.", primary: action("Open the audit ledger", "/review#audit-ledger"), related: [action("How to read index scores", "/analysis#score-guide"), action("Review queue", "/queue")] },
  analysis: { path: "/analysis", label: "Research reading guide", group: "inspect", variant: "reference", title: "How to read the research", description: "Check the publication, the index score, and what each can tell you.", primary: RESEARCH_ACTIONS.scores, related: [RESEARCH_ACTIONS.glossary, action("Trace automated scoring", "/automation#automation-scoring")] },
  queue: { path: "/queue", label: "Review queue", group: "inspect", variant: "workspace", title: "Review queue", description: "Browse flagged stories and settled decisions. Only approved reviewers can submit live verdicts.", primary: action("Try a practice verdict", "/reviewers?track=curator#practice"), related: [action("Audit ledger", "/review#audit-ledger")], demo: "reviewing" },
  reviewers: { path: "/reviewers", label: "Reviewer guide", group: "inspect", variant: "workspace", title: "Review the Research Index", description: "Try two tasks from a reader, evidence, curator, or moderation checklist.", primary: action("Choose a review track", "/reviewers#review-tracks"), related: [action("Demos", "/reviewers#demos")], demo: "reviewing" },
  publish: { path: "/publish", label: "Publish & share", group: "tools", variant: "workspace", title: "Publish & share", description: "Prepare a sourced post or newsletter. Nothing is published automatically.", primary: action("Draft a story post", "/publish#story-post"), related: [action("Weekly newsletter", "/publish#newsletter"), action("Feeds & data", "/publish#syndication")], demo: "publishing" },
  compare: { path: "/compare", label: "Build comparison", group: "tools", variant: "reference", title: "What each build taught us", description: "Compare two builds and see which design decisions the combined index kept or changed.", primary: RESEARCH_ACTIONS.compare, related: [RESEARCH_ACTIONS.scoringComparison, action("Project presentation", "/presentation")] },
  limits: { path: "/limits", label: "Usage limits", group: "tools", variant: "reference", title: "Usage limits", description: "Find account limits for each action. The site-wide AI budget is separate.", primary: action("View limits by tier", "/limits#quota-heading"), related: [action("Research run log", "/pulse#desk-run-log")] },
  presentation: { path: "/presentation", label: "Project presentation", group: "tools", variant: "custom", title: "Project presentation", description: "Eight slides on the index, evidence, and usability testing.", primary: GUIDED_DEMO_ENTRY },
  saved: { path: "/saved", label: "Saved", group: "account", variant: "workspace", title: "Saved stories", description: "Your private reading list.", primary: action("Find more stories", "/#research-controls"), related: [action("Export JSON", "/api/export?format=json"), action("Export CSV", "/api/export?format=csv")] },
  signin: { path: "/signin", label: "Sign in", group: "account", variant: "custom", title: "Sign in", description: "Save or vote on stories with a free index account.", primary: action("Open the moderation sandbox", "/reviewers?track=operator#reviewer-access") },
  signup: { path: "/signup", label: "Join", group: "account", variant: "custom", title: "Create a free account", description: "Save research and vote on stories. No email or payment required.", primary: action("Browse without an account", "/#research-controls") },
} as const satisfies Record<string, RouteExperience>;

export type RouteId = keyof typeof ROUTES;
export const PRIMARY_ROUTES: readonly RouteId[] = ["home", "brief", "topicGraph"];
export const DIRECTORY_GROUPS = ["read", "inspect", "tools"] as const;
export const DIRECTORY_ROUTES = (Object.entries(ROUTES) as [RouteId, RouteExperience][])
  .filter(([id, route]) => id !== "story" && route.group !== "account");
export const SECONDARY_NAV_GROUPS = DIRECTORY_GROUPS.map((group) => ({
  group,
  routes: DIRECTORY_ROUTES.filter(([id, route]) => route.group === group && !PRIMARY_ROUTES.includes(id)),
})).filter(({ routes }) => routes.length > 0);

export function routeForPath(pathname: string): RouteId | undefined {
  if (/^\/stories\/[^/]+\/?$/.test(pathname)) return "story";
  return (Object.keys(ROUTES) as RouteId[]).find((id) => id !== "story" && ROUTES[id].path === pathname);
}

export function primaryRouteForPath(pathname: string): RouteId | undefined {
  const route = routeForPath(pathname);
  if (route === "story") return "home";
  if (route === "automation") return "sources";
  if (route === "analysis" || route === "queue" || route === "reviewers") return "method";
  return route;
}

export function localizeRouteHref(route: RouteId, href: string) {
  const base = ROUTES[route].path;
  return href.startsWith(`${base}#`) ? href.slice(base.length) : href;
}
