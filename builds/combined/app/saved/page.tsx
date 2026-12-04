import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StoryCard } from "@/components/story-card";
import { getCurrentUser } from "@/lib/auth";
import { listSavedStories } from "@/lib/stories";

export const metadata: Metadata = {
  title: "Saved Stories",
};

export default async function SavedStoriesPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/signin?returnTo=/saved");
  }

  const stories = await listSavedStories(user.id);

  return (
    <>
      <div className="feed-banner">
        <div>
          <h1 className="feed-heading">Saved stories</h1>
          <p className="feed-subtitle">
            Your private reading list. Open a story to pick up where you left off, or export the list to use it elsewhere.
          </p>
        </div>
        {stories.length > 0 && (
          <div className="utility-group">
            <a href="/api/export?format=json" className="btn-secondary">
              Export JSON
            </a>
            <a href="/api/export?format=csv" className="btn-secondary">
              Export CSV
            </a>
          </div>
        )}
      </div>

      {stories.length === 0 ? (
        <div className="empty-state">
          <p className="empty-copy">Nothing saved yet. Choose Save on any story to add it to this list.</p>
          <Link href="/" className="btn-primary">
            Browse the feed
          </Link>
        </div>
      ) : (
        <div className="story-list">
          {stories.map((story) => (
            <StoryCard key={story.id} story={story} returnTo="/saved" signedIn />
          ))}
        </div>
      )}
    </>
  );
}
