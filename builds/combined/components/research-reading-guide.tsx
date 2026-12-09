import Link from "next/link";
import { CompositePoints } from "@/components/score-explanation";
import { BEST_SCORE_POLICY, BEST_SCORE_WEIGHTS } from "@/lib/analysis";
import { ALIGNMENT_LAYERS, JUDGE_MIN_SCORE } from "@/lib/assessment-rubric";
import { WORKED_EVALUATION_EXAMPLES, type WorkedEvaluationExample } from "@/lib/canon-stories";
import { storyPath } from "@/lib/editorial";
import { pulseIssue } from "@/lib/pulse-editorial";
import { getWorkedExampleReference } from "@/lib/research-intake";
import { SCORE_BENCHMARK_HREF, SCORE_GUIDE, SCORE_LIMIT, STORY_SCORE_LABELS } from "@/lib/score-reading";
import { evaluatePaperInspection, FEED_SCORE_EXAMPLES } from "@/lib/scoring-evaluation";
import { serializeAnalysisLabQuery } from "@/lib/schemas";

export async function ResearchReadingGuide({ example, showExample }: { example: WorkedEvaluationExample; showExample: boolean }) {
  const context = pulseIssue.alignment;
  const live = await getWorkedExampleReference(showExample ? example : { title: "Alignment Faking in Large Language Models", url: context.source.href });
  const evaluation = showExample ? evaluatePaperInspection(example) : null;
  const exampleNote = FEED_SCORE_EXAMPLES.find((item) => item.id === example.id)?.explanation;
  const recordLink = live.record ? (
    <a href={`${storyPath(live.record.id)}#assessment`}>Read the matching index record: {live.record.title}</a>
  ) : null;

  const examples = (
    <section className="panel-card reading-section slot-mb-lg" aria-labelledby="example-picker-heading">
      <h2 id="example-picker-heading" tabIndex={-1} className="slot-subcard-title research-anchor">Worked examples with scores</h2>
      <p>Compare how the same rules handle different text. These are fixed samples, not source abstracts or live ratings.</p>
      {evaluation ? (
        <>
          <h3 id="examples-heading" tabIndex={-1} className="research-anchor">{example.title}</h3>
          <nav className="guide-nav example-nav" aria-label="Compare worked examples">
            {FEED_SCORE_EXAMPLES.map((item) => (
              <a key={item.id} href={`${serializeAnalysisLabQuery({ tab: "worked-examples", example: item.id })}#examples-heading`} aria-current={item.id === example.id ? "page" : undefined}>{item.label}</a>
            ))}
          </nav>
          <p><strong>{evaluation.rules.baseline.verdict === "reject" ? "Rejected by a rule" : evaluation.tagged.inScope ? "In scope" : "Out of scope"}.</strong>{" "}{exampleNote ?? (evaluation.rules.baseline.verdict === "reject" ? evaluation.rules.cascade.explanation : evaluation.tagged.scopeReason.replace(/^(?:In|Out of) scope:\s*/i, ""))}</p>
          <dl className="story-score-grid">
            <div><dt>{STORY_SCORE_LABELS.preview}</dt><dd>{evaluation.rules.baseline.score.toFixed(1)}/10</dd></div>
            <div><dt>Composite preview</dt><dd>{evaluation.composite.score}/100</dd></div>
            <div><dt>{STORY_SCORE_LABELS.significance}</dt><dd>{evaluation.analysis.significanceScore}/100</dd></div>
            <div><dt>{STORY_SCORE_LABELS.rigor}</dt><dd>{evaluation.analysis.rigorScore}/100</dd></div>
          </dl>
          <p>{evaluation.rules.baseline.meetsScoreThreshold ? "The rules estimate reaches the shortlist threshold." : "The rules estimate does not qualify for the shortlist."} No model or human review ran for this example.</p>
          <details className="advanced-filters-disclosure">
            <summary><span>Read the sample input</span><span className="disclosure-chevron" aria-hidden="true" /></summary>
            <p><strong>Text scored:</strong> {example.summary}</p>
            <p><strong>Source inputs:</strong> {example.sourceKind.replaceAll("-", " ")} · {example.sourceCount} {example.sourceCount === 1 ? "feed entry" : "feed entries"} in this sample.</p>
          </details>
          <details className="advanced-filters-disclosure">
            <summary><span>Show points and matched signals</span><span className="disclosure-chevron" aria-hidden="true" /></summary>
            <CompositePoints score={evaluation.composite} />
            <p><strong>Matched topics:</strong> {evaluation.tagged.rootTopics.map(({ label }) => label).join(", ") || "None"}.</p>
            <p><strong>Evidence markers:</strong> {[...new Set(evaluation.analysis.paperRigor.presentMarkers.map(({ label }) => label))].join(", ") || "None"}.</p>
          </details>
          <nav className="story-reading-links" aria-label="Apply or verify this example">
            <a href={serializeAnalysisLabQuery({ tab: "live-inspector", example: example.id })}>Edit this sample in the paper inspector</a>
            <a href="#score-guide">Look up the scores</a>
          </nav>
          <p>{recordLink ?? (live.status === "unavailable" ? "The live index could not be checked." : "No matching live index record was found for this example.")}</p>
          <details className="advanced-filters-disclosure">
            <summary><span>Choose from all fixed examples</span><span className="disclosure-chevron" aria-hidden="true" /></summary>
            <ul className="stack-list">
              {WORKED_EVALUATION_EXAMPLES.map((item) => (
                <li className="stack-row" key={item.id}>
                  <a href={`${serializeAnalysisLabQuery({ tab: "worked-examples", example: item.id })}#examples-heading`} aria-current={item.id === example.id ? "true" : undefined}>{item.title}</a>
                </li>
              ))}
            </ul>
          </details>
        </>
      ) : (
        <div className="story-reading-links"><a href="/analysis?tab=worked-examples#examples-heading">Read a fixed example</a></div>
      )}
    </section>
  );

  return (
    <>
      {showExample ? examples : null}
      <section className="panel-card reading-section slot-mb-lg" aria-labelledby="reading-case">
        <h2 id="reading-case" className="slot-subcard-title">{context.title}</h2>
        <p>{context.explanation}</p>
        <p><strong>What the study does not establish:</strong> {context.limit}</p>
        <nav className="story-reading-links" aria-label="Read this study">
          <a href={context.source.href}>{context.source.label}</a>
          <a href="/pulse#alignment">Read Pulse’s interpretation</a>
          {!showExample || example.id === "alignment-faking" ? recordLink : null}
        </nav>
      </section>

      <section className="panel-card reading-section slot-mb-lg" aria-labelledby="score-guide">
        <h2 id="score-guide" tabIndex={-1} className="slot-subcard-title research-anchor">How to read index scores</h2>
        <p><strong>{SCORE_LIMIT}</strong> The default feed shows the newest eligible stories first, not the highest scores.</p>
        <dl className="story-assessment-summary">
          {SCORE_GUIDE.map(({ label, scale, description }) => (
            <div key={label}><dt>{label} (/{scale})</dt><dd>{description}</dd></div>
          ))}
        </dl>
        <h3>Ranking rubric · /100</h3>
        <p>Start with up to {BEST_SCORE_WEIGHTS.assessment} points for the assessment, {BEST_SCORE_WEIGHTS.significance} for significance, and {BEST_SCORE_WEIGHTS.rigor} for rigor. Subtract up to {BEST_SCORE_WEIGHTS.hype} for hype. Then scale the raw total from {BEST_SCORE_POLICY.rawMaximum} to 100 and round for display.</p>
        <p>Assessment ratings at {BEST_SCORE_POLICY.assessmentFloor}/10 or below add no ranking points. The feed sorts on unrounded points, so two displayed scores can look equal.</p>
        <h3>Shortlist rubric · /10</h3>
        <p>The shortlist uses a separate threshold: at least {JUDGE_MIN_SCORE}/10 and in scope. A high composite does not override that rule. A story can be in the feed without making the daily shortlist.</p>
        <details className="advanced-filters-disclosure">
          <summary>See the four assessment checks</summary>
          <dl className="story-assessment-summary">
            {ALIGNMENT_LAYERS.map((layer) => <div key={layer.id}><dt>{layer.label}</dt><dd>{layer.description}</dd></div>)}
          </dl>
        </details>
        <nav className="story-reading-links" aria-label="Find index evidence">
          <a href={SCORE_BENCHMARK_HREF}>See benchmark results</a>
          <a href="/review#audit-ledger">Read selection decisions</a>
          <Link href="/sources">See which feeds are indexed</Link>
        </nav>
      </section>

      {!showExample ? examples : null}
    </>
  );
}
