import Link from "next/link";
import type { ReactNode } from "react";
import { describeLabel } from "@/lib/label-glossary";
import { domainOf, headlineContext } from "@/lib/text";

export interface ReadingListItem {
  id: string;
  href: string;
  title: string;
  kicker: ReadonlyArray<ReactNode>;
  excerpt: string | null | undefined;
  evidence: string;
  sourceUrl: string;
  scoreHref?: string;
}

export interface ReadingListAction {
  href: string;
  label: string;
  kind: "button" | "link";
  id?: string;
  external?: boolean;
}

interface ReadingListCardProps {
  id?: string;
  headingId: string;
  eyebrow: ReactNode;
  title: string;
  lede?: string;
  items: ReadonlyArray<ReadingListItem>;
  empty: ReactNode;
  note?: string;
  actions?: ReadonlyArray<ReadingListAction>;
  className?: string;
  children?: ReactNode;
}



function MetaLine({ parts, className }: { parts: ReadonlyArray<ReactNode>; className: string }) {
  return (
    <p className={className}>
      {parts.map((part, index) => (
        <span key={index} className="reading-list-meta-part">{part}</span>
      ))}
    </p>
  );
}

function ActionLink({ action }: { action: ReadingListAction }) {
  const className = action.kind === "button" ? "btn-secondary" : "reading-list-link";
  const label = `${action.label} ${action.external ? "↗" : "→"}`;
  if (action.external) {
    return <a id={action.id} href={action.href} className={className}>{label}</a>;
  }
  return <Link id={action.id} href={action.href} className={className}>{label}</Link>;
}

export function ReadingListCard({
  id, headingId, eyebrow, title, lede, items, empty, note, actions = [], className, children,
}: ReadingListCardProps) {
  return (
    <section id={id} tabIndex={id ? -1 : undefined} className={["panel-card daily-edition reading-list", id && "research-anchor", className].filter(Boolean).join(" ")} aria-labelledby={headingId}>
      <div className="reading-list-header">
        <p className="reading-list-eyebrow">{eyebrow}</p>
        <h2 id={headingId} tabIndex={-1} className="reading-list-title research-anchor">{title}</h2>
        {lede ? <p className="reading-list-lede">{lede}</p> : null}
      </div>

      {items.length ? (
        <ol className="reading-list-list">
          {items.map((item) => {
            const evidenceNote = describeLabel(item.evidence);
            return (
            <li className="reading-list-item" key={item.id}>
              <MetaLine parts={item.kicker} className="reading-list-meta" />
              <h3 className="reading-list-item-title"><Link href={item.href}>{item.title}</Link></h3>
              <p className="reading-list-excerpt">{item.excerpt || headlineContext(item.sourceUrl)}</p>
              <div className="reading-list-item-foot">
                <span className="reading-list-evidence">
                  Evidence type: {item.evidence}
                  {evidenceNote ? <span className="reading-list-evidence-note">{evidenceNote}</span> : null}
                </span>
                <span className="reading-list-links">
                  {item.scoreHref && <Link href={item.scoreHref}>Why it ranks<span className="sr-only"> for {item.title}</span> <span aria-hidden="true">→</span></Link>}
                  <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">{domainOf(item.sourceUrl) === "news.google.com" ? "Read via Google News" : "Original source"} <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></a>
                </span>
              </div>
            </li>
            );
          })}
        </ol>
      ) : (
        <div className="reading-list-empty">{empty}</div>
      )}

      {note || actions.length ? (
        <div className="reading-list-footer">
          {note ? <p className="reading-list-note">{note}</p> : null}
          {actions.length ? (
            <div className="reading-list-actions">
              {actions.map((action) => <ActionLink key={action.href} action={action} />)}
            </div>
          ) : null}
        </div>
      ) : null}

      {children}
    </section>
  );
}
