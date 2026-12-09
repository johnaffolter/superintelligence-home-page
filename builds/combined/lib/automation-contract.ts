import { z } from "zod";
import deployment from "../vercel.json" with { type: "json" };
import { BEST_SCORE_POLICY, BEST_SCORE_WEIGHTS } from "./analysis";
import { JUDGE_MIN_SCORE, RUBRIC_VERSION } from "./assessment-rubric";
import { AssessmentReceiptSchema, SourceReceiptSchema } from "./automation-receipt";
import { SCORE_GUIDE_HREF } from "./score-reading";

const stageId = z.enum(["sources", "intake", "rules", "assessment", "index"]);
const stage = z.object({ id: stageId, title: z.string(), summary: z.string(), href: z.string(), linkLabel: z.string() });
const edge = z.object({ from: z.string(), to: z.string(), relation: z.enum(["feeds-into", "has-receipt"]) });
const count = z.number().int().nonnegative();
const runId = z.string().regex(/^\d+$/);
const RunSchema = z.object({
  id: runId,
  status: z.enum(["complete", "partial", "failed", "interrupted", "in-progress", "legacy"]),
  phase: z.enum(["intake", "assessment", "complete", "failed"]).nullable(),
  startedAt: z.iso.datetime(), finishedAt: z.iso.datetime().nullable(),
  feedsOk: count, feedsFailed: count, itemsSeen: count, created: count, grouped: count, judged: count,
  sources: z.array(SourceReceiptSchema),
  assessment: AssessmentReceiptSchema.nullable(),
});

export const AutomationSnapshotSchema = z.object({
  version: z.literal(1),
  schedule: z.object({ cron: z.string(), timeZone: z.literal("UTC") }),
  scoring: z.object({ rubricVersion: z.string(), shortlistThreshold: z.number(), compositeWeights: z.object({ assessment: count, significance: count, rigor: count, hype: count }) }),
  graph: z.object({ stages: z.array(stage), edges: z.array(edge) }),
  runs: z.array(RunSchema).max(6),
});
export type AutomationSnapshot = z.infer<typeof AutomationSnapshotSchema>;
export type AutomationRun = z.infer<typeof RunSchema>;

export const INTAKE_CRON_PATH = "/api/cron/fetch";
export const AUTOMATION_DATA_PATH = "/api/automation";
export const OPENAPI_PATH = "/api/openapi";

const stages = [
  { id: "sources", title: "Fetch registered feeds", summary: "The job reads publisher feeds and discovery feeds from the source registry. Only the feed entry is fetched for this process, not the full article it links to.", href: "/sources", linkLabel: "Open source directory" },
  { id: "intake", title: "Filter and group entries", summary: "Invalid links and entries without a tracked topic are skipped. arXiv ID, DOI, normalized URL, then normalized title are used to match a record. Another listing is coverage, not corroboration.", href: "#automation-runs", linkLabel: "See intake receipts" },
  { id: "rules", title: "Score the indexed text", summary: "Topic and source signals drive significance; evidence markers drive rigor; hype is scored separately. All three use a 100-point scale.", href: SCORE_GUIDE_HREF, linkLabel: "Open score glossary" },
  { id: "assessment", title: "Assess the backlog", summary: "Unrated stories are ordered by scope, significance, rigor, then recency. Tier 0 uses rules; uncertain cases may reach Tier 1 or 2 if model review and budget are available. The resulting assessment is on a 10-point scale.", href: "#automation-scoring", linkLabel: "See assessment and ranking rules" },
  { id: "index", title: "Apply feed rules and rank", summary: "Daily top applies scope, verdict, score and daily-limit checks. Best composite is a different sort. A score ranks indexed text; it does not verify a publication’s claims.", href: "/review#audit-ledger", linkLabel: "Inspect story decisions" },
] satisfies z.infer<typeof stage>[];

const schedule = deployment.crons.find(({ path }) => path === INTAKE_CRON_PATH)?.schedule;
if (!schedule) throw new Error("Scheduled intake route is missing from deployment configuration.");

export function automationSnapshot(runs: AutomationRun[]): AutomationSnapshot {
  const edges: z.infer<typeof edge>[] = stages.slice(1).map((stage, index) => ({ from: stages[index].id, to: stage.id, relation: "feeds-into" }));
  for (const run of runs) {
    edges.push({ from: "intake", to: `run:${run.id}`, relation: "has-receipt" });
    if (run.assessment) edges.push({ from: "assessment", to: `run:${run.id}`, relation: "has-receipt" });
  }
  return AutomationSnapshotSchema.parse({
    version: 1, schedule: { cron: schedule, timeZone: "UTC" },
    scoring: { rubricVersion: RUBRIC_VERSION, shortlistThreshold: JUDGE_MIN_SCORE, compositeWeights: BEST_SCORE_WEIGHTS, compositePolicy: BEST_SCORE_POLICY },
    graph: { stages, edges }, runs,
  });
}

export const AutomationUnavailableSchema = z.object({ error: z.literal("Scheduled intake receipts are unavailable.") });
export const AUTOMATION_UNAVAILABLE = AutomationUnavailableSchema.parse({ error: "Scheduled intake receipts are unavailable." });

export function automationOpenApi() {
  const json = (name: string, description: string) => ({ description, content: { "application/json": { schema: { $ref: `#/components/schemas/${name}` } } } });
  const jsonSchema = (schema: z.ZodType) => {
    const { $schema, ...body } = z.toJSONSchema(schema);
    return body;
  };
  return {
    openapi: "3.1.0", info: { title: "Combined Research Index · Automation", version: "1.0.0" },
    paths: { [AUTOMATION_DATA_PATH]: { get: {
      operationId: "getAutomationSnapshot",
      summary: "Read the scheduled intake flow, scoring policy and up to six public receipts",
      description: "Read-only. Graph edge endpoints are stage IDs or run:<id>. A missing assessment is not a zero. Legacy receipts do not provide the newer counters.",
      responses: { "200": json("AutomationSnapshot", "Automation flow and recent scheduled job receipts"), "503": json("AutomationUnavailable", "The live receipt store could not be read") },
    } } },
    components: { schemas: { AutomationSnapshot: jsonSchema(AutomationSnapshotSchema), AutomationUnavailable: jsonSchema(AutomationUnavailableSchema) } },
  };
}
