export function safeFeedReturn(value: unknown): string {
  if (typeof value !== "string" || value.length > 2_000) return "/";
  return value === "/" || (value === "/saved" || /^\/saved\?page=[1-9]\d{0,2}$/.test(value)) || value.startsWith("/?") ? value : "/";
}
