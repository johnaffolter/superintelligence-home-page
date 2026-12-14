import { GRAPH_METHODS, GRAPH_VERSION, TOPIC_EDGES, TOPIC_NEIGHBORS, TOPIC_NODES, type GraphState, type Traversal } from "./topic-graph";
import { BROWSE_TOPIC_GROUPS } from "./ontology";

const ids = TOPIC_NODES.map(({ id }) => id);
const neighbors = (id: string) => TOPIC_NEIGHBORS.get(id) ?? [];
const byScore = (a: { id: string; score: number }, b: { id: string; score: number }) => b.score - a.score || a.id.localeCompare(b.id);
const PAGE_RANK = { damping: 0.85, anchorMass: 0.8, iterations: 100 } as const;
const SAGE = { epochs: 180, rate: 0.12, featureBuckets: 24, fanOut: 6 } as const;
const LEARNER = { seed: 340, episodes: 1500, alpha: 0.3, gamma: 0.95, epsilon: 0.22, stepLimit: 48 } as const;

export type GraphPath = { steps: Traversal[]; cost: number };

export function personalizedPageRank(start: string) {
  const { damping, anchorMass, iterations } = PAGE_RANK;
  const teleport = new Map(ids.map((id) => [id, (1 - anchorMass) / ids.length + (id === start ? anchorMass : 0)]));
  let rank = new Map(teleport);
  for (let i = 0; i < iterations; i++) {
    const next = new Map(ids.map((id) => [id, (1 - damping) * teleport.get(id)!]));
    for (const id of ids) {
      const edges = neighbors(id);
      const mass = damping * rank.get(id)!;
      const totalWeight = edges.reduce((total, edge) => total + 1 / edge.cost, 0);
      if (totalWeight === 0) {
        for (const target of ids) next.set(target, next.get(target)! + mass * teleport.get(target)!);
      } else {
        for (const { to, cost } of edges) next.set(to, next.get(to)! + mass / (cost * totalWeight));
      }
    }
    rank = next;
  }
  return Array.from(rank, ([id, score]) => ({ id, score })).sort(byScore);
}

function backtrack(goal: string, cameFrom: Map<string, Traversal>, cost: number): GraphPath {
  const steps: Traversal[] = [];
  let cursor = goal;
  while (cameFrom.has(cursor)) {
    const step = cameFrom.get(cursor)!;
    steps.push(step);
    cursor = step.from;
  }
  return { steps: steps.reverse(), cost };
}

function goalHops(goal: string) {
  const hops = new Map([[goal, 0]]);
  const queue = [goal];
  for (const id of queue) {
    for (const { to } of neighbors(id)) {
      if (hops.has(to)) continue;
      hops.set(to, hops.get(id)! + 1);
      queue.push(to);
    }
  }
  return hops;
}

export function aStar(start: string, goal: string) {
  const hops = goalHops(goal);
  if (!hops.has(start)) return { path: null, expanded: 0 };
  const pending = new Set([start]);
  const cost = new Map([[start, 0]]);
  const previous = new Map<string, Traversal>();
  let expanded = 0;
  const priority = (id: string) => cost.get(id)! + hops.get(id)!;
  while (pending.size) {
    const id = Array.from(pending).sort((a, b) => priority(a) - priority(b) || a.localeCompare(b))[0];
    pending.delete(id);
    if (id === goal) return { path: backtrack(goal, previous, cost.get(goal)!), expanded };
    expanded++;
    for (const step of neighbors(id)) {
      const candidate = cost.get(id)! + step.cost;
      if (candidate >= (cost.get(step.to) ?? Infinity)) continue;
      cost.set(step.to, candidate);
      previous.set(step.to, step);
      pending.add(step.to);
    }
  }
  return { path: null, expanded };
}

function randomSequence(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

export function learnRoute(start: string, goal: string) {
  const { seed, episodes, alpha, gamma, epsilon, stepLimit } = LEARNER;
  const random = randomSequence(seed);
  const actions = new Map(ids.map((id) => [id, neighbors(id).slice().sort((a, b) => a.to.localeCompare(b.to))]));
  const q = new Map<Traversal, number>();
  const value = (action: Traversal) => q.get(action) ?? 0;
  const best = (id: string) => actions.get(id)?.reduce<Traversal | null>((winner, action) => !winner || value(action) > value(winner) ? action : winner, null) ?? null;
  let goalEpisodes = 0;
  for (let episode = 0; episode < episodes; episode++) {
    let id = ids[episode % ids.length];
    for (let i = 0; i < stepLimit && id !== goal; i++) {
      const choices = actions.get(id)!;
      if (!choices.length) break;
      const action = random() < epsilon ? choices[Math.floor(random() * choices.length)] : best(id)!;
      const next = action.to === goal ? null : best(action.to);
      const before = value(action);
      q.set(action, before + alpha * (-action.cost + gamma * (next ? value(next) : 0) - before));
      id = action.to;
    }
    if (id === goal) goalEpisodes++;
  }
  const steps: Traversal[] = [];
  const visited = new Set<string>();
  let id = start;
  while (id !== goal && !visited.has(id)) {
    visited.add(id);
    const action = best(id);
    if (!action || !q.has(action)) break;
    steps.push(action);
    id = action.to;
  }
  return { goalEpisodes, episodes, path: id === goal ? { steps, cost: steps.reduce((total, step) => total + step.cost, 0) } : null };
}

function topicFeatures({ kind, label, phrases }: typeof TOPIC_NODES[number]) {
  const features = Array<number>(SAGE.featureBuckets).fill(0);
  const tokens = new Set([label, ...phrases].join(" ").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);
  for (const token of tokens) {
    const hash = Array.from(token).reduce((value, character) => Math.imul(value, 31) + character.codePointAt(0)!, 0);
    features[(hash >>> 0) % features.length] += 1 / Math.max(1, tokens.size);
  }
  return [kind === "root" ? 1 : 0, ...features];
}

function softmax(logits: number[]) {
  const offset = Math.max(...logits);
  const exp = logits.map((value) => Math.exp(value - offset));
  const total = exp.reduce((sum, value) => sum + value, 0);
  return exp.map((value) => value / total);
}

function fitMeanSage() {
  const { epochs, rate, fanOut } = SAGE;
  const features = new Map(TOPIC_NODES.map((node) => [node.id, topicFeatures(node)]));
  const samples = TOPIC_NODES.map(({ id, group }) => {
    const own = features.get(id)!;
    const adjacent = neighbors(id).slice().sort((a, b) => a.cost - b.cost || a.to.localeCompare(b.to)).slice(0, fanOut);
    const mean = own.map((_, i) => adjacent.reduce((sum, { to }) => sum + features.get(to)![i], 0) / Math.max(1, adjacent.length));
    return { id, group, input: [1, ...own, ...mean], sampled: adjacent.map(({ to }) => to) };
  });
  const weights = BROWSE_TOPIC_GROUPS.map(() => samples[0].input.map(() => 0));
  const predict = (input: number[]) => softmax(weights.map((row) => row.reduce((sum, w, i) => sum + w * input[i], 0)));
  for (let epoch = 0; epoch < epochs; epoch++) {
    for (const { input, group } of samples) {
      const scores = predict(input);
      weights.forEach((row, k) => {
        const error = Number(k === group) - scores[k];
        for (let i = 0; i < row.length; i++) row[i] += rate * error * input[i];
      });
    }
  }
  return samples.map(({ id, sampled, input }) => ({ id, sampled, profile: predict(input) }));
}

let fitted: ReturnType<typeof fitMeanSage> | undefined;
export function sageNeighbors(start: string) {
  const examples = fitted ??= fitMeanSage();
  const seed = examples.find(({ id }) => id === start)!;
  const scores = examples.map(({ id, profile, sampled }) => ({
    id, profile, sampled, score: Math.min(1, profile.reduce((dot, value, i) => dot + value * seed.profile[i], 0) / (Math.hypot(...profile) * Math.hypot(...seed.profile))),
  })).sort(byScore);
  return { anchor: seed, scores, groups: BROWSE_TOPIC_GROUPS.map(({ id, label }) => ({ id, label })) };
}

export function inspectTopicGraph(state: GraphState) {
  const { from, to, method } = state;
  switch (method) {
    case "pagerank": return { method, parameters: PAGE_RANK, scores: personalizedPageRank(from) };
    case "graphsage": return { method, parameters: SAGE, ...sageNeighbors(from) };
    case "astar": return { method, parameters: { heuristic: "remaining-unweighted-hops" }, ...aStar(from, to) };
    case "qlearning": return { method, parameters: LEARNER, ...learnRoute(from, to), baseline: aStar(from, to).path };
  }
}

export function topicGraphReceipt(state: GraphState, result = inspectTopicGraph(state)) {
  return {
    schemaVersion: GRAPH_VERSION,
    state,
    source: "Curated Combined ontology map; not a citation or live-activity graph",
    layout: {
  method: state.layout === "families" ? "fixed-editorial-family-arrangement" : state.layout === "circle" ? "fixed-circle-arrangement" : "focus-and-direct-neighbors-arrangement",
  emphasis: state.emphasis,
  interpretation: "Positions are arranged for readability; in the neighborhood view only direct connections are grouped around the focus. Distance and depth do not measure similarity. This is not a UMAP projection or a graph of resolved entities.",
    },
    methodReference: GRAPH_METHODS[state.method].url,
    nodes: TOPIC_NODES,
    edges: TOPIC_EDGES,
    result,
  };
}
