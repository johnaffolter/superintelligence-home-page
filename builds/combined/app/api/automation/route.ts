import { AUTOMATION_UNAVAILABLE } from "@/lib/automation-contract";
import { getAutomationSnapshot } from "@/lib/automation-read";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    return Response.json(await getAutomationSnapshot(), { headers: { "Cache-Control": "public, max-age=15" } });
  } catch (error) {
    console.error("Could not load scheduled intake receipts", error instanceof Error ? error.name : "UnknownError");
    return Response.json(AUTOMATION_UNAVAILABLE, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
