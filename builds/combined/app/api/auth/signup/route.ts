import { NextResponse } from "next/server";
import { createSessionForUser, registerUser } from "@/lib/auth";
import {
  clientIpFromRequest,
  isBotHoneypotTriggered,
  isSameOriginAuthRequest,
  prefersJsonResponse,
  redirectTo,
  safeReturnPath,
} from "@/lib/guards";
import { emailDomain } from "@/lib/limits";
import { checkAuthRateLimit, hashIp, recordSignupEvent } from "@/lib/usage";

// The burst limiter and honeypot run before registration; successful signup accounting commits with the account.

export async function POST(request: Request): Promise<Response> {
  if (!isSameOriginAuthRequest(request)) {
    return NextResponse.json({ error: "Sign-up requests must come from this site." }, { status: 403 });
  }
  const ip = clientIpFromRequest(request);
  const ipHash = hashIp(ip);
  const wantJson = prefersJsonResponse(request);

  const fail = (code: string, message: string, status: number, returnTo = "/") =>
    wantJson
      ? NextResponse.json({ error: message, code }, { status })
      : redirectTo(request, `/signup?error=${encodeURIComponent(code)}&returnTo=${encodeURIComponent(returnTo)}`);

  const allowed = await checkAuthRateLimit("signup", ip, 10).catch(() => null);
  if (allowed === null) return fail("unavailable", "Sign-up is temporarily unavailable. Please try again later.", 503);
  if (!allowed) {
    await recordSignupEvent({ ipHash, outcome: "throttled", reason: "Burst limiter" });
    return fail("rate", "Too many sign-up attempts. Please wait a few minutes and try again.", 429);
  }

  let username = "";
  let email = "";
  let password = "";
  let website = "";
  let returnTo = "/";

  if (request.headers.get("content-type")?.includes("application/json")) {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    username = typeof body.username === "string" ? body.username : "";
    email = typeof body.email === "string" ? body.email : "";
    password = typeof body.password === "string" ? body.password : "";
    website = typeof body.website === "string" ? body.website : "";
    returnTo = safeReturnPath(typeof body.returnTo === "string" ? body.returnTo : "/");
  } else {
    const form = await request.formData();
    username = String(form.get("username") ?? "");
    email = String(form.get("email") ?? "");
    password = String(form.get("password") ?? "");
    website = String(form.get("website") ?? "");
    returnTo = safeReturnPath(form.get("returnTo"));
  }

  if (isBotHoneypotTriggered(website)) {
    await recordSignupEvent({ ipHash, outcome: "bot", reason: "Honeypot filled" });
    return fail("invalid", "Could not create the account. Please try again.", 400, returnTo);
  }

  const result = await registerUser({ username, email, password, ipHash });
  if (!result.ok) {
    const domain = emailDomain(email) || null;
    if ("decision" in result) {
      await recordSignupEvent({ ipHash, outcome: result.decision.outcome, reason: result.decision.reason, emailDomain: domain });
      return fail(result.code, result.message, 429, returnTo);
    }
    await recordSignupEvent({ ipHash, outcome: "rejected", reason: result.code, emailDomain: domain });
    return fail(result.code, result.message, result.code === "taken" ? 409 : 400, returnTo);
  }

  await createSessionForUser(result.userId);
  if (wantJson) {
    return NextResponse.json({ ok: true, user: { id: result.userId, username: result.username } }, { status: 201 });
  }
  return redirectTo(request, returnTo);
}
