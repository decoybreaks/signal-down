import type { Metadata } from 'next';
import Link from 'next/link';
import { getEpisodes, episodeCode } from '@/lib/episodes';
import { linkLabels, site } from '@/site.config';

export const metadata: Metadata = { title: 'Links' };

// The page to put in your Instagram bio, instead of Linktree.
export default async function LinksPage() {
  const latest = (await getEpisodes())[0];
  const links = (Object.keys(site.links) as (keyof typeof site.links)[]).filter((k) => site.links[k]);

  return (
    <>
      <p className="eyebrow">{site.artist}</p>
      <h1>Links</h1>
      <ul className="link-list">
        {latest && (
          <li>
            <Link href={`/episodes/${latest.slug}/`}>
              Latest mix: {episodeCode(latest.number)} {latest.title}
            </Link>
          </li>
        )}
        <li>
          <Link href="/episodes/">All episodes</Link>
        </li>
        {links.map((k) => (
          <li key={k}>
            <a href={site.links[k]} target="_blank" rel="noopener">
              {linkLabels[k]}
            </a>
          </li>
        ))}
        {site.bookingEmail && (
          <li>
            <a href={`mailto:${site.bookingEmail}`}>Bookings</a>
          </li>
        )}
      </ul>
    </>
  );
}
