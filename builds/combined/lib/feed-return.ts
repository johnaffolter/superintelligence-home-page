import { DAILY_INTAKE_HREF, WEEKLY_DIGEST_HREF } from "./editorial";
import { pulseIssue } from "./pulse-editorial";

const pulseReturns = new Set([
  "/pulse#live-desk",
  ...[...pulseIssue.findings, pulseIssue.alignment, pulseIssue.oversight.survey, pulseIssue.oversight.primary].map(({ anchor }) => `/pulse#${anchor}`),
]);

export function safeFeedReturn(value: unknown): string {
  if (typeof value !== "string" || value.length > 2_000) return "/";
  return value === "/" || value === DAILY_INTAKE_HREF || value === WEEKLY_DIGEST_HREF || pulseReturns.has(value) || value === "/saved" || /^\/saved\?page=[1-9]\d{0,2}$/.test(value) || value.startsWith("/?") ? value : "/";
}
