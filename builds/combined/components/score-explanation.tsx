import { BEST_SCORE_POLICY, BEST_SCORE_WEIGHTS, getBestStoryScoreBreakdown } from "@/lib/analysis";
import { storyPath } from "@/lib/editorial";
import { formatRecordedAssessment, SCORE_BENCHMARK_HREF, SCORE_GUIDE_HREF, SCORE_LIMIT, selectLiveScoreExamples, STORY_SCORE_LABELS } from "@/lib/score-reading";
import { StoryScoreFacts } from "./story-score-facts";
import { FEED_SCORE_EXAMPLES } from "@/lib/scoring-evaluation";
import { serializeAnalysisLabQuery } from "@/lib/schemas";
import type { StoryView } from "@/lib/stories";

type CompositeInput = Parameters<typeof getBestStoryScoreBreakdown>[0];

const formatPoints = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export function CompositePoints({ input, kind = "recorded" }: { input: CompositeInput; kind?: "recorded" | "preview" }) {
  const score = getBestStoryScoreBreakdown(input);
  const weights = BEST_SCORE_WEIGHTS;
  const rows = [
    [kind === "preview" ? STORY_SCORE_LABELS.preview : STORY_SCORE_LABELS.assessment, formatRecordedAssessment(input.aiScore), `${formatPoints.format(score.assessment)} / ${weights.assessment}`],
    [STORY_SCORE_LABELS.significance, `${input.significanceScore}/100`, `${formatPoints.format(score.significance)} / ${weights.significance}`],
    [STORY_SCORE_LABELS.rigor, `${input.rigorScore}/100`, `${formatPoints.format(score.rigor)} / ${weights.rigor}`],
    ["Hype deduction", `${input.hypeScore}/100`, score.hypePenalty ? `−${formatPoints.format(score.hypePenalty)}` : "0"],
  ] as const;
  return <>
    <table className="composite-ledger">
      <caption className="sr-only">Inputs and contributions to the ranking score</caption>
      <thead><tr><th scope="col">Factor</th><th scope="col">Input</th><th scope="col">Raw points</th></tr></thead>
      <tbody>
        {rows.map(([label, value, points]) => <tr key={label}><th scope="row">{label}</th><td>{value}</td><td>{points}</td></tr>)}
      </tbody>
      <tfoot>
        <tr><th scope="row" colSpan={2}>Net raw points</th><td>{formatPoints.format(score.raw)} / {BEST_SCORE_POLICY.rawMaximum}</td></tr>
        <tr><th scope="row" colSpan={2}>{kind === "preview" ? STORY_SCORE_LABELS.compositePreview : STORY_SCORE_LABELS.composite}</th><td>{score.score} / 100</td></tr>
      </tfoot>
    </table>
    <p className="composite-note">The index divides the unrounded net points by {BEST_SCORE_POLICY.rawMaximum}, scales to 100, rounds to a whole number, and clips to 0–100. The raw points shown are rounded; a missing assessment adds zero points, not a 0/10 rating.</p>
  </>;
}

const exampleInputs = { aiScore: 8, significanceScore: 50, rigorScore: 50, hypeScore: 0 } as const;
const exampleWithoutAssessment = getBestStoryScoreBreakdown({ ...exampleInputs, aiScore: null });

export function CompositeRubric() {
  const { assessmentFloor, assessmentRange, hypeThreshold, hypeFloor, hypeRange, rawMaximum } = BEST_SCORE_POLICY;
  const weights = BEST_SCORE_WEIGHTS;
  return <>
    <p>Best composite adds three contributions and subtracts a hype deduction. The positive contributions total at most {rawMaximum} raw points. The feed sorts by the unrounded total, so displayed ties are possible.</p>
    <details className="advanced-filters-disclosure">
      <summary>Show the exact ranking formula and a worked total</summary>
      <dl className="story-assessment-summary">
        <div><dt>Assessment · up to {weights.assessment} points</dt><dd>Subtract {assessmentFloor} from the recorded rating, divide by {assessmentRange}, multiply by {weights.assessment}, then clip the contribution to 0–{weights.assessment}. Values at or below {assessmentFloor}/10, and missing assessments, contribute zero points.</dd></div>
        <div><dt>Significance · up to {weights.significance} points</dt><dd>Divide significance by 100 and multiply by {weights.significance}. Legacy feed-count points are excluded.</dd></div>
        <div><dt>Rigor · up to {weights.rigor} points</dt><dd>Divide the rigor signal by 100 and multiply by {weights.rigor}.</dd></div>
        <div><dt>Hype · deduct up to {weights.hype} points</dt><dd>Below {hypeThreshold}/100 there is no deduction. At or above {hypeThreshold}, subtract {hypeFloor} from hype, divide by {hypeRange}, and multiply by {weights.hype}. Hype is a signal for unsupported or sweeping wording, not a finding of falsehood.</dd></div>
        <div><dt>Display score</dt><dd>Divide the raw total by {rawMaximum}, multiply by 100, round to a whole number, and limit the result to 0–100. Votes and the number of feeds add nothing.</dd></div>
      </dl>
      <p><strong>Fixed arithmetic example, not an indexed story:</strong> {exampleInputs.aiScore}/10 assessment, {exampleInputs.significanceScore}/100 significance, {exampleInputs.rigorScore}/100 rigor, and {exampleInputs.hypeScore}/100 hype.</p>
      <CompositePoints input={exampleInputs} />
      <p>With the same text signals but no recorded assessment, the composite is <strong>{exampleWithoutAssessment.score}/100</strong>. A missing assessment is not a 0/10 rating.</p>
    </details>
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
            <StoryScoreFacts story={story} />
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
          <p><strong>{example.rulesScore.toFixed(1)}/10</strong> {STORY_SCORE_LABELS.preview.toLowerCase()} · <strong>{example.composite}/100</strong> {STORY_SCORE_LABELS.compositePreview.toLowerCase()}</p>
          <a className="research-text-link" href={`${serializeAnalysisLabQuery({ tab: "worked-examples", example: example.id })}#examples-heading`}>{example.title}: see the scoring</a>
        </li>
      ))}
    </ul>
  </>;
}
