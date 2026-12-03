"use client";

import { useId, useState, type ReactNode } from "react";

export function DraftOutput({ draft, filename, label, ready, children }: {
  draft: string;
  filename: string;
  label: string;
  ready: boolean;
  children?: ReactNode;
}) {
  const id = useId();
  const [notice, setNotice] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      setNotice("Draft copied.");
    } catch {
      setNotice("Clipboard unavailable. Select and copy the text above or download the draft.");
    }
  }

  return (
    <>
      <label htmlFor={id} className="label">{label}</label>
      <textarea id={id} readOnly value={draft} rows={7} className="draft-preview" />
      <div className="utility-group">
        <button type="button" className="btn-primary" disabled={!ready} onClick={copy}>Copy draft</button>
        {ready && <a className="btn-secondary" href={`data:text/plain;charset=utf-8,${encodeURIComponent(draft.toWellFormed())}`} download={filename}>Download text</a>}
        {children}
      </div>
      <p className="field-hint" role="status">{notice}</p>
    </>
  );
}
