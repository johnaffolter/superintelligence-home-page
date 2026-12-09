"use client";

import { useEffect } from "react";

export function StreamedAnchorFocus({ targets }: { targets: readonly string[] }) {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!targets.includes(id) || document.activeElement !== document.body) return;
    const target = document.getElementById(id);
    if (!target) return;
    // A cross-page fragment can arrive before the streamed target is in the document.
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  }, [targets]);
  return null;
}
