import { NextResponse } from "next/server";
import { getCurrentUser } from "./auth";
import { isSameOriginRequest, prefersJsonResponse, redirectTo } from "./guards";
import { readInteractionRequest } from "./interaction-request";
import { setUserInteraction, type InteractionKind } from "./interactions";
import { consumeQuota, quotaErrorResponse } from "./usage";

const services = { getCurrentUser, consumeQuota, setUserInteraction };

export async function applyStoryInteraction(
  request: Request,
  context: { params: Promise<{ id: string }> },
  kind: InteractionKind,
  actions = services,
): Promise<Response> {
  const wantJson = prefersJsonResponse(request);
  const fail = (error: string, status: number) => wantJson
    ? NextResponse.json({ error }, { status })
    : new Response(error, { status });

  if (!isSameOriginRequest(request)) return fail("Story actions must come from this site.", 403);
  const user = await actions.getCurrentUser();
  if (!user) {
    return wantJson
      ? fail(kind === "save" ? "Please sign in to save stories." : "Please sign in to vote on stories.", 401)
      : redirectTo(request, "/signin");
  }

  const quota = await actions.consumeQuota({ actor: `u:${user.id}`, tier: user.tier, action: kind });
  if (!quota.ok) return quotaErrorResponse(quota);

  const { id: storyId } = await context.params;
  const payload = await readInteractionRequest(request, kind);
  if (!payload.ok) return fail(payload.message, payload.status);
  const identity = { sessionUserId: user.id, storyId };
  const outcome = payload.kind === "save"
    ? await actions.setUserInteraction({ kind: "save", ...identity, active: payload.desiredActive })
    : await actions.setUserInteraction({ kind: "vote", ...identity, active: payload.desiredActive });
  if (!outcome.ok) return fail(outcome.error, outcome.status);

  if (!wantJson) return redirectTo(request, payload.returnTo);
  return NextResponse.json(kind === "save"
    ? { ok: true, saved: outcome.active }
    : { ok: true, voted: outcome.active, votes: outcome.votesCount });
}
