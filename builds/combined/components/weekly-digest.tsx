import Link from "next/link";
import { storyPath, type WeeklyDigest } from "@/lib/editorial";
import { ReadingListCard } from "@/components/reading-list-card";

export function WeeklyDigestSection({ digest, sampleLimit }: { digest: WeeklyDigest; sampleLimit: number }) {
  const publishedDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: digest.window.timeZone });
  const items = digest.stories.map((story) => ({
    id: story.id,
    href: storyPath(story.id),
    title: story.title,
    kicker: [story.topic, <time key="date" dateTime={story.publishedAt}>{publishedDate.format(new Date(story.publishedAt))}</time>],
    excerpt: story.excerpt,
    evidence: story.evidence,
    sourceUrl: story.url,
  }));

  return (
    <ReadingListCard
      id="weekly-digest"
      headingId="weekly-heading"
      eyebrow={`${digest.dateRange} · Central Time`}
      title="The Weekly Editor’s Digest"
      lede="Missed a few days? Catch up with up to five reads from the past seven days, with original sources and evidence notes."
      items={items}
      empty={<p>No eligible publications in this window. <Link href="/">Browse the full index →</Link></p>}
      note={`This rolling selection samples up to ${sampleLimit} recent index entries and prioritizes different topics before adding repeats. It is not a ranking or independent verification.`}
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
