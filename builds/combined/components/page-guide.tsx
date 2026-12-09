"use client";

import { usePathname } from "next/navigation";
import { useRef } from "react";
import { getPageGuide } from "@/lib/page-guides";
import { DIRECTORY_GROUPS, DIRECTORY_ROUTES, ROUTE_GROUPS } from "@/lib/route-experience";

export function PageGuide() {
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const guide = getPageGuide(pathname);

  function closeForNavigation() {
    dialog.current?.close("navigate");
  }

  return (
    <>
      <button ref={trigger} type="button" className="nav-link nav-explore" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        Explore <span aria-hidden="true">⌄</span>
      </button>
      <dialog ref={dialog} className="page-guide-dialog" aria-labelledby="page-guide-title" onClose={() => {
        if (dialog.current?.returnValue !== "navigate") trigger.current?.focus();
        if (dialog.current) dialog.current.returnValue = "";
      }}>
        <div className="page-guide-heading">
          <h2 id="page-guide-title">Explore the index</h2>
          <button type="button" className="btn-secondary btn-small" onClick={() => dialog.current?.close()}>Close</button>
        </div>
        <div className="page-guide-content">
          {guide ? (
            <section className="page-guide-current" aria-label="Help for this page">
              <h3>From this page</h3>
              <div className="page-guide-actions">
                <a href={guide.href} onClick={closeForNavigation}>{guide.action}</a>
                {guide.related.map(({ href, label }) => <a key={href} href={href} onClick={closeForNavigation}>{label}</a>)}
                {guide.demo ? <a href={`/reviewers#demo-${guide.demo}`} onClick={closeForNavigation}>Watch the demo</a> : null}
              </div>
            </section>
          ) : null}
          <div className="explore-groups">
            {DIRECTORY_GROUPS.map((group) => (
              <section key={group} aria-labelledby={`explore-${group}`}>
                <h3 id={`explore-${group}`}>{ROUTE_GROUPS[group]}</h3>
                <ul>
                  {DIRECTORY_ROUTES.filter(([, route]) => route.group === group).map(([id, route]) => (
                    <li key={id}><a href={route.path} aria-current={pathname === route.path ? "page" : undefined} onClick={closeForNavigation}>{route.label}</a></li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <a href="/reviewers#demos" onClick={closeForNavigation}>Demo videos and text walkthroughs</a>
        </div>
      </dialog>
    </>
  );
}
