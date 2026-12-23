import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Archivo_Black, Inter, JetBrains_Mono } from 'next/font/google';
import { absolute } from '@/lib/paths';
import { site } from '@/site.config';
import './globals.css';

const display = Archivo_Black({ weight: '400', subsets: ['latin'], variable: '--font-display' });
const body = Inter({ subsets: ['latin'], variable: '--font-body' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: ${site.tagline}`, template: `%s · ${site.name}` },
  description: site.description,
  alternates: {
    types: { 'application/rss+xml': [{ url: absolute('/feed.xml'), title: `${site.name} podcast` }] },
  },
  openGraph: { siteName: site.name, type: 'website' },
};

export const viewport: Viewport = { themeColor: '#0b0b0a' };

const nav = [
  { href: '/episodes/', label: 'Episodes' },
  { href: '/about/', label: 'About' },
  { href: '/subscribe/', label: 'Subscribe' },
  { href: '/links/', label: 'Links' },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={site.language} className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <header className="site-header">
          <Link href="/" className="wordmark" aria-label={`${site.name} home`}>
            <span className="wordmark-signal">Signal</span>
            <span className="wordmark-down">Down</span>
          </Link>
          <nav aria-label="Main">
            {nav.map((n) => (
              <Link key={n.href} href={n.href}>
                {n.label}
              </Link>
            ))}
          </nav>
        </header>

        <main id="main">{children}</main>

        <footer className="site-footer">
          <span>
            {site.name} – selected and mixed by {site.artist}
          </span>
          <span className="mono muted">170+ BPM and holding</span>
        </footer>
      </body>
    </html>
  );
}
