import { automationOpenApi } from "@/lib/automation-contract";

export function GET(): Response {
  return Response.json(automationOpenApi(), { headers: { "Cache-Control": "public, max-age=300" } });
}
