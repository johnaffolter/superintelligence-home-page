import { PublicFeedBusyError } from "@/lib/db";
import { parseFeedQuery } from "@/lib/schemas";
import { buildAtomFeedXml } from "@/lib/stories";

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const query = parseFeedQuery(Object.fromEntries(url.searchParams));
  const xml = await buildAtomFeedXml(url.origin, query).catch((error: unknown) => {
    if (error instanceof PublicFeedBusyError) return null;
    throw error;
  });
  if (xml === null) return new Response("The public feed is busy.", { status: 503, headers: { "Retry-After": "5" } });

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/atom+xml; charset=utf-8",
      "Cache-Control": "public, max-age=900, stale-while-revalidate=1800",
    },
  });
}
