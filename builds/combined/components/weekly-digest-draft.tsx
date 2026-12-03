"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DraftOutput } from "@/components/draft-output";
import { buildWeeklyNewsletter, type WeeklyDigest } from "@/lib/editorial";

export function WeeklyDigestDraft({ digest }: { digest: WeeklyDigest }) {
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  return (
    <>
      {digest.stories.length > 0 ? (
        <>
          <p className="field-hint">Copy or download the reading list for Medium, Substack, or your email editor. Verify the sources and add what changed this week before sending.</p>
          <DraftOutput draft={buildWeeklyNewsletter(digest, origin)} filename="research-index-weekly-digest.txt" label="Weekly newsletter draft" ready={Boolean(origin)} />
        </>
      ) : <p className="field-hint">No eligible stories in this window, so there is no newsletter draft to export.</p>}
      <Link href="/brief#weekly-digest" className="btn-secondary">Read the latest digest →</Link>{" "}
      <span className="field-hint">The digest link updates as new research arrives.</span>
    </>
  );
}
