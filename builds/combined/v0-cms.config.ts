import { z } from "zod";
import { defineCollection, defineConfig, fields } from "v0-cms/config";

export const ANALYSIS_PAPER_TOPICS = {
  support: "Check claims against sources",
  evaluation: "Test evaluator behavior",
} as const;

const text = z.string().trim().min(1);

export default defineConfig({
  collections: {
    "analysis-papers": defineCollection({
      label: "Analysis research papers",
      body: false,
      schema: z.object({
        title: text,
        status: z.enum(["draft", "published"]).default("draft"),
        topic: z.enum(["support", "evaluation"]),
        order: z.number().int().nonnegative(),
        authors: text,
        venue: text,
        year: z.number().int().min(1900),
        url: z.url({ protocol: /^https$/ }),
        finding: fields.textarea(),
        nextCheck: fields.textarea(),
      }),
    }),
  },
});
