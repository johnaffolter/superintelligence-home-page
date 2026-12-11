import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { FIRST_VISIT_GUIDES, getPageGuide, MORE_RESEARCH_GUIDES, PERSONA_GUIDES } from "../../lib/page-guides";
import { SCORE_GUIDE, SCORE_GUIDE_HREF, SCORE_LIMIT, STORY_SCORE_LABELS } from "../../lib/score-reading";
import { ROUTES } from "../../lib/route-experience";

test("first-visit paths prioritize reader, skeptic, coverage and account needs without losing specialist tools", () => {
  assert.deepEqual(FIRST_VISIT_GUIDES.map(({ id }) => id), ["brief", "evidence", "coverage", "reading-list"]);
  assert.deepEqual(new Set([...FIRST_VISIT_GUIDES, ...MORE_RESEARCH_GUIDES]), new Set(PERSONA_GUIDES));
});

const source = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

test("research cards link to evidence and distinguish unverified signals", () => {
  const card = source("components/story-card.tsx");
  assert.match(card, /<Link href=\{storyHref\} id=\{titleAnchor\}[^>]*>\{story.title\}<\/Link>/);
  assert.match(card, /No summary was recorded/);
  assert.match(card, /SCORE_LIMIT/);
  assert.match(card, /\$\{storyHref\}#assessment/);
  assert.match(card, /\$\{storyHref\}#decision-heading/);
  assert.match(card, /story\.formalRung !== "none"/);
});

test("a feed story return has one keyboard target on the exact title or the results heading", () => {
  const feed = source("app/page.tsx");
  assert.match(feed, /<StreamedAnchorFocus targets=\{\[FEED_RESUME_ANCHOR\]\}/);
  assert.match(feed, /<h2 id=\{resumeAtResults \? FEED_RESUME_ANCHOR : undefined\} tabIndex=\{resumeAtResults \? -1 : undefined\}/);
  assert.match(feed, /returnTo=\{feedCardReturn\(returnTo, story.id\)\} titleAnchor=\{resume\?\.storyId === story.id \? FEED_RESUME_ANCHOR : undefined\}/);
});

test("story details introduce scope and feed provenance before scoring", () => {
  const story = source("app/stories/[id]/page.tsx");
  const timeline = source("components/story-timeline.tsx");
  assert.ok(story.indexOf('id="assessment"') < story.indexOf('<StoryTimeline story={story} />'));
  assert.ok(story.indexOf('<StoryTimeline story={story} />') < story.indexOf('aria-labelledby="decision-heading"'));
  assert.match(story, /href="#evidence-heading"[\s\S]+href="#assessment"[\s\S]+href="#coverage-heading"[\s\S]+href="#related-research"/);
  assert.match(timeline, /id="coverage-heading" tabIndex=\{-1\}/);
  assert.match(timeline, /id="feed-receipts" tabIndex=\{-1\}/);
  const scores = source("components/story-score-facts.tsx");
  const verdicts = source("components/recorded-assessment.tsx");
  assert.match(story, /Why it matched[\s\S]+Why this category\?[\s\S]+What wasn&apos;t verified[\s\S]+<StoryScoreFacts story=\{story\} layout="grid"/);
  assert.match(story, /id="decision-heading" tabIndex=\{-1\}/);
  assert.match(scores, /formatRecordedAssessment\(story\.aiScore\)/);
  assert.match(scores, /STORY_SCORE_LABELS\.significance/);
  assert.match(timeline, /does not establish independent reporting/);
  assert.match(story, /No direct publisher URL is recorded/);
  assert.match(story, /<RecordedAssessment story=\{story\}/);
  assert.match(verdicts, /id="cascade-heading" tabIndex=\{-1\}/);
  assert.match(verdicts, /<details[^>]*>\s*<summary>Technical details/);
});

test("story timelines use only recorded times in order and do not fabricate review timestamps", async () => {
  const { storyTimeline } = await import("../../lib/story-reading");
  const publishedAt = new Date("2024-12-21T00:00:00Z");
  const firstSeenAt = new Date("2026-12-01T09:15:00Z");
  const machineAssessedAt = new Date("2026-12-01T10:00:00Z");
  const story = { publishedAt, firstSeenAt, machineAssessedAt: null, aiTrail: [] };
  assert.deepEqual(storyTimeline(story).map(({ kind, href }) => [kind, href]), [["publication", "#evidence-heading"], ["index", "#feed-receipts"]]);
  const dated = storyTimeline({ ...story, publishedAt: new Date("2026-12-02"), machineAssessedAt });
  assert.deepEqual(dated.map(({ kind }) => kind), ["index", "assessment", "publication"]);
  assert.equal(dated[1]?.at, machineAssessedAt);
  assert.equal(dated[1]?.href, "#decision-heading");
});

test("the supplied survey links to a dated primary paper without treating the survey as replication", async () => {
  const { pulseIssue } = await import("../../lib/pulse-editorial");
  const { getSourceReadingNote } = await import("../../lib/story-reading");
  const { survey, primary } = pulseIssue.oversight;
  assert.equal(survey.kind, "Survey");
  assert.equal(primary.kind, "Empirical study");
  assert.ok(primary.source.firstPosted < survey.source.firstPosted);
  assert.match(survey.confidence, /not .* replication/);
  assert.match(primary.source.locator, /Figure 3/);
  assert.equal(getSourceReadingNote("https://arxiv.org/abs/2412.16468")?.anchor, survey.anchor);
  assert.equal(getSourceReadingNote("https://arxiv.org/abs/2312.09390")?.anchor, primary.anchor);
  const pulse = source("app/pulse/page.tsx");
  assert.match(pulse, /href="#weak-to-strong"/);
  assert.match(pulse, /id="weak-to-strong" tabIndex=\{-1\}/);
  assert.ok(ROUTES.pulse.related.some(({ href }) => href === "/pulse#desk-run-log"));
});

test("related reading distinguishes directed citations and compares index dates by UTC day", async () => {
  const { getPulseCitation, publicationRelation } = await import("../../lib/story-reading");
  const forward = getPulseCitation("https://arxiv.org/abs/2412.16468");
  const reverse = getPulseCitation("https://arxiv.org/abs/2312.09390");
  assert.equal(forward?.relationship, "Cites");
  assert.equal(forward?.finding.anchor, "weak-to-strong");
  assert.equal(reverse?.relationship, "Cited by");
  assert.equal(reverse?.finding.anchor, "superalignment-survey");
  assert.equal(getPulseCitation("https://example.com/unrelated"), null);
  const origin = new Date("2026-12-08T12:30:00Z");
  assert.equal(publicationRelation(origin, new Date("2026-12-07T23:59:59Z")), "Earlier");
  assert.equal(publicationRelation(origin, new Date("2026-12-08T00:01:00Z")), "Same day");
  assert.equal(publicationRelation(origin, new Date("2026-12-08T23:59:59-03:00")), "Later");
});

test("the shared guide separates story scores from capabilities and links to a focusable heading", () => {
  assert.deepEqual(SCORE_GUIDE.map(({ label, scale }) => [label, scale]), [
    [STORY_SCORE_LABELS.significance, 100], [STORY_SCORE_LABELS.rigor, 100],
    [STORY_SCORE_LABELS.composite, 100], [STORY_SCORE_LABELS.assessment, 10],
  ]);
  assert.match(SCORE_LIMIT, /do not verify claims or measure AI capabilities/);
  const anchor = SCORE_GUIDE_HREF.split("#")[1];
  assert.match(source("app/analysis/page.tsx"), /<ResearchReadingGuide\b/);
  assert.match(source("components/research-reading-guide.tsx"), new RegExp(`id="${anchor}" tabIndex=\\{\\-1\\}`));
  assert.match(source("app/pulse/page.tsx"), /href=\{SCORE_GUIDE_HREF\}/);
});

test("the public ranking example and automation gates use the same policy as the evaluator", async () => {
  const { deterministicScoreFromSignals, getBestStoryScoreBreakdown } = await import("../../lib/analysis");
  const { ASSESSMENT_GATES, evaluateAssessmentRules, JUDGE_MIN_SCORE } = await import("../../lib/assessment-rubric");
  const input = { aiScore: 8, significanceScore: 50, rigorScore: 50, hypeScore: 0 };
  assert.equal(getBestStoryScoreBreakdown(input).score, 58);
  assert.equal(getBestStoryScoreBreakdown({ ...input, aiScore: null }).score, 26);
  assert.equal(deterministicScoreFromSignals({ ...input, inScope: true }), 8.4);
  assert.equal(deterministicScoreFromSignals({ ...input, inScope: true, hypeScore: 100 }), 7.5);
  const gates = ASSESSMENT_GATES.rulesOnly;
  const atBoundary = {
    title: "An alignment research result", url: "https://example.com/research", inScope: true, scopeReason: "Topic match",
    topicIds: ["alignment", "interpretability"], significanceScore: gates.minimumSignificance,
    rigorScore: gates.minimumRigor, hypeScore: gates.hypeExclusiveMaximum - 1, promptInjection: false,
  };
  assert.equal(evaluateAssessmentRules(atBoundary).cascade.route, "rules");
  const escalation = evaluateAssessmentRules({ ...atBoundary, hypeScore: gates.hypeExclusiveMaximum });
  assert.equal(escalation.cascade.route, "model-review");
  assert.ok(escalation.cascade.unresolvedScoreCeiling < JUDGE_MIN_SCORE);
  assert.equal(escalation.modelPolicy.minimumReportedConfidence, ASSESSMENT_GATES.minimumReportedConfidence);
  assert.match(source("components/research-reading-guide.tsx"), /<CompositeRubric\s*\/>/);
  assert.match(source("app/automation/page.tsx"), /ASSESSMENT_GATES\.unresolvedScoreCeiling/);
});

test("Pulse, the brief and story scoring use stable targets and local return paths", async () => {
  const { briefStoryPath, DAILY_INTAKE_HREF, WEEKLY_DIGEST_HREF, ALIGNMENT_FEED_HREF } = await import("../../lib/editorial");
  const { safeFeedReturn } = await import("../../lib/feed-return");
  for (const destination of [DAILY_INTAKE_HREF, WEEKLY_DIGEST_HREF] as const) {
    const url = new URL(briefStoryPath("a/b", destination), "https://index.example");
    assert.equal(url.pathname, "/stories/a%2Fb");
    assert.equal(safeFeedReturn(url.searchParams.get("returnTo")), destination);
  }
  for (const destination of ["/pulse#alignment", "/pulse#weak-to-strong", "/pulse#superalignment-survey"]) {
    assert.equal(safeFeedReturn(destination), destination);
  }
  for (const destination of ["//outside.example/brief#daily-heading", "/brief?next=//outside.example", "/pulse#unknown", "/pulse?next=//outside.example#alignment"]) {
    assert.equal(safeFeedReturn(destination), "/");
  }
  assert.equal(ALIGNMENT_FEED_HREF, "/?topic=alignment#results");
  assert.match(source("app/pulse/page.tsx"), /id="alignment" tabIndex=\{-1\}/);
  assert.match(source("components/daily-edition.tsx"), /dateTime=\{edition.dateKey\}/);
  assert.match(source("components/weekly-digest.tsx"), /#decision-heading/);
});

test("featured and guest account links preserve the story entry point", () => {
  const frontDoor = source("components/research-front-door.tsx");
  const bar = source("components/story-actions-bar.tsx");
  assert.ok(frontDoor.indexOf("#assessment") < frontDoor.indexOf('className="research-dispatch-note"'));
  const guestStart = bar.indexOf("if (!signedIn)");
  const guestControls = bar.slice(guestStart, bar.indexOf('<form method="post"', guestStart));
  assert.match(guestControls, /signin\?returnTo=\$\{accountReturn\}[^>]*>Sign in to vote or save/);
  assert.doesNotMatch(guestControls, /<form/);
  assert.match(source("components/auth-form.tsx"), /href=\{returnTo\}>Return to the story without an account/);
});

test("filtered empty pages offer recovery and audit controls expose pressed state", () => {
  const page = source("app/page.tsx");
  const drawer = source("components/story-audit-drawer.tsx");
  assert.match(page, /query\.page > 1/);
  assert.match(page, /query\.evidence !== "all"/);
  assert.match(page, /Reset to full research corpus/);
  assert.match(drawer, /role="group" aria-label="Explanation reading level"/);
  assert.match(drawer, /aria-pressed=\{level === "intuitive"\}/);
  assert.doesNotMatch(drawer, /role="tablist"/);
  assert.match(source("components/feed-toolbar.tsx"), /<form key=\{currentHref\}/);
});

test("the Saved list refreshes only after a confirmed change and offers a focus target", () => {
  const bar = source("components/story-actions-bar.tsx");
  const savedPage = source("app/saved/page.tsx");
  assert.match(bar, /name="intent" value=\{saveIntent\}/);
  assert.match(bar, /typeof data\?\.saved !== "boolean"[\s\S]+setSaved\(data.saved\)[\s\S]+router\.refresh\(\)/);
  assert.match(bar, /getElementById\("saved-heading"\)\?\.focus\(\)/);
  assert.match(savedPage, /headingId="saved-heading"/);
  assert.match(source("components/route-hero.tsx"), /id=\{headingId\} tabIndex=\{headingId \? -1/);
});

test("each public page has contextual help and persona routes stay distinct", () => {
  for (const route of ["/", "/stories/123", "/brief", "/pulse", "/publish", "/sources", "/review", "/analysis", "/compare", "/limits", "/queue", "/reviewers", "/saved", "/signin", "/signup"]) {
    assert.ok(getPageGuide(route), route);
  }
  assert.notEqual(getPageGuide("/review")?.title, getPageGuide("/reviewers")?.title);
  assert.equal(getPageGuide("/not-a-page"), undefined);
  assert.equal(new Set(PERSONA_GUIDES.map(({ href }) => href)).size, PERSONA_GUIDES.length);
  assert.match(source("app/publish/page.tsx"), new RegExp(`id="${getPageGuide("/publish")?.href.split("#")[1]}"`));
  for (const id of ["publishing", "reviewing"]) {
    assert.equal(readFileSync(join(process.cwd(), `public/demos/${id}.mp4`)).subarray(4, 8).toString(), "ftyp");
  }
});
