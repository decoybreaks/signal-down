import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import { marked } from 'marked';
import { site } from '@/site.config';

export const metadata: Metadata = { title: 'About' };

export default function AboutPage() {
  const md = fs.readFileSync(path.join(process.cwd(), 'content', 'about.md'), 'utf8');
  const html = marked.parse(md, { async: false });

  return (
    <>
      <p className="eyebrow">About</p>
      <h1>{site.artist}</h1>
      <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
      {site.bookingEmail && (
        <p>
          <a className="btn btn-primary" href={`mailto:${site.bookingEmail}`}>
            Bookings: {site.bookingEmail}
          </a>
        </p>
      )}
    </>
  );
}
