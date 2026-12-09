import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import { cookies } from "next/headers";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { PageGuide } from "@/components/page-guide";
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
    { media: "(prefers-color-scheme: light)", color: "#f6f5f1" },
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
      className={`${darkClass}${display.variable} ${sans.variable} ${mono.variable}`}
    >
      <body>
        <a href="#main-content" className="skip-to-content">
          Skip to main content
        </a>
        <SiteHeader user={user} initialTheme={theme} />
        <main id="main-content" className="page-main" tabIndex={-1}>
          <PageGuide />
          {children}
        </main>
        <footer className="site-footer">
          <div className="site-footer-inner">
            <div className="site-footer-note">
              <Link href="/" className="site-footer-title">Superintelligence Research Index</Link>
              <p>For research and education only. Nothing on this site is legal, medical, health, or investment advice.</p>
            </div>
            <nav className="footer-links" aria-label="Explore the Research Index">
              <section aria-labelledby="footer-read">
                <h2 id="footer-read">Read</h2>
                <ul>
                  <li><Link href="/brief">Daily brief</Link></li>
                  <li><Link href="/pulse">Pulse deep dive</Link></li>
                  <li><Link href="/sources">Source directory</Link></li>
                </ul>
              </section>
              <section aria-labelledby="footer-inspect">
                <h2 id="footer-inspect">Inspect</h2>
                <ul>
                  <li><Link href="/review">Indexing method</Link></li>
                  <li><Link href="/analysis">Research reading guide</Link></li>
                  <li><Link href="/reviewers">Reviewer guide</Link></li>
                  <li><Link href="/queue">Review queue</Link></li>
                </ul>
              </section>
              <section aria-labelledby="footer-tools">
                <h2 id="footer-tools">Tools</h2>
                <ul>
                  <li><Link href="/publish">Publish &amp; share</Link></li>
                  <li><Link href="/compare">Build comparison</Link></li>
                  <li><Link href="/limits">Usage limits</Link></li>
                  <li><a href="/api/feed.atom">Atom feed</a> <span aria-hidden="true">·</span> <a href="/api/sources.opml">OPML</a></li>
                </ul>
              </section>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
