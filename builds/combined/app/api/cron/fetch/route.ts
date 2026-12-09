import { NextResponse } from "next/server";
import { fetchAllSources } from "@/lib/ingest";

export const maxDuration = 300;

export async function GET(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
    return NextResponse.json({ state: "disabled-outside-production" });
  }
  try {
    return NextResponse.json(await fetchAllSources());
  } catch (error) {
    console.error("Scheduled intake did not complete", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Scheduled intake did not complete." }, { status: 500 });
  }
}
