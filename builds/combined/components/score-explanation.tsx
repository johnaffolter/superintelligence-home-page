import { BEST_SCORE_POLICY, BEST_SCORE_WEIGHTS, getBestStoryScoreBreakdown } from "@/lib/analysis";
import { SCORE_BENCHMARK_HREF, SCORE_GUIDE_HREF } from "@/lib/score-reading";
import { FEED_SCORE_EXAMPLES } from "@/lib/scoring-evaluation";
import { serializeAnalysisLabQuery } from "@/lib/schemas";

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

export function FeedScoreExamples() {
  return <details className="advanced-filters-disclosure feed-score-examples">
    <summary>How scores work: two examples</summary>
    <p>These fixed texts show how the rules score different uses of research language. They are not feed stories, fact checks, or model judgments.</p>
    <ul className="scoring-tiles" aria-label="Two worked scoring examples">
      {FEED_SCORE_EXAMPLES.map((example) => (
        <li key={example.id}>
          <h3>{example.label}</h3>
          <p>{example.explanation}</p>
          <p><strong>{example.rulesScore.toFixed(1)}/10</strong> rules estimate · <strong>{example.composite}/100</strong> composite preview</p>
          <a className="research-text-link" href={`${serializeAnalysisLabQuery({ tab: "worked-examples", example: example.id })}#examples-heading`}>{example.title}: see the scoring</a>
        </li>
      ))}
    </ul>
    <nav className="story-reading-links" aria-label="Explore how the index scores">
      <a href={SCORE_GUIDE_HREF}>Read the scoring rubrics</a>
      <a href={SCORE_BENCHMARK_HREF}>See benchmark results</a>
    </nav>
  </details>;
}
