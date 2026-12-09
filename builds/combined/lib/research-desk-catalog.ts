import { defineCatalog } from "@json-render/core";
import { schema } from "@json-render/react/schema";
import { z } from "zod";

const count = z.number().int().nonnegative();
const localStory = z.string().regex(/^\/stories\/(\d{1,20})\?returnTo=%2Fpulse%23desk-story-\1#assessment$/);
const source = z.url({ protocol: /^https?$/ });

export const researchDeskCatalog = defineCatalog(schema, {
  components: {
    DeskStack: { props: z.object({}), slots: ["default"], description: "Ordered, read-only research blocks" },
    IntakeSummary: {
      props: z.object({ status: z.enum(["live", "unavailable"]), count, checkedAt: z.string(), pool: z.object({ eligible: count, considered: count, recordedAssessments: count, limit: count }).nullable() }),
      description: "Timestamp, scope, and denominators for live intake",
    },
    EvidenceCard: {
      props: z.object({ anchor: z.string().regex(/^desk-story-\d{1,20}$/), title: z.string(), topic: z.string(), publishedDate: z.iso.date(), indexedBy: z.string().nullable(), excerpt: z.string().nullable(), evidenceLabel: z.string(), markers: z.array(z.string()), missing: z.array(z.string()), assessment: z.string(), indexHref: localStory, sourceHref: source.nullable() }),
      description: "Indexed excerpt, detected and missing markers, recorded assessment and source trail",
    },
    ReadingQuestion: {
      props: z.object({ question: z.string(), checks: z.array(z.string()), alignmentHref: z.literal("/?topic=alignment#results") }),
      description: "What evidence would strengthen or overturn an interpretation",
    },
    JobReceipt: {
      props: z.object({
        harvestUnavailable: z.boolean().optional(),
        jobUnavailable: z.boolean().optional(),
        harvest: z.object({ id: z.string(), trigger: z.string(), at: z.string(), finishedAt: z.iso.datetime(), sourcesOk: count, sourcesFailed: count, itemsSeen: count, created: count, judged: count, queued: count }).nullable(),
        job: z.object({ day: z.iso.date(), message: z.string(), checks: count, harvestId: z.string() }).nullable(),
      }),
      description: "Recorded harvest and private editorial job outcomes, not inferred from reading-list activity",
    },
  },
  actions: {},
});
