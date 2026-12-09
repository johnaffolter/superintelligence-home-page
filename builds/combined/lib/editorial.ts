import type { StoryView } from "./stories";
import { cleanDisplaySummary } from "./text";

export type EditionStory = {
  id: string;
  title: string;
  url: string;
  excerpt: string;
  evidence: string;
  topic: string;
};

export const DAILY_PICK_LIMIT = 3;
export const WEEKLY_PICK_LIMIT = 5;

export type ResearchEdition = { date: string; dateKey: string; isToday: boolean; dayCandidates: number; stories: EditionStory[] };

export const DAILY_INTAKE_HREF = "/brief#daily-heading";
export const WEEKLY_DIGEST_HREF = "/brief#weekly-digest";
export const ALIGNMENT_FEED_HREF = "/?topic=alignment#results";

type BriefDestination = typeof DAILY_INTAKE_HREF | typeof WEEKLY_DIGEST_HREF;

export function briefStoryPath(id: string, returnTo: BriefDestination) {
  return `${storyPath(id)}?${new URLSearchParams({ returnTo })}`;
}

type EditionCandidate = Pick<StoryView, "id" | "title" | "url" | "summary" | "publishedAt" | "evidenceLevel" | "aiVerdict"> & {
  rootTopics: readonly Pick<StoryView["rootTopics"][number], "id" | "label">[];
};

function excerpt(value: string, max: number): string {
  const characters = Array.from(value.trim().replace(/\s+/g, " "));
  if (characters.length <= max) return characters.join("");
  const clipped = characters.slice(0, max - 1).join("");
  const lastSpace = clipped.lastIndexOf(" ");
  return `${lastSpace > clipped.length * 0.75 ? clipped.slice(0, lastSpace) : clipped}…`;
}

export function buildDailyEdition(candidates: EditionCandidate[], now: Date, timeZone: string): ResearchEdition | null {
  const day = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone });
  const recent = candidates.filter((story) => story.aiVerdict !== "irrelevant" && story.aiVerdict !== "reject" && story.publishedAt <= now)
    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
  const newest = recent[0];
  if (!newest) return null;
  const date = day.format(newest.publishedAt);
  const dayCandidates = recent.filter((story) => day.format(story.publishedAt) === date);
  const stories = dayCandidates.slice(0, DAILY_PICK_LIMIT).map(toEditionStory);
  const calendar = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "2-digit", day: "2-digit", timeZone });
  const parts = Object.fromEntries(calendar.formatToParts(newest.publishedAt).map(({ type, value }) => [type, value]));
  const dateKey = `${parts.year}-${parts.month}-${parts.day}`;
  return { date, dateKey, isToday: date === day.format(now), dayCandidates: dayCandidates.length, stories };
}

function toEditionStory(story: EditionCandidate): EditionStory {
  return {
    id: story.id,
    title: story.title,
    url: story.url,
    excerpt: excerpt(cleanDisplaySummary(story.summary).text, 320),
    evidence: story.evidenceLevel,
    topic: story.rootTopics[0]?.label ?? "Advanced AI research",
  };
}

export type WeeklyDigest = {
  window: { from: string; through: string; timeZone: string };
  dateRange: string;
  stories: (EditionStory & { publishedAt: string })[];
};

export function buildWeeklyDigest(candidates: EditionCandidate[], now: Date, timeZone: string): WeeklyDigest {
  const from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone });
  const eligible = candidates
    .filter((story) => story.aiVerdict !== "irrelevant" && story.aiVerdict !== "reject" && story.publishedAt >= from && story.publishedAt <= now)
    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
  const seenStories = new Set<string>();
  const seenTopics = new Set<string>();
  const firstByTopic: WeeklyDigest["stories"] = [];
  const remaining: WeeklyDigest["stories"] = [];
  for (const story of eligible) {
    if (seenStories.has(story.id)) continue;
    seenStories.add(story.id);
    const root = story.rootTopics[0];
    const pick = { ...toEditionStory(story), publishedAt: story.publishedAt.toISOString() };
    if (root && !seenTopics.has(root.id)) {
      seenTopics.add(root.id);
      firstByTopic.push(pick);
    } else {
      remaining.push(pick);
    }
  }
  return {
    window: { from: from.toISOString(), through: now.toISOString(), timeZone },
    dateRange: dateFormat.formatRange(from, now),
    stories: [...firstByTopic, ...remaining].slice(0, WEEKLY_PICK_LIMIT),
  };
}

export function buildWeeklyNewsletter(digest: WeeklyDigest, origin: string): string {
  const picks = digest.stories.map((story) => [
    `${story.topic}: ${excerpt(story.title, 180)}`,
    `Index evidence label: ${story.evidence}`,
    `Original source: ${story.url}`,
    `Index notes: ${origin ? new URL(storyPath(story.id), origin).href : storyPath(story.id)}`,
  ].join("\n"));
  return [
    `The Weekly Editor’s Digest · ${digest.dateRange}`,
    "A reading list from the Research Index. Evidence labels are index assessments, not independent verification.",
    ...picks,
  ].join("\n\n");
}

export const draftFormats = ["newsletter", "linkedin", "bluesky", "x", "instagram"] as const;

export function draftDestination(format: DraftFormat, draft: string, storyLink: string) {
  if (format === "linkedin") return { label: "Share story link on LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url: storyLink })}` };
  if (format === "bluesky") return { label: "Open Bluesky composer", href: `https://bsky.app/intent/compose?${new URLSearchParams({ text: draft })}` };
  if (format === "x") {
    const text = draft.endsWith(storyLink) ? draft.slice(0, -storyLink.length).trimEnd() : draft;
    return { label: "Open X composer", href: `https://twitter.com/intent/tweet?${new URLSearchParams({ text, url: storyLink })}` };
  }
  return null;
}
export type DraftFormat = (typeof draftFormats)[number];

export function storyPath(id: string): string {
  return `/stories/${encodeURIComponent(id)}`;
}

export function buildEditorialDraft(format: DraftFormat, story: EditionStory, date: string, storyLink: string): string {
  const title = excerpt(story.title, 180);
  if (format === "x" || format === "bluesky") {
    const prefix = "From the Research Index: ";
    const budget = format === "x" ? 95 : Math.max(1, 300 - Array.from(`${prefix}\n\n${storyLink}`).length);
    return `${prefix}${excerpt(story.title, budget)}\n\n${storyLink}`;
  }
  if (format === "linkedin") return [
    title,
    `On our reading list: ${story.topic}. Index evidence label: ${story.evidence} (not independent verification).`,
    `Original source: ${story.url}\nIndex notes: ${storyLink}`,
  ].join("\n\n");
  if (format === "instagram") return [
    `SLIDE 1 · ${story.topic}`, title,
    "SLIDE 2 · CHECK THE EVIDENCE", `Index label: ${story.evidence}. What did the authors test, and what is still unproven?`,
    "CAPTION", `On the reading list · ${date}\n\n${title}\n\nRead the original source and the index notes: ${storyLink}`,
  ].join("\n\n");
  return [
    `From the Research Index · ${date}`, title,
    `On our reading list: ${story.topic}. The index labels the evidence as ${story.evidence}; that is an assessment, not independent verification.`,
    `Original source: ${story.url}\nIndex notes: ${storyLink}`,
  ].join("\n\n");
}
