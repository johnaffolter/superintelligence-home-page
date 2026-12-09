import { ONTOLOGY_TOPICS } from "./ontology-data";
import { pulseIssue } from "./pulse-editorial";
import type { RootTopicId } from "./schemas";
import type { StoryTopicView, StoryView } from "./stories";
import { storyKeysFor } from "./text";

const topicById = new Map(ONTOLOGY_TOPICS.map((topic) => [topic.id, topic]));
const meanings = {
  "capabilities-agi": "What advanced AI systems can do, and how broadly those abilities transfer.",
  "automating-ai-research": "Which parts of AI research a system can carry out, and where it still needs people.",
  "recursive-self-improvement": "Whether AI systems can contribute to repeated improvements in their own capabilities.",
  alignment: "Whether a system behaves as intended, including when incentives or oversight change.",
  interpretability: "How researchers investigate what happens inside a model and how that affects its behavior.",
  "safety-risk": "How AI systems can cause harm, how those risks are measured, and what reduces them.",
  "forecasting-timelines": "Estimates of when future AI capabilities might arrive and the assumptions behind them.",
  "compute-scaling": "How data and computing resources relate to model performance and development.",
  "governance-policy": "How institutions set rules, assign responsibility, and oversee AI development and use.",
} satisfies Record<RootTopicId, string>;

type ReadingStory = Pick<StoryView, "id" | "url" | "title" | "topics" | "inScope" | "aiVerdict" | "publishedAt">;

function topicPath(id: string): string[] {
  const path: string[] = [];
  for (let topic = topicById.get(id); topic && !path.includes(topic.id); topic = topic.parent ? topicById.get(topic.parent) : undefined) {
    path.unshift(topic.id);
  }
  return path;
}

export function readingTopics(topics: readonly StoryTopicView[]) {
  const matches = topics.flatMap((topic) => {
    const phrases = topic.matched.filter((match) => match.trim());
    const path = topicPath(topic.id);
    if (!phrases.length || !path.length) return [];
    const root = path[0] as RootTopicId;
    return [{ id: topic.id, label: topic.label, phrase: phrases[0], phrases, path, labels: path.map((id) => topicById.get(id)!.label), meaning: meanings[root] }];
  });
  return matches.toSorted((a, b) => b.path.length - a.path.length || a.id.localeCompare(b.id));
}

export function relatedTopicIds(story: ReadingStory) {
  if (!story.inScope || story.aiVerdict === "irrelevant" || story.aiVerdict === "reject") return [];
  const strongest = readingTopics(story.topics)[0];
  if (!strongest) return [];
  const recorded = new Set(story.topics.filter((topic) => topic.matched.some((match) => match.trim())).map((topic) => topic.id));
  return [...strongest.path].reverse().filter((id) => recorded.has(id));
}

function sourceKeys(url: string) {
  return storyKeysFor({ url, title: "" });
}

export function explainRelatedStories(story: ReadingStory, candidates: readonly ReadingStory[], topicId: string, limit = 3) {
  if (!relatedTopicIds(story).includes(topicId)) return [];
  const origin = readingTopics(story.topics).find(({ id }) => id === topicId);
  if (!origin) return [];
  const seenIds = new Set([story.id]);
  const seenSources = new Set(sourceKeys(story.url));
  const related = [];
  for (const candidate of candidates) {
    if (related.length >= limit) break;
    if (!candidate.inScope || candidate.aiVerdict === "irrelevant" || candidate.aiVerdict === "reject" || seenIds.has(candidate.id)) continue;
    const match = candidate.topics.find(({ id }) => id === topicId)?.matched.find((phrase) => phrase.trim());
    const keys = sourceKeys(candidate.url);
    if (!match || keys.some((key) => seenSources.has(key))) continue;
    seenIds.add(candidate.id);
    keys.forEach((key) => seenSources.add(key));
    related.push({ id: candidate.id, title: candidate.title, publishedAt: candidate.publishedAt, topic: origin.label, originalPhrase: origin.phrase, relatedPhrase: match });
  }
  return related;
}

const pulseFindings = [...pulseIssue.findings, pulseIssue.alignment, pulseIssue.oversight.survey, pulseIssue.oversight.primary];

type TimelineStory = Pick<StoryView, "publishedAt" | "firstSeenAt" | "aiTrail"> & { machineAssessedAt: Date | null };

type TimelineEvent = {
  kind: "publication" | "index" | "assessment";
  at: Date;
  label: string;
  href: `#${string}`;
};

export function storyTimeline(story: TimelineStory): TimelineEvent[] {
  const events: TimelineEvent[] = [
    { kind: "publication", at: story.publishedAt, label: "Publication date in index", href: "#evidence-heading" },
    { kind: "index", at: story.firstSeenAt, label: "First indexed", href: "#feed-receipts" },
  ];
  if (story.machineAssessedAt) {
    events.push({ kind: "assessment", at: story.machineAssessedAt, label: "Machine assessment recorded", href: story.aiTrail.length ? "#cascade-heading" : "#decision-heading" });
  }
  return events.filter(({ at }) => Number.isFinite(at.getTime())).sort((a, b) => a.at.getTime() - b.at.getTime());
}

export function getSourceReadingNote(url: string) {
  const keys = new Set(sourceKeys(url));
  return pulseFindings.find(({ source }) => sourceKeys(source.href).some((key) => keys.has(key))) ?? null;
}

export function getPulseCitation(url: string) {
  const { survey, primary } = pulseIssue.oversight;
  const note = getSourceReadingNote(url);
  if (note === survey) return { relationship: "Cites", finding: primary };
  if (note === primary) return { relationship: "Cited by", finding: survey };
  return null;
}

export function publicationRelation(origin: Date, related: Date) {
  const originDay = origin.toISOString().slice(0, 10);
  const relatedDay = related.toISOString().slice(0, 10);
  return relatedDay < originDay ? "Earlier" : relatedDay > originDay ? "Later" : "Same day";
}
