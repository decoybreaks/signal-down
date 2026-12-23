import type { Metadata } from 'next';
import EpisodeCard from '@/components/EpisodeCard';
import { getEpisodes } from '@/lib/episodes';

export const metadata: Metadata = { title: 'Episodes' };

export default async function EpisodesPage() {
  const episodes = await getEpisodes();

  return (
    <>
      <p className="eyebrow">Archive</p>
      <h1>Episodes</h1>
      {episodes.length ? (
        <div className="grid">
          {episodes.map((e) => (
            <EpisodeCard key={e.slug} episode={e} />
          ))}
        </div>
      ) : (
        <p className="muted">No episodes yet.</p>
      )}
    </>
  );
}
