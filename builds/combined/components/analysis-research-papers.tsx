import { createCms } from "v0-cms";
import config, { ANALYSIS_PAPER_TOPICS } from "../v0-cms.config";

const cms = createCms({ config });
const paperTopics = Object.entries(ANALYSIS_PAPER_TOPICS);

export async function AnalysisResearchPapers() {
  const papers = (await cms.getEntries("analysis-papers"))
    .filter(({ data }) => data.status === "published")
    .toSorted((a, b) => a.data.order - b.data.order || a.slug.localeCompare(b.slug));

  return (
    <section className="panel-card reading-section slot-mb-lg" aria-labelledby="research-papers">
      <h2 id="research-papers" tabIndex={-1} className="slot-subcard-title research-anchor">Research papers</h2>
      <p>Use these papers to decide what to check next. They are references for the reading method, not evidence that this index implements their benchmarks or that its scores are validated.</p>
      {papers.length === 0 ? <p>No published paper notes are available yet.</p> : null}
      {paperTopics.map(([topic, label]) => {
        const entries = papers.filter(({ data }) => data.topic === topic);
        if (!entries.length) return null;
        return (
          <section className="analysis-paper-group" key={topic} aria-labelledby={`papers-${topic}`}>
            <h3 id={`papers-${topic}`} tabIndex={-1} className="research-anchor">{label}</h3>
            <ul className="analysis-paper-list">
              {entries.map(({ slug, data }) => (
                <li key={slug}>
                  <p className="analysis-citation">{data.authors} · {data.venue} · {data.year}</p>
                  <h4><a className="research-text-link" href={data.url}>{data.title}</a></h4>
                  <p><strong>What the paper shows:</strong> {data.finding}</p>
                  <p><strong>What to check next:</strong> {data.nextCheck}</p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </section>
  );
}
