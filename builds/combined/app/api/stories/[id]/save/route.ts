import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prefersJsonResponse, redirectTo, safeReturnPath } from "@/lib/guards";
import { toggleUserInteraction } from "@/lib/interactions";
import { consumeQuota, quotaErrorResponse } from "@/lib/usage";

const saveIntentSchema = z.enum(["add", "remove"]).optional();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  const wantJson = prefersJsonResponse(request);
  const user = await getCurrentUser();

  if (!user) {
    return wantJson
      ? NextResponse.json({ error: "Please sign in to save stories." }, { status: 401 })
      : redirectTo(request, "/signin");
  }

  const url = new URL(request.url);
  let returnTo = "/";
  let rawIntent: unknown;
  let claimedUserId: string | null = url.searchParams.get("userId") ?? url.searchParams.get("user_id");

  if (request.headers.get("content-type")?.includes("application/json")) {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid save request." }, { status: 400 });
    }
    rawIntent = body.intent;
    if (typeof body.returnTo === "string") returnTo = safeReturnPath(body.returnTo);
    if (body.userId !== undefined) claimedUserId = String(body.userId);
    if (body.user_id !== undefined) claimedUserId = String(body.user_id);
  } else {
    const form = await request.formData().catch(() => null);
    if (form) {
      rawIntent = form.get("intent") ?? undefined;
      returnTo = safeReturnPath(form.get("returnTo"));
      const formUid = form.get("userId") ?? form.get("user_id");
      if (typeof formUid === "string") claimedUserId = formUid;
    }
  }

  const intent = saveIntentSchema.safeParse(rawIntent);
  if (!intent.success) {
    const error = "Choose whether to add or remove the story.";
    return wantJson ? NextResponse.json({ error }, { status: 400 }) : new Response(error, { status: 400 });
  }

  const quota = await consumeQuota({ actor: `u:${user.id}`, tier: user.tier, action: "save" });
  if (!quota.ok) return quotaErrorResponse(quota);

  const outcome = await toggleUserInteraction({
    kind: "save",
    sessionUserId: user.id,
    storyId: id,
    claimedUserId,
    saveIntent: intent.data,
  });

  if (!outcome.ok) {
    return wantJson
      ? NextResponse.json({ error: outcome.error }, { status: outcome.status })
      : new Response(outcome.error, { status: outcome.status });
  }

  if (wantJson) {
    return NextResponse.json({ ok: true, saved: outcome.active });
  }
  return redirectTo(request, returnTo);
}
