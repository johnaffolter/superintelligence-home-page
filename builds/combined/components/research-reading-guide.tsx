import Link from "next/link";
import { WORKED_EVALUATION_EXAMPLES, type WorkedEvaluationExample } from "@/lib/canon-stories";
import { storyPath } from "@/lib/editorial";
import { pulseIssue } from "@/lib/pulse-editorial";
import { getWorkedExampleReference } from "@/lib/research-intake";
import { SCORE_GUIDE, SCORE_LIMIT } from "@/lib/score-reading";
import { serializeAnalysisLabQuery } from "@/lib/schemas";

export async function ResearchReadingGuide({ example, showExample }: { example: WorkedEvaluationExample; showExample: boolean }) {
  const context = pulseIssue.alignment;
  const live = await getWorkedExampleReference(showExample ? example : { title: "Alignment Faking in Large Language Models", url: context.source.href });
  const recordLink = live.record ? (
    <a href={`${storyPath(live.record.id)}#assessment`}>Read the matching index record: {live.record.title}</a>
  ) : null;

  return (
    <>
      <header className="guide-intro slot-mb-lg">
        <p className="guide-kicker">Research guide</p>
        <h1 className="guide-title">How to read the research</h1>
        <p className="guide-lede">Start with the publication. Then check what the index matched, what the evidence can support, and how the story connects to other work.</p>
      </header>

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
        <nav className="story-reading-links" aria-label="Find index evidence">
          <a href="/review#audit-ledger">Read selection decisions</a>
          <Link href="/sources">See which feeds are indexed</Link>
        </nav>
      </section>

      <section className="panel-card reading-section slot-mb-lg" aria-labelledby="example-picker-heading">
        <h2 id="example-picker-heading" tabIndex={-1} className="slot-subcard-title research-anchor">How the index handles tricky matches</h2>
        <p>“Alignment” can refer to AI behavior or to lining up features in an image. These fixed cases explain why the index treats those uses differently. They are not independent tests, source abstracts, or live ratings.</p>
        {showExample ? (
          <>
            <h3 id="examples-heading" tabIndex={-1} className="research-anchor">{example.title}</h3>
            <p>{example.unifiedResolution}</p>
            <p>{recordLink ?? (live.status === "unavailable" ? "The live index could not be checked." : "No matching live index record was found for this example.")}</p>
            <details className="advanced-filters-disclosure">
              <summary>Choose another fixed example</summary>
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
    </>
  );
}
