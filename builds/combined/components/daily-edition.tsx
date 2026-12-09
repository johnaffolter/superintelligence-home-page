import Link from "next/link";
import { briefStoryPath, DAILY_INTAKE_HREF, type ResearchEdition } from "@/lib/editorial";
import { ReadingListCard, type ReadingListAction } from "@/components/reading-list-card";

const FEED_ACTION: ReadingListAction = { href: "/api/feed.atom?window=7d", label: "Follow recent research in a feed reader", kind: "link", external: true };

export function DailyEdition({ edition }: { edition: ResearchEdition | null }) {
  const items = (edition?.stories ?? []).map((story, index) => ({
    id: story.id,
    href: briefStoryPath(story.id, DAILY_INTAKE_HREF),
    scoreHref: `${briefStoryPath(story.id, DAILY_INTAKE_HREF)}#decision-heading`,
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
      eyebrow={edition ? <>Publication date: <time dateTime={edition.dateKey}>{edition.date}</time> · Central Time</> : "Past seven days · Central Time"}
      title={edition?.isToday ? "What to read today" : "Latest reading list"}
      lede={edition && !edition.isToday ? "Nothing in the index is dated today. This reading list uses the most recent publication day in the past seven days." : undefined}
      items={items}
      empty={<p>No eligible publications were found in the past seven days. <Link href="/">Explore the full index →</Link></p>}
      note={edition ? `Selected ${items.length} of ${edition.dayCandidates} sampled publications from this day, newest first. This is a reading list, not an independent verification.` : undefined}
      actions={actions}
      className="reading-list-featured"
    />
  );
}
