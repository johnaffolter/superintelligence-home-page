"use client";

import { useEffect, useId, useState } from "react";
import { buildWeeklyNewsletter, type WeeklyDigest } from "@/lib/editorial";

export function WeeklyDigestDraft({ digest }: { digest: WeeklyDigest }) {
  const id = useId();
  const [origin, setOrigin] = useState("");
  const [notice, setNotice] = useState("");
  const draft = buildWeeklyNewsletter(digest, origin);
  useEffect(() => setOrigin(window.location.origin), []);

  async function copy(text: string, label: string, fallback: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(label);
    } catch {
      setNotice(fallback);
    }
  }

  return (
    <>
      <div className="utility-group">
        <button type="button" className="btn-secondary" disabled={!origin} onClick={() => copy(new URL("/brief#weekly-digest", origin).href, "Digest link copied.", "Clipboard unavailable. Use the Weekly digest link at the top of the brief.")}>Copy digest link</button>
        <span className="field-hint">The link always opens the latest digest.</span>
      </div>
      {digest.stories.length > 0 && (
        <details className="advanced-filters-disclosure">
          <summary>Prepare a weekly newsletter</summary>
          <p className="field-hint">Copy into Medium or Substack, add your own review, and verify the sources before publishing. Nothing is posted automatically.</p>
          <label htmlFor={id} className="label">Weekly newsletter draft</label>
          <textarea id={id} className="draft-preview" rows={8} readOnly value={draft} />
          <button type="button" className="btn-secondary" disabled={!origin} onClick={() => copy(draft, "Weekly newsletter draft copied.", "Clipboard unavailable. Select and copy the draft above.")}>Copy newsletter draft</button>
        </details>
      )}
      <p className="field-hint" role="status">{notice}</p>
    </>
  );
}
