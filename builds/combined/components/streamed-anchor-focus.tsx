"use client";

import { useEffect } from "react";

export function StreamedAnchorFocus({ targets, fallback, alias, revealDetails = false }: {
  targets: readonly string[];
  fallback?: { prefix: string; target: string };
  alias?: { from: string; to: string };
  revealDetails?: boolean;
}) {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (document.activeElement !== document.body) return;
    const targetId = targets.includes(id) ? id
      : alias?.from === id ? alias.to
      : fallback && id.startsWith(fallback.prefix) ? fallback.target
      : null;
    const target = targetId && document.getElementById(targetId);
    if (!target) return;
    if (revealDetails) {
      for (let details = target.closest("details"); details; details = details.parentElement?.closest("details") ?? null) {
        details.open = true;
      }
    }
    // A cross-page fragment can arrive before the streamed target is in the document.
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start", behavior: "instant" });
  }, [targets, fallback, alias, revealDetails]);
  return null;
}
