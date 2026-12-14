import { z } from "zod";
import { BROWSE_TOPIC_GROUPS, getBrowseTopic, normalizeTopicFilter } from "./ontology";
import { ONTOLOGY_TOPICS } from "./ontology-data";

export const GRAPH_VERSION = "combined-topic-graph-v1";
export const TOPIC_GRAPH_ANCHOR = "graph-results";

const RelationSchema = z.enum(["subtopic-of", "measured-by", "constrains", "informs", "evaluates", "investigates"]);
type Relation = z.infer<typeof RelationSchema>;
const RELATIONS: Record<Relation, { forward: string; reverse: string; cost: number }> = {
  "subtopic-of": { forward: "is a subtopic of", reverse: "includes the subtopic", cost: 1 },
  "measured-by": { forward: "can be studied using", reverse: "can help study", cost: 2 },
  constrains: { forward: "can constrain", reverse: "can be constrained by", cost: 2 },
  informs: { forward: "can inform", reverse: "can be informed by", cost: 2 },
  evaluates: { forward: "can evaluate", reverse: "can be evaluated by", cost: 2 },
  investigates: { forward: "can help investigate", reverse: "can be investigated with", cost: 2 },
};

const EdgeSchema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  relation: RelationSchema,
  basis: z.enum(["ontology", "editorial"]),
  reason: z.string().min(1),
});
type Edge = z.infer<typeof EdgeSchema>;
export type Traversal = { from: string; to: string; label: string; cost: number; reversed: boolean; edge: Edge };

const editorialEdges = [
  ["capabilities-agi", "automating-ai-research", "measured-by", "Research tasks test a particular capability: whether systems can complete parts of an AI research cycle."],
  ["compute-scaling", "capabilities-agi", "constrains", "Training and inference budgets bound which capability experiments can be run."],
  ["capabilities-agi", "forecasting-timelines", "informs", "Measured progress can inform a forecast, but it does not establish an arrival date."],
  ["automating-ai-research", "recursive-self-improvement", "informs", "Automating a research step is relevant to self-improvement; it does not demonstrate that improvements compound."],
  ["interpretability", "alignment", "investigates", "Inspecting model internals can test hypotheses about alignment; it cannot guarantee aligned behavior."],
  ["alignment", "safety-risk", "informs", "Evidence about model objectives and oversight can inform risk assessment."],
  ["safety-risk", "governance-policy", "informs", "Risk assessments can inform what regulators and institutions require."],
  ["safety-risk", "capabilities-agi", "evaluates", "Safety evaluations test some frontier capabilities under explicit conditions, not general intelligence as a whole."],
  ["forecasting-timelines", "governance-policy", "informs", "Forecasts can inform planning horizons, not mandate a particular policy."],
  ["self-improvement-memory", "automating-ai-research", "informs", "Recording failed and retained changes can help structure repeated research trials."],
  ["cot-monitoring", "ai-control", "informs", "Monitoring reasoning traces can be one input to a control evaluation, but does not guarantee that behavior is visible or safe."],
  ["scalable-oversight-sub", "safety-risk", "informs", "Oversight techniques can inform safety assessments, but their effectiveness depends on the task and conditions."],
  ["deception-scheming", "ai-control", "informs", "Tests for deceptive behavior can inform evaluations of control, but passing one test does not establish safety."],
  ["frontier-hardware", "automating-ai-research", "constrains", "Available computing infrastructure can limit the scale and pace of automated research experiments."],
  ["long-horizon-agents", "safety-risk", "informs", "Assessments of sustained autonomous activity can inform risk analysis under specified conditions."],
  ["reasoning", "automating-ai-research", "informs", "Reasoning and theorem-proving systems can contribute to research tasks, without demonstrating end-to-end research autonomy."],
  ["synthetic-self-play", "capabilities-agi", "informs", "Self-play is one training approach whose results may inform capability assessments; it does not establish general intelligence."],
].map(([from, to, relation, reason]) => ({ from, to, relation, reason, basis: "editorial" }));

const groupForRoot = new Map<string, number>(BROWSE_TOPIC_GROUPS.flatMap((group, i) => group.topics.map((id) => [id, i] as const)));
export const TOPIC_NODES = ONTOLOGY_TOPICS.map((topic) => {
  const browse = getBrowseTopic(topic.id)!;
  return { ...browse, parentId: topic.parent ?? null, kind: topic.parent ? "subtopic" : "root", group: groupForRoot.get(browse.rootId)!, phrases: topic.canonicalPhrases, extendedTerms: topic.extendedTerms ?? [] };
});

const nodeIds = new Set(TOPIC_NODES.map((node) => node.id));
const pairs = new Set<string>();
export const TOPIC_EDGES = z.array(EdgeSchema).parse([
  ...ONTOLOGY_TOPICS.flatMap(({ id, parent }) => parent ? [{
    from: id, to: parent, relation: "subtopic-of", basis: "ontology", reason: "Parent relationship in the topic registry.",
  }] : []),
  ...editorialEdges,
]).map((edge) => {
  const pair = [edge.from, edge.to].sort().join(":");
  if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to) || edge.from === edge.to || pairs.has(pair)) {
    throw new Error(`Invalid topic relationship: ${pair}`);
  }
  pairs.add(pair);
  return edge;
});

export const TOPIC_NEIGHBORS = new Map<string, Traversal[]>(TOPIC_NODES.map(({ id }) => [id, []]));
for (const edge of TOPIC_EDGES) {
  const { from, to, relation } = edge;
  const { forward, reverse, cost } = RELATIONS[relation];
  TOPIC_NEIGHBORS.get(from)!.push({ from, to, label: forward, cost, reversed: false, edge });
  TOPIC_NEIGHBORS.get(to)!.push({ from: to, to: from, label: reverse, cost, reversed: true, edge });
}

export const GRAPH_METHODS = {
  pagerank: {
    label: "PageRank",
    title: "Find well-connected topics",
    description: "A weighted random walk restarts mostly at your starting topic. Higher graph rank means more connected in this map, not better evidence or more recent news.",
    citation: "Brin & Page · Anatomy of a Large-Scale Hypertextual Web Search Engine, 1998",
    url: "https://doi.org/10.1016/S0169-7552(98)00110-X",
  },
  graphsage: {
    label: "GraphSAGE-inspired",
    title: "Compare topic neighborhoods",
    description: "A simplified GraphSAGE-inspired classifier averages selected neighbors’ phrase features, then learns the editorial groups using a linear softmax model. Cosine similarity compares its predicted group profiles, not learned graph embeddings. It is trained and evaluated on the same map; similarity is exploratory, not evidence of accuracy.",
    citation: "Hamilton, Ying & Leskovec · NeurIPS, 2017",
    url: "https://arxiv.org/abs/1706.02216",
  },
  astar: {
    label: "A* search",
    title: "Find a path between two topics",
    description: "Find the lowest-cost path. Registry edges cost 1; editorial edges cost 2. The minimum number of remaining hops is a lower bound on cost. An editorial connection is not a causal or citation claim.",
    citation: "Hart, Nilsson & Raphael · IEEE, 1968",
    url: "https://doi.org/10.1109/TSSC.1968.300136",
  },
  qlearning: {
    label: "Q-learning",
    title: "Compare a simulated route",
    description: "A tabular learner explores the same map, paying the edge cost at each step until it reaches the destination. Compare its learned route with the A* minimum. It uses no visitor behavior or live rewards.",
    citation: "Watkins & Dayan · Machine Learning, 1992",
    url: "https://www.gatsby.ucl.ac.uk/~dayan/papers/wd92.html",
  },
} as const;

const StateSchema = z.object({
  from: z.string().max(120).transform(normalizeTopicFilter).refine((id) => nodeIds.has(id)).catch("alignment"),
  to: z.string().max(120).transform(normalizeTopicFilter).refine((id) => nodeIds.has(id)).catch("governance-policy"),
  method: z.enum(["pagerank", "graphsage", "astar", "qlearning"]).catch("astar"),
  layout: z.enum(["families", "circle", "neighborhood"]).catch("families"),
  emphasis: z.enum(["balanced", "focus", "connections"]).catch("balanced"),
});
export type GraphState = z.infer<typeof StateSchema>;
export const GRAPH_VIEW_PRESETS = [
  { label: "Family overview", layout: "families", emphasis: "balanced" },
  { label: "Family connections", layout: "families", emphasis: "connections" },
  { label: "Circle overview", layout: "circle", emphasis: "balanced" },
  { label: "Circle connections", layout: "circle", emphasis: "connections" },
  { label: "Focus neighborhood", layout: "neighborhood", emphasis: "focus" },
  { label: "Neighborhood connections", layout: "neighborhood", emphasis: "connections" },
] as const satisfies readonly ({ label: string } & Pick<GraphState, "layout" | "emphasis">)[];

export const GRAPH_PRESETS = [
  { label: "From Alignment to policy", state: { from: "alignment", to: "governance-policy", method: "astar" } },
  { label: "From compute to research", state: { from: "compute-scaling", to: "automating-ai-research", method: "astar" } },
  { label: "From memory to research", state: { from: "self-improvement-memory", to: "automating-ai-research", method: "qlearning" } },
] as const satisfies readonly { label: string; state: Pick<GraphState, "from" | "to" | "method"> }[];

export function parseGraphState(raw: Record<string, unknown>) {
  return StateSchema.parse({ from: raw.from, to: raw.to, method: raw.method, layout: raw.layout, emphasis: raw.emphasis });
}

export function topicGraphHref(state: Partial<GraphState> = {}, anchor = false) {
  const params = new URLSearchParams(Object.entries(state));
  return `/topic-graph${params.size ? `?${params}` : ""}${anchor ? `#${TOPIC_GRAPH_ANCHOR}` : ""}`;
}
