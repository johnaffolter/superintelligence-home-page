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

const RETURN_PATH_MAX = 6_144;

// Allows nested encoded feed filters without truncating them or permitting off-site redirects.
export function safeReturnPath(raw: FormDataEntryValue | string | null | undefined, fallback = "/"): string {
  if (typeof raw !== "string" || raw.length > RETURN_PATH_MAX || /[\u0000-\u001f\u007f]/u.test(raw)) return fallback;
  const path = raw.trim();
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return fallback;
  const base = new URL("https://local.invalid");
  return new URL(path, base).origin === base.origin ? path : fallback;
}

export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const url = new URL(request.url);
  if (origin === url.origin) return true;

  // The preview proxy may leave the framework URL pointing at its internal listener.
  const host = request.headers.get("host");
  return request.headers.get("sec-fetch-site") === "same-origin" && !!host && origin === `https://${host}`;
}

export const isSameOriginAuthRequest = isSameOriginRequest;

export function redirectTo(request: Request, path: string, status: 302 | 303 = 303): NextResponse {
  const safe = safeReturnPath(path, "/");
  return NextResponse.redirect(new URL(safe, request.url), { status });
}

export const AUTH_PASSWORD_MAX = 200;
export const AUTH_BODY_MAX_BYTES = 8_192;

type PayloadError = { ok: false; status: 400 | 413 | 415; message: string };
type BoundedFields =
  | { ok: true; encoding: "json" | "form"; names: Iterable<string>; getAll: (name: string) => unknown[] }
  | PayloadError;

export async function readBoundedFields(request: Request, maxBytes: number): Promise<BoundedFields> {
  const mime = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (mime !== "application/json" && mime !== "application/x-www-form-urlencoded") {
    return { ok: false, status: 415, message: "Use JSON or a URL-encoded form." };
  }
  const tooLarge = { ok: false, status: 413, message: "The request is too large." } as const;
  const invalid = { ok: false, status: 400, message: "The request body is invalid." } as const;
  if (Number(request.headers.get("content-length")) > maxBytes) return tooLarge;
  const reader = request.body?.getReader();
  if (!reader) return invalid;
  const bytes = new Uint8Array(maxBytes);
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value.byteLength > bytes.length - length) {
        void reader.cancel().catch(() => {});
        return tooLarge;
      }
      bytes.set(value, length);
      length += value.byteLength;
    }
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, length));
    if (mime === "application/x-www-form-urlencoded") {
      const fields = new URLSearchParams(text);
      return { ok: true, encoding: "form", names: fields.keys(), getAll: (name) => fields.getAll(name) };
    }
    const fields: unknown = JSON.parse(text);
    if (typeof fields !== "object" || fields === null || Array.isArray(fields)) return invalid;
    return { ok: true, encoding: "json", names: Object.keys(fields), getAll: (name) =>
      Object.hasOwn(fields, name) ? [(fields as Record<string, unknown>)[name]] : [] };
  } catch {
    return invalid;
  } finally {
    reader.releaseLock();
  }
}

export async function readReviewPayload(request: Request, allowed: readonly string[]): Promise<{ ok: true; values: Record<string, unknown> } | PayloadError> {
  const fields = await readBoundedFields(request, 8_192);
  if (!fields.ok) return fields;
  const names = [...fields.names];
  if (names.some((name) => !allowed.includes(name))) {
    return { ok: false, status: 400, message: "Unexpected field." };
  }
  if (names.some((name) => fields.getAll(name).length !== 1)) {
    return { ok: false, status: 400, message: "Duplicate fields are not allowed." };
  }
  return { ok: true, values: Object.fromEntries(names.map((name) => [name, fields.getAll(name)[0]])) };
}

export async function readAuthPayload(request: Request): Promise<{ ok: true; get: (name: string) => string } | PayloadError> {
  const fields = await readBoundedFields(request, AUTH_BODY_MAX_BYTES);
  if (!fields.ok) return fields;
  return { ok: true, get: (name) => {
    const [value] = fields.getAll(name);
    return typeof value === "string" ? value : "";
  } };
}

export function prefersJsonResponse(request: Request): boolean {
  const accept = request.headers.get("accept") ?? "";
  const contentType = request.headers.get("content-type") ?? "";
  return contentType.includes("application/json") || (accept.includes("application/json") && !accept.includes("text/html"));
}
