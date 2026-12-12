import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createCms } from "v0-cms";
import config, { ANALYSIS_PAPER_TOPICS } from "../../v0-cms.config";

const cms = createCms({ config, dir: fileURLToPath(new URL("../../.v0-cms/", import.meta.url)) });

test("published paper notes cover each topic and point to distinct original sources", async () => {
  const published = (await cms.getEntries("analysis-papers")).filter(({ data }) => data.status === "published");
  const required = ["alce", "factscore", "facts-grounding", "checklist", "mt-bench", "helm"];
  assert.ok(required.every((slug) => published.some((paper) => paper.slug === slug)));
  assert.deepEqual(new Set(published.map(({ data }) => data.topic)), new Set(Object.keys(ANALYSIS_PAPER_TOPICS)));
  assert.equal(new Set(published.map(({ data }) => data.url)).size, published.length);
  for (const { data } of published) {
    assert.ok(data.finding.trim());
    assert.ok(data.nextCheck.trim());
    assert.notEqual(data.finding, data.nextCheck);
  }
});
