import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { analyzeStory, computeBestStoryScore, detectBenchmarks, getBestStoryScoreBreakdown } from "../../lib/analysis.ts";
import { FEED_SCORE_EXAMPLES, getCompositeBenchmark } from "../../lib/scoring-evaluation.ts";
import { getCurationBenchmark } from "../../lib/sim-loop.ts";
import { feedExcerpt } from "../../lib/text.ts";
import { tagText } from "../../lib/ontology.ts";
import { detectFormalProof, evaluatePaperRigor } from "../../lib/paper-rigor.ts";

describe("Evidence reliability safeguards", () => {
  it("ignores URL-only reporting markers and bounds raw input before normalization", () => {
    const input = { title: "Research notes", summary: "A discussion.", sourceKinds: ["news" as const] };
    assert.deepEqual(evaluatePaperRigor({ ...input, url: "https://example.org/study/caveats/forecast" }), evaluatePaperRigor(input));
    const padded = " ".repeat(6000);
    assert.deepEqual(evaluatePaperRigor({ ...input, summary: padded + "This study reports caveats." }), evaluatePaperRigor({ ...input, summary: padded }));
  });

  it("does not reward multiple feed entries or invent a judge score", () => {
    const input = { title: "AI safety evaluation", summary: "We evaluate frontier models.", sourceKinds: ["papers" as const] };
    assert.equal(analyzeStory({ ...input, sourceCount: 1 }).significanceScore, analyzeStory({ ...input, sourceCount: 3 }).significanceScore);
    const score = { aiScore: null, significanceScore: 50, rigorScore: 30, hypeScore: 0 };
    assert.equal(computeBestStoryScore({ ...score, sourceCount: 1 }), computeBestStoryScore({ ...score, sourceCount: 3 }));
    assert.ok(computeBestStoryScore({ ...score, sourceCount: 1 }) < computeBestStoryScore({ ...score, aiScore: 7.8, sourceCount: 1 }));
  });

  it("normalizes the 90-point ceiling and keeps scores monotonic with raw ranking", () => {
    assert.ok(getCompositeBenchmark().every((item) => item.passed));
    const scores = [null, 1, 4, 7.9, 8, 9.8, 10].flatMap((aiScore) =>
      [0, 45, 100].flatMap((significanceScore) => [0, 38, 100].flatMap((rigorScore) =>
        [0, 29, 30, 100].map((hypeScore) => getBestStoryScoreBreakdown({ aiScore, significanceScore, rigorScore, hypeScore }))
      ))
    ).sort((a, b) => a.raw - b.raw);
    assert.equal(scores[0]?.score, 0);
    assert.equal(scores.at(-1)?.score, 100);
    assert.ok(scores.every(({ score }, index) => index === 0 || score >= scores[index - 1].score));
  });

  it("benchmarks fixed decisions on the same cases and distinguishes the feed examples", () => {
    const { cases, results, expectedShortlists } = getCurationBenchmark();
    assert.equal(cases.length, 14);
    assert.equal(new Set(cases.map(({ id }) => id)).size, cases.length);
    assert.equal(results.length, 3);
    for (const row of results) assert.equal(row.trueShortlists + row.missedShortlists, expectedShortlists);
    assert.ok(results[2].falseShortlists < Math.max(results[0].falseShortlists, results[1].falseShortlists));
    assert.ok(FEED_SCORE_EXAMPLES[0].rulesScore > FEED_SCORE_EXAMPLES[1].rulesScore);
    assert.ok(FEED_SCORE_EXAMPLES[0].composite > FEED_SCORE_EXAMPLES[1].composite);
  });

  it("preserves attribution and sentence boundaries in feed excerpts", () => {
    assert.deepEqual(feedExcerpt(null), { text: "", wasTocBoilerplate: false, shortened: false });
    assert.match(feedExcerpt("Contents 1 Overview 2 Methods 3 Results").text, /Methods/);
    assert.deepEqual(feedExcerpt("arXiv:2503.12345v1 Announce Type: new Abstract: The authors report a result. The effect does not generalize to other models.", 39), {
      text: "The authors report a result.", wasTocBoilerplate: false, shortened: true,
    });
    assert.equal(feedExcerpt("This source records one method.").shortened, false);
  });

  it("does not attribute a neighboring survey percentage to a benchmark", () => {
    const hits = detectBenchmarks("We evaluate SWE-bench. A separate survey found 91% of participants agree.");
    assert.equal(hits.find((hit) => hit.id === "swe-bench")?.score ?? null, null);
    assert.ok(hits.every((hit) => hit.score === null));
  });

  it("does not use neighboring sentences as claim evidence", () => {
    const result = evaluatePaperRigor({ title: "AI research", summary: "We demonstrate a breakthrough. A separate survey included 200 participants." });
    assert.equal(result.claims.items.find((c) => c.sentence.includes("demonstrate"))?.level, "unbacked");
  });

  it("does not turn negated proof or audit mentions into verification", () => {
    assert.equal(detectFormalProof("The paper does not use Lean 4 and was not independently audited.").rungId, "none");
    assert.notEqual(detectFormalProof("The theorem uses Lean 4 but was not independently audited.").rungId, "outside-checked");
  });

  it("does not tag a solely negated topic", () => {
    assert.equal(tagText("A generic study", "This does not investigate mechanistic interpretability.").rootTopics.some((topic) => topic.id === "interpretability"), false);
  });
});
