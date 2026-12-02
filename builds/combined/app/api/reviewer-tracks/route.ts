import { REVIEW_TRACKS, reviewTrack } from "@/lib/reviewer-tracks";

export function GET(request: Request) {
  const track = reviewTrack(new URL(request.url).searchParams.get("track"));
  return Response.json({ version: 1, track, ...REVIEW_TRACKS[track] }, {
    headers: { "Cache-Control": "public, max-age=300" },
  });
}
