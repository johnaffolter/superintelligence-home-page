import { BEST_SCORE_POLICY, getBestStoryScoreBreakdown } from "./analysis";
import { WORKED_EVALUATION_EXAMPLES } from "./canon-stories";
import { evaluatePaperInspection } from "./paper-inspection";

export { evaluatePaperInspection };

export const FEED_SCORE_EXAMPLES = [
  { id: "extracting-concepts-gpt4", label: "A method with a comparison", explanation: "The example names a technique for interpreting a model and compares it with a baseline. Those are topic and evidence signals, not a check of the result." },
  { id: "cv-visual-alignment-fp", label: "A word match that means something else", explanation: "“Alignment” here means lining up image features, not steering or overseeing an AI model. The rules leave it out of scope." },
].map((item) => {
  const example = WORKED_EVALUATION_EXAMPLES.find(({ id }) => id === item.id)!;
  const { rules, composite } = evaluatePaperInspection(example);
  return { ...item, title: example.title, rulesScore: rules.baseline.score, composite: composite.score };
});

const COMPOSITE_FIXTURES = [
  { label: "Maximum signals; no hype", aiScore: 10, significanceScore: 100, rigorScore: 100, hypeScore: 0, previous: 90, expected: 100 },
  { label: "Same signals; no recorded assessment", aiScore: null, significanceScore: 100, rigorScore: 100, hypeScore: 0, previous: 46, expected: 51 },
  { label: "Strong assessment and evidence; hype penalty", aiScore: 9, significanceScore: 85, rigorScore: 80, hypeScore: 75, previous: 63, expected: 70 },
  { label: "Penalty exceeds all positive points", aiScore: null, significanceScore: 0, rigorScore: 0, hypeScore: 100, previous: 0, expected: 0 },
] as const;

export function getCompositeBenchmark() {
  return COMPOSITE_FIXTURES.map(({ label, previous, expected, ...input }) => {
    const { score } = getBestStoryScoreBreakdown(input);
    return { label, previous, previousMaximum: BEST_SCORE_POLICY.rawMaximum, expected, actual: score, passed: score === expected };
  });
}
