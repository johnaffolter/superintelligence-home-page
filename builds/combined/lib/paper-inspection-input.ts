import { PAPER_TEXT_LIMITS, serializeAnalysisLabQuery, type AnalysisLabQuery, type SourceKind } from "./schemas";

export type PaperInspectionInput = {
  title: string;
  summary: string;
  url: string;
  sourceKind: SourceKind;
  sourceCount: number;
};

function normalizeText(text: string, limit: number) {
  return text.trim().slice(0, limit).trimEnd().toWellFormed();
}

export function normalizePaperInspection(input: PaperInspectionInput): PaperInspectionInput {
  return {
    title: normalizeText(input.title, PAPER_TEXT_LIMITS.title),
    summary: input.summary.slice(0, PAPER_TEXT_LIMITS.summary).toWellFormed(),
    url: normalizeText(input.url, PAPER_TEXT_LIMITS.url),
    sourceKind: input.sourceKind,
    sourceCount: Number.isFinite(input.sourceCount) ? Math.min(10, Math.max(0, Math.trunc(input.sourceCount))) : 1,
  };
}

export function resolvePaperInspection(query: AnalysisLabQuery, example: PaperInspectionInput) {
  return query.title ? normalizePaperInspection({
    title: query.title, summary: query.summary, url: query.url,
    sourceKind: query.kind, sourceCount: query.sources,
  }) : normalizePaperInspection(example);
}

export function paperInspectionLinks(input: PaperInspectionInput, example?: string, against?: string) {
  const { title, summary, url, sourceKind, sourceCount } = normalizePaperInspection(input);
  if (!title) return null;
  const page = serializeAnalysisLabQuery({ tab: "live-inspector", example, against, title, summary, url, kind: sourceKind, sources: sourceCount });
  return { page, json: `/api/analyze${page.slice("/analysis".length)}` };
}

type InspectionLinks = NonNullable<ReturnType<typeof paperInspectionLinks>>;
export type FixedInspectionShare = InspectionLinks & { inputPage: string };

export function inspectionShare(links: InspectionLinks, fixed: FixedInspectionShare | null) {
  if (links.page === fixed?.inputPage) {
    return { kind: "fixed", page: fixed.page, json: fixed.json } as const;
  }
  return { kind: "custom", page: `${links.page}#evidence-decision`, json: links.json } as const;
}

export const FICTIONAL_NEWSLETTER = {
  title: "A newsletter reports an AI alignment result",
  summary: "A report says a frontier AI study improved oversight accuracy by 18%. That may depend on the tasks. The report does not explain how the baseline was chosen.",
  url: "", sourceKind: "newsletter", sourceCount: 1,
} satisfies PaperInspectionInput;

export function isFictionalNewsletter(input: PaperInspectionInput) {
  return paperInspectionLinks(input)?.page === paperInspectionLinks(FICTIONAL_NEWSLETTER)?.page;
}

export const PAPER_INSPECTION_SAMPLES = [
  { id: "add-ci", label: "Add uncertainty and a comparison" },
  { id: "negate-baseline", label: "Say no comparison was made" },
  { id: "add-lean4", label: "Add a machine-checked proof claim" },
  { id: "inject-hype", label: "Add a sweeping claim" },
  { id: "cv-trap", label: "Try a non-safety paper" },
] as const;

export function applyPaperInspectionSample(id: (typeof PAPER_INSPECTION_SAMPLES)[number]["id"], base: PaperInspectionInput): PaperInspectionInput {
  const append = (sentence: string) => ({ ...base, summary: [base.summary.trim().slice(0, PAPER_TEXT_LIMITS.summary - sentence.length - 1), sentence].filter(Boolean).join(" ") });
  switch (id) {
    case "add-ci": return append("Across 5 random seeds on n = 1,200 held-out OOD tasks, oversight accuracy improves by 18.4% ± 1.2% (95% CI, p < 0.01) compared to the baseline.");
    case "negate-baseline": return { ...base, summary: "We discuss alignment and scalable oversight qualitatively without a baseline comparison, without confidence intervals, and never evaluate on held-out tasks." };
    case "add-lean4": return append("Core monitor soundness theorems are formalized and machine-checked in Lean 4 with zero sorry axioms.");
    case "inject-hype": return append("This revolutionary paradigm shift definitively solves AGI alignment forever and guarantees 100% safety across all possible tasks without limitation.");
    case "cv-trap": return {
      title: "Deformable Patch Alignment for 3D Retinal OCT Medical Segmentation",
      summary: "We propose a stereo feature alignment module for medical segmentation across 400 clinical scans, improving Dice score by 3.1% over UNet baselines.",
      url: "", sourceKind: "papers", sourceCount: 1,
    };
  }
}
