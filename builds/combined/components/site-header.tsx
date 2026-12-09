import Link from "next/link";
import { BrandEmblem } from "@/components/brand-emblem";
import { CommandTriggerButton, CommandWayfinding } from "@/components/command-wayfinding";
import { NavLinks } from "@/components/nav-links";
import { PageGuide } from "@/components/page-guide";
import { ThemeToggle } from "@/components/theme-toggle";
import type { SessionUser } from "@/lib/auth";
import { PRIMARY_ROUTES, ROUTES, type RouteId } from "@/lib/route-experience";
import type { ThemeMode } from "@/lib/theme";

export function SiteHeader({
  user,
  initialTheme,
}: {
  user: SessionUser | null;
  initialTheme: ThemeMode;
}) {
  const items: readonly RouteId[] = user ? [...PRIMARY_ROUTES, "saved"] : PRIMARY_ROUTES;

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="brand-group" aria-label="Superintelligence Index — Home">
          <BrandEmblem size={24} />
          <span className="brand-lockup-text">
            <span className="site-title">Superintelligence</span>
            <span className="site-submark">Research Index</span>
          </span>
        </Link>

        <nav className="nav-primary" aria-label="Primary sections">
          <NavLinks items={items} />
          <PageGuide />
        </nav>

        <div className="nav-actions">
          <CommandTriggerButton />
          <ThemeToggle initialTheme={initialTheme} />

          {user ? (
            <>
              <span className="user-pill" title={`Signed in as ${user.username}`}>
                {user.username}
              </span>
              <form method="post" action="/api/auth/signout">
                <button type="submit" className="btn-ghost btn-small">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href={ROUTES.signin.path} className="btn-ghost btn-small">
                {ROUTES.signin.label}
              </Link>
              <Link href={ROUTES.signup.path} className="btn-primary btn-small">
                {ROUTES.signup.label}
              </Link>
            </>
          )}
        </div>
      </div>

      <CommandWayfinding isSignedIn={Boolean(user)} />
    </header>
  );
}
