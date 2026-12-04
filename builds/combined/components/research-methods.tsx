import Link from "next/link";

export function ResearchMethods() {
  return (
    <section className="research-methods" aria-labelledby="research-methods-heading">
      <div className="research-methods-intro">
        <span className="mono-kicker">A note on evidence</span>
        <h2 id="research-methods-heading">A starting point, not a verdict.</h2>
        <p>Use this index to find and examine work—not as a substitute for reading the source.</p>
        <div className="research-methods-links">
          <Link href="/analysis?tab=worked-examples">Explore worked examples →</Link>
          <Link href="/sources">View indexed sources →</Link>
        </div>
      </div>
      <dl className="research-methods-list">
        <div>
          <dt>Scores are signals</dt>
          <dd>Significance and rigor are heuristic indicators, not peer review or proof of a claim.</dd>
        </div>
        <div>
          <dt>Matches are not evidence</dt>
          <dd>Topic and marker matches can be wrong; multiple feeds do not imply independent corroboration.</dd>
        </div>
        <div>
          <dt>Inspect the record</dt>
          <dd>Open a result’s audit for matched phrases and scoring details, then check the original publication. Older assessments may use earlier rules.</dd>
        </div>
      </dl>
    </section>
  );
}
