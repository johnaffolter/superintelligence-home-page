"use client";

import { useEffect, useId, useState } from "react";
import { buildEditorialDraft, storyPath, type DraftFormat, type ResearchEdition } from "@/lib/editorial";

const formats = {
  newsletter: "Medium / Substack",
  x: "X / Twitter",
  instagram: "Instagram caption & slides",
} satisfies Record<DraftFormat, string>;

export function EditorialDrafts({ edition }: { edition: ResearchEdition }) {
  const id = useId();
  const [storyIndex, setStoryIndex] = useState(0);
  const [format, setFormat] = useState<DraftFormat>("newsletter");
  const [origin, setOrigin] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  const story = edition.stories[storyIndex] ?? edition.stories[0];
  const storyLink = origin ? new URL(storyPath(story.id), origin).href : storyPath(story.id);
  const draft = buildEditorialDraft(format, story, edition.date, storyLink);
  const xQuery = new URLSearchParams({ text: draft.slice(0, -storyLink.length).trimEnd(), url: storyLink });

  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draft);
      setNotice("Draft copied.");
    } catch {
      setNotice("Clipboard unavailable. Select and copy the draft below.");
    }
  }

  return (
    <details className="advanced-filters-disclosure" id="publishing">
      <summary>Prepare a post</summary>
      <p className="field-hint">Choose a story and format. Add your own review and verify the evidence before publishing. Nothing is posted automatically.</p>
      <div className="draft-controls">
        <label>Story<select value={storyIndex} onChange={(event) => { setStoryIndex(Number(event.target.value)); setNotice(""); }}>
          {edition.stories.map((item, index) => <option key={item.id} value={index}>{item.title}</option>)}
        </select></label>
        <label>Format<select value={format} onChange={(event) => { setFormat(event.target.value as DraftFormat); setNotice(""); }}>
          {Object.entries(formats).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></label>
      </div>
      <label htmlFor={id} className="label">Draft preview</label>
      <textarea id={id} readOnly value={draft} rows={7} className="draft-preview" />
      <div className="utility-group">
        <button type="button" className="btn-secondary" disabled={!origin} onClick={copyDraft}>Copy draft</button>
        {format === "x" && origin && <a className="btn-secondary" href={`https://twitter.com/intent/tweet?${xQuery}`} target="_blank" rel="noopener noreferrer">Open X composer ↗</a>}
      </div>
      <span className="field-hint" role="status">{notice}</span>
    </details>
  );
}
