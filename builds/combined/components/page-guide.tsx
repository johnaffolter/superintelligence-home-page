"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { getPageGuide, PERSONA_GUIDES } from "@/lib/page-guides";

export function PageGuide() {
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const guide = getPageGuide(pathname);

  function closeForNavigation() {
    dialog.current?.close("navigate");
  }

  return (
    <div className="page-guide-bar">
      <button ref={trigger} type="button" className="btn-secondary btn-small" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        Guide &amp; demos
      </button>
      <dialog ref={dialog} className="page-guide-dialog" aria-labelledby="page-guide-title" onClose={() => {
        if (dialog.current?.returnValue !== "navigate") trigger.current?.focus();
        if (dialog.current) dialog.current.returnValue = "";
      }}>
        <div className="page-guide-heading">
          <h2 id="page-guide-title">Find your next step</h2>
          <button type="button" className="btn-secondary btn-small" onClick={() => dialog.current?.close()}>Close guide</button>
        </div>
        <div className="page-guide-content">
        {guide ? (
          <section className="page-guide-current" aria-label="Help for this page">
            <p className="eyebrow-label">On this page</p>
            <h3>{guide.title}</h3>
            <p>{guide.description}</p>
            <div className="page-guide-actions">
              {guide.href.startsWith("/api/")
                ? <a href={guide.href} onClick={closeForNavigation}>{guide.action}</a>
                : <Link href={guide.href} onClick={closeForNavigation}>{guide.action}</Link>}
              {guide.demo && <Link href={`/reviewers#demo-${guide.demo}`} onClick={closeForNavigation}>Watch the demo</Link>}
            </div>
          </section>
        ) : null}
        <p><Link href="/presentation" onClick={closeForNavigation}>View the eight-slide project presentation →</Link></p>
        <h3 className="page-guide-path-heading">What brought you here?</h3>
        <ul className="page-guide-paths">
          {PERSONA_GUIDES.map((path) => (
            <li key={path.href}>
              <h4>{path.title}</h4>
              <p>{path.description}</p>
              <div className="page-guide-actions">
                <a href={path.href} onClick={closeForNavigation}>{path.action}</a>
                {"demo" in path && <Link href={`/reviewers#demo-${path.demo}`} onClick={closeForNavigation}>{path.demo === "publishing" ? "Publishing demo" : "Review practice demo"}</Link>}
              </div>
            </li>
          ))}
        </ul>
        <Link href="/reviewers#demos" onClick={closeForNavigation}>See all demo videos and text walkthroughs</Link>
        </div>
      </dialog>
    </div>
  );
}
