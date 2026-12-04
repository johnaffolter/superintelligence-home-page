import Link from "next/link";
import { storyPath, type ResearchEdition } from "@/lib/editorial";
import { ReadingListCard, type ReadingListAction } from "@/components/reading-list-card";

const FEED_ACTION: ReadingListAction = { href: "/api/feed.atom?window=7d", label: "Follow recent research in a feed reader", kind: "link", external: true };

export function DailyEdition({ edition }: { edition: ResearchEdition | null }) {
  const items = (edition?.stories ?? []).map((story, index) => ({
    id: story.id,
    href: storyPath(story.id),
    title: story.title,
    kicker: [index === 0 ? "Start here" : "Also worth a look", story.topic],
    excerpt: story.excerpt,
    evidence: story.evidence,
    sourceUrl: story.url,
  }));

  const actions: ReadingListAction[] = edition
    ? [{ id: "publishing", href: "/publish#story-post", label: "Prepare a post from this reading list", kind: "button" }, FEED_ACTION]
    : [FEED_ACTION];

  return (
    <ReadingListCard
      headingId="daily-heading"
      eyebrow={`${edition?.date ?? "Past seven days"} · Publication dates in Central Time`}
      title={edition?.isToday ? "What to read today" : "Latest reading list"}
      lede={edition && !edition.isToday ? "No eligible stories dated today. Here are the picks from the latest publication day in the index this week." : undefined}
      items={items}
      empty={<p>No eligible publications were found in the past seven days. <Link href="/">Explore the full index →</Link></p>}
      note={edition ? "These are the newest eligible publications from one day, not an editorial ranking or independent verification." : undefined}
      actions={actions}
      className="reading-list-featured"
    />
  );
}
