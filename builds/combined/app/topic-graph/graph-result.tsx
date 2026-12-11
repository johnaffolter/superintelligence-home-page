import { serializeFeedQuery } from "@/lib/schemas";
import { TOPIC_NEIGHBORS, TOPIC_NODES, topicGraphHref, type GraphState } from "@/lib/topic-graph";
import type { GraphPath, inspectTopicGraph } from "@/lib/topic-graph-algorithms";
import styles from "./topic-graph.module.css";

const nodes = new Map(TOPIC_NODES.map((topic) => [topic.id, topic]));
const label = (id: string) => nodes.get(id)!.label;
const feedHref = (topic: string) => `${serializeFeedQuery({ topic })}#results`;

export function GraphResult({ state, result }: { state: GraphState; result: ReturnType<typeof inspectTopicGraph> }) {
  if (result.method === "astar" || result.method === "qlearning") {
    return <>
      {result.method === "qlearning" ? (
        <p className={styles.note}>Simulated training: {result.goalEpisodes.toLocaleString("en-US")} of {result.episodes.toLocaleString("en-US")} episodes reached the destination, including episodes that started there. A* minimum: {result.baseline?.cost ?? "unreachable"}.</p>
      ) : <p className={styles.note}>{result.expanded} topics expanded by the search.</p>}
      <GraphRoute from={state.from} path={result.path} />
      {result.method === "qlearning" && <a href={topicGraphHref({ ...state, method: "astar" }, true)} className="research-text-link">Inspect the A* route <span aria-hidden="true">→</span></a>}
    </>;
  }

  const sage = result.method === "graphsage" ? result : null;
  if (sage && !sage.anchor.sampled.length) return <p>No adjacent topics are available for this starting topic.</p>;
  return <>
    <p className={styles.note}>{sage ? "Highest cosine similarities between learned group profiles; an indirect suggestion is not a graph edge." : "Top topics by share of the entire walk, excluding your starting topic."}</p>
    <ol className={styles.ranks}>
      {result.scores.filter(({ id }) => id !== state.from).slice(0, 5).map(({ id, score }) => (
        <li key={id}>
          <a href={topicGraphHref({ ...state, from: id }, true)} className="research-text-link">{label(id)}</a>
          <span>{sage ? score.toFixed(3) : `${(score * 100).toFixed(1)}%`}</span>
        </li>
      ))}
    </ol>
    {sage && <p className={styles.note}>Neighbors sampled for {label(state.from)}: {sage.anchor.sampled.map(label).join(" · ")}.</p>}
  </>;
}

function GraphRoute({ from, path }: { from: string; path: GraphPath | null }) {
  if (!path) return <p>No route found. Try another starting topic or destination.</p>;
  if (path.steps.length === 0) return <p>You’re already at <a className="research-text-link" href={feedHref(from)}>{label(from)}</a>. Route cost: 0.</p>;
  return <>
    <p className={styles.routeSummary}><strong>{path.steps.length} {path.steps.length === 1 ? "step" : "steps"}</strong> · Route cost {path.cost}</p>
    <ol className={styles.route} aria-label="Topic route">
      <li className={styles.routeNode}><a href={feedHref(from)} className="research-text-link">{label(from)}</a></li>
      {path.steps.map((step) => <li className={styles.routeStep} key={step.to}>
        <div className={styles.connector}>
          <span className={styles.edgeLabel}>{step.label}</span>
          <span>{step.edge.basis === "ontology" ? "Registry" : "Editorial"} · Cost {step.cost}</span>
          <p>{step.edge.reason}</p>
        </div>
        <div className={styles.routeNode}><a href={feedHref(step.to)} className="research-text-link">{label(step.to)}</a></div>
      </li>)}
    </ol>
  </>;
}

export function TopicNeighborhood({ state }: { state: GraphState }) {
  const anchor = nodes.get(state.from)!;
  const adjacent = TOPIC_NEIGHBORS.get(anchor.id) ?? [];
  return <aside className={styles.panel} aria-labelledby="neighborhood-heading">
    <h2 id="neighborhood-heading">Direct connections</h2>
    <div className={styles.origin}>
      <span>{anchor.kind === "root" ? "Root topic" : "Subtopic"}</span>
      <strong>{anchor.label}</strong>
    </div>
    {adjacent.length ? <ul className={styles.branches}>
      {adjacent.map((edge) => <li key={edge.to}>
        <a href={topicGraphHref({ ...state, from: edge.to }, true)}>
          <span>{edge.label}</span>
          <strong>{label(edge.to)}</strong>
          <span>{edge.edge.basis === "ontology" ? "Registry" : "Editorial"} · {edge.edge.reason}</span>
        </a>
      </li>)}
    </ul> : <p className={styles.note}>This topic has no direct connections in the map.</p>}
    <a className="research-text-link" href={feedHref(anchor.id)}>Browse {anchor.label} stories <span aria-hidden="true">→</span></a>
  </aside>;
}
