import { createHash } from "node:crypto";
import type { StoryDetailView } from "./stories";
import { readingTopics } from "./story-reading";
import { compileTermRegex } from "./ontology";
import { ONTOLOGY_ORGS, ONTOLOGY_PEOPLE } from "./ontology-data";
import { ScheduledRunIdSchema } from "./schemas";

const organizationAliases = new Map(ONTOLOGY_ORGS.map(({ id, terms }) => [id, terms.map(compileTermRegex)]));
const personAliases = new Map(ONTOLOGY_PEOPLE.map(({ id, terms }) => [id, terms.map(compileTermRegex)]));
import { cleanDisplaySummary } from "./text";

export type AssessmentIndexInput = { title: string; summary: string; url: string };

export function assessmentInputFingerprint({ title, summary, url }: AssessmentIndexInput) {
  return createHash("sha256").update(JSON.stringify([title, summary, url])).digest("hex");
}

export function scheduledRunHref(id: string) {
  return `/automation?run=${id}#run-${id}`;
}

function publicUrl(value: string) {
  const url = URL.parse(value);
  return url && ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url.href : null;
}

function locateMention(text: Pick<AssessmentIndexInput, "title" | "summary">, patterns: readonly RegExp[]) {
  for (const field of ["title", "summary"] as const) {
    for (const pattern of patterns) {
      const match = pattern.exec(text[field]);
      if (match) return { field, quote: match[0] };
    }
  }
  return null;
}

function locatePhrase(text: Pick<AssessmentIndexInput, "title" | "summary">, phrase: string) {
  return phrase.trim() ? locateMention(text, [compileTermRegex(phrase)]) : null;
}

type EvidenceStory = AssessmentIndexInput & Pick<StoryDetailView,
  "aiTrail" | "machineAssessedAt" | "aiScore" | "aiVerdict" | "topics" | "codeUrls" | "orgs" | "people" | "benchmarks"
> & { sources: Pick<StoryDetailView["sources"][number], "sourceId">[] };

export function buildAssessmentEvidence(story: EvidenceStory) {
  const baseline = story.aiTrail.find((step) => step.tier === 0);
  const recordedInput = !baseline?.inputFingerprint ? "not-recorded" as const
    : baseline.inputFingerprint === assessmentInputFingerprint(story) ? "matches-current" as const : "changed" as const;
  const jobId = ScheduledRunIdSchema.safeParse(baseline?.scheduledRunId);
  const job = jobId.success ? { id: jobId.data, href: scheduledRunHref(jobId.data) } : null;
  const text = { title: story.title, summary: cleanDisplaySummary(story.summary).text };
  const topics = readingTopics(story.topics).map(({ id, labels, phrases }) => ({
    id, labels, matches: phrases.map((phrase) => ({ phrase, location: locatePhrase(text, phrase) })),
  }));
  const code = [...new Set(story.codeUrls.flatMap((url) => publicUrl(url) ?? []))];
  return {
    machineRecordedAt: story.machineAssessedAt?.toISOString() ?? null,
    score: story.aiScore, verdict: story.aiVerdict, recordedInput, job,
    machineResult: baseline?.machineResult ?? null,
    sourceKind: baseline?.inputSourceKind ?? null,
    feedCount: baseline?.inputFeedCount ?? null,
    steps: story.aiTrail.map(({ inputFingerprint: _hash, scheduledRunId: _job, inputSourceKind: _kind, inputFeedCount: _count, evidenceSpan, ...step }) => {
      const sourceText = evidenceSpan ? story[evidenceSpan.field] : null;
      const quote = recordedInput === "matches-current" && evidenceSpan && sourceText && evidenceSpan.end <= sourceText.length
        ? { ...evidenceSpan, quote: sourceText.slice(evidenceSpan.start, evidenceSpan.end) } : null;
      return { ...step, quote };
    }),
    indexed: {
      sourceHref: publicUrl(story.url), feedIds: story.sources.map(({ sourceId }) => sourceId), topics,
      organizations: story.orgs.map((entity) => ({ ...entity, location: locateMention(text, organizationAliases.get(entity.id) ?? []) })),
      people: story.people.map((entity) => ({ ...entity, location: locateMention(text, personAliases.get(entity.id) ?? []) })),
      benchmarks: story.benchmarks.map((entity) => ({ ...entity, location: locatePhrase(text, entity.matched) })), code,
    },
  };
}

export type AssessmentEvidence = ReturnType<typeof buildAssessmentEvidence>;

export function firstLocatedTopicMatch(topics: AssessmentEvidence["indexed"]["topics"]) {
  for (const { labels, matches } of topics) {
    const located = matches.find(({ location }) => location !== null)?.location;
    if (located) return { labels, ...located };
  }
  return null;
}
