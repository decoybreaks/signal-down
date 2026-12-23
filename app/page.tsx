import Link from 'next/link';
import EpisodeCard from '@/components/EpisodeCard';
import LatestEpisode from '@/components/LatestEpisode';
import { getEpisodes } from '@/lib/episodes';
import { site } from '@/site.config';

export default async function Home() {
  const episodes = await getEpisodes();
  const [latest, ...rest] = episodes;

  return (
    <>
      <section className="hero">
        <p className="eyebrow">Monthly · second Friday · mixed by {site.artist}</p>
        <h1>
          One hour. <span className="accent">170+ BPM</span>. Every month.
        </h1>
        <p className="lede">{site.description}</p>
      </section>

      {latest ? <LatestEpisode episode={latest} /> : <p className="muted">The first episode lands soon.</p>}

      {rest.length > 0 && (
        <section aria-labelledby="previous">
          <h2 id="previous">Previous episodes</h2>
          <div className="grid">
            {rest.slice(0, 6).map((e) => (
              <EpisodeCard key={e.slug} episode={e} />
            ))}
          </div>
          {rest.length > 6 && (
            <p>
              <Link href="/episodes/">All episodes</Link>
            </p>
          )}
        </section>
      )}
    </>
  );
}
