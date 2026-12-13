import { RESEARCH_ACTIONS } from "./route-experience";
import type { StoryView } from "./stories";
import { feedExcerpt } from "./text";

export function selectLiveScoreExamples<T extends Pick<StoryView, "id" | "summary" | "url" | "bestScore">>(stories: readonly T[]) {
  const candidates = stories.map((story) => ({ story, excerpt: feedExcerpt(story.summary, 240) }));
  const readable = candidates.filter(({ story, excerpt }) => {
    const source = URL.parse(story.url);
    return Boolean(excerpt.text && !excerpt.wasTocBoilerplate && source &&
      (source.protocol === "https:" || source.protocol === "http:") && source.hostname !== "news.google.com");
  });
  const pool = readable.length >= 2 ? readable : candidates;
  const [higher, ...rest] = pool.toSorted((a, b) => b.story.bestScore - a.story.bestScore);
  if (!higher) return [];
  const lower = rest.reduce<typeof higher | undefined>((lowest, candidate) => {
    if (candidate.story.id === higher.story.id) return lowest;
    return !lowest || candidate.story.bestScore < lowest.story.bestScore ? candidate : lowest;
  }, undefined);
  return lower ? [higher, lower] : [higher];
}

export const SCORE_GUIDE_HREF = RESEARCH_ACTIONS.glossary.href;
export const SCORE_EXAMPLES_HREF = RESEARCH_ACTIONS.scores.href;
export const SCORE_BENCHMARK_HREF = RESEARCH_ACTIONS.benchmark.href;

export const STORY_SCORE_LABELS = {
  significance: "Significance",
  rigor: "Rigor signals",
  composite: "Best composite",
  assessment: "Recorded assessment",
  preview: "Rule-based estimate",
  compositePreview: "Composite preview",
} as const;

export const SCORE_GUIDE = [
  { label: STORY_SCORE_LABELS.significance, scale: 100, description: "Estimates how much the update is likely to matter to this index, using signals such as source type, update type, matched topics, and benchmarks. It is not the importance of the claim to science." },
  { label: STORY_SCORE_LABELS.rigor, scale: 100, description: "Looks for evidence markers such as comparisons, metrics, and methods in the title and indexed excerpt. A low score can mean the feed omitted those details; the rules did not read or review the full paper." },
  { label: STORY_SCORE_LABELS.composite, scale: 100, description: "Best composite is a reading-order score. It combines the recorded assessment, significance, and rigor, subtracts a hype penalty, then rescales the result to 0–100. A missing assessment adds no points; votes and feed counts add none." },
  { label: STORY_SCORE_LABELS.assessment, scale: 10, description: "A rule or model rates the indexed text. If an older view says “DET”, it means deterministic: fixed scoring rules ran, not an AI model. The daily shortlist uses the rating and an in-scope check. An unrated story is not a zero." },
] as const;

export const SCORE_LIMIT = "Scores help sort stories. They do not verify claims or measure AI capabilities.";

export function formatRecordedAssessment(score: number | null) {
  return score === null ? "Not recorded" : `${score.toFixed(1)}/10`;
}

export function assessmentOrigin(story: Pick<StoryView, "aiTrail" | "aiTier" | "aiScore" | "aiModel">) {
  if (story.aiTrail.at(-1)?.tier === 3 || story.aiTier === 3) return "Human consensus";
  if (story.aiScore === null) return "Not recorded";
  if (story.aiTier === 1 || story.aiTier === 2) return "Model assessment";
  if (story.aiModel === "fixture-judge") return "Sample assessment";
  if (story.aiModel === "tier0-ontology-fallback") return "Rules fallback · model review unresolved";
  if (story.aiTier === 0 || story.aiModel?.startsWith("tier0-")) return "Rules-based assessment";
  return "Method not recorded";
}
