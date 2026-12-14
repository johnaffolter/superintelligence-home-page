import assert from "node:assert/strict";
import { test } from "node:test";
import { paperThumbnailUrl } from "../../lib/paper-thumbnail.ts";

test("matches supported source URLs to their paper-specific first-page crop", () => {
  const expected = "https://cdn-thumbnails.huggingface.co/social-thumbnails/papers/1706.02216.png";
  for (const url of ["https://arxiv.org/abs/1706.02216v2", "https://arxiv.org/pdf/1706.02216.pdf", "https://huggingface.co/papers/1706.02216", "https://tldr.takara.ai/p/1706.02216"]) {
    assert.equal(paperThumbnailUrl([url]), expected);
  }
  assert.equal(paperThumbnailUrl(["https://example.org/", "https://arxiv.org/abs/1706.02216"]), expected);
  assert.equal(paperThumbnailUrl(["https://arxiv.org/abs/2612.16837v1"]), "/paper-2612.16837.png");
  assert.equal(paperThumbnailUrl(["https://tldr.takara.ai/p/2612.16903"]), "/paper-2612.16903.png");
});

test("does not infer a paper ID from untrusted or non-paper URLs", () => {
  for (const url of ["not a URL", "https://arxiv.org.evil.test/abs/1706.02216", "https://arxiv.org/search?q=1706.02216", "http://arxiv.org/abs/1706.02216", "https://huggingface.co/papers/1706.02216/other"]) {
    assert.equal(paperThumbnailUrl([url]), null);
  }
});
