import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { analyzeStory, computeBestStoryScore, detectBenchmarks } from "../../lib/analysis.ts";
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
