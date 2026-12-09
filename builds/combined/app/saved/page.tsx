import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RouteHero } from "@/components/route-hero";
import { StoryCard } from "@/components/story-card";
import { getCurrentUser } from "@/lib/auth";
import { FeedPageSchema, MAX_FEED_PAGE } from "@/lib/schemas";
import { listSavedStories, PAGE_SIZE } from "@/lib/stories";

export const metadata: Metadata = {
  title: "Saved Stories",
};

const savedHref = (page: number) => page === 1 ? "/saved" : `/saved?page=${page}`;

export default async function SavedStoriesPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const raw = (await searchParams).page;
  const page = FeedPageSchema.parse(Array.isArray(raw) ? raw[0] : raw);
  const user = await getCurrentUser();
  if (!user) {
    redirect(page === 1 ? "/signin?returnTo=/saved" : `/signin?returnTo=${encodeURIComponent(savedHref(page))}`);
  }

  const rows = await listSavedStories(user.id, page);
  const stories = rows.slice(0, PAGE_SIZE);
  const hasMore = page < MAX_FEED_PAGE && rows.length > PAGE_SIZE;
  if (page > 1 && !stories.length) redirect(savedHref(1));

  return (
    <>
      <RouteHero route="saved" headingId="saved-heading"
        status={`${stories.length} ${stories.length === 1 ? "story" : "stories"}${page > 1 || hasMore ? ` on page ${page}` : " saved"}`}
        primary={stories.length ? undefined : false} related={stories.length ? undefined : []} />

      {stories.length === 0 ? (
        <div className="empty-state">
          <p className="empty-copy">Nothing saved yet. Choose Save on any story to add it to this list.</p>
          <Link href="/#research-controls" className="btn-primary">
            Find a story to save
          </Link>
        </div>
      ) : (
        <div className="story-list">
          {stories.map((story) => (
            <StoryCard key={story.id} story={story} returnTo={savedHref(page)} signedIn />
          ))}
        </div>
      )}
      {(page > 1 || hasMore) && <nav className="pager" aria-label="Saved stories pagination">
        {page > 1 && <Link href={savedHref(page - 1)}>Previous page</Link>}
        {hasMore && <Link href={savedHref(page + 1)}>Next page</Link>}
      </nav>}
    </>
  );
}
