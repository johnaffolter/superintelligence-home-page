import { ROUTES, ROUTE_GROUPS, localizeRouteHref, type RouteAction, type RouteId } from "@/lib/route-experience";

type RouteHeroProps = {
  route: RouteId;
  title?: string;
  description?: string;
  status?: string;
  headingId?: string;
  primary?: RouteAction | false;
  related?: readonly RouteAction[];
};

export function RouteHero({ route, title, description, status, headingId, primary, related }: RouteHeroProps) {
  const spec = ROUTES[route];
  const lead = primary === undefined ? spec.primary : primary;
  const links = related ?? ("related" in spec ? spec.related : []);

  return (
    <header className="route-hero" data-variant={spec.variant}>
      <div className="route-hero-copy">
        <p className="eyebrow-label">{ROUTE_GROUPS[spec.group]}</p>
        <h1 className="feed-heading" id={headingId} tabIndex={headingId ? -1 : undefined}>{title ?? spec.title}</h1>
        <p className="feed-subtitle">{description ?? spec.description}</p>
        {status ? <p className="route-hero-status" role="status">{status}</p> : null}
      </div>
      {lead || links.length ? (
        <nav className="route-hero-actions" aria-label={`${spec.label} quick actions`}>
          {lead ? <a className="btn-primary" href={localizeRouteHref(route, lead.href)}>{lead.label}</a> : null}
          {links.map(({ href, label }) => <a key={href} className="research-text-link" href={localizeRouteHref(route, href)}>{label}</a>)}
        </nav>
      ) : null}
    </header>
  );
}
