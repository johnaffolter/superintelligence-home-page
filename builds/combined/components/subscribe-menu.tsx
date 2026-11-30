import { CopyLinkButton } from "./copy-link-button";

export function SubscribeMenu({ atomHref }: { atomHref: string }) {
  return (
    <details className="share-menu subscribe-menu">
      <summary className="btn-secondary btn-small share-menu-trigger">
        <span>Subscribe</span>
        <span aria-hidden="true" className="disclosure-chevron" />
      </summary>
      <div className="share-menu-panel subscribe-menu-panel" role="group" aria-label="Subscription options">
        <p className="share-menu-caption">Follow the research</p>
        <p className="subscribe-description">Choose a topic or filters, then add the feed link to your RSS or Atom reader.</p>
        <a href={atomHref} className="share-menu-item">
          <span>Current view · Atom</span>
          <span className="share-menu-hint">Follows your selected filters</span>
        </a>
        <CopyLinkButton relativeHref={atomHref} label="Copy current feed link" />
        <a href="/api/feed.atom" className="share-menu-item">
          <span>All research · Atom</span>
          <span className="share-menu-hint">Follow the complete research feed</span>
        </a>
        <a href="/api/sources.opml" className="share-menu-item">
          <span>Original sources · OPML</span>
          <span className="share-menu-hint">Import source feeds into a reader</span>
        </a>
      </div>
    </details>
  );
}
