import Link from "next/link";
import { Suspense } from "react";
import { CompositePoints, CompositeRubric } from "@/components/score-explanation";
import { EvaluationTrace } from "@/components/evaluation-trace";
import { ExampleComparison } from "@/components/example-comparison";
import { ScoringHandoff } from "@/components/scoring-handoff";
import { traceEvaluation } from "@/lib/evaluation-trace";
import { ALIGNMENT_LAYERS, JUDGE_MIN_SCORE } from "@/lib/assessment-rubric";
import type { WorkedEvaluationExample } from "@/lib/canon-stories";
import { storyPath } from "@/lib/editorial";
import { pulseIssue } from "@/lib/pulse-editorial";
import { getWorkedExampleReference } from "@/lib/research-intake";
import { RESEARCH_ACTIONS } from "@/lib/route-experience";
import { SCORE_GUIDE, SCORE_LIMIT, STORY_SCORE_LABELS } from "@/lib/score-reading";
import { evaluatePaperInspection, FEED_SCORE_EXAMPLES } from "@/lib/scoring-evaluation";
import { HIGH_SIGNAL_POLICY } from "@/lib/stories";
import { relatedPublicationDate, replayThresholdNote, workedExampleInput, workedExampleLinks } from "@/lib/evidence-replay";

async function StoredReference({ title, url }: { title: string; url: string }) {
  const live = await getWorkedExampleReference({ title, url });
  if (!live.record) return <p>{live.status === "unavailable" ? "The live index could not be checked." : "No matching record was found in the live index."}</p>;
  return <p><a href={`${storyPath(live.record.id)}#assessment`} className="research-text-link">Open the matching index record</a> · {live.record.hasAssessment ? "Separate stored assessment" : "No assessment recorded"}</p>;
}

export function ResearchReadingGuide({ example, against, showExample }: { example: WorkedEvaluationExample; against?: string; showExample: boolean }) {
  const context = pulseIssue.alignment;
  const input = workedExampleInput(example);
  const links = workedExampleLinks(example.id, against);
  const evaluation = showExample ? evaluatePaperInspection(input) : null;
  const exampleNote = FEED_SCORE_EXAMPLES.find((item) => item.id === example.id)?.explanation;

  const examples = (
    <section className="panel-card reading-section slot-mb-lg" aria-labelledby="example-picker-heading">
      <h2 id="example-picker-heading" tabIndex={-1} className="slot-subcard-title research-anchor">Worked examples with scores</h2>
      <p>Compare how the same rules handle different text. These are fixed samples, not source abstracts or live ratings.</p>
      {evaluation ? (
        <>
          <h3 id="examples-heading" tabIndex={-1} className="research-anchor">{example.title}</h3>
          <nav className="guide-nav example-nav" aria-label="Compare worked examples">
            {FEED_SCORE_EXAMPLES.map((item) => (
              <a key={item.id} href={workedExampleLinks(item.id, item.id === against ? example.id : against).example} aria-current={item.id === example.id ? "page" : undefined}>{item.label}</a>
            ))}
          </nav>
          <p><strong>{evaluation.rules.baseline.verdict === "reject" ? "Rejected by a rule" : evaluation.tagged.inScope ? "In scope" : "Out of scope"}.</strong>{" "}{exampleNote ?? (evaluation.rules.baseline.verdict === "reject" ? evaluation.rules.cascade.explanation : evaluation.tagged.scopeReason.replace(/^(?:In|Out of) scope:\s*/i, ""))}</p>
          <dl className="story-score-grid">
            <div><dt>{STORY_SCORE_LABELS.preview}</dt><dd>{evaluation.rules.baseline.score.toFixed(1)}/10</dd></div>
            <div><dt>{STORY_SCORE_LABELS.compositePreview}</dt><dd>{evaluation.composite.score}/100</dd></div>
            <div><dt>{STORY_SCORE_LABELS.significance}</dt><dd>{evaluation.analysis.significanceScore}/100</dd></div>
            <div><dt>{STORY_SCORE_LABELS.rigor}</dt><dd>{evaluation.analysis.rigorScore}/100</dd></div>
          </dl>
          <p>{replayThresholdNote(evaluation.rules.baseline.meetsScoreThreshold)}</p>
          <p><strong>Next evidence check:</strong> {evaluation.evidenceDecision.nextCheck}</p>
          <EvaluationTrace trace={traceEvaluation(evaluation)} sourceDate={relatedPublicationDate(input.url)} />
          <details className="advanced-filters-disclosure">
            <summary><span>Read the sample input</span><span className="disclosure-chevron" aria-hidden="true" /></summary>
            <p><strong>Text scored:</strong> {example.summary}</p>
            <p><strong>Source inputs:</strong> {example.sourceKind.replaceAll("-", " ")} · {example.sourceCount} {example.sourceCount === 1 ? "feed entry" : "feed entries"} in this sample.</p>
          </details>
          <details className="advanced-filters-disclosure">
            <summary><span>Show points and matched signals</span><span className="disclosure-chevron" aria-hidden="true" /></summary>
            <p>This composite uses the rule-based estimate in place of a recorded assessment, so you can see how the ranking formula works. This sample is not ranked in the feed.</p>
            <CompositePoints kind="preview" input={{ ...evaluation.analysis, aiScore: evaluation.rules.baseline.score }} />
            <p><strong>Matched topics:</strong> {evaluation.tagged.rootTopics.map(({ label }) => label).join(", ") || "None"}.</p>
            <p><strong>Evidence markers:</strong> {[...new Set(evaluation.analysis.paperRigor.presentMarkers.map(({ label }) => label))].join(", ") || "None"}.</p>
          </details>
          <nav className="story-reading-links" aria-label="Apply or verify this example">
            <a href={links.inspector}>Try this sample in the inspector</a>
            <a href="#score-guide">Look up the scores</a>
          </nav>
          <footer className="reading-footnote" aria-label="Example sources and limits">
            <p><strong>Evidence note.</strong> Scored from fixed sample text. No model review, human review, or independent corroboration was run.</p>
            {example.id === "alignment-faking" ? <p>The paper’s abstract reports 14% compliance for free-tier prompts versus almost none for paid-tier prompts. Its 78% figure describes alignment-faking reasoning after reinforcement learning, not compliance. The sample is not the abstract.</p> : null}
            {!input.url ? <p>No original publication is linked for this sample.</p> : null}
            {input.url ? <nav className="story-reading-links" aria-label="Source for this example">
              <a href={input.url}>Read the related publication</a>
            </nav> : null}
            {input.url ? <Suspense fallback={<p>Checking for a matching index record…</p>}><StoredReference title={input.title} url={input.url} /></Suspense> : null}
          </footer>
          <ExampleComparison id={example.id} against={against} />
        </>
      ) : (
        <div className="story-reading-links"><a href={links.example}>{RESEARCH_ACTIONS.scores.label}</a></div>
      )}
    </section>
  );

  return (
    <>
      {showExample ? examples : null}
      {!showExample ? <section className="panel-card reading-section slot-mb-lg" aria-labelledby="reading-case">
        <h2 id="reading-case" tabIndex={-1} className="slot-subcard-title research-anchor">{context.title}</h2>
        <p>{context.explanation}</p>
        <p><strong>What the study does not establish:</strong> {context.limit}</p>
        <nav className="story-reading-links" aria-label="Read this study">
          <a href={context.source.href}>{context.source.label}</a>
          <a href="/pulse#alignment">Read Pulse’s interpretation</a>
        </nav>
        <Suspense fallback={<p>Checking for a matching index record…</p>}><StoredReference title="Alignment Faking in Large Language Models" url={context.source.href} /></Suspense>
      </section> : null}

      <section className="panel-card reading-section slot-mb-lg" aria-labelledby="score-guide">
        <h2 id="score-guide" tabIndex={-1} className="slot-subcard-title research-anchor">How to read index scores</h2>
        <p><strong>{SCORE_LIMIT}</strong> The default feed shows the newest eligible stories first, not the highest scores.</p>
        <dl className="story-assessment-summary">
          {SCORE_GUIDE.map(({ label, scale, description }) => (
            <div key={label}><dt>{label} (/{scale})</dt><dd>{description}</dd></div>
          ))}
        </dl>
        <h3>Ranking rubric · /100</h3>
        <CompositeRubric />
        <h3>Shortlist rubric · /10</h3>
        <p>The full index can show an unrated story if it is in scope and was not rejected or marked irrelevant. Daily Top also requires a recorded assessment of at least {JUDGE_MIN_SCORE}/10. Qualifying stories compete within their Central Time publication day, ordered by assessment, then significance (without legacy feed-count points), rigor, and recency. Best composite is not an eligibility rule.</p>
        <p><Link href="/?curation=high-signal#results">High-signal</Link> is a separate filter: at least {HIGH_SIGNAL_POLICY.minimumAssessment}/10 assessment, at least {HIGH_SIGNAL_POLICY.minimumSignificance}/100 significance (excluding legacy feed-count points), and hype below {HIGH_SIGNAL_POLICY.hypeExclusiveMaximum}/100. It does not use Daily Top’s per-day cap.</p>
        <p>The Brief is a reading list, not a leaderboard: the daily edition uses the freshest available publication day, and the seven-day digest prioritizes distinct research topics. <Link href="/review#selection-rules">See the live cap and selection rules</Link>.</p>
        <details className="advanced-filters-disclosure">
          <summary>See the four assessment checks</summary>
          <dl className="story-assessment-summary">
            {ALIGNMENT_LAYERS.map((layer) => <div key={layer.id}><dt>{layer.label}</dt><dd>{layer.description}</dd></div>)}
          </dl>
        </details>
        <nav className="story-reading-links" aria-label="Find index evidence">
          <a href={`${links.benchmark}#scoring-benchmark`}>See benchmark results</a>
          <a href="/review#audit-ledger">Read selection decisions</a>
          <Link href="/sources">See which feeds are indexed</Link>
        </nav>
        <ScoringHandoff />
      </section>

      {!showExample ? examples : null}
    </>
  );
}
