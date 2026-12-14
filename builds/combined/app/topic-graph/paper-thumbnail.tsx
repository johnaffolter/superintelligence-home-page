"use client";

import { useState } from "react";
import styles from "./topic-graph.module.css";

export function PaperThumbnail({ src }: { src: string | null }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = src !== null && failedSrc !== src;

  return <div className={`${styles.storyImage} ${showImage ? "" : styles.noPreview}`}>
    {showImage ? <>
      {/* The provider returns a first-page crop, not an optimized local asset. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" loading="lazy" onError={() => setFailedSrc(src)} />
      <span className={styles.storyImageLabel}>{src.startsWith("/") ? "First page · arXiv" : "Paper preview · Hugging Face"}</span>
    </> : <span className={styles.previewUnavailable}>Publication preview unavailable</span>}
  </div>;
}
