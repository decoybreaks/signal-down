import { episodeCode, getEpisodes } from '@/lib/episodes';
import { absolute } from '@/lib/paths';
import { site } from '@/site.config';

// Built once into out/feed.xml by the static export.
export const dynamic = 'force-static';

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Podcast RSS feed. Only episodes with `download: true` and an mp3 are listed,
 * because a feed hands the MP3 out just like the download button does.
 * Keep every episode at `download: false` until licensing is settled, and the
 * feed stays empty.
 */
export async function GET() {
  const episodes = (await getEpisodes()).filter((e) => e.download && e.mp3);
  const feedUrl = absolute('/feed.xml');

  const items = episodes
    .map((e) => {
      const link = absolute(`/episodes/${e.slug}/`);
      const title = `${episodeCode(e.number)}: ${e.title}`;
      const tracks = e.tracklist
        .map((t) => `${t.time} ${t.artist} – ${t.title}${t.label ? ` [${t.label}]` : ''}`)
        .join('\n');
      const description = [e.summary, tracks].filter(Boolean).join('\n\n');

      return `    <item>
      <title>${esc(title)}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="false">signal-down-${esc(e.slug)}</guid>
      <pubDate>${new Date(`${e.date}T00:00:00Z`).toUTCString()}</pubDate>
      <description>${esc(description)}</description>
      <enclosure url="${esc(absolute(e.mp3!))}" length="${e.mp3Bytes ?? 0}" type="audio/mpeg" />
      <itunes:episode>${e.number}</itunes:episode>
      <itunes:episodeType>full</itunes:episodeType>${e.duration ? `\n      <itunes:duration>${esc(e.duration)}</itunes:duration>` : ''}${e.cover ? `\n      <itunes:image href="${esc(absolute(e.cover))}" />` : ''}
      <itunes:explicit>false</itunes:explicit>
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(site.name)}</title>
    <link>${esc(absolute('/'))}</link>
    <atom:link href="${esc(feedUrl)}" rel="self" type="application/rss+xml" />
    <description>${esc(site.description)}</description>
    <language>${site.language}</language>
    <itunes:author>${esc(site.artist)}</itunes:author>
    <itunes:image href="${esc(absolute(site.podcastCover))}" />
    <itunes:category text="Music" />
    <itunes:explicit>false</itunes:explicit>
    <itunes:type>episodic</itunes:type>${site.email ? `\n    <itunes:owner><itunes:name>${esc(site.artist)}</itunes:name><itunes:email>${esc(site.email)}</itunes:email></itunes:owner>` : ''}
${items}
  </channel>
</rss>
`;

  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
