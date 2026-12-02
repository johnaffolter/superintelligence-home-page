"use client";

import { useState } from "react";

export function CopyLinkButton({ relativeHref, label = "Copy link" }: { relativeHref: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const [manualUrl, setManualUrl] = useState("");

  async function handleCopy() {
    const fullUrl = new URL(relativeHref, window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(fullUrl);
      setManualUrl("");
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
      setManualUrl(fullUrl);
    }
  }

  return (
    <div className="copy-link-control">
      <button type="button" onClick={handleCopy} className="btn-secondary">
        {copied ? "Copied link" : label}
      </button>
      {manualUrl && (
        <label className="copy-link-fallback">
          <span>Copy this link manually</span>
          <input readOnly value={manualUrl} onFocus={(event) => event.currentTarget.select()} />
        </label>
      )}
    </div>
  );
}
