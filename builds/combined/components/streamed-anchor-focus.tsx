"use client";

import { useEffect } from "react";

export function StreamedAnchorFocus({ targets, fallback }: {
  targets: readonly string[];
  fallback?: { prefix: string; target: string };
}) {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (document.activeElement !== document.body) return;
    const targetId = targets.includes(id) ? id : fallback && id.startsWith(fallback.prefix) ? fallback.target : null;
    const target = targetId && document.getElementById(targetId);
    if (!target) return;
    // A cross-page fragment can arrive before the streamed target is in the document.
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start", behavior: "instant" });
  }, [targets, fallback]);
  return null;
}
