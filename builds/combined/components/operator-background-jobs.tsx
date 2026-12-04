import Link from "next/link";
import { listHarvestRuns } from "@/lib/harvest-runs";

function formatUtc(date: Date) {
  return `${date.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

export async function OperatorBackgroundJobs() {
  const runs = await listHarvestRuns(5).catch(() => null);

  return (
    <section aria-labelledby="background-jobs-heading">
      <h3 id="background-jobs-heading" className="slot-subcard-title">Background jobs</h3>
      <p>Scheduled feed harvests run independently of this page. These are read-only records from this deployment; the moderation exercise below is simulated.</p>
      <details>
        <summary>Recent feed harvests</summary>
        {runs === null ? <p>Harvest history is temporarily unavailable.</p> : runs.length === 0 ? <p>No harvests recorded yet.</p> : (
          <ul className="queue-list">
            {runs.map((run) => (
              <li key={run.id} className="queue-item">
                <strong>{run.finishedAt ? (run.sourcesFailed > 0 ? "Finished with source errors" : "Finished") : "No completion recorded"}</strong>
                {" · "}<time dateTime={run.startedAt.toISOString()}>{formatUtc(run.startedAt)}</time>
                {run.finishedAt && <p>{run.sourcesOk} sources succeeded · {run.sourcesFailed} failed · {run.created} new stories</p>}
              </li>
            ))}
          </ul>
        )}
      </details>
      <p><Link href="/limits#runs-heading">See the public harvest history</Link></p>
    </section>
  );
}
