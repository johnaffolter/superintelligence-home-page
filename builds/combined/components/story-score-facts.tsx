import { formatRecordedAssessment, STORY_SCORE_LABELS } from "@/lib/score-reading";
import type { StoryView } from "@/lib/stories";

type ScoreFacts = Pick<StoryView, "bestScore" | "aiScore" | "significanceScore" | "rigorScore">;

export function StoryScoreFacts({ story, layout = "inline" }: { story: ScoreFacts; layout?: "inline" | "grid" }) {
  return <dl className={layout === "grid" ? "story-score-grid" : "scoring-facts"}>
    <div><dt>{STORY_SCORE_LABELS.composite}</dt><dd>{story.bestScore}/100</dd></div>
    <div><dt>{STORY_SCORE_LABELS.assessment}</dt><dd>{formatRecordedAssessment(story.aiScore)}</dd></div>
    <div><dt>{STORY_SCORE_LABELS.significance}</dt><dd>{story.significanceScore}/100</dd></div>
    <div><dt>{STORY_SCORE_LABELS.rigor}</dt><dd>{story.rigorScore}/100</dd></div>
  </dl>;
}
