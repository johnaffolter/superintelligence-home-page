import type { Metadata } from "next";
import { RouteHero } from "@/components/route-hero";
import { getSourcesDirectory } from "@/lib/stories";
import { sourceProvenanceLabels } from "@/lib/sources-data";

export const metadata: Metadata = {
  title: "Public Sources & Provenance",
};

const KIND_HEADINGS: Record<string, string> = {
  papers: "Research Papers & Preprints",
  "frontier-lab": "Frontier AI Lab Research Blogs",
  "safety-group": "Alignment & Safety Research Groups",
  "research-org": "Forecasting & Research Organizations",
  forum: "Technical Research Forums",
  newsletter: "Curated Research Newsletters",
  news: "Targeted Superintelligence Press Searches",
};

const dateTimeFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

export default async function SourcesPage() {
  const sources = await getSourcesDirectory();
  const kinds = [...new Set(sources.map((s) => s.kind))];
  const healthyCount = sources.filter((s) => s.lastOkAt && !s.lastError).length;

  return (
    <>
      <RouteHero route="sources" status={`${sources.length} configured feeds · ${healthyCount} with a successful check and no recorded error`} />

      <section aria-labelledby="source-directory">
        <h2 id="source-directory" tabIndex={-1} className="section-heading research-anchor">Feed directory</h2>
        <p className="section-lede">A successful check means the feed responded. Its labels describe the material it carries, not whether an individual claim was reviewed.</p>
      {kinds.map((kind) => {
        const group = sources.filter((s) => s.kind === kind);
        return (
          <section key={kind} aria-labelledby={`kind-${kind}`}>
            <h3 id={`kind-${kind}`} className="section-heading">
              {KIND_HEADINGS[kind] ?? kind} ({group.length})
            </h3>
            <ul className="stack-list">
              {group.map((s) => (
                <li key={s.id} id={`source-${s.id}`} tabIndex={-1} className="stack-row">
                  <div className="stack-row-head">
                    <div>
                      <a href={s.homeUrl || s.feedUrl} target="_blank" rel="noopener noreferrer" className="source-link-title">
                        {s.name} ↗
                      </a>
                      <span className="source-role-meta">
                        {sourceProvenanceLabels(s).join(" · ")}{s.independence === "frontier-vendor" ? " · AI vendor" : ""}
                      </span>
                    </div>
                    <span className={s.lastError || !s.lastOkAt ? "source-status-warn" : "source-status-ok"}>
                      {s.lastError
                        ? `Last fetch warning: ${s.lastError}`
                        : s.lastOkAt
                          ? `OK (${dateTimeFormat.format(s.lastOkAt)} UTC) · ${s.storyCount} stories`
                          : `Configured · no successful check recorded · ${s.storyCount} stories`}
                    </span>
                  </div>
                  <p className="stack-row-note">
                    {s.provenanceNote}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      </section>
    </>
  );
}
