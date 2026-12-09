import { BEST_SCORE_POLICY, BEST_SCORE_WEIGHTS, getBestStoryScoreBreakdown } from "@/lib/analysis";
import { storyPath } from "@/lib/editorial";
import { SCORE_BENCHMARK_HREF, SCORE_GUIDE_HREF, SCORE_LIMIT, selectLiveScoreExamples, STORY_SCORE_LABELS } from "@/lib/score-reading";
import { FEED_SCORE_EXAMPLES } from "@/lib/scoring-evaluation";
import { serializeAnalysisLabQuery } from "@/lib/schemas";
import type { StoryView } from "@/lib/stories";

export function CompositePoints({ score }: { score: ReturnType<typeof getBestStoryScoreBreakdown> }) {
  const rows = [
    ["Assessment points", score.assessment, BEST_SCORE_WEIGHTS.assessment],
    ["Significance points", score.significance, BEST_SCORE_WEIGHTS.significance],
    ["Rigor points", score.rigor, BEST_SCORE_WEIGHTS.rigor],
  ] as const;
  return <>
    <dl className="scoring-facts">
      {rows.map(([label, value, maximum]) => <div key={label}><dt>{label}</dt><dd>{value.toFixed(1)} / {maximum}</dd></div>)}
      <div><dt>Hype deduction</dt><dd>{score.hypePenalty ? `−${score.hypePenalty.toFixed(1)}` : "None"}</dd></div>
    </dl>
    <p>{Math.max(0, score.raw).toFixed(1)} of {BEST_SCORE_POLICY.rawMaximum} raw points, shown as <strong>{score.score}/100</strong>. Raw points are rounded here for reading.</p>
  </>;
}

export function FeedScoreExamples({ stories, returnTo }: { stories: readonly StoryView[]; returnTo: string }) {
  const examples = selectLiveScoreExamples(stories);
  const [first, second] = examples;
  const comparison = !second ? "This example is from the current results."
    : first.story.bestScore === second.story.bestScore ? "These stories from the current results have the same displayed composite. Compare what went into each score."
    : "Compare a higher and lower composite from the current results.";
  return <details className="advanced-filters-disclosure feed-score-examples">
    <summary>How scores work: {examples.length > 0 ? "live story examples" : "fixed practice examples"}</summary>
    {examples.length > 0 ? <>
      <p>{comparison} The composite is for sorting, not a fact check or a shortlist verdict. Rigor signals come from the indexed text, not a review of the whole publication.</p>
      <ul className="scoring-tiles live-score-examples" aria-label="Live story scoring examples">
        {examples.map(({ story, excerpt }) => {
          const href = `${storyPath(story.id)}?${new URLSearchParams({ returnTo })}`;
          const points = getBestStoryScoreBreakdown(story);
          return <li key={story.id}>
            <h3>{story.title}</h3>
            {excerpt.text ? <p><strong>{excerpt.wasTocBoilerplate ? "Indexed section outline" : excerpt.shortened ? "Indexed excerpt" : "Indexed summary"}:</strong> {excerpt.text}</p> : <p>Headline only. No indexed summary was recorded.</p>}
            <dl className="scoring-facts">
              <div><dt>{STORY_SCORE_LABELS.composite}</dt><dd>{story.bestScore}/100</dd></div>
              <div><dt>{STORY_SCORE_LABELS.assessment}</dt><dd>{story.aiScore === null ? "Not recorded" : `${story.aiScore.toFixed(1)}/10`}</dd></div>
              <div><dt>{STORY_SCORE_LABELS.significance}</dt><dd>{story.significanceScore}/100</dd></div>
              <div><dt>{STORY_SCORE_LABELS.rigor}</dt><dd>{story.rigorScore}/100</dd></div>
            </dl>
            <p>{story.aiScore === null ? "No recorded assessment means no assessment points." : `The assessment adds ${points.assessment.toFixed(1)} raw points.`}{points.hypePenalty > 0 ? ` The hype penalty subtracts ${points.hypePenalty.toFixed(1)}.` : ""}</p>
            <div className="story-reading-links">
              <a href={`${href}#decision-heading`}>See score breakdown<span className="sr-only"> for {story.title}</span></a>
              <a href={`${href}#evidence-heading`}>See indexed source<span className="sr-only"> for {story.title}</span></a>
            </div>
          </li>;
        })}
      </ul>
      <details className="advanced-filters-disclosure">
        <summary>Compare with fixed practice examples</summary>
        <FixedScoreExamples />
      </details>
    </> : <>
      <p>No live stories match this page. You can still try the fixed examples below.</p>
      <FixedScoreExamples />
    </>}
    <nav className="story-reading-links" aria-label="Explore how the index scores">
      <a href={SCORE_GUIDE_HREF}>Read the scoring rubrics</a>
      <a href="/analysis?tab=live-inspector#evidence-decision">Try a study and source review</a>
      <a href={SCORE_BENCHMARK_HREF}>See benchmark results</a>
    </nav>
  </details>;
}

function FixedScoreExamples() {
  return <>
    <p>These fixed texts illustrate the scoring rules. They are not live stories or model judgments. {SCORE_LIMIT}</p>
    <ul className="scoring-tiles" aria-label="Two fixed scoring examples">
      {FEED_SCORE_EXAMPLES.map((example) => (
        <li key={example.id}>
          <h3>{example.label}</h3>
          <p>{example.explanation}</p>
          <p><strong>{example.rulesScore.toFixed(1)}/10</strong> rules estimate · <strong>{example.composite}/100</strong> composite preview</p>
          <a className="research-text-link" href={`${serializeAnalysisLabQuery({ tab: "worked-examples", example: example.id })}#examples-heading`}>{example.title}: see the scoring</a>
        </li>
      ))}
    </ul>
  </>;
}
