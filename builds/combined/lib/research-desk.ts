import type { Spec } from "@json-render/core";
import { z } from "zod";
import { ALIGNMENT_FEED_HREF, storyPath } from "./editorial";
import type { HarvestRun } from "./harvest-runs";
import type { StoryView } from "./stories";
import { cleanDisplaySummary } from "./text";

import { deskStoryAnchor } from "./feed-return";

export const DESK_VERSION = "research-desk-v1";
export const DESK_STORY_LIMIT = 3;
export const DESK_JOB_STATES = ["running", "written", "held", "skipped", "failed"] as const;
export type DeskJobState = typeof DESK_JOB_STATES[number];
export const DESK_JOB_LABELS: Record<DeskJobState, string> = {
  running: "Started; no completion recorded.",
  written: "Private draft · awaiting human review.",
  held: "Held by automatic checks.",
  skipped: "Drafting skipped.",
  failed: "No completed draft recorded.",
};

type DeskStory = Pick<StoryView, "id" | "title" | "url" | "summary" | "publishedAt" | "inScope" | "aiVerdict" | "aiScore" | "aiTier" | "aiTrail" | "evidenceLevel" | "paperRigor" | "topics" | "rootTopics"> & {
  sources: readonly Pick<StoryView["sources"][number], "kind" | "name">[];
};

const DIRECT_FEED_KINDS = new Set(["papers", "frontier-lab", "safety-group", "research-org"]);
const isAlignment = (story: DeskStory) => story.topics.some((topic) => topic.id === "alignment");
const indexedExcerpt = (story: DeskStory) => {
  const summary = cleanDisplaySummary(story.summary);
  return summary.wasTocBoilerplate ? "" : summary.text.trim().slice(0, 300);
};

export function selectDeskStories(stories: readonly DeskStory[]) {
  const candidates = stories.flatMap((story) => {
    if (!story.inScope || ["irrelevant", "reject"].includes(story.aiVerdict ?? "") || story.paperRigor.promptInjection.fired) return [];
    if (indexedExcerpt(story).length < 24) return [];
    const direct = DIRECT_FEED_KINDS.has(story.sources[0]?.kind ?? "");
    return [{ story, direct, markers: story.paperRigor.presentMarkers.length }];
  }).sort((a, b) => Number(b.direct) - Number(a.direct) || b.markers - a.markers || b.story.publishedAt.getTime() - a.story.publishedAt.getTime());
  const ranked = candidates.map(({ story }) => story);
  const alignment = ranked.find(isAlignment);
  return [...new Map([...(alignment ? [alignment] : []), ...ranked].map((story) => [story.id, story])).values()].slice(0, DESK_STORY_LIMIT);
}

const EvidenceId = z.string().regex(/^\d{1,20}$/);
const Sentence = z.string().trim().min(12).max(340);
export const DeskDraftSchema = z.strictObject({
  headline: z.string().trim().min(12).max(140),
  takeaway: Sentence,
  notes: z.array(z.strictObject({
    storyId: EvidenceId,
    quote: z.string().trim().min(16).max(220),
    reportedFinding: Sentence,
    limitation: Sentence,
    alternativeExplanation: Sentence,
    nextCheck: Sentence,
  })).min(1).max(DESK_STORY_LIMIT),
});
export type DeskDraft = z.infer<typeof DeskDraftSchema>;
export const DeskIssueSchema = z.enum(["missing-note", "unknown-story", "duplicate-story", "unsupported-quote", "repeated-analysis", "embedded-link"]);
export type DeskIssue = z.infer<typeof DeskIssueSchema>;
export const DeskReviewSchema = z.strictObject({
  pass: z.enum(["draft", "revision"]),
  issues: z.array(DeskIssueSchema),
});
export type DeskReview = z.infer<typeof DeskReviewSchema>;
export type DeskEvidence = { storyId: string; title: string; excerpt: string; topics: string[]; markers: string[]; missing: string[] };

export function deskEvidence(stories: readonly DeskStory[]): DeskEvidence[] {
  return stories.flatMap((story) => {
    const excerpt = indexedExcerpt(story);
    if (excerpt.length < 24) return [];
    return [{
      storyId: story.id, title: story.title.slice(0, 260), excerpt,
      topics: story.rootTopics.map((topic) => topic.label),
      markers: story.paperRigor.presentMarkers.slice(0, 5).map((marker) => marker.label),
      missing: story.paperRigor.missingMarkers.slice(0, 4),
    }];
  });
}

const normalize = (value: string) => value.normalize("NFKC").trim().replace(/\s+/g, " ");

export function checkDeskDraft(draft: DeskDraft, evidence: readonly DeskEvidence[]): DeskIssue[] {
  const byId = new Map(evidence.map((item) => [item.storyId, item]));
  const seen = new Set<string>();
  const issues = new Set<DeskIssue>();
  for (const { storyId, quote, reportedFinding, limitation, alternativeExplanation, nextCheck } of draft.notes) {
    const item = byId.get(storyId);
    if (!item) issues.add("unknown-story");
    else if (!normalize(item.excerpt).includes(normalize(quote))) issues.add("unsupported-quote");
    if (seen.has(storyId)) issues.add("duplicate-story");
    seen.add(storyId);
    const analysis = [reportedFinding, limitation, alternativeExplanation, nextCheck].map((text) => normalize(text).toLowerCase());
    if (new Set(analysis).size < analysis.length) issues.add("repeated-analysis");
  }
  if (evidence.some((item) => !seen.has(item.storyId))) issues.add("missing-note");
  if ([draft.headline, draft.takeaway, ...draft.notes.flatMap(({ storyId: _id, ...note }) => Object.values(note))].some((text) => /(?:\b(?:https?|javascript|data):|www\.)/i.test(text))) issues.add("embedded-link");
  return [...issues];
}

export type DeskJobReceipt = { day: string; state: DeskJobState; checks: number; harvestId: string };
export type DeskInput = {
  asOf: string;
  status: "live" | "unavailable";
  pool: { eligible: number; considered: number; recordedAssessments: number; limit: number } | null;
  stories: DeskStory[];
  harvest: HarvestRun | null;
  job: DeskJobReceipt | null;
  harvestUnavailable?: boolean;
  jobUnavailable?: boolean;
};

export function safeSourceHref(value: string) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

export function publicDeskSpec(input: DeskInput): Spec {
  const { status, pool, stories, harvest, job } = input;
  const selected = selectDeskStories(stories);
  const evidence = new Map(deskEvidence(selected).map((item) => [item.storyId, item]));
  const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
  const elements: Spec["elements"] = {};
  const children: string[] = [];
  const put = (key: string, type: string, props: Record<string, unknown>) => {
    elements[key] = { type, props, children: [] };
    children.push(key);
  };
  put("intake", "IntakeSummary", {
    status, pool, count: selected.length, checkedAt: date.format(new Date(input.asOf)),
  });
  for (const story of selected) {
    const notes = evidence.get(story.id);
    const anchor = deskStoryAnchor(story.id);
    put(`story-${story.id}`, "EvidenceCard", {
      anchor,
      title: story.title,
      topic: isAlignment(story) ? "Alignment & Control" : story.rootTopics[0]?.label ?? "Advanced AI research",
      publishedDate: story.publishedAt.toISOString().slice(0, 10),
      indexedBy: story.sources[0]?.name ?? null,
      excerpt: notes?.excerpt ?? null,
      evidenceLabel: story.evidenceLevel,
      markers: notes?.markers ?? [],
      missing: notes?.missing ?? [],
      assessment: story.aiScore === null || story.aiTier === null ? "No recorded assessment" : story.aiTrail.some((step) => step.tier === 3) ? "Human review recorded" : story.aiTier === 0 ? "Rules-based assessment" : "Model-assisted assessment",
      indexHref: `${storyPath(story.id)}?returnTo=${encodeURIComponent(`/pulse#${anchor}`)}#assessment`,
      sourceHref: safeSourceHref(story.url),
    });
  }
  put("alignment", "ReadingQuestion", {
    question: "What would change our assessment?",
    checks: ["For alignment: test whether the result holds when the oversight setup changes.", "For capability: check the comparison group, task coverage, and reliability threshold.", "For any claim: look for a result that would distinguish the authors’ explanation from a plausible alternative."],
    alignmentHref: ALIGNMENT_FEED_HREF,
  });
  put("receipt", "JobReceipt", {
    harvestUnavailable: input.harvestUnavailable ?? false,
    jobUnavailable: input.jobUnavailable ?? false,
    harvest: harvest?.finishedAt ? {
      id: harvest.id, trigger: harvest.trigger, at: date.format(harvest.finishedAt), finishedAt: harvest.finishedAt.toISOString(),
      sourcesOk: harvest.sourcesOk, sourcesFailed: harvest.sourcesFailed, itemsSeen: harvest.itemsSeen,
      created: harvest.created, judged: harvest.judged, queued: harvest.queuedForReview,
    } : null,
    job: job ? { day: job.day, message: DESK_JOB_LABELS[job.state], checks: job.checks, harvestId: job.harvestId } : null,
  });
  elements.root = { type: "DeskStack", props: {}, children };
  return { root: "root", elements };
}
