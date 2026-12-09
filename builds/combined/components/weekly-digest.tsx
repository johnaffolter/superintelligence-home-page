import Link from "next/link";
import { briefStoryPath, WEEKLY_DIGEST_HREF, type WeeklyDigest } from "@/lib/editorial";
import { ReadingListCard } from "@/components/reading-list-card";

export function WeeklyDigestSection({ digest }: { digest: WeeklyDigest }) {
  const publishedDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: digest.window.timeZone });
  const items = digest.stories.map((story) => ({
    id: story.id,
    href: briefStoryPath(story.id, WEEKLY_DIGEST_HREF),
    scoreHref: `${briefStoryPath(story.id, WEEKLY_DIGEST_HREF)}#decision-heading`,
    title: story.title,
    kicker: [story.topic, <span key="date">Publication date: <time dateTime={story.publishedAt}>{publishedDate.format(new Date(story.publishedAt))}</time></span>],
    excerpt: story.excerpt,
    evidence: story.evidence,
    sourceUrl: story.url,
  }));

  return (
    <ReadingListCard
      id="weekly-digest"
      headingId="weekly-heading"
      eyebrow={`Publication window: ${digest.dateRange} · Central Time`}
      title="The Weekly Editor’s Digest"
      lede="Missed a few days? Catch up with up to five reads from the past seven days, with original sources and evidence notes."
      items={items}
      empty={<p>No eligible publications in this window. <Link href="/">Browse the full index →</Link></p>}
      note={`${items.length} selected. The rolling digest picks the newest story for each primary topic first, then fills remaining slots by recency. This is not a quality ranking or independent verification.`}
      actions={[{ href: "/publish#newsletter", label: "Prepare the weekly newsletter", kind: "button" }]}
      className="weekly-digest"
    >
      <details className="advanced-filters-disclosure reading-list-json">
        <summary>View digest JSON</summary>
        <pre className="digest-json">{JSON.stringify(digest, null, 2)}</pre>
      </details>
    </ReadingListCard>
  );
}
