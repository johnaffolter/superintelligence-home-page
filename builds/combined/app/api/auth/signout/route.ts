import { NextResponse } from "next/server";
import { destroyCurrentSession } from "@/lib/auth";
import { isSameOriginAuthRequest, prefersJsonResponse, redirectTo } from "@/lib/guards";

export async function POST(request: Request): Promise<Response> {
  if (!isSameOriginAuthRequest(request)) {
    return NextResponse.json({ error: "Sign-out requests must come from this site." }, { status: 403 });
  }
  await destroyCurrentSession();
  if (prefersJsonResponse(request)) {
    return NextResponse.json({ ok: true });
  }
  return redirectTo(request, "/");
}
