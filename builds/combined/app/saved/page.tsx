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
          <h1 id="saved-heading" className="feed-heading" tabIndex={-1}>Saved stories</h1>
          <p className="feed-subtitle" role="status">
            {stories.length === 1 ? "1 story" : `${stories.length} stories`} in your private reading list.
          </p>
          {stories.length > 0 && <p className="field-hint">Open a title to keep reading, or choose Remove from Saved to take it off this list. Removing a story doesn&apos;t change your vote.</p>}
        </div>
        {stories.length > 0 && (
          <div className="utility-group">
            <Link href="/#research-controls" className="btn-primary">Find more stories</Link>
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
          <Link href="/#research-controls" className="btn-primary">
            Find a story to save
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
