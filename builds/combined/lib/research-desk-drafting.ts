import { checkDeskDraft, type DeskDraft, type DeskEvidence, type DeskIssue, type DeskReview } from "./research-desk";

type DraftAuthor = (revision: { draft: DeskDraft; issues: DeskIssue[] } | null) => Promise<DeskDraft>;

export async function developDeskDraft(evidence: readonly DeskEvidence[], reserve: () => Promise<boolean>, author: DraftAuthor) {
  const checks: DeskReview[] = [];
  if (!evidence.length || !(await reserve())) return { state: "skipped", checks } as const;

  let draft: DeskDraft;
  try {
    draft = await author(null);
  } catch {
    return { state: "failed", checks } as const;
  }
  const issues = checkDeskDraft(draft, evidence);
  checks.push({ pass: "draft", issues });

  if (await reserve()) {
    try {
      const revision = await author({ draft, issues });
      const revisionIssues = checkDeskDraft(revision, evidence);
      checks.push({ pass: "revision", issues: revisionIssues });
      if (!revisionIssues.length) return { state: "written", draft: revision, checks } as const;
    } catch {
      // Keep a structurally valid first pass if the optional revision call fails.
    }
  }

  return issues.length ? { state: "held", checks } as const : { state: "written", draft, checks } as const;
}
