import { analyzeStory, getBestStoryScoreBreakdown } from "./analysis";
import { evaluateAssessmentRules } from "./assessment-rubric";
import { evaluateEvidenceDecision } from "./evidence-decision";
import { tagText } from "./ontology";
import { evaluatePaperRigor } from "./paper-rigor";
import type { PaperInspectionInput } from "./paper-inspection-input";

export function evaluatePaperInspection(passage: PaperInspectionInput) {
  const input = { ...passage, summary: passage.summary.trim() };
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
  const reportingProfile = evaluatePaperRigor({ ...input, sourceKinds: [input.sourceKind], preferArtifactRubric: true });
  const evidenceDecision = evaluateEvidenceDecision(input, reportingProfile, rules, tagged.inScope);
  return { tagged, analysis, rules, composite, evidenceDecision };
}
