import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import { cookies } from "next/headers";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { DIRECTORY_GROUPS, DIRECTORY_ROUTES, ROUTE_GROUPS } from "@/lib/route-experience";
import { normalizeTheme, THEME_SPECS } from "@/lib/theme";
import { getCurrentUser } from "@/lib/auth";
import "./globals.css";

const display = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-display",
});
const sans = Geist({ subsets: ["latin"], variable: "--font-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: {
    default: "Superintelligence Homepage",
    template: "%s · Superintelligence Homepage",
  },
  description:
    "Explore advanced AI research and reporting, trace original publications, and inspect the Research Index’s recorded assessments, methods, and coverage.",
  alternates: { types: { "application/atom+xml": "/api/feed.atom" } },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_SPECS.light.swatchHex },
    { media: "(prefers-color-scheme: dark)", color: "#121211" },
  ],
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, cookieStore] = await Promise.all([getCurrentUser().catch(() => null), cookies()]);
  const theme = normalizeTheme(cookieStore.get("si_theme")?.value);
  const darkClass = THEME_SPECS[theme].isDarkScheme ? "dark " : "";

  return (
    <html
      lang="en"
      data-theme={theme}
      className={`bg-background font-sans ${darkClass}${display.variable} ${sans.variable} ${mono.variable}`}
    >
      <body>
        <a href="#main-content" className="skip-to-content">
          Skip to main content
        </a>
        <SiteHeader user={user} initialTheme={theme} />
        <main id="main-content" className="page-main" tabIndex={-1}>
          {children}
        </main>
        <footer className="site-footer">
          <div className="site-footer-inner">
            <div className="site-footer-note">
              <Link href="/" className="site-footer-title">Superintelligence Research Index</Link>
              <p>For research and education only. Nothing on this site is legal, medical, health, or investment advice.</p>
            </div>
            <nav className="footer-links" aria-label="Explore the Research Index">
              {DIRECTORY_GROUPS.map((group) => (
                <section key={group} aria-labelledby={`footer-${group}`}>
                  <h2 id={`footer-${group}`}>{ROUTE_GROUPS[group]}</h2>
                  <ul>
                    {DIRECTORY_ROUTES.filter(([, route]) => route.group === group).map(([id, route]) => (
                      <li key={id}><Link href={route.path} prefetch={false}>{route.label}</Link></li>
                    ))}
                    {group === "tools" ? <li><a href="/api/feed.atom">Atom feed</a> <span aria-hidden="true">·</span> <a href="/api/sources.opml">OPML</a></li> : null}
                  </ul>
                </section>
              ))}
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
