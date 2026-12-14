const PAPER_ID = "(\\d{4}\\.\\d{4,5})(?:v\\d+)?";
const localPaperPreviews = new Set(["2612.16903", "2612.16837", "2612.16679"]);

export function paperThumbnailUrl(urls: readonly string[]): string | null {
  for (const value of urls) {
    try {
      const url = new URL(value);
      if (url.protocol !== "https:") continue;
      const prefix = url.hostname === "arxiv.org" || url.hostname === "www.arxiv.org"
        ? "(?:abs|pdf|html)"
        : url.hostname === "huggingface.co" ? "papers"
        : url.hostname === "tldr.takara.ai" ? "p" : null;
      if (!prefix) continue;
      const match = url.pathname.match(new RegExp(`^/${prefix}/${PAPER_ID}(?:\\.pdf)?/?$`, "i"));
      if (match) return localPaperPreviews.has(match[1])
        ? `/paper-${match[1]}.png`
        : `https://cdn-thumbnails.huggingface.co/social-thumbnails/papers/${match[1]}.png`;
    } catch {
      continue;
    }
  }
  return null;
}
