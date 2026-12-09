import { getCurrentUser } from "@/lib/auth";
import { storyPath } from "@/lib/editorial";
import { getPrivateDeskDraft } from "@/lib/research-desk-store";

export async function PrivateResearchDraft() {
  const user = await getCurrentUser();
  if (user?.tier !== "reviewer") return null;

  const result = await getPrivateDeskDraft(user).then((draft) => ({ draft, unavailable: false }), () => ({ draft: null, unavailable: true }));
  return (
    <section className="panel-card publish-section" aria-labelledby="desk-draft-heading">
      <h2 className="section-heading" id="desk-draft-heading">Private editorial draft</h2>
      <p>Review only · Not published. Automated checks verify quote matches and structure, not the interpretation.</p>
      {result.draft ? (
        <article>
          <p><time dateTime={result.draft.day}>{result.draft.day}</time> UTC · {result.draft.checks.length} automated check attempts · Awaiting human review</p>
          <h3>{result.draft.draft.headline}</h3>
          <p>{result.draft.draft.takeaway}</p>
          <ul className="stack-list">
            {result.draft.draft.notes.map((note) => (
              <li className="stack-row" key={note.storyId}>
                <blockquote>{note.quote}</blockquote>
                <p><strong>What the excerpt reports:</strong> {note.reportedFinding}</p>
                <p><strong>Limitation:</strong> {note.limitation}</p>
                <p><strong>Alternative explanation:</strong> {note.alternativeExplanation}</p>
                <p><strong>Evidence to look for:</strong> {note.nextCheck}</p>
                <a href={`${storyPath(note.storyId)}#assessment`} className="research-text-link">Open the related index record →</a>
              </li>
            ))}
          </ul>
        </article>
      ) : <p>{result.unavailable ? "Draft storage is currently unavailable." : "No background draft has passed the automatic checks yet."}</p>}
    </section>
  );
}
