import { analyzeStory, getBestStoryScoreBreakdown } from "./analysis";
import { evaluateAssessmentRules } from "./assessment-rubric";
import { tagText } from "./ontology";
import type { PaperInspectionInput } from "./paper-inspection-input";

export function evaluatePaperInspection(input: PaperInspectionInput) {
  const tagged = tagText(input.title, input.summary);
  const analysis = analyzeStory({ ...input, topics: tagged.topics, sourceKinds: [input.sourceKind] });
  const rules = evaluateAssessmentRules({
    ...input, inScope: tagged.inScope, scopeReason: tagged.scopeReason,
    topicIds: tagged.rootTopics.map(({ id }) => id),
    significanceScore: analysis.significanceScore, rigorScore: analysis.rigorScore,
    hypeScore: analysis.hypeScore, promptInjection: analysis.paperRigor.promptInjection.fired,
  });
  const composite = getBestStoryScoreBreakdown({
    aiScore: rules.baseline.score, significanceScore: analysis.significanceScore,
    rigorScore: analysis.rigorScore, hypeScore: analysis.hypeScore,
  });
  return { tagged, analysis, rules, composite };
}
