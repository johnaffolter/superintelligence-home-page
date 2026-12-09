import { createHash, timingSafeEqual } from "node:crypto";
import { runResearchDesk } from "@/lib/research-desk-job";

export const maxDuration = 90;
export const dynamic = "force-dynamic";

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

function respond(body: { state: string; day?: string }, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  if (!secret || !authorization || !timingSafeEqual(digest(authorization), digest(`Bearer ${secret}`))) return respond({ state: "unauthorized" }, 401);
  if (process.env.VERCEL_ENV !== "production") return respond({ state: "disabled-outside-production" });
  try {
    const result = await runResearchDesk();
    return respond(result, result.state === "failed" ? 503 : 200);
  } catch (error) {
    console.error("Research desk cron unavailable", error instanceof Error ? error.name : "UnknownError");
    return respond({ state: "unavailable" }, 503);
  }
}
