import type { evaluatePaperInspection } from "./paper-inspection";

type Inspection = ReturnType<typeof evaluatePaperInspection>;
type SignalKind = "negated" | "rigor" | "hype" | "ontology";
export type PaperSignal = { key: string; kind: SignalKind; label: string; terms: string[]; detail: string };

export function paperSignals({ analysis, tagged }: Inspection): PaperSignal[] {
  const rigor = analysis.paperRigor;
  return [
    ...rigor.negatedMarkers.map((m) => ({ key: `neg:${m.label}`, kind: "negated" as const, label: m.label, terms: [m.snippet], detail: "Blocked · 0 points" })),
    ...rigor.presentMarkers.map((m) => ({ key: `rig:${m.id}`, kind: "rigor" as const, label: m.label, terms: [m.snippet], detail: `+${m.points} rigor points` })),
    ...rigor.hypeWords.map((term) => ({ key: `hype:${term}`, kind: "hype" as const, label: term, terms: [term], detail: "Hype signal" })),
    ...tagged.topics.map((t) => ({ key: `ont:${t.id}`, kind: "ontology" as const, label: t.label, terms: t.matched, detail: t.matched.length ? "Topic match" : "Inherited topic" })),
  ];
}

export function annotatePaperPassage(text: string, signals: PaperSignal[], selectedKey: string | null) {
  const candidates = signals.flatMap((signal, order) => signal.terms.flatMap((term) => {
    const clean = term.trim().replace(/^\.\.\.|\.\.\.$/g, "").trim();
    if (clean.length < 2) return [];
    const literal = clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return [...text.matchAll(new RegExp(literal, "giu"))].map((match) => ({
      start: match.index, end: match.index + match[0].length, signal, order,
    }));
  }));
  candidates.sort((a, b) => Number(b.signal.key === selectedKey) - Number(a.signal.key === selectedKey) || a.order - b.order || a.start - b.start);
  const spans: typeof candidates = [];
  for (const hit of candidates) {
    if (!spans.some((span) => hit.start < span.end && span.start < hit.end)) spans.push(hit);
  }
  return spans.sort((a, b) => a.start - b.start);
}
