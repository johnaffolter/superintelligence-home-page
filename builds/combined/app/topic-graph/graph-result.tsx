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
      {result.scores.filter(({ id }) => id !== state.from).slice(0, 5).map(({ id, score }) => {
        const direct = TOPIC_NEIGHBORS.get(state.from)?.find((edge) => edge.to === id);
        return <li key={id}>
          <a href={topicGraphHref({ ...state, from: id }, true)} className="research-text-link">{label(id)}</a>
          <span>{direct ? "Direct" : "Indirect"} · {sage ? score.toFixed(3) : `${(score * 100).toFixed(1)}%`}</span>
        </li>;
      })}
    </ol>
    {result.scores.filter(({ id }) => id !== state.from).length > 5 && <details className={styles.mapDetails}>
      <summary>See remaining ranked topics</summary>
      <ol className={styles.ranks} start={6}>
        {result.scores.filter(({ id }) => id !== state.from).slice(5).map(({ id, score }) => <li key={id}>
          <a href={topicGraphHref({ ...state, from: id }, true)} className="research-text-link">{label(id)}</a>
          <span>{TOPIC_NEIGHBORS.get(state.from)?.some((edge) => edge.to === id) ? "Direct" : "Indirect"} · {sage ? score.toFixed(3) : `${(score * 100).toFixed(1)}%`}</span>
        </li>)}
      </ol>
    </details>}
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
  const registryCount = adjacent.filter((edge) => edge.edge.basis === "ontology").length;
  const editorialCount = adjacent.length - registryCount;
  return <section className={styles.map} aria-labelledby="topic-map">
    <div className={styles.mapHeading}>
      <div>
        <p className={styles.eyebrow}>Your topic neighborhood</p>
        <h2 id="topic-map" className="research-anchor" tabIndex={-1}>Connections to {anchor.label}</h2>
        <p>Choose a connected topic to recenter the map. Each branch describes one direct relationship.</p>
      </div>
      <a className="research-text-link" href={feedHref(anchor.id)}>Read {anchor.label} stories <span aria-hidden="true">→</span></a>
    </div>
    <details className={styles.mapDetails}>
      <summary>Topic definition and matching terms</summary>
      <p>{anchor.description ?? `This ${anchor.kind} is part of the ${label(anchor.rootId)} topic family in the index.`}</p>
      <p><strong>Taxonomy:</strong> {anchor.parentId ? <>Subtopic of <a href={`${topicGraphHref({ ...state, from: anchor.parentId })}#topic-map`}>{label(anchor.parentId)}</a>.</> : "Top-level topic."} {anchor.aliases.length ? <>Browse aliases: {anchor.aliases.join(", ")}.</> : null}</p>
      <p><strong>Canonical matching phrases:</strong> {anchor.phrases.join(" · ") || "None recorded."}</p>
      {anchor.extendedTerms.length > 0 && <p><strong>Additional matching patterns:</strong> {anchor.extendedTerms.join(" · ")}. An asterisk means a word-prefix wildcard, not an exact phrase.</p>}
      <p>These terms are rules for finding possible mentions in indexed titles and summaries, not complete definitions or proof of a claim. Some topics require additional context; a subtopic match can also contribute to its parent.</p>
    </details>
    <div className={styles.mapCanvas}>
      <div className={styles.mapOrigin}>
        <span>FOCUS · {anchor.kind === "root" ? "TOPIC" : "SUBTOPIC"}</span>
        <strong>{anchor.label}</strong>
        <span>{adjacent.length} direct {adjacent.length === 1 ? "connection" : "connections"}</span>
      </div>
      {adjacent.length ? <ul className={styles.mapBranches} aria-label={`Direct connections to ${anchor.label}`}>
        {adjacent.map((edge) => {
          const related = nodes.get(edge.to)!;
          const detailId = `connection-${related.id}`;
          return <li key={edge.to}>
            <a className={styles.mapNode} href={`${topicGraphHref({ ...state, from: edge.to })}#topic-map`}>
              <span className={styles.mapRelation}>{edge.label}</span>
              <strong>{related.label} <span aria-hidden="true">↗</span></strong>
              <span>{edge.edge.basis === "ontology" ? "Topic hierarchy" : "Editorial connection"}</span>
            </a>
            <button className={styles.inspectConnection} type="button" popoverTarget={detailId}>Inspect connection<span className="sr-only"> to {related.label}</span></button>
            <div className={styles.connectionPopover} id={detailId} popover="auto" aria-labelledby={`${detailId}-heading`}>
              <div className={styles.popoverHeading}><p className={styles.eyebrow}>Connection details</p><button type="button" popoverTarget={detailId} popoverTargetAction="hide" aria-label="Close connection details">Close</button></div>
              <h3 id={`${detailId}-heading`}>{anchor.label} → {related.label}</h3>
              <p><strong>Relationship:</strong> {edge.label}</p>
              <p><strong>Basis:</strong> {edge.edge.basis === "ontology" ? "Topic hierarchy" : "Editorial connection"} · <strong>Route cost:</strong> {edge.cost}</p>
              <p>{edge.edge.reason}</p>
              <p><strong>Topic family:</strong> {label(related.rootId)} · <strong>Direct connections:</strong> {TOPIC_NEIGHBORS.get(related.id)?.length ?? 0}</p>
              <p><strong>Matching phrases:</strong> {related.phrases.join(" · ") || "None recorded."}</p>
              <p className={styles.note}>This describes the index, not a citation or proof of a claim.</p>
              <a className="research-text-link" href={`${topicGraphHref({ ...state, from: related.id })}#topic-map`}>Explore {related.label} <span aria-hidden="true">→</span></a>
            </div>
          </li>;
        })}
      </ul> : <p className={styles.note}>This topic has no direct connections in the map. Choose another topic above.</p>}
    </div>
    <details className={styles.mapDetails}>
      <summary>Why these connections? <span>{registryCount} hierarchy · {editorialCount} editorial</span></summary>
      <p>Hierarchy links come from the topic registry. Editorial links are curated relationships between ideas, not verified claims or citations.</p>
      <ul className={styles.connectionReasons}>
        {adjacent.map((edge) => <li key={edge.to}><strong>{label(edge.to)}</strong><span>{edge.edge.reason}</span></li>)}
      </ul>
    </details>
  </section>;
}
