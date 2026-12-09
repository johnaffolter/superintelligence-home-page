import { z } from "zod";

export const evidenceRevision = "ae87ebc718b5be7193e26b0d52bba61d68cea258";
const repository = "https://github.com/johnaffolter/superintelligence-home-page";
const source = (path: string, lines: string) => ({ path, lines, url: `${repository}/blob/${evidenceRevision}/${path}#${lines}` });
const specification = "specs/001-superintelligence-homepage/spec.md";

export const EvidenceRecordSchema = z.object({
  id: z.string(),
  kind: z.enum(["Decision", "Risk", "Requirement", "Success criterion", "Workflow", "Command"]),
  title: z.string(),
  terms: z.string(),
  note: z.string(),
  source: z.object({ path: z.string(), lines: z.string(), url: z.url() }),
});

export const RelationshipSchema = z.enum(["SUPERSEDES", "ADDRESSES_WITH", "CHECKS_AGAINST", "RUNS", "COMPARE_WITH"]);
export type EvidenceRecord = z.infer<typeof EvidenceRecordSchema>;
export type Relationship = z.infer<typeof RelationshipSchema>;

export const relationshipLabel: Record<Relationship, string> = {
  SUPERSEDES: "Replaced this plan",
  ADDRESSES_WITH: "Mitigation",
  CHECKS_AGAINST: "Success target",
  RUNS: "Invokes this command",
  COMPARE_WITH: "Compare with the other build",
};

export const evidenceRecords: EvidenceRecord[] = [
  { id: "combined", kind: "Decision", title: "Use a third, Combined build", terms: "combined third final decision contract strengths", note: "On November 23, the team recorded a third build that reused Build A’s fixed phrases and Build B’s topic filters and inspectable scores.", source: source("CONTRACT.md", "L134-L138") },
  { id: "baseline", kind: "Decision", title: "Choose one base and move up to two features", terms: "base merge earlier tiebreaker features contract", note: "The previous plan allowed up to two features or fixes to move into the chosen base, followed by acceptance tests.", source: source("CONTRACT.md", "L119-L128") },
  { id: "r5", kind: "Risk", title: "R5 · the index can misjudge relevance", terms: "r5 classification risk relevance governance", note: "Risk item 5 describes ambiguous boundaries: the rules can admit off-topic items or miss relevant research. The register marks its mitigations as planned.", source: source(specification, "L289") },
  { id: "req005", kind: "Requirement", title: "REQ-005 · show the matched words", terms: "requirement match words topics transparency", note: "Show the words that caused each topic tag so readers can see why a story appears. A phrase match does not verify a claim.", source: source(specification, "L174-L176") },
  { id: "sc004", kind: "Success criterion", title: "SC-004 · at least 18 relevant stories out of 20", terms: "sample live relevance target success criterion", note: "The specification asks both partners to judge the sample. This is a target, not a recorded test result.", source: source(specification, "L267-L268") },
  { id: "combined-ci", kind: "Workflow", title: "Combined’s continuous integration workflow", terms: "combined continuous integration workflow gate checks", note: "At this revision the workflow step is named “Unit and acceptance tests,” but it calls only npm run test:unit. The step name alone does not establish browser coverage.", source: source(".github/workflows/combined-ci.yml", "L45-L49") },
  { id: "combined-unit", kind: "Command", title: "Combined’s test:unit command", terms: "unit test script node package manifest", note: "The command runs Node tests under tests/unit. This record does not tell us whether any particular run passed.", source: source("builds/combined/package.json", "L16-L17") },
  { id: "matt-ci", kind: "Workflow", title: "Build A’s acceptance-test step", terms: "matt playwright browser acceptance build a", note: "Build A has an explicit acceptance-test command and uploads Playwright results on failure. This is a contrast in configuration, not a comparison of test outcomes.", source: source(".github/workflows/build-a-ci.yml", "L85-L95") },
];

export const evidenceEdges = [
  { from: "combined", to: "baseline", kind: "SUPERSEDES" },
  { from: "r5", to: "req005", kind: "ADDRESSES_WITH" },
  { from: "r5", to: "sc004", kind: "CHECKS_AGAINST" },
  { from: "combined-ci", to: "combined-unit", kind: "RUNS" },
  { from: "combined-ci", to: "matt-ci", kind: "COMPARE_WITH" },
] satisfies { from: string; to: string; kind: Relationship }[];

export const EvidenceQuestionSchema = z.enum(["decision", "relevance", "ci"]);
export type EvidenceQuestion = z.infer<typeof EvidenceQuestionSchema>;
export const defaultEvidenceQuestion: EvidenceQuestion = "decision";
export const evidenceQuestions: Record<EvidenceQuestion, { label: string; terms: string[] }> = {
  decision: { label: "What did the Combined build replace?", terms: ["combined", "third"] },
  relevance: { label: "What addresses the relevance risk?", terms: ["r5", "relevance"] },
  ci: { label: "What checks does Combined’s workflow run?", terms: ["combined", "workflow"] },
};

export function parseEvidenceQuestion(value: unknown): EvidenceQuestion {
  const parsed = EvidenceQuestionSchema.safeParse(value);
  return parsed.success ? parsed.data : defaultEvidenceQuestion;
}
