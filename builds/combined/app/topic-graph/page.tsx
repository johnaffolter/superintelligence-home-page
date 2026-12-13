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
        <h1>Topic graph</h1>
        <p>{TOPIC_NODES.length} topics · {TOPIC_EDGES.length} connections. Not a ranking of stories. <a href="#graph-references">How connections are defined</a></p>
        <a className="research-text-link" href={`${serializeFeedQuery({ topic: state.from })}#results`}>Read stories in {TOPIC_NODES.find(({ id }) => id === state.from)?.label} <span aria-hidden="true">→</span></a>
      </header>

      <nav aria-label="Graph methods" className={styles.methods}>
        {(Object.keys(GRAPH_METHODS) as (keyof typeof GRAPH_METHODS)[]).map((key) => (
          <a key={key} href={topicGraphHref({ ...state, method: key })} aria-current={key === state.method ? "page" : undefined}>{GRAPH_METHODS[key].label}</a>
        ))}
      </nav>

      <section className={styles.controlPanel} aria-labelledby="graph-controls-heading">
        <h2 id="graph-controls-heading">{method.title}</h2>
        <form className={styles.controls} action={`/topic-graph#${TOPIC_GRAPH_ANCHOR}`} method="get">
          <input type="hidden" name="method" value={state.method} />
          <TopicSelect name="from" label="Starting topic" value={state.from} />
          {hasTarget ? <TopicSelect name="to" label="Destination topic" value={state.to} /> : <input type="hidden" name="to" value={state.to} />}
          <button type="submit" className="btn-primary">Run {method.label}</button>
        </form>
        <details className={styles.tools}>
          <summary>Presets &amp; export</summary>
          <nav className={styles.actions} aria-label="Graph presets">
            {GRAPH_PRESETS.map(({ label, state: preset }) => <a className="research-text-link" key={label} href={topicGraphHref(preset, true)}>{label}</a>)}
          </nav>
          <div className={styles.actions} role="group" aria-label="Graph view and export">
            <a className="research-text-link" href={topicGraphHref()}>Reset graph</a>
            <CopyLinkButton key={href} relativeHref={href} />
            <a className="btn-secondary" href={download} download="combined-topic-graph.json">Download graph JSON</a>
          </div>
        </details>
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
        <summary>Method, references &amp; limits</summary>
        <p id="graph-references" className="research-anchor" tabIndex={-1}>{method.description} <a href={method.url}>{method.citation}</a></p>
        <p>Registry links follow the topic hierarchy. Editorial links describe related ideas, not verified claims or cause and effect.</p>
        <ul>
          {Object.values(GRAPH_METHODS).filter(({ label }) => label !== method.label).map(({ label, citation, url }) => <li key={label}><a href={url} className="research-text-link">{label}: {citation} <span aria-hidden="true">↗</span></a></li>)}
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
