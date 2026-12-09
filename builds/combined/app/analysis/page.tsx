import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CopyLinkButton } from "@/components/copy-link-button";
import { EvidenceCalibrationPanel } from "@/components/evidence-calibration-panel";
import { InteractivePaperFigure } from "@/components/interactive-paper-figure";
import { ResearchReadingGuide } from "@/components/research-reading-guide";
import { RouteHero } from "@/components/route-hero";
import { ScoringBenchmark } from "@/components/scoring-benchmark";
import { getCurrentUser } from "@/lib/auth";
import { WORKED_EVALUATION_EXAMPLES } from "@/lib/canon-stories";
import { EvidenceReplayCaseSchema, workedExampleInput, workedExampleLinks } from "@/lib/evidence-replay";
import { ExampleComparison } from "@/components/example-comparison";
import { ScoringHandoff } from "@/components/scoring-handoff";
import { paperInspectionLinks, resolvePaperInspection } from "@/lib/paper-inspection-input";
import { RESEARCH_ACTIONS } from "@/lib/route-experience";
import { parseAnalysisLabQuery, serializeAnalysisLabQuery, type AnalysisTab } from "@/lib/schemas";
import {
  getSimOuterLoopReport,
  runSiHarnessVariant,
  SI_BENCHMARK_CASES,
} from "@/lib/sim-loop";

export const metadata: Metadata = {
  title: "Research reading guide",
  description: "Follow primary sources, understand why stories match a topic, and distinguish index scores from evidence for a claim.",
};

export const dynamic = "force-dynamic";

function AnalysisNavigation({ active, example, against, href }: { active: Exclude<AnalysisTab, "forensics">; example: string; against?: string; href: string }) {
  const links = workedExampleLinks(example, against);
  const views = [
    { id: "guide", ...RESEARCH_ACTIONS.guide, href: links.guide },
    { id: "worked-examples", ...RESEARCH_ACTIONS.scores, href: links.example.split("#")[0] },
    { id: "live-inspector", ...RESEARCH_ACTIONS.inspector, href: active === "live-inspector" ? href : links.inspector.split("#")[0] },
    { id: "sim-loop", ...RESEARCH_ACTIONS.benchmark, href: active === "sim-loop" ? href : links.benchmark },
  ];
  return (
    <nav className="guide-nav analysis-nav" aria-label="Research analysis sections">
      {views.map(({ id, label, href }) => <Link key={id} href={href} aria-current={active === id ? "page" : undefined}>{label}</Link>)}
    </nav>
  );
}

export default async function AnalysisLabPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const q = parseAnalysisLabQuery(raw);
  const selectedExample = WORKED_EVALUATION_EXAMPLES.find((e) => e.id === q.example) ?? WORKED_EVALUATION_EXAMPLES[0];
  const requestedTab = Array.isArray(raw.tab) ? raw.tab[0] : raw.tab;
  if (q.tab === "forensics") redirect(RESEARCH_ACTIONS.scoringComparison.href);
  const peer = EvidenceReplayCaseSchema.safeParse(q.against);
  const against = peer.success && peer.data !== selectedExample.id ? peer.data : undefined;
  const caseContext = { example: selectedExample.id, against };
  const links = workedExampleLinks(selectedExample.id, against);
  const explicitRound = raw.round !== undefined || raw.track !== undefined;
  const explicitTools = requestedTab === "sim-loop" || q.tab === "live-inspector" || explicitRound || Boolean(q.title);
  const showExample = q.tab === "worked-examples" || (requestedTab !== "guide" && !explicitTools && raw.example !== undefined);
  if (requestedTab === "guide" || !explicitTools || showExample) {
    return <>
      <RouteHero route="analysis" title={showExample ? RESEARCH_ACTIONS.scores.label : undefined}
        description={showExample ? "Run the same scoring rules on fixed samples. These are not live ratings." : undefined}
        primary={false} related={showExample ? [] : undefined} />
      <AnalysisNavigation active={showExample ? "worked-examples" : "guide"} {...caseContext} href={links.example} />
      {showExample ? <div className="guide-utilities" role="group" aria-label="Share the selected example">
        <CopyLinkButton relativeHref={links.example} />
        <a href={links.json} className="btn-secondary btn-small">Replay JSON</a>
        {selectedExample.id !== WORKED_EVALUATION_EXAMPLES[0].id || against ? <Link href={RESEARCH_ACTIONS.scores.href} className="btn-ghost btn-small">Reset examples</Link> : null}
      </div> : null}
      <ResearchReadingGuide example={selectedExample} against={against} showExample={showExample} />
    </>;
  }

  if (q.tab === "live-inspector") {
    const currentHref = serializeAnalysisLabQuery({ ...q, ...caseContext, track: undefined, round: undefined });
    const user = await getCurrentUser().catch(() => null);
    const signinHref = user ? null : `/signin?${new URLSearchParams({ returnTo: `${currentHref}#evidence-decision` })}`;
    const sampleInput = workedExampleInput(selectedExample);
    const sampleRun = paperInspectionLinks(sampleInput, selectedExample.id, against);
    const fixedShare = sampleRun ? { inputPage: sampleRun.page, page: links.inspector, json: links.json } : null;
    const secondaryExample = paperInspectionLinks({
      title: "A newsletter reports an AI alignment result",
      summary: "A report says a frontier AI study improved oversight accuracy by 18%. That may depend on the tasks. The report does not explain how the baseline was chosen.",
      url: "", sourceKind: "newsletter", sourceCount: 1,
    }, selectedExample.id, against);
    return <>
      <header className="inspector-heading">
        <h1 className="feed-heading" id="inspector-heading">{RESEARCH_ACTIONS.inspector.label}</h1>
      </header>
      <AnalysisNavigation active="live-inspector" {...caseContext} href={currentHref} />
      <section aria-labelledby="inspector-heading">
        <InteractivePaperFigure key={currentHref} initialInput={resolvePaperInspection(q, sampleInput)} {...caseContext} signinHref={signinHref} fixedShare={fixedShare} />
        <EvidenceCalibrationPanel />
        <details className="advanced-filters-disclosure evidence-example-more">
          <summary>Other practice examples</summary>
          <nav className="story-reading-links" aria-label="Other evidence review examples">
            <a href={workedExampleLinks("alignment-faking", against === "alignment-faking" ? undefined : against).inspector}>Alignment study</a>
            <a href={workedExampleLinks("mesa-optimization-2019", against === "mesa-optimization-2019" ? undefined : against).inspector}>Foundational agenda</a>
            {secondaryExample ? <a href={`${secondaryExample.page}#evidence-decision`}>Fictional newsletter</a> : null}
            {!q.title ? <a href={links.example}>Read the worked example</a> : null}
          </nav>
        </details>
      </section>
    </>;
  }

  const benchmarkHref = serializeAnalysisLabQuery({ tab: "sim-loop", ...caseContext, track: explicitRound ? q.track : undefined, round: explicitRound ? q.round : undefined });
  const simReport = getSimOuterLoopReport(q.track, q.round);
  const activeEntry =
    simReport.memoryLedger.find((m) => m.round === simReport.activeRound) ??
    simReport.memoryLedger[simReport.memoryLedger.length - 1];

  return (
    <>
      <RouteHero route="analysis" title={RESEARCH_ACTIONS.benchmark.label} description="Index scores classify stories. They do not verify claims." primary={false} related={[]} />
      <AnalysisNavigation active="sim-loop" {...caseContext} href={benchmarkHref} />
      <div className="guide-utilities" role="group" aria-label="Share the scoring benchmark">
        <CopyLinkButton relativeHref={`${benchmarkHref}${explicitRound ? "#harness-round" : "#scoring-benchmark"}`} />
        <a href={`/api/analyze${benchmarkHref.slice("/analysis".length)}`} className="btn-secondary btn-small">Benchmark JSON</a>
        {explicitRound ? <Link href={links.benchmark} className="btn-ghost btn-small">Reset benchmark round</Link> : null}
      </div>

      {q.tab === "sim-loop" && (
        <section aria-labelledby="harness-intro-heading">
          <ScoringBenchmark />
          <ScoringHandoff />
          <section className="panel-card reading-section slot-mb-lg" aria-label="Compare current practice cases">
            <ExampleComparison id={selectedExample.id} against={against} />
          </section>
          <div className="guide-section-intro">
            <h2 id="harness-intro-heading" className="section-heading">What the tests check</h2>
            <p className="section-lede">These {SI_BENCHMARK_CASES.length} fixed curation cases check scoring behavior. They are not live stories or independent assessments.</p>
            <Link className="research-text-link" href={RESEARCH_ACTIONS.scoringComparison.href}>{RESEARCH_ACTIONS.scoringComparison.label}</Link>
          </div>
          <details id="harness-round" tabIndex={-1} className="advanced-filters-disclosure guide-harness-disclosure research-anchor" open={raw.track !== undefined || raw.round !== undefined}>
            <summary><span>View harness rounds and decoder replay</span><span className="disclosure-chevron" aria-hidden="true" /></summary>
          <div className="workspace-toolbar slot-mb-lg">
            <div className="toolbar-top-bar">
              <div className="view-lenses" role="group" aria-label="Select SIM outer-loop domain track">
                <Link
                  href={`${serializeAnalysisLabQuery({ tab: "sim-loop", ...caseContext, track: "si-curation", round: 3 })}#harness-round`}
                  className="lens-tab"
                  aria-current={q.track === "si-curation" ? "true" : undefined}
                >
                  Track A · Curation Harness (H₀ → H₃)
                </Link>
                <Link
                  href={`${serializeAnalysisLabQuery({ tab: "sim-loop", ...caseContext, track: "gemma-decoder", round: 1 })}#harness-round`}
                  className="lens-tab"
                  aria-current={q.track === "gemma-decoder" ? "true" : undefined}
                >
                  Track B · Gemma v6 Tool-Decoder Replay
                </Link>
              </div>

              <div className="utility-group" role="group" aria-label="Select outer-loop round">
                <span className="mono-kicker">Iteration:</span>
                {[0, 1, 2, 3].map((r) => (
                  <Link
                    key={r}
                    href={`${serializeAnalysisLabQuery({ tab: "sim-loop", ...caseContext, track: q.track, round: r })}#harness-round`}
                    className="taxonomy-chip"
                    aria-current={simReport.activeRound === r ? "true" : undefined}
                  >
                    <span>
                      Round {r} (H<sub>{r}</sub>)
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="sim-figure-intro">
              <div>
                <h2 id="sim-heading" className="atlas-heading sim-intro-title">
                  {simReport.title}
                </h2>
                <p className="sim-intro-sub">{simReport.subtitle}</p>
              </div>
            </div>

            {/* Clean Mathematical Architecture Diagram */}
            <div className="sim-loop-diagram" aria-label="SIM in the agentic outer loop architecture">
              <div className="sim-node">
                <span className="sim-node-step">STAGE 01 · EVALUATOR</span>
                <strong className="sim-node-heading">
                  Frozen Policy <i>M</i> in <i>H</i>
                  <sub>t</sub>
                </strong>
                <span className="sim-node-sub">
                  Executes frozen policy <i>M</i> inside harness <i>H</i>
                  <sub>t</sub> on evolve-set tasks; emits feedback <i>F</i>
                  <sub>t</sub> and execution trace <i>D</i>
                  <sub>t</sub>.
                </span>
              </div>

              <div className="sim-node">
                <span className="sim-node-step">STAGE 02 · PROPOSER</span>
                <strong className="sim-node-heading">
                  Reads <i>D</i>
                  <sub>t</sub> + Memory <i>M</i>
                  <sub>t</sub>
                </strong>
                <span className="sim-node-sub">
                  Consults <i>M</i>
                  <sub>t</sub> so previously falsified edits are never repeated; synthesizes <i>k</i> candidate harnesses{" "}
                  <i>H</i>
                  <sub>t</sub>
                  <sup>(1..k)</sup>.
                </span>
              </div>

              <div className="sim-node">
                <span className="sim-node-step">STAGE 03 · SELECTOR</span>
                <strong className="sim-node-heading">
                  Verify &amp; Gate <i>H</i>
                  <sub>t+1</sub>
                </strong>
                <span className="sim-node-sub">
                  Promotes <i>H</i>
                  <sub>t+1</sub> if and only if the target failure is resolved AND all prior regression gates hold.
                </span>
              </div>

              <div className="sim-node memory-node">
                <span className="sim-node-step">STAGE 04 · INVARIANT LEDGER</span>
                <strong className="sim-node-heading">
                  Self-Improvement Memory <i>M</i>
                  <sub>t</sub>
                </strong>
                <span className="sim-node-sub">
                  Records root cause, signal trace, predicted vs. observed deltas, and rejected candidates. The cases are public and not independently sealed.
                </span>
              </div>
            </div>
          </div>

          {/* Active Round Inspection Plate */}
          <article className="panel-card elevated-plate slot-mb-lg">
            <div className="story-header-row slot-mb-sm">
              <div className="story-kicker">
                <span className="landmark-seal">
                  Round {activeEntry.round} · {activeEntry.retainedHarnessId}
                </span>
                <span>{activeEntry.checkpointOrPolicy}</span>
                <span className="kicker-sep">·</span>
                <span>{activeEntry.benchmarkSplit}</span>
              </div>
            </div>

            <h3 className="sim-root-heading">Diagnosed Root Cause &amp; Decisive Signal Trace</h3>
            <p className="sim-root-copy">
              <strong>Root cause:</strong> {activeEntry.rootCause}
            </p>
            <div className="ai-assessment sim-trace-box">
              <span className="ai-score-chip">Decisive Trace</span>
              <span className="ai-reason-text">{activeEntry.decisiveSignalTrace}</span>
            </div>

            <h4 className="mono-kicker sim-kicker-spaced">
              PROPOSER CANDIDATES SCREENED BY SELECTOR ({activeEntry.candidatesEvaluated.length})
            </h4>
            <div className="candidate-grid">
              {activeEntry.candidatesEvaluated.map((cand) => (
                <div key={cand.id} className={`candidate-card ${cand.selected ? "selected" : "rejected"}`}>
                  <div className="candidate-card-head">
                    <strong className="candidate-card-label">{cand.label}</strong>
                    <span className={cand.selected ? "landmark-seal sage" : "hype-seal"}>
                      {cand.selected ? "✓ Retained" : "✕ Rejected → Logged in M_t"}
                    </span>
                  </div>

                  <p className="candidate-edit-copy">
                    <strong>Proposed edit:</strong> {cand.proposedEdit}
                  </p>
                  <p className="candidate-pred-copy">
                    <strong>Predicted:</strong> {cand.predictedEffect}
                  </p>
                  <p className="candidate-obs-copy">
                    <strong>Observed:</strong> {cand.observedOutcome}
                  </p>

                  <div className="candidate-metrics-row">
                    <span className="metric-pill">
                      <span className="metric-pill-label">Evolve</span>
                      <strong className="metric-pill-val">{cand.evolveScore}%</strong>
                    </span>
                    <span className="metric-pill">
                      <span className="metric-pill-label">Precision</span>
                      <strong className="metric-pill-val">{cand.precisionPct}%</strong>
                    </span>
                    <span className="metric-pill">
                      <span className="metric-pill-label">Recall</span>
                      <strong className="metric-pill-val">{cand.recallPct}%</strong>
                    </span>
                    <span className="metric-pill">
                      <span className="metric-pill-label">Gates</span>
                      <strong className="metric-pill-val">{cand.regressionCheckPassed ? "PASS" : "HOLD"}</strong>
                    </span>
                  </div>

                  <p className="candidate-rationale-copy">
                    <strong>Selector rationale:</strong> {cand.selectorRationale}
                  </p>
                </div>
              ))}
            </div>
          </article>

          <div className="panel-grid">
            <section className="panel-card" aria-labelledby="holdout-heading">
              <span className="mono-kicker brass-dot">GOODHART CONTAINMENT</span>
              <h3 id="holdout-heading" className="holdout-card-heading">
                Public Regression Examples (not a sealed holdout; <i>M</i>
                <sub>t</sub>)
              </h3>
              <p className="holdout-rule-copy">{simReport.sealedHoldoutSummary.isolationRule}</p>

              {/* Native Accessible Slotted Progress Comparison: Baseline H_0 vs Retained H_3 */}
              <div className="waterfall-list holdout-bars">
                <div className="waterfall-row">
                  <div className="waterfall-meta">
                    <span>Baseline Harness (H₀)</span>
                    <span className="mono-num">{simReport.sealedHoldoutSummary.baselinePct}%</span>
                  </div>
                  <progress
                    className="slot-progress soft"
                    value={simReport.sealedHoldoutSummary.baselinePct}
                    max={100}
                    aria-label="Baseline harness public regression score"
                  />
                </div>
                <div className="waterfall-row">
                  <div className="waterfall-meta">
                    <strong>Retained Unified Harness (H₃)</strong>
                    <strong className="mono-num">{simReport.sealedHoldoutSummary.retainedPct}%</strong>
                  </div>
                  <progress
                    className="slot-progress"
                    value={simReport.sealedHoldoutSummary.retainedPct}
                    max={100}
                    aria-label="Retained unified harness public regression score"
                  />
                </div>
              </div>

              <p className="holdout-detail-copy">{simReport.sealedHoldoutSummary.detail}</p>
            </section>

            <section className="panel-card" aria-labelledby="allrounds-heading">
              <span className="mono-kicker">CUMULATIVE MEMORY LEDGER</span>
              <h3 id="allrounds-heading" className="ledger-card-heading">
                Iteration History (<i>M</i>
                <sub>0</sub> → <i>M</i>
                <sub>3</sub>)
              </h3>
              <ul className="stack-list">
                {simReport.memoryLedger.map((entry) => {
                  const isCurrent = entry.round === simReport.activeRound;
                  return (
                    <li key={entry.round} className={`stack-row ledger-stack-row${isCurrent ? " highlighted" : ""}`}>
                      <div className="ledger-row-inner">
                        <Link
                          href={`${serializeAnalysisLabQuery({ tab: "sim-loop", ...caseContext, track: q.track, round: entry.round })}#harness-round`}
                          className={`ledger-round-link${isCurrent ? " is-current" : ""}`}
                        >
                          Round {entry.round} · {entry.retainedHarnessId}
                        </Link>
                        <span className="mono-kicker">
                          {entry.candidatesEvaluated.length} candidate{entry.candidatesEvaluated.length === 1 ? "" : "s"}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          <h3 className="section-heading">When to Train After Fixing the Harness (Residual Error Curriculum)</h3>
          <p className="section-lede">
            Lock the deterministic harness before comparing model checkpoints so weight updates or judge prompts earn credit solely for irreducible reasoning improvements.
          </p>
          <div className="matrix-table-wrap">
            <table className="matrix-table">
              <thead>
                <tr>
                  <th>Residual Failure Class</th>
                  <th>Contrastive Curriculum Examples</th>
                  <th>Causal Isolation Mechanism</th>
                  <th>Executable Verification Gate</th>
                </tr>
              </thead>
              <tbody>
                {simReport.residualTrainingRules.map((rule, idx) => (
                  <tr key={idx}>
                    <td>
                      <strong>{rule.whenToTrain}</strong>
                    </td>
                    <td>{rule.examplesToPrioritize}</td>
                    <td>{rule.whyItWorks}</td>
                    <td>{rule.verificationGate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {q.track === "si-curation" && (
            <>
              <h3 className="section-heading">
                Public Regression Execution Trace (<i>H</i>
                <sub>0</sub> Build A vs. <i>H</i>
                <sub>3</sub> Unified)
              </h3>
              <div className="matrix-table-wrap">
                <table className="matrix-table">
                  <thead>
                    <tr>
                      <th>Split &amp; Family</th>
                      <th>Benchmark Paper / Adversarial Noise Case</th>
                      <th>H₀ (Build A Baseline)</th>
                      <th>H₃ (Unified Engine)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SI_BENCHMARK_CASES.map((c) => {
                      const h0 = runSiHarnessVariant(0, c);
                      const h3 = runSiHarnessVariant(3, c);
                      return (
                        <tr key={c.id}>
                          <td>
                            <span className={c.split === "sealed-holdout" ? "landmark-seal" : "era-seal"}>{c.split === "sealed-holdout" ? "public regression" : c.split}</span>
                            <div className="bench-family-sub">
                              {c.family} ({c.publishedYear})
                            </div>
                          </td>
                          <td>
                            <strong>{c.title}</strong>
                            <div className="bench-expected-sub">
                              Expected: {c.expectedInScope ? `In-scope (${c.expectedRootTopic ?? "SI"})` : "Excluded (out-of-scope)"}
                              {c.expectedHighRank === false ? " · Low rank (hype/injected)" : ""}
                            </div>
                          </td>
                          <td className="bench-cell-muted">
                            <strong>{h0.inScope ? (h0.highRank ? "KEPT (8.0+)" : "KEPT (low)") : "DROPPED"}</strong>
                            <div>{h0.note}</div>
                          </td>
                          <td className="bench-cell">
                            <strong>{h3.inScope ? (h3.highRank ? "KEPT (8.0+)" : "CAPPED / REJECTED") : "BLOCKED ($0)"}</strong>
                            <div className="slot-text-secondary">{h3.note}</div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
          </details>
        </section>
      )}

    </>
  );
}
