import type { Metadata } from "next";
import { Suspense } from "react";
import { CopyLinkButton } from "@/components/copy-link-button";
import { StreamedAnchorFocus } from "@/components/streamed-anchor-focus";
import { BROWSE_TOPIC_GROUPS } from "@/lib/ontology";
import { GRAPH_METHODS, GRAPH_PRESETS, GRAPH_VIEW_PRESETS, TOPIC_EDGES, TOPIC_GRAPH_ANCHOR, TOPIC_NEIGHBORS, TOPIC_NODES, parseGraphState, topicGraphHref } from "@/lib/topic-graph";
import { inspectTopicGraph, topicGraphReceipt } from "@/lib/topic-graph-algorithms";
import { GraphResult, TopicNeighborhood } from "./graph-result";
import { TopicUniverse } from "./topic-universe";
import { ConversationMap } from "./conversation-map";
import { TopicStories } from "./topic-stories";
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
        <p className={styles.eyebrow}>Explore the research index</p>
        <h1>See how topics connect.</h1>
        <p>Explore a map of {TOPIC_NODES.length} research topics and {TOPIC_EDGES.length} curated connections. Choose a topic, then follow a connection to explore its neighborhood.</p>
        <p className={styles.caveat}>Connections describe the index’s topic structure—not citations, evidence strength, or proof of cause and effect. <a href="#graph-references">About this map</a></p>
      </header>

      <nav aria-label="On this page" className={styles.pageNav}>
        <a href="#conversation-map-heading">Your material</a>
        <a href="#universe-heading">Full map</a>
        <a href="#topic-map">Connections</a>
        <a href="#topic-stories">Stories</a>
        <a href="#graph-analysis-heading">Methods</a>
        <a href="#graph-references">References &amp; limits</a>
      </nav>

      <section className={styles.controlPanel} aria-labelledby="graph-controls-heading">
        <h2 id="graph-controls-heading">Choose where to explore</h2>
        <form className={styles.controls} action={`/topic-graph#topic-map`} method="get">
          <input type="hidden" name="method" value={state.method} />
          <input type="hidden" name="to" value={state.to} />
          <input type="hidden" name="layout" value={state.layout} />
          <input type="hidden" name="emphasis" value={state.emphasis} />
          <TopicSelect name="from" label="Focus topic" value={state.from} />
          <button type="submit" className="btn-primary">Explore topic</button>
        </form>
      </section>

      <section className={styles.overview} aria-labelledby="universe-heading">
        <div className={styles.overviewIntro}>
          <div><p className={styles.eyebrow}>The complete map</p><h2 id="universe-heading" className="research-anchor" tabIndex={-1}>A wider view of the ideas</h2><p>See every topic and relationship in the index. Select a point or browse the complete topic list to explore its connections.</p><p>Choose a view below. In the neighborhood view, direct connections form the inner ring. Distance and depth do not measure similarity; this is not a UMAP projection or a graph of resolved entities.</p></div>
          <div className={styles.mapCount}><strong>{TOPIC_NODES.length}</strong><span>topics</span><strong>{TOPIC_EDGES.length}</strong><span>connections</span></div>
        </div>
        <div className={styles.viewPresets}>
          <div><h3>View presets</h3><p>Switch the arrangement and emphasis without changing your focus topic or method.</p></div>
          <nav aria-label="Map view presets">
            {GRAPH_VIEW_PRESETS.map(({ label, layout, emphasis }) => <a key={label} href={`${topicGraphHref({ ...state, layout, emphasis })}#universe-heading`} aria-current={state.layout === layout && state.emphasis === emphasis ? "true" : undefined}>{label}</a>)}
          </nav>
        </div>
        <form className={styles.viewControls} action="/topic-graph#universe-heading" method="get">
          <input type="hidden" name="from" value={state.from} /><input type="hidden" name="to" value={state.to} /><input type="hidden" name="method" value={state.method} />
          <label>Arrangement<select name="layout" defaultValue={state.layout}><option value="families">Editorial families</option><option value="circle">All topics in a circle</option><option value="neighborhood">Focus &amp; direct neighbors</option></select></label>
          <label>Emphasis<select name="emphasis" defaultValue={state.emphasis}><option value="balanced">Balanced</option><option value="focus">Highlight focus</option><option value="connections">Show connections</option></select></label>
          <button type="submit" className="btn-primary">Update map</button>
          <a href={`${topicGraphHref({ ...state, layout: "families", emphasis: "balanced" })}#universe-heading`}>Reset map</a>
        </form>
        <TopicUniverse nodes={TOPIC_NODES.map((node) => ({ ...node, href: `${topicGraphHref({ ...state, from: node.id })}#topic-map` }))} edges={TOPIC_EDGES} focus={state.from} layout={state.layout} emphasis={state.emphasis} />
        <details className={styles.topicDirectory}>
          <summary>Browse all {TOPIC_NODES.length} topics and their connections</summary>
          <div className={styles.directoryGroups}>
            {BROWSE_TOPIC_GROUPS.map((group, index) => <section className={styles.directoryGroup} key={group.id}>
              <h3>{group.label}</h3>
              <ul>{TOPIC_NODES.filter((node) => node.group === index).toSorted((a, b) => a.label.localeCompare(b.label)).map((node) => {
                const count = TOPIC_NEIGHBORS.get(node.id)?.length ?? 0;
                return <li key={node.id}><a href={`${topicGraphHref({ ...state, from: node.id })}#topic-map`} aria-current={node.id === state.from ? "true" : undefined}>{node.label}<span>{count} {count === 1 ? "link" : "links"}</span></a></li>;
              })}</ul>
            </section>)}
          </div>
        </details>
      </section>

      <ConversationMap />

      <TopicNeighborhood state={state} />

      <Suspense fallback={<section className={styles.storySection} aria-label="Loading research stories"><p>Loading research stories…</p></section>}>
        <TopicStories state={state} label={TOPIC_NODES.find((node) => node.id === state.from)!.label} />
      </Suspense>

      <section className={styles.analysis} aria-labelledby="graph-analysis-heading">
      <div className={styles.analysisHeading}>
        <p className={styles.eyebrow}>Go deeper</p>
        <h2 id="graph-analysis-heading" className="research-anchor" tabIndex={-1}>Analyze the map</h2>
        <p>Choose a question and inspect the calculation below. These methods describe this curated map, not the quality of a claim.</p>
      </div>
      <nav aria-label="Graph methods" className={styles.methods}>
        {(Object.keys(GRAPH_METHODS) as (keyof typeof GRAPH_METHODS)[]).map((key) => (
          <a key={key} href={`${topicGraphHref({ ...state, method: key })}#graph-analysis-heading`} aria-current={key === state.method ? "page" : undefined}>{GRAPH_METHODS[key].label}</a>
        ))}
      </nav>

      <section className={styles.controlPanel} aria-labelledby="graph-method-heading">
        <h2 id="graph-method-heading">{method.title}</h2>
        <form className={styles.controls} action={`/topic-graph#${TOPIC_GRAPH_ANCHOR}`} method="get">
          <input type="hidden" name="method" value={state.method} />
          <input type="hidden" name="layout" value={state.layout} />
          <input type="hidden" name="emphasis" value={state.emphasis} />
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

      <StreamedAnchorFocus targets={[TOPIC_GRAPH_ANCHOR, "topic-map", "topic-stories", "universe-heading", "graph-analysis-heading"]} />
      <section aria-labelledby={TOPIC_GRAPH_ANCHOR} className={styles.panel}>
        <h2 id={TOPIC_GRAPH_ANCHOR} className="research-anchor" tabIndex={-1}>{method.label} result</h2>
        <p className={styles.note}>{method.description}</p>
        <GraphResult state={state} result={result} />
        <details className={styles.mapDetails}>
          <summary>Calculation inputs and parameters</summary>
          <p>Starting topic: <strong>{TOPIC_NODES.find((node) => node.id === state.from)!.label}</strong>{hasTarget ? <> · Destination: <strong>{TOPIC_NODES.find((node) => node.id === state.to)!.label}</strong></> : null}. These are graph inputs, not story scores.</p>
          <p>The dataset is this site’s curated topic registry and editorial connections, not a collection of research papers or a citation network. {state.method === "graphsage" ? "This illustrative mean-neighbor classifier is fitted and evaluated on the same topic groups using hashed topic labels and phrases; it has no held-out test set, so its similarity is not a validated research finding." : state.method === "qlearning" ? "The learner practices on this fixed graph with a seeded simulation; the A* comparison is a graph-route baseline, not an external test." : state.method === "astar" ? "The search uses the curated connection costs and a remaining-hop heuristic; its route is a navigation aid, not evidence of a causal relationship." : "The ranking follows weighted links in the curated graph and restarts around the chosen topic; it does not measure research importance."}</p>
          <dl className={styles.parameters}>{Object.entries(result.parameters).map(([name, value]) => <div key={name}><dt>{name.replace(/([A-Z])/g, " $1")}</dt><dd>{String(value)}</dd></div>)}</dl>
          <p><a href={method.url}>Read the original method reference</a>. The downloadable JSON contains the same parameters and complete result.</p>
        </details>
      </section>
      </section>
      <section className={styles.paperSection} aria-labelledby="paper-heading">
        <div className={styles.paperIntro}>
          <div><p className={styles.eyebrow}>The ideas behind the map</p><h2 id="paper-heading">Explore the original methods</h2><p>Read the foundational work behind each calculation. These are method references, not evidence for a topic relationship.</p></div>
          <div className={styles.atlasImage} role="img" aria-label="Illustration of connected research tools and ideas" />
        </div>
        <div className={styles.paperGrid}>
          {(Object.entries(GRAPH_METHODS) as [keyof typeof GRAPH_METHODS, typeof GRAPH_METHODS[keyof typeof GRAPH_METHODS]][]).map(([key, paper]) => <article className={styles.paperCard} key={key}>
            <a href={paper.url} className={styles.paperCover} aria-label={`Open original reference for ${paper.label}`}><span>METHOD REFERENCE</span><strong>{paper.label}</strong><span>Original publication ↗</span></a>
            <div><h3>{paper.title}</h3><p>{paper.citation}</p><a href={topicGraphHref({ ...state, method: key }, true)} className="research-text-link">Try {paper.label} <span aria-hidden="true">→</span></a></div>
          </article>)}
        </div>
      </section>
      <details id="graph-references" className={`${styles.sources} research-anchor`}>
        <summary>Method, references &amp; limits</summary>
        <p>{method.description} <a href={method.url}>{method.citation}</a></p>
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
