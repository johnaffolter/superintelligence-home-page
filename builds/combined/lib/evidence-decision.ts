import { z } from "zod";
import type { AssessmentRules } from "./assessment-rubric";
import { isNegatedAt, splitSentences } from "./paper-rigor";
import { PAPER_TEXT_LIMITS, SourceKindSchema, type PaperRigorSummary } from "./schemas";

export const EVIDENCE_DECISION_VERSION = "si-evidence-decision-v2";

export const EvidenceInputSchema = z.strictObject({
  title: z.string().trim().min(5).max(PAPER_TEXT_LIMITS.title),
  summary: z.string().trim().min(1).max(PAPER_TEXT_LIMITS.summary),
  url: z.string().trim().max(PAPER_TEXT_LIMITS.url),
  sourceKind: SourceKindSchema,
  sourceCount: z.number().int().min(1).max(10),
});

export const EVIDENCE_PROFILE_LABELS = {
  empirical: "Empirical study",
  survey: "Survey or synthesis",
  reporting: "Secondary reporting",
  "theory-governance": "Theory or governance",
} as const;

const CRITERION = {
  design: { label: "Methods and sample", check: "Find the protocol and what was actually sampled in the original methods." },
  comparison: { label: "Measured result and comparator", check: "Check the result and the comparison group in the same table or experiment." },
  robustness: { label: "Uncertainty and generalization", check: "Look for seed variation or uncertainty and what was held out." },
  limits: { label: "Limits and failure modes", check: "Read the limitations and check which claims exceed the tested conditions." },
  reproduction: { label: "Reproduction materials", check: "Open the code or data and check whether its version and protocol match the study." },
  coverage: { label: "Corpus and selection", check: "Check what was included, excluded, and how the corpus was selected." },
  synthesis: { label: "Taxonomy and comparison", check: "Check that the synthesis represents the cited studies, including conflicting findings." },
  attribution: { label: "Primary reference", check: "Find the original publication and locate the passage that supports the reported claim." },
  specificity: { label: "Concrete reported result", check: "Compare the quoted number with its denominator and definition in the primary source." },
  uncertainty: { label: "Caveats and uncertainty", check: "Check which statements are observations and which are interpretations or forecasts." },
  scope: { label: "Formal scope and assumptions", check: "Read the exact statement, assumptions, or scope of the official text." },
  mechanism: { label: "Mechanism and risk", check: "Check how the mechanism addresses the stated risk and where it can fail." },
} as const;

type CriterionId = keyof typeof CRITERION;
type CriterionSpec = { id: CriterionId; essential: boolean; markers: readonly string[] };

const PROFILES = {
  empirical: [
    { id: "design", essential: true, markers: ["method", "sample"] },
    { id: "comparison", essential: true, markers: ["numbers", "baseline"] },
    { id: "robustness", essential: false, markers: ["uncertainty", "held-out"] },
    { id: "limits", essential: false, markers: ["limitations"] },
    { id: "reproduction", essential: false, markers: ["artifacts"] },
  ],
  survey: [
    { id: "coverage", essential: true, markers: ["cov-count", "selection"] },
    { id: "synthesis", essential: true, markers: ["cov-taxonomy", "cov-compare"] },
    { id: "attribution", essential: false, markers: ["primary-reference"] },
    { id: "limits", essential: false, markers: ["cov-gaps"] },
  ],
  reporting: [
    { id: "attribution", essential: true, markers: ["primary-reference"] },
    { id: "specificity", essential: true, markers: ["rep-nums"] },
    { id: "uncertainty", essential: false, markers: ["rep-caveats", "rep-hedges"] },
  ],
  "theory-governance": [
    { id: "scope", essential: true, markers: ["tg-formal"] },
    { id: "mechanism", essential: true, markers: ["tg-mechanism", "tg-threat"] },
    { id: "limits", essential: false, markers: ["tg-limits"] },
  ],
} as const satisfies Record<PaperRigorSummary["rubric"], readonly CriterionSpec[]>;

const EXTRA_MARKERS = [
  { id: "primary-reference", label: "DOI or arXiv identifier pattern", pattern: /\b(?:10\.\d{4,9}\/[a-z0-9][a-z0-9./_()\-]*|(?:arxiv\s*:\s*|arxiv\.org\/(?:abs|pdf|html)\/)\d{4}\.\d{4,5}(?:v\d+)?)(?=$|[^a-z0-9_])/gi },
  { id: "selection", label: "Selection or eligibility criteria", pattern: /\b(?:inclusion criteria|exclusion criteria|eligibility criteria|systematic search|search strategy)\b/gi },
] as const;

type TextMarker = { id: string; label: string; snippet: string };

const OUTCOME_FIGURE = /\b\d+(?:\.\d+)?\s*(?:%(?!\w)|percent\b|(?:percentage\s+)?points?\b|pp\b)/gi;
const COMPARATOR = /\b(?:compared (?:to|with)|baselines?|versus|vs\.?|relative to|preferred to|while human performance|human (?:baseline|score)|control group)\b/gi;
const NON_OUTCOME_RATE = /^\s*(?:confidence intervals?|CIs?|of (?:the )?(?:(?:training|test|held[- ]out) (?:data|set|examples)|parameters))\b/i;
const REVIEW_CONTEXT = /\b(?:reinforcement learning from human feedback|benchmark to measure whether a language model is truthful)\b/gi;

function firstAffirmed(text: string, pattern: RegExp) {
  return Array.from(text.matchAll(pattern)).find((m) => !isNegatedAt(text, m.index ?? 0, m[0]));
}

function extractExtraMarkers(sentences: readonly string[], profile: PaperRigorSummary["rubric"]) {
  const profileMarkers = profile === "survey" ? [
    { id: "cov-taxonomy", label: "Explicit grouping or organizing principles", pattern: /\b(?:identify \w+ principles|decompose (?:it|them|the field) into)\b/gi },
  ] : profile === "theory-governance" ? [
    { id: "tg-mechanism", label: "Human judging mechanism", pattern: /\b(?:a human judges|human judges decide)\b/gi },
  ] : [];
  return [...EXTRA_MARKERS, ...profileMarkers].flatMap(({ id, label, pattern }) => {
    for (const sentence of sentences) {
      const hit = firstAffirmed(sentence, pattern);
      if (hit) return [{ id, label, snippet: id === "primary-reference" ? hit[0].replace(/[.,]+$/, "") : sentence }];
    }
    return [];
  });
}

function compareEmpiricalOutcomes(sentences: readonly string[]) {
  const outcomeSignals: TextMarker[] = [];
  for (const sentence of sentences) {
    const result = [...sentence.matchAll(OUTCOME_FIGURE)].find((hit) => {
      const index = hit.index ?? 0;
      const following = sentence.slice(index + hit[0].length, index + hit[0].length + 40);
      return !isNegatedAt(sentence, index, hit[0]) && !NON_OUTCOME_RATE.test(following);
    });
    const comparator = firstAffirmed(sentence, COMPARATOR);
    const hits = [
      ...(result ? [{ id: "numbers", label: "Outcome figure pattern", snippet: sentence }] : []),
      ...(comparator ? [{ id: "baseline", label: "Comparison pattern", snippet: sentence }] : []),
    ];
    if (hits.length === 2) return { status: "matched" as const, matches: hits };
    for (const hit of hits) if (!outcomeSignals.some(({ id }) => id === hit.id)) outcomeSignals.push(hit);
  }
  return { status: outcomeSignals.length ? "partial" as const : "not-found" as const, matches: outcomeSignals };
}

export const REVIEW_ACTIONS = {
  "integrity-stop": "Stop: input failed an integrity rule",
  "outside-scope": "Outside the index’s scope",
  "need-passage": "Get an abstract or passage",
  "check-evidence": "Check missing evidence in the original",
  "read-original": "Read the original and verify the claims",
} as const;

type ReviewAction = keyof typeof REVIEW_ACTIONS;

export const REVIEW_BASES = {
  integrity: "Input integrity rule",
  passage: "No passage supplied",
  scope: "No matching review scope",
  fidelity: "Gap between the formal statement and claim",
  criterion: "Missing or partial essential criterion",
  claim: "Strong claim without enough support in the passage",
  verification: "No essential gap flagged; claims still need verification",
} as const;

export const ReviewDecisionBasisSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("criterion"), criterionId: z.enum(Object.keys(CRITERION) as CriterionId[]) }),
  z.object({ kind: z.enum(["integrity", "passage", "scope", "fidelity", "claim", "verification"]) }),
]);

type ReviewDecisionBasis = z.infer<typeof ReviewDecisionBasisSchema>;

export function evaluateEvidenceDecision(
  input: Pick<z.infer<typeof EvidenceInputSchema>, "summary" | "url" | "sourceKind" | "sourceCount">,
  paper: PaperRigorSummary,
  rules: AssessmentRules,
  inScope: boolean,
) {
  const sentences = splitSentences(input.summary.slice(0, PAPER_TEXT_LIMITS.summary));
  const extraMarkers = extractExtraMarkers(sentences, paper.rubric);
  const markers = new Map([...paper.presentMarkers, ...extraMarkers].map(({ id, label, snippet }) => [id, { id, label, snippet }]));
  const criteria = (PROFILES[paper.rubric] as readonly CriterionSpec[]).map(({ id, essential, markers: expected }) => {
    if (id === "comparison") return { id, essential, ...CRITERION[id], ...compareEmpiricalOutcomes(sentences) };
    const matches = expected.flatMap((key) => markers.has(key) ? [markers.get(key)!] : []);
    const status = matches.length === expected.length ? "matched" as const : matches.length > 0 ? "partial" as const : "not-found" as const;
    return { id, essential, ...CRITERION[id], status, matches };
  });
  // The inspector can review relevant excerpts without widening the live index's admission rules.
  const reviewScope = inScope ? "index-topic-match"
    : paper.rubric === "empirical" && input.sourceKind === "papers" && sentences.some((s) => firstAffirmed(s, REVIEW_CONTEXT)) ? "study-context"
    : "outside-scope";
  const gap = criteria.find((criterion) => criterion.essential && criterion.status !== "matched");
  const uncitedClaim = paper.rubric === "empirical" && paper.claims.unbacked > 0;
  const claimedUrl = URL.parse(input.url);
  const sourceHost = claimedUrl && ["http:", "https:"].includes(claimedUrl.protocol) && !claimedUrl.username && !claimedUrl.password ? claimedUrl.hostname : null;
  const step = (action: ReviewAction, basis: ReviewDecisionBasis, nextCheck: string) => ({ action, basis, nextCheck });
  const { action, basis, nextCheck } = rules.baseline.verdict === "reject" ? step("integrity-stop", { kind: "integrity" }, rules.cascade.explanation)
    : !input.summary.trim() ? step("need-passage", { kind: "passage" }, "A headline alone is not enough to score reporting coverage.")
    : reviewScope === "outside-scope" ? step("outside-scope", { kind: "scope" }, rules.cascade.explanation)
    : paper.formalProof.fidelityGap ? step("check-evidence", { kind: "fidelity" }, "Compare the formal statement against the original claim before interpreting the proof.")
    : gap ? step("check-evidence", { kind: "criterion", criterionId: gap.id }, gap.check)
    : uncitedClaim || paper.hypeScore >= 55 ? step("check-evidence", { kind: "claim" }, "Find the evidence supporting the strongest claim in the original.")
    : step("read-original", { kind: "verification" }, "Check that the cited text, methods, and results support the claim. Look separately for independent corroboration.");
  const matchedCriteria = criteria.filter(({ status }) => status === "matched").length;
  return {
    version: EVIDENCE_DECISION_VERSION,
    profile: { id: paper.rubric, label: EVIDENCE_PROFILE_LABELS[paper.rubric] },
    action, actionLabel: REVIEW_ACTIONS[action], basis, nextCheck, reviewScope,
    coverage: { matched: matchedCriteria, total: criteria.length, percent: input.summary.trim() ? Math.round(100 * matchedCriteria / criteria.length) : null },
    criteria,
    source: {
      suppliedKind: input.sourceKind, suppliedHost: sourceHost, indexedFeeds: input.sourceCount,
      primaryReferenceHint: extraMarkers.find(({ id }) => id === "primary-reference")?.snippet ?? null,
      independentCorroboration: "not-checked",
    },
    modelEligible: inScope && (action === "check-evidence" || action === "read-original"),
  } as const;
}

export type EvidenceDecision = ReturnType<typeof evaluateEvidenceDecision>;
export type EvidenceInput = z.infer<typeof EvidenceInputSchema>;

export const EvidenceCritiqueSchema = z.object({
  assessment: z.enum(["agree", "challenge", "insufficient"]),
  criterion: z.string(),
  passage: z.string().trim().min(12).max(240).nullable(),
  rationale: z.string().trim().min(1).max(300),
  nextCheck: z.string().trim().min(1).max(200),
});

export type EvidenceCritique = z.infer<typeof EvidenceCritiqueSchema>;

export function validateEvidenceCritique(raw: unknown, input: EvidenceInput, decision: EvidenceDecision): EvidenceCritique | null {
  const result = EvidenceCritiqueSchema.safeParse(raw);
  if (!result.success || !decision.criteria.some(({ id }) => id === result.data.criterion)) return null;
  const { passage, assessment } = result.data;
  if (passage === null ? assessment !== "insufficient" : !input.summary.includes(passage)) return null;
  return result.data;
}
