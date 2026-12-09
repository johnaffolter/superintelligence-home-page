import { NextResponse } from "next/server";
import { PublicFeedBusyError } from "@/lib/db";
import { getResearchBrief } from "@/lib/research-intake";

export async function GET(): Promise<Response> {
  try {
    return NextResponse.json(await getResearchBrief(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (!(error instanceof PublicFeedBusyError)) throw error;
    return NextResponse.json({ error: error.message }, { status: 503, headers: { "Retry-After": "5", "Cache-Control": "no-store" } });
  }
}
