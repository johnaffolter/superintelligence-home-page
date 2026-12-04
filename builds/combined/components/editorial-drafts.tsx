"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DraftOutput } from "@/components/draft-output";
import { buildEditorialDraft, draftDestination, draftFormats, storyPath, type DraftFormat, type ResearchEdition } from "@/lib/editorial";

const formats = {
  newsletter: { label: "Medium / Substack", hint: "Paste this into your editor and add your own commentary." },
  linkedin: { label: "LinkedIn", hint: "LinkedIn opens with the story link only. Copy the draft first if you want to paste the text." },
  bluesky: { label: "Bluesky", hint: "Open a prefilled composer and review the post before sharing." },
  x: { label: "X / Twitter", hint: "Open a prefilled composer and review the post before sharing." },
  instagram: { label: "Instagram caption & slides", hint: "Use the slide text as a starting point for your own graphics. This does not generate or post images." },
} satisfies Record<DraftFormat, { label: string; hint: string }>;

export function EditorialDrafts({ edition }: { edition: ResearchEdition }) {
  const [storyIndex, setStoryIndex] = useState(0);
  const [format, setFormat] = useState<DraftFormat>("newsletter");
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  const story = edition.stories[storyIndex] ?? edition.stories[0];
  const path = storyPath(story.id);
  const storyLink = origin ? new URL(path, origin).href : path;
  const draft = buildEditorialDraft(format, story, edition.date, storyLink);
  const destination = origin ? draftDestination(format, draft, storyLink) : null;

  return (
    <>
      <p className="section-lede">Pick from the reading list for {edition.date}, then choose where to share it.</p>
      <div className="draft-controls">
        <label>Story<select value={storyIndex} onChange={(event) => setStoryIndex(Number(event.target.value))}>
          {edition.stories.map((item, index) => <option key={item.id} value={index}>{item.title}</option>)}
        </select></label>
        <label>Destination<select value={format} onChange={(event) => setFormat(event.target.value as DraftFormat)}>
          {draftFormats.map((key) => <option key={key} value={key}>{formats[key].label}</option>)}
        </select></label>
      </div>
      <p className="field-hint">Check the <a href={story.url} target="_blank" rel="noopener noreferrer">original source ↗</a> and <Link href={path}>index notes</Link>. Add your own interpretation before posting. Nothing is posted automatically.</p>
      <p className="field-hint">{formats[format].hint}</p>
      <DraftOutput key={`${story.id}:${format}`} draft={draft} filename={`research-index-${format}.txt`} label="Draft preview" ready={Boolean(origin)}>
        {destination && <a className="btn-secondary" href={destination.href} target="_blank" rel="noopener noreferrer">{destination.label} ↗</a>}
      </DraftOutput>
    </>
  );
}
