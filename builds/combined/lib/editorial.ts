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

export type ResearchEdition = { date: string; isToday: boolean; stories: EditionStory[] };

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
  const stories = recent.filter((story) => day.format(story.publishedAt) === date).slice(0, 3)
    .map((story) => ({
      id: story.id,
      title: story.title,
      url: story.url,
      excerpt: excerpt(cleanDisplaySummary(story.summary).text, 320),
      evidence: story.evidenceLevel,
      topic: story.rootTopics[0]?.label ?? "Advanced AI research",
    }));
  return { date, isToday: date === day.format(now), stories };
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
    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime() || a.id.localeCompare(b.id));
  const seenStories = new Set<string>();
  const seenTopics = new Set<string>();
  const firstByTopic: WeeklyDigest["stories"] = [];
  const remaining: WeeklyDigest["stories"] = [];
  for (const story of eligible) {
    if (seenStories.has(story.id)) continue;
    seenStories.add(story.id);
    const root = story.rootTopics[0];
    const pick = {
      id: story.id,
      title: story.title,
      url: story.url,
      excerpt: excerpt(cleanDisplaySummary(story.summary).text, 320),
      evidence: story.evidenceLevel,
      topic: root?.label ?? "Advanced AI research",
      publishedAt: story.publishedAt.toISOString(),
    };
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
    stories: [...firstByTopic, ...remaining].slice(0, 5),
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
    "Before publishing: add your own account of what changed this week, what the evidence supports, and a question worth following.",
  ].join("\n\n");
}

export const draftFormats = ["newsletter", "x", "instagram"] as const;
export type DraftFormat = (typeof draftFormats)[number];

export function storyPath(id: string): string {
  return `/stories/${encodeURIComponent(id)}`;
}

export function buildEditorialDraft(format: DraftFormat, story: EditionStory, date: string, storyLink: string): string {
  const title = excerpt(story.title, 180);
  if (format === "x") return `From the Research Index: ${excerpt(story.title, 95)}\n\n${storyLink}`;
  if (format === "instagram") return [
    `SLIDE 1 · ${story.topic}`, title,
    "SLIDE 2 · CHECK THE EVIDENCE", `Index label: ${story.evidence}. What did the authors test, and what is still unproven?`,
    "CAPTION", `On the reading list · ${date}\n\n${title}\n\nRead the original source and the index notes: ${storyLink}`,
  ].join("\n\n");
  return [
    `From the Research Index · ${date}`, title,
    `On our reading list: ${story.topic}. The index labels the evidence as ${story.evidence}; that is an assessment, not independent verification.`,
    "Before publishing: add your own account of the key result, what the evidence supports, and one open question.",
    `Original source: ${story.url}\nIndex notes: ${storyLink}`,
  ].join("\n\n");
}
