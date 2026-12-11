import type { Metadata } from "next";
import { CopyLinkButton } from "@/components/copy-link-button";
import { StreamedAnchorFocus } from "@/components/streamed-anchor-focus";
import { BROWSE_TOPIC_GROUPS } from "@/lib/ontology";
import { serializeFeedQuery } from "@/lib/schemas";
import { GRAPH_METHODS, GRAPH_PRESETS, TOPIC_EDGES, TOPIC_GRAPH_ANCHOR, TOPIC_NODES, parseGraphState, topicGraphHref } from "@/lib/topic-graph";
import { inspectTopicGraph, topicGraphReceipt } from "@/lib/topic-graph-algorithms";
import { GraphResult, TopicNeighborhood } from "./graph-result";
import styles from "./topic-graph.module.css";

export const metadata: Metadata = {
  title: "Topic graph",
  description: "Trace the relationships between Combined’s research topics and compare four graph methods on the same map.",
};

export default async function TopicGraphPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const state = parseGraphState(await searchParams);
  const result = inspectTopicGraph(state);
  const method = GRAPH_METHODS[state.method];
  const href = topicGraphHref(state, true);
  const download = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(topicGraphReceipt(state, result), null, 2))}`;
  const hasTarget = result.method === "astar" || result.method === "qlearning";

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <a className="research-text-link" href={`${serializeFeedQuery({ topic: state.from })}#results`}>← Read stories in this topic</a>
        <p className="mono-kicker font-mono">Research index / {TOPIC_NODES.length} topics · {TOPIC_EDGES.length} relationships</p>
        <h1>Topic graph</h1>
        <p>Trace a reading path through the topic registry. The map describes how ideas relate; it does not establish causation, check evidence, or rank stories.</p>
      </header>

      <nav aria-label="Graph methods" className={styles.methods}>
        {(Object.keys(GRAPH_METHODS) as (keyof typeof GRAPH_METHODS)[]).map((key) => (
          <a key={key} href={topicGraphHref({ ...state, method: key })} aria-current={key === state.method ? "page" : undefined}>{GRAPH_METHODS[key].label}</a>
        ))}
      </nav>

      <section className={styles.controlPanel} aria-labelledby="graph-controls-heading">
        <h2 id="graph-controls-heading">{method.title}</h2>
        <p>{method.description}</p>
        <form className={styles.controls} action={`/topic-graph#${TOPIC_GRAPH_ANCHOR}`} method="get">
          <input type="hidden" name="method" value={state.method} />
          <TopicSelect name="from" label="Starting topic" value={state.from} />
          {hasTarget ? <TopicSelect name="to" label="Destination topic" value={state.to} /> : <input type="hidden" name="to" value={state.to} />}
          <button type="submit" className="btn-primary">Run {method.label}</button>
        </form>
        <nav className={styles.actions} aria-label="Graph reading presets and export">
          {GRAPH_PRESETS.map(({ label, state: preset }) => <a className="research-text-link" key={label} href={topicGraphHref(preset, true)}>{label}</a>)}
          <a className="research-text-link" href={topicGraphHref()}>Reset graph</a>
          <CopyLinkButton key={href} relativeHref={href} />
          <a className="btn-secondary" href={download} download="combined-topic-graph.json">Download graph JSON</a>
        </nav>
      </section>

      <StreamedAnchorFocus targets={[TOPIC_GRAPH_ANCHOR]} />
      <div className={styles.workspace}>
        <section aria-labelledby={TOPIC_GRAPH_ANCHOR} className={styles.panel}>
          <h2 id={TOPIC_GRAPH_ANCHOR} className="research-anchor" tabIndex={-1}>{method.label} result</h2>
          <GraphResult state={state} result={result} />
        </section>
        <TopicNeighborhood state={state} />
      </div>
      <details className={styles.sources}>
        <summary>Algorithm references and limits</summary>
        <p>These papers explain the methods, not the claims or edges in this graph. Registry edges follow the topic hierarchy. The cross-topic links are editorial readings and can be traversed in either direction, with a reversed label where needed.</p>
        <ul>
          {Object.values(GRAPH_METHODS).map(({ label, citation, url }) => <li key={label}><a href={url} className="research-text-link">{label}: {citation} <span aria-hidden="true">↗</span></a></li>)}
        </ul>
      </details>
    </div>
  );
}

function TopicSelect({ label, name, value }: { label: string; name: "from" | "to"; value: string }) {
  return <label className="control-field">
    <span className="field-caption">{label}</span>
    <select name={name} defaultValue={value} key={value}>
      {BROWSE_TOPIC_GROUPS.map((group, index) => (
        <optgroup key={group.id} label={group.label}>
          {TOPIC_NODES.filter((node) => node.group === index).sort((a, b) => a.label.localeCompare(b.label)).map((node) => <option key={node.id} value={node.id}>{node.label}</option>)}
        </optgroup>
      ))}
    </select>
  </label>;
}
