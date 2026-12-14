import { z } from "zod";

// Ontology, Paper Rigor, SIM Outer-Loop & URL-state Zod schemas (REQ-003, REQ-005, REQ-017, REQ-C01..REQ-C10).

export const ROOT_TOPIC_IDS = [
  "capabilities-agi",
  "automating-ai-research",
  "recursive-self-improvement",
  "alignment",
  "interpretability",
  "safety-risk",
  "forecasting-timelines",
  "compute-scaling",
  "governance-policy",
] as const;

export type RootTopicId = (typeof ROOT_TOPIC_IDS)[number];

export const RootTopicIdSchema = z.enum(ROOT_TOPIC_IDS);

export const SOURCE_KINDS = [
  "papers",
  "frontier-lab",
  "safety-group",
  "research-org",
  "forum",
  "newsletter",
  "news",
] as const;

export type SourceKind = (typeof SOURCE_KINDS)[number];
export const SourceKindSchema = z.enum(SOURCE_KINDS);

export const SORT_MODES = ["best", "newest", "significance", "rigor", "sources", "votes"] as const;
export type SortMode = (typeof SORT_MODES)[number];
export const SortModeSchema = z.enum(SORT_MODES);

export const TIME_WINDOWS = [
  "all",
  "7d",
  "30d",
  "365d",
  "2026",
  "2024-2025",
  "2022-2023",
  "pre-2022",
] as const;
export type TimeWindow = (typeof TIME_WINDOWS)[number];
export const TimeWindowSchema = z.enum(TIME_WINDOWS);

export const CURATION_MODES = ["all", "high-signal", "daily-top"] as const;
export type CurationMode = (typeof CURATION_MODES)[number];
export const CurationModeSchema = z.enum(CURATION_MODES);

export const EVIDENCE_FILTERS = [
  "all",
  "empirical",
  "safety-eval",
  "multi-source",
  "formal",
] as const;
export type EvidenceFilter = (typeof EVIDENCE_FILTERS)[number];
export const EvidenceFilterSchema = z.enum(EVIDENCE_FILTERS);

export const MAX_FEED_PAGE = 500;
export const FeedPageSchema = z.coerce.number().int().min(1).max(MAX_FEED_PAGE).catch(1);

export const FeedQuerySchema = z.object({
  topic: z.string().trim().max(64).catch(""),
  q: z.string().trim().max(120).catch(""),
  sort: SortModeSchema.catch("newest"),
  window: TimeWindowSchema.catch("all"),
  curation: CurationModeSchema.catch("all"),
  evidence: EvidenceFilterSchema.catch("all"),
  preset: z.string().trim().max(40).catch(""),
  page: FeedPageSchema,
});

export type FeedQuery = z.infer<typeof FeedQuerySchema>;

export type FeedPreset = {
  id: string;
  label: string;
  description: string;
  query: Partial<FeedQuery>;
};

export const FEED_PRESETS: FeedPreset[] = [
  {
    id: "all-si",
    label: "Full index",
    description: "All eligible stories across nine topics, newest first.",
    query: { topic: "", q: "", sort: "newest", window: "all", curation: "all", evidence: "all" },
  },
  {
    id: "best-stories",
    label: "High-signal stories",
    description: "Applies the high-signal filter, then sorts by the Best composite score.",
    query: { topic: "", q: "", sort: "best", window: "all", curation: "high-signal", evidence: "all" },
  },
  {
    id: "alignment-safety",
    label: "Ranked alignment",
    description: "Limits results to Alignment and sorts by the Best composite score.",
    query: { topic: "alignment", q: "", sort: "best", window: "all", curation: "all", evidence: "all" },
  },
  {
    id: "empirical-papers",
    label: "Rigor signals",
    description: "Shows stories with rigor scores of at least 35/100. This is a text-based signal, not a fact check.",
    query: { topic: "", q: "", sort: "rigor", window: "all", curation: "all", evidence: "empirical" },
  },
  {
    id: "foundational-canon",
    label: "Foundations through 2021",
    description: "Limits results to the index’s pre-2022 records and sorts by the Best composite score.",
    query: { topic: "", q: "", sort: "best", window: "pre-2022", curation: "all", evidence: "all" },
  },
  {
    id: "frontier-landmarks",
    label: "Daily shortlist",
    description: "Keeps each day’s top qualifying assessments, then sorts those stories by significance.",
    query: { topic: "", q: "", sort: "significance", window: "all", curation: "daily-top", evidence: "all" },
  },
];

export function parseFeedQuery(raw: Record<string, string | string[] | undefined> | URLSearchParams): FeedQuery {
  const flat: Record<string, unknown> = Object.create(null);
  for (const [k, v] of raw instanceof URLSearchParams ? raw.entries() : Object.entries(raw)) {
    if (!Object.hasOwn(flat, k)) flat[k] = Array.isArray(v) ? v[0] : v;
  }
  const parsed = FeedQuerySchema.parse(flat);
  if (parsed.preset) {
    const preset = FEED_PRESETS.find((p) => p.id === parsed.preset);
    if (preset) {
      return {
        ...parsed,
        ...preset.query,
        ...(flat.topic !== undefined ? { topic: parsed.topic } : {}),
        ...(flat.q !== undefined ? { q: parsed.q } : {}),
        ...(flat.sort !== undefined ? { sort: parsed.sort } : {}),
        ...(flat.window !== undefined ? { window: parsed.window } : {}),
        ...(flat.curation !== undefined ? { curation: parsed.curation } : {}),
        ...(flat.evidence !== undefined ? { evidence: parsed.evidence } : {}),
        preset: preset.id,
      };
    }
  }
  return parsed;
}

export function getFeedPresetSelection(query: FeedQuery) {
  const preset = FEED_PRESETS.find(({ id }) => id === query.preset);
  return preset ? { preset, modified: Object.entries(preset.query).some(([key, value]) => query[key as keyof FeedQuery] !== value) } : null;
}

export function serializeFeedQuery(query: Partial<FeedQuery>): string {
  const sp = new URLSearchParams();
  const defaults = parseFeedQuery({ preset: query.preset });
  for (const key of ["topic", "q", "sort", "window", "curation", "evidence"] as const) {
    const value = query[key];
    if (value !== undefined && value !== defaults[key]) sp.set(key, value);
  }
  if (query.preset) sp.set("preset", query.preset);
  if (query.page && query.page > 1) sp.set("page", String(query.page));
  const qs = sp.toString();
  return qs ? `/?${qs}` : "/";
}

export function serializeAtomFeedQuery(query: FeedQuery): string {
  const href = serializeFeedQuery({ ...query, preset: "", page: 1 });
  return `/api/feed.atom${href === "/" ? "" : href.slice(1)}`;
}

// URL-state schema for `/analysis` (SIM Outer-Loop Lab + Worked Paper Examples + Live Inspector + Bake-Off Forensics)
export const ANALYSIS_TABS = ["sim-loop", "worked-examples", "live-inspector", "forensics", "guide"] as const;
export type AnalysisTab = (typeof ANALYSIS_TABS)[number];

export const SIM_TRACKS = ["si-curation", "gemma-decoder"] as const;
export type SimTrackId = (typeof SIM_TRACKS)[number];

export const PAPER_TEXT_LIMITS = { title: 300, summary: 1500, url: 300 } as const;

const AnalysisTabSchema = z.enum(ANALYSIS_TABS);
const SimTrackSchema = z.enum(SIM_TRACKS);
const SimRoundSchema = z.preprocess((value) => typeof value === "string" && !value.trim() ? undefined : value, z.coerce.number().int().min(0).max(3));

export const AnalysisLabQuerySchema = z.object({
  tab: AnalysisTabSchema.catch("sim-loop"),
  track: SimTrackSchema.catch("si-curation"),
  round: SimRoundSchema.catch(3),
  example: z.string().trim().max(64).catch("alignment-faking"),
  against: z.string().trim().max(64).catch(""),
  title: z.string().trim().max(PAPER_TEXT_LIMITS.title).catch(""),
  summary: z.string().max(PAPER_TEXT_LIMITS.summary).catch(""),
  url: z.string().trim().max(PAPER_TEXT_LIMITS.url).catch(""),
  kind: SourceKindSchema.catch("papers"),
  sources: z.coerce.number().int().min(0).max(10).catch(1),
});

export type AnalysisLabQuery = z.infer<typeof AnalysisLabQuerySchema>;

export type UrlQuery = Record<string, string | string[] | undefined>;

export function firstQueryValue(value: UrlQuery[string]) {
  return Array.isArray(value) ? value[0] : value;
}

export function parseAnalysisLabQuery(raw: UrlQuery): AnalysisLabQuery {
  return AnalysisLabQuerySchema.parse(Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, firstQueryValue(value)])));
}

const ANALYSIS_TAB_ALIASES = {
  "reading-guide": "guide",
  examples: "worked-examples",
  "paper-inspector": "live-inspector",
  "scoring-tests": "sim-loop",
} as const satisfies Record<string, AnalysisTab>;
const AnalysisTabAliasSchema = z.enum(Object.keys(ANALYSIS_TAB_ALIASES) as (keyof typeof ANALYSIS_TAB_ALIASES)[]);

export function parseAnalysisViewQuery(raw: UrlQuery) {
  const input = firstQueryValue(raw.tab);
  const alias = AnalysisTabAliasSchema.safeParse(input).data;
  const tab = alias ? ANALYSIS_TAB_ALIASES[alias] : AnalysisTabSchema.safeParse(input).data;
  return {
    query: parseAnalysisLabQuery({ ...raw, tab }),
    tab,
    example: firstQueryValue(raw.example)?.trim(),
    harness: SimTrackSchema.safeParse(firstQueryValue(raw.track)).success || SimRoundSchema.safeParse(firstQueryValue(raw.round)).success,
  };
}

export function serializeAnalysisLabQuery(q: Partial<AnalysisLabQuery>): string {
  const sp = new URLSearchParams();
  if (q.tab) sp.set("tab", q.tab);
  if (q.track && q.track !== "si-curation") sp.set("track", q.track);
  if (q.round !== undefined) sp.set("round", String(q.round));
  if (q.example && q.example !== "alignment-faking") sp.set("example", q.example);
  if (q.against) sp.set("against", q.against);
  if (q.title) sp.set("title", q.title);
  if (q.summary) sp.set("summary", q.summary);
  if (q.url) sp.set("url", q.url);
  if (q.kind && q.kind !== "papers") sp.set("kind", q.kind);
  if (q.sources !== undefined && q.sources !== 1) sp.set("sources", String(q.sources));
  const qs = sp.toString();
  return qs ? `/analysis?${qs}` : "/analysis";
}

// Ontological Zod schemas for Self-Improvement Memory (SIM) Agentic Outer Loop (Figure 2)
export const SimCandidateSchema = z.object({
  id: z.string(),
  label: z.string(),
  proposedEdit: z.string(),
  predictedEffect: z.string(),
  observedOutcome: z.string(),
  evolveScore: z.number().min(0).max(100),
  precisionPct: z.number().min(0).max(100),
  recallPct: z.number().min(0).max(100),
  regressionCheckPassed: z.boolean(),
  selected: z.boolean(),
  selectorRationale: z.string(),
});

export type SimCandidate = z.infer<typeof SimCandidateSchema>;

export const SimMemoryEntrySchema = z.object({
  round: z.number().int().min(0),
  harnessId: z.string(),
  checkpointOrPolicy: z.string(),
  benchmarkSplit: z.literal("public evolve fixtures"),
  rootCause: z.string(),
  decisiveSignalTrace: z.string(),
  candidatesEvaluated: z.array(SimCandidateSchema),
  retainedHarnessId: z.string(),
  retainedAction: z.enum(["promoted-candidate", "kept-prior-harness"]),
});

export type SimMemoryEntry = z.infer<typeof SimMemoryEntrySchema>;

export const ResidualTrainingRuleSchema = z.object({
  whenToTrain: z.string(),
  examplesToPrioritize: z.string(),
  whyItWorks: z.string(),
  verificationGate: z.string(),
});

export type ResidualTrainingRule = z.infer<typeof ResidualTrainingRuleSchema>;

export const WhyFactorSchema = z.object({
  factor: z.string(),
  points: z.number(),
  detail: z.string(),
});

export type WhyFactor = z.infer<typeof WhyFactorSchema>;

export const BenchmarkScoreSchema = z.object({
  value: z.number(),
  unit: z.enum(["%", "hours"]),
  raw: z.string(),
});

export const BenchmarkHitSchema = z.object({
  id: z.string(),
  label: z.string(),
  measures: z.string(),
  matched: z.string(),
  score: BenchmarkScoreSchema.nullable(),
});

export type BenchmarkHit = z.infer<typeof BenchmarkHitSchema>;

export const EntityHitSchema = z.object({
  id: z.string(),
  label: z.string(),
});

export type EntityHit = z.infer<typeof EntityHitSchema>;

export const ClaimCheckSchema = z.object({
  sentence: z.string(),
  level: z.enum(["backed", "partly-backed", "unbacked"]),
  markers: z.array(z.string()),
});

export type ClaimCheck = z.infer<typeof ClaimCheckSchema>;

export const FormalProofSignalSchema = z.object({
  rungId: z.enum(["none", "claimed", "statement-checked", "outside-checked"]),
  label: z.string(),
  points: z.number().int().min(0).max(7),
  fidelityGap: z.boolean(),
  matched: z.array(z.string()),
});

export type FormalProofSignal = z.infer<typeof FormalProofSignalSchema>;

export const PaperRigorSummarySchema = z.object({
  rigorScore: z.number().int().min(0).max(100),
  hypeScore: z.number().int().min(0).max(100),
  credibilityBand: z.enum(["high", "moderate", "preliminary", "hype-flagged"]),
  paperKind: z.object({
    id: z.string(),
    label: z.string(),
    why: z.string(),
    canShow: z.string(),
  }),
  rubric: z.enum(["empirical", "survey", "reporting", "theory-governance"]),
  presentMarkers: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      points: z.number(),
      snippet: z.string(),
    }),
  ),
  missingMarkers: z.array(z.string()),
  negatedMarkers: z.array(
    z.object({
      label: z.string(),
      snippet: z.string(),
    }),
  ),
  claims: z.object({
    backed: z.number().int().nonnegative(),
    partlyBacked: z.number().int().nonnegative(),
    unbacked: z.number().int().nonnegative(),
    items: z.array(ClaimCheckSchema),
  }),
  hypeWords: z.array(z.string()),
  promptInjection: z.object({
    fired: z.boolean(),
    hits: z.array(z.string()),
  }),
  formalProof: FormalProofSignalSchema,
});

export type PaperRigorSummary = z.infer<typeof PaperRigorSummarySchema>;

export const IndexedTextSpanSchema = z.object({
  field: z.enum(["title", "summary"]),
  start: z.number().int().nonnegative(),
  end: z.number().int().positive(),
}).refine(({ start, end }) => end > start);

export const ScheduledRunIdSchema = z.string().refine((id) => /^[1-9]\d{0,18}$/.test(id) && BigInt(id) <= 9223372036854775807n);

export const AssessmentTrailStepSchema = z.object({
  // 0 = rules, 1–2 = AI models, 3 = human reviewer consensus.
  tier: z.number().int().min(0).max(3),
  model: z.string().nullable(),
  verdict: z.enum(["relevant", "irrelevant", "unsure", "reject"]),
  confidence: z.number().min(0).max(1),
  note: z.string().optional(),
  status: z.enum(["settled", "escalated", "skipped", "accepted", "not-accepted", "unavailable"]).optional(),
  score: z.number().min(1).max(10).optional(),
  rubricVersion: z.string().max(64).optional(),
  ruleInputs: z.object({
    topicIds: z.array(RootTopicIdSchema).max(ROOT_TOPIC_IDS.length),
    significanceScore: z.number().min(0).max(100), rigorScore: z.number().min(0).max(100), hypeScore: z.number().min(0).max(100),
    artifactKind: z.string().max(120), markerIds: z.array(z.string().max(64)).max(30),
  }).optional().catch(undefined),
  machineResult: z.object({ score: z.number().min(1).max(10), verdict: z.enum(["relevant", "irrelevant", "unsure", "reject"]) }).optional().catch(undefined),
  evidenceSpan: IndexedTextSpanSchema.optional().catch(undefined),
  agreedTopicIds: z.array(RootTopicIdSchema).max(ROOT_TOPIC_IDS.length).optional().catch(undefined),
  inputFingerprint: z.string().regex(/^[a-f0-9]{64}$/).optional().catch(undefined),
  inputSourceKind: SourceKindSchema.optional().catch(undefined),
  inputFeedCount: z.number().int().nonnegative().optional().catch(undefined),
  scheduledRunId: ScheduledRunIdSchema.optional().catch(undefined),
  gateway: z.object({
    durationMs: z.number().int().nonnegative(),
    startedAt: z.iso.datetime().optional().catch(undefined),
    outcome: z.enum(["response", "invalid-output", "unavailable"]).optional().catch(undefined),
    inputTokens: z.number().int().nonnegative().optional().catch(undefined),
    outputTokens: z.number().int().nonnegative().optional().catch(undefined),
  }).optional().catch(undefined),
});

export type AssessmentTrailStep = z.infer<typeof AssessmentTrailStepSchema>;

export const BriefSpecSchema = z.object({
  schemaVersion: z.literal("si-brief-v1"),
  generatedAt: z.string(),
  windowDays: z.number().int().positive(),
  totals: z.object({
    storiesThisWeek: z.number().int().nonnegative(),
    storiesPrevWeek: z.number().int().nonnegative(),
    activeSources: z.number().int().nonnegative(),
    multiSourceCount: z.number().int().nonnegative(),
    avgSignificance: z.number().nonnegative(),
  }),
  topicVelocity: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      thisWeek: z.number().int().nonnegative(),
      prevWeek: z.number().int().nonnegative(),
      delta: z.number().int(),
    }),
  ),
  landmarks: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      url: z.string(),
      significanceScore: z.number(),
      aiScore: z.number().nullable(),
      sourceCount: z.number().int(),
      topics: z.array(z.string()),
      publishedAt: z.string(),
    }),
  ),
  singleSourceFinds: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      url: z.string(),
      sourceName: z.string(),
      significanceScore: z.number(),
      publishedAt: z.string(),
    }),
  ),
  benchmarkSample: z.object({ examined: z.number().int().nonnegative(), limit: z.number().int().positive() }),
  benchmarkMentions: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      mentions: z.number().int().nonnegative(),
      bestRawScore: z.string().nullable(),
    }),
  ),
});

export type BriefSpec = z.infer<typeof BriefSpecSchema>;
