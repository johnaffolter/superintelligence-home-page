import { getPublicResearchDesk } from "@/lib/research-desk-read";

export async function GET() {
  const desk = await getPublicResearchDesk();
  return Response.json(desk, { status: desk.status === "live" ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
