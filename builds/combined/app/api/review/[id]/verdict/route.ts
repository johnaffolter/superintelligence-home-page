import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isSameOriginRequest, prefersJsonResponse, readReviewPayload, redirectTo, safeReturnPath } from "@/lib/guards";
import { recordVerdict, VerdictInputSchema } from "@/lib/review-queue";
import { consumeQuota, quotaErrorResponse } from "@/lib/usage";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await context.params;
  const wantJson = prefersJsonResponse(request);
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Review requests must come from this site." }, { status: 403 });
  if (!/^\d{1,18}$/.test(id)) return NextResponse.json({ error: "Unknown story." }, { status: 404 });

  const user = await getCurrentUser();
  if (!user) {
    return wantJson
      ? NextResponse.json({ error: "Sign in to review stories." }, { status: 401 })
      : redirectTo(request, "/signin");
  }

  if (user.tier !== "reviewer") {
    return NextResponse.json({ error: "Live verdicts require an approved reviewer account." }, { status: 403 });
  }

  const payload = await readReviewPayload(request, ["queueId", "verdict", "note", "returnTo"]);
  if (!payload.ok) return NextResponse.json({ error: payload.message }, { status: payload.status });
  const raw = payload.values;

  const parsed = VerdictInputSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid verdict." }, { status: 400 });
  }

  const quota = await consumeQuota({ actor: `u:${user.id}`, tier: user.tier, action: "review_verdict" });
  if (!quota.ok) return quotaErrorResponse(quota);

  const result = await recordVerdict({ userId: user.id, storyId: id, ...parsed.data });
  if (!result.ok) {
    return NextResponse.json({ error: "This review round is closed. Refresh the queue to see any new round." }, { status: 409 });
  }

  if (wantJson) return NextResponse.json({ ok: true, consensus: result.consensus });
  return redirectTo(request, safeReturnPath(typeof raw.returnTo === "string" ? raw.returnTo : null, "/queue"));
}
