"use client";

import { useMemo, useState } from "react";
import { mapTaskOutput, parseConversationExport, type MappedItem } from "@/lib/conversation-topic-map";
import styles from "./topic-graph.module.css";

export function ConversationMap() {
  const [items, setItems] = useState<MappedItem[]>([]);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [filter, setFilter] = useState("all");
  const topics = useMemo(() => {
    const groups = new Map<string, { label: string; items: MappedItem[] }>();
    for (const item of items) for (const topic of item.topics) {
      const group = groups.get(topic.id) ?? { label: topic.label, items: [] };
      group.items.push(item);
      groups.set(topic.id, group);
    }
    return [...groups].sort((a, b) => b[1].items.length - a[1].items.length || a[1].label.localeCompare(b[1].label));
  }, [items]);
  const unmatched = items.filter((item) => !item.topics.length);
  const shown = filter === "unmatched" ? unmatched : filter === "all" ? items : items.filter((item) => item.topics.some((topic) => topic.id === filter));

  async function importFile(file: File | undefined) {
    if (!file) return;
    setError("");
    if (file.size > 10 * 1024 * 1024) { setError("The file is larger than the 10 MB browser limit. Use a smaller conversations.json export."); return; }
    try {
      const mapped = parseConversationExport(JSON.parse(await file.text()));
      if (!mapped.length) throw new Error("No text conversations were found in this export.");
      setItems(mapped);
      setFilter("all");
    } catch (cause) {
      setError(cause instanceof SyntaxError ? "This file is not valid JSON." : cause instanceof Error ? cause.message : "The file could not be read.");
    }
  }

  return <section className={styles.conversationMap} aria-labelledby="conversation-map-heading">
    <div className={styles.mapHeading}><div><p className={styles.eyebrow}>Your material</p><h2 id="conversation-map-heading">Map conversations &amp; outputs</h2><p>Connect a ChatGPT export or a pasted task output to this site’s research topics. Phrase matches are suggestions, not verified meanings.</p></div></div>
    <p className={styles.note}>Private to this browser session: nothing is uploaded or saved. Refreshing, navigating away, or clearing the map removes it. Exports may contain sensitive information; review before sharing your screen.</p>
    <div className={styles.importControls}>
      <label className={styles.fileLabel}>Import ChatGPT conversations.json <input type="file" accept=".json,application/json" onChange={(event) => { void importFile(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} /></label>
      <span>JSON only · up to 10 MB and 500 conversations · a new import replaces the current map</span>
    </div>
    <details className={styles.mapDetails}><summary>Or add a task output</summary>
      <form className={styles.taskForm} onSubmit={(event) => { event.preventDefault(); if (!text.trim()) return; setItems((previous) => [...previous, mapTaskOutput(title, text)]); setTitle(""); setText(""); setFilter("all"); setError(""); }}>
        <label>Title <input value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Safety evaluation summary" /></label>
        <label>Output text <textarea value={text} maxLength={20000} required rows={5} onChange={(event) => setText(event.target.value)} /></label>
        <button className="btn-primary" type="submit">Add to map</button>
      </form>
    </details>
    {error && <p role="alert" className={styles.importError}>{error}</p>}
    {items.length > 0 && <div className={styles.importResults}>
      <div className={styles.importHeading}><div><h3>Mapped material</h3><p>{items.length} items · {topics.length} matched topics · {unmatched.length} unmatched</p></div><button type="button" className="btn-secondary" onClick={() => { setItems([]); setFilter("all"); setError(""); }}>Clear map</button></div>
      <p className={styles.note}>The first 6,000 characters of each item, including its title, are checked against the index’s matching rules. Conversations and their assistant outputs are separate items; counts are not unique conversations. Text from all exported branches is included. Non-text attachments are not imported.</p>
      <div className={styles.topicChips} role="group" aria-label="Filter imported material by topic">
        <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All items · {items.length}</button>
        {topics.map(([id, topic]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{topic.label} · {topic.items.length}</button>)}
        <button type="button" aria-pressed={filter === "unmatched"} onClick={() => setFilter("unmatched")}>Unmatched · {unmatched.length}</button>
      </div>
      <ul className={styles.importList}>{shown.map((item) => <li key={item.id}><details><summary><span>{item.kind}</span><strong>{item.title}</strong><small>{item.topics.length ? `${item.topics.length} topic matches` : "No topic match"}</small></summary>
        <p className={styles.importMatches}>{item.topics.length ? item.topics.map((topic) => <span key={topic.id}><a href={`/topic-graph?from=${encodeURIComponent(topic.id)}#topic-map`}>{topic.label}</a> {topic.matched.length ? `— matched: ${topic.matched.join(", ")}` : `— inherited from ${topic.via ?? "a related topic"}`}</span>) : "No index topic matched. This does not mean the item has no topic."}</p>
        <p className={styles.importText}>{item.text}</p>
      </details></li>)}</ul>
      {!shown.length && <p className={styles.note}>No items in this view.</p>}
      <p className={styles.note}>Opening a research topic navigates away and clears this temporary map. Imported items do not change the public graph or its editorial connections.</p>
    </div>}
  </section>;
}
