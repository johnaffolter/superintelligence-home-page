import { automationSnapshot, type AutomationRun } from "./automation-contract";
import { harvestStatus } from "./automation-receipt";
import { listHarvestRuns, readScheduledHarvestRun, type HarvestRunDetails } from "./harvest-runs";

function presentRun(run: HarvestRunDetails, now: Date): AutomationRun {
  return {
    id: run.id,
    status: harvestStatus(run.checkpoint, run.startedAt, run.finishedAt, run.sourcesFailed, now),
    phase: run.checkpoint.phase,
    startedAt: run.startedAt.toISOString(),
    finishedAt: run.finishedAt?.toISOString() ?? null,
    feedsOk: run.sourcesOk, feedsFailed: run.sourcesFailed,
    itemsSeen: run.itemsSeen, created: run.created, grouped: run.grouped, judged: run.judged,
    sources: run.checkpoint.sources,
    assessment: run.checkpoint.assessment,
  };
}

export async function getAutomationSnapshot(now = new Date()) {
  const runs = await listHarvestRuns(6, { cronOnly: true });
  return automationSnapshot(runs.map((run) => presentRun(run, now)));
}

export async function getScheduledAssessmentRun(id: string, now = new Date()) {
  const run = await readScheduledHarvestRun(id);
  return run ? presentRun(run, now) : null;
}
