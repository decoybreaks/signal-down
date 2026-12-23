import type { Metadata } from 'next';
import { getEpisodes } from '@/lib/episodes';
import { absolute } from '@/lib/paths';
import { linkLabels, site } from '@/site.config';

export const metadata: Metadata = { title: 'Subscribe' };

const subscribeKeys = ['mixcloud', 'youtube', 'applePodcasts', 'spotify', 'newsletter'] as const;

export default async function SubscribePage() {
  const links = subscribeKeys.filter((k) => site.links[k]);
  // Only show the raw feed once at least one episode is in it.
  const feedHasEpisodes = (await getEpisodes()).some((e) => e.download && e.mp3);

  return (
    <>
      <p className="eyebrow">Never miss a month</p>
      <h1>Subscribe</h1>
      <p className="lede">A new Signal Down mix lands every month. Follow wherever you listen.</p>
      <ul className="link-list">
        {links.map((k) => (
          <li key={k}>
            <a href={site.links[k]} target="_blank" rel="noopener">
              {linkLabels[k]}
            </a>
          </li>
        ))}
        {feedHasEpisodes && (
          <li>
            <a href={absolute('/feed.xml')}>Podcast RSS feed</a>
          </li>
        )}
      </ul>
      {links.length === 0 && !feedHasEpisodes && <p className="muted">Subscribe links are on their way.</p>}
    </>
  );
}
