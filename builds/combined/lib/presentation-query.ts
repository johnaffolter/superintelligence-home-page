import { z } from "zod";
import { firstQueryValue, type UrlQuery } from "./schemas";

const CaptureViewSchema = z.enum(["recording", "live", "screenshots"]);
const FeedbackViewSchema = z.enum(["live", "screenshots", "benchmark"]);
export type DemoView = z.infer<typeof CaptureViewSchema> | z.infer<typeof FeedbackViewSchema> | "next-tests";

export function presentationPosition(value: UrlQuery[string], sequence: readonly { id: number }[]) {
  return Math.max(0, sequence.findIndex(({ id }) => String(id) === firstQueryValue(value)));
}

export function parseDemoView(value: UrlQuery[string], slideId: number): DemoView {
  const view = firstQueryValue(value);
  if (slideId === 8 && view === "next-tests") return view;
  if (slideId === 7) return FeedbackViewSchema.safeParse(view).data ?? "live";
  return CaptureViewSchema.safeParse(view).data ?? "recording";
}
