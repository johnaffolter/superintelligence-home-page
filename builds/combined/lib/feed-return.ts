import { DAILY_INTAKE_HREF, storyPath, WEEKLY_DIGEST_HREF } from "./editorial";
import { pulseIssue } from "./pulse-editorial";

const pulseReturns = new Set([
  "/pulse#live-desk",
  ...[...pulseIssue.findings, pulseIssue.alignment, pulseIssue.oversight.survey, pulseIssue.oversight.primary].map(({ anchor }) => `/pulse#${anchor}`),
]);

const pulseCardReturn = /^\/pulse#desk-story-\d{1,20}$/;
const relatedStoryReturn = /^(\/stories\/\d{1,20})(?:\?returnTo=([^&#]+))?#related-research$/;
const feedStoryId = /^[1-9]\d{0,19}$/;
export const FEED_RESUME_ANCHOR = "resume-result";

export function resolveFeedResume(value: unknown, storyIds: readonly string[]) {
  if (typeof value !== "string" || !feedStoryId.test(value)) return null;
  return storyIds.includes(value) ? { storyId: value } : { storyId: null };
}

export const FEED_TOPICS_ANCHOR = "feed-topics";

export function feedStoryAnchor(id: string) {
  return `feed-story-${id}` as const;
}

export function isFeedStoryReturn(value: string) {
  return /^\/(?:\?[^#]*)?#feed-story-\d{1,20}$/.test(value);
}

export function deskStoryAnchor(id: string) {
  return `desk-story-${id}` as const;
}

function isReadingEntry(value: string) {
  if (value.length > 2_000 || /[\u0000-\u0020\u007f\\]/.test(value)) return false;
  if (value.startsWith("/?") && !value.includes("#feed-story-")) return true;
  if (/^\/topic-graph\?from=[a-z0-9-]+&to=[a-z0-9-]+&method=(?:pagerank|graphsage|astar|qlearning)#topic-stories$/.test(value)) return true;
  return value === "/" || isFeedStoryReturn(value) || value === DAILY_INTAKE_HREF || value === WEEKLY_DIGEST_HREF || pulseReturns.has(value) || pulseCardReturn.test(value) || value === "/saved" || /^\/saved\?page=[1-9]\d{0,2}$/.test(value);
}

export function safeFeedReturn(value: unknown): string {
  if (typeof value !== "string" || value.length > 2_000 || /[\u0000-\u0020\u007f\\]/.test(value)) return "/";
  if (isReadingEntry(value)) return value;
  const story = relatedStoryReturn.exec(value);
  if (!story) return "/";
  const [, path, encodedEntry] = story;
  if (!encodedEntry) return value;
  try {
    const entry = decodeURIComponent(encodedEntry);
    return isReadingEntry(entry) ? value : `${path}#related-research`;
  } catch {
    return `${path}#related-research`;
  }
}

export function relatedReturnPath(id: string, returnTo: string) {
  const path = storyPath(id);
  const entry = isReadingEntry(returnTo) && returnTo !== "/" ? returnTo : null;
  const destination = `${path}${entry ? `?returnTo=${encodeURIComponent(entry)}` : ""}#related-research`;
  return destination.length <= 2_000 ? destination : `${path}#related-research`;
}
