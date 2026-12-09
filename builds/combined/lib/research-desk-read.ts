import { listHarvestRuns } from "./harvest-runs";
import { latestDeskReceipt } from "./research-desk-store";
import { publicDeskSpec, DESK_VERSION } from "./research-desk";
import { getResearchCandidates } from "./research-intake";

export async function getPublicResearchDesk(now = new Date()) {
  const [intake, harvests, receipt] = await Promise.allSettled([
    getResearchCandidates(now), listHarvestRuns(1, { completedCron: true }), latestDeskReceipt(),
  ]);
  const status = intake.status === "fulfilled" ? "live" : "unavailable";
  const asOf = now.toISOString();
  return {
    version: DESK_VERSION,
    status,
    asOf,
    spec: publicDeskSpec({
      asOf, status,
      stories: intake.status === "fulfilled" ? intake.value.stories : [],
      pool: intake.status === "fulfilled" ? intake.value.candidatePool : null,
      harvest: harvests.status === "fulfilled" ? harvests.value[0] ?? null : null,
      job: receipt.status === "fulfilled" ? receipt.value : null,
      harvestUnavailable: harvests.status === "rejected",
      jobUnavailable: receipt.status === "rejected",
    }),
  };
}
