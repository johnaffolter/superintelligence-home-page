export const SCORE_GUIDE_HREF = "/analysis?tab=worked-examples#score-guide";
export const SCORE_EXAMPLES_HREF = "/analysis?tab=worked-examples#examples-heading";
export const SCORE_BENCHMARK_HREF = "/analysis?tab=sim-loop#scoring-benchmark";

export const STORY_SCORE_LABELS = {
  significance: "Significance",
  rigor: "Rigor signals",
  composite: "Best composite",
  assessment: "Recorded assessment",
  preview: "Rule-based estimate",
} as const;

export const SCORE_GUIDE = [
  { label: STORY_SCORE_LABELS.significance, scale: 100, description: "Rules award points for signals such as source type, update type, and matched topics. The Significance sort uses this score." },
  { label: STORY_SCORE_LABELS.rigor, scale: 100, description: "Rules look for evidence markers in the indexed text. A low score can mean the excerpt omitted them; it is not a review of the full paper." },
  { label: STORY_SCORE_LABELS.composite, scale: 100, description: "Best composite is a reading-order score. It combines the recorded assessment, significance, and rigor, subtracts a hype penalty, then rescales the result to 0–100. A missing assessment adds no points; votes and feed counts add none." },
  { label: STORY_SCORE_LABELS.assessment, scale: 10, description: "A rule or model rates the indexed text. If an older view says “DET”, it means deterministic: fixed scoring rules ran, not an AI model. The daily shortlist uses the rating and an in-scope check. An unrated story is not a zero." },
] as const;

export const SCORE_LIMIT = "Scores help sort stories. They do not verify claims or measure AI capabilities.";
