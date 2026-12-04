import { NextResponse } from "next/server";
import { createSessionForUser, verifyCredentials } from "@/lib/auth";
import { checkAuthRateLimit } from "@/lib/usage";
import {
  clientIpFromRequest,
  isSameOriginAuthRequest,
  prefersJsonResponse,
  readAuthPayload,
  redirectTo,
  safeReturnPath,
} from "@/lib/guards";

export async function POST(request: Request): Promise<Response> {
  if (!isSameOriginAuthRequest(request)) {
    return NextResponse.json({ error: "Sign-in requests must come from this site." }, { status: 403 });
  }
  const ip = clientIpFromRequest(request);
  const wantJson = prefersJsonResponse(request);

  const allowed = await checkAuthRateLimit("signin", ip, 30).catch(() => null);
  if (allowed === null) {
    return NextResponse.json({ error: "Sign-in is temporarily unavailable. Please try again later." }, { status: 503 });
  }
  if (!allowed) {
    const msg = "Too many sign-in attempts. Please wait a few minutes and try again.";
    return wantJson
      ? NextResponse.json({ error: msg }, { status: 429 })
      : redirectTo(request, "/signin?error=rate");
  }

  const payload = await readAuthPayload(request);
  if (!payload.ok) return NextResponse.json({ error: payload.message }, { status: payload.status });
  const username = payload.get("username");
  const password = payload.get("password");
  const returnTo = safeReturnPath(payload.get("returnTo"));

  const user = await verifyCredentials(username, password);
  if (!user) {
    const msg = "Incorrect username or password.";
    if (wantJson) {
      return NextResponse.json({ error: msg }, { status: 401 });
    }
    return redirectTo(request, `/signin?error=credentials&returnTo=${encodeURIComponent(returnTo)}`);
  }

  await createSessionForUser(user.id);
  if (wantJson) {
    return NextResponse.json({ ok: true, user });
  }
  return redirectTo(request, returnTo);
}
