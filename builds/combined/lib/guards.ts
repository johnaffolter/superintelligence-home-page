import { NextResponse } from "next/server";

// Defense-in-depth guards: bot honeypot check, reserved usernames,
// and safe relative redirect validation (REQ-C09, from Build B + Build A).

const RESERVED_USERNAMES = new Set([
  "admin",
  "administrator",
  "root",
  "system",
  "support",
  "security",
  "moderator",
  "api",
  "null",
  "undefined",
]);

export function isReservedUsername(username: string): boolean {
  return RESERVED_USERNAMES.has(username.trim().toLowerCase());
}

export function isBotHoneypotTriggered(honeypotValue: unknown): boolean {
  return typeof honeypotValue === "string" && honeypotValue.trim().length > 0;
}

export function clientIpFromRequest(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "local";
}

// Prevents open redirects: allows only local paths starting with `/` and never `//` or `/\`
export function safeReturnPath(raw: FormDataEntryValue | string | null | undefined, fallback = "/"): string {
  if (typeof raw !== "string" || /[\u0000-\u001f\u007f]/u.test(raw)) return fallback;
  const path = raw.trim().slice(0, 300);
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return fallback;
  const base = new URL("https://local.invalid");
  return new URL(path, base).origin === base.origin ? path : fallback;
}

export function isSameOriginAuthRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const url = new URL(request.url);
  if (origin === url.origin) return true;

  // The preview proxy may leave the framework URL pointing at its internal listener.
  const host = request.headers.get("host");
  return request.headers.get("sec-fetch-site") === "same-origin" && !!host && origin === `https://${host}`;
}

export function redirectTo(request: Request, path: string, status: 302 | 303 = 303): NextResponse {
  const safe = safeReturnPath(path, "/");
  return NextResponse.redirect(new URL(safe, request.url), { status });
}

export function prefersJsonResponse(request: Request): boolean {
  const accept = request.headers.get("accept") ?? "";
  const contentType = request.headers.get("content-type") ?? "";
  return contentType.includes("application/json") || (accept.includes("application/json") && !accept.includes("text/html"));
}
