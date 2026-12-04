import { applyStoryInteraction } from "@/lib/story-interaction-route";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  return applyStoryInteraction(request, context, "vote");
}
