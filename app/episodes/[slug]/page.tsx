import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import EpisodePlayer from '@/components/EpisodePlayer';
import { episodeCode, formatDate, getEpisode, getEpisodes } from '@/lib/episodes';
import { absolute, asset } from '@/lib/paths';
import { site } from '@/site.config';

export const dynamicParams = false;

export async function generateStaticParams() {
  const slugs = (await getEpisodes()).map((e) => ({ slug: e.slug }));

  // A static export needs at least one page here. Before the first release
  // (or if the bucket lists nothing) build a placeholder that shows the 404 page.
  return slugs.length ? slugs : [{ slug: 'coming-soon' }];
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const episode = await getEpisode((await params).slug);
  if (!episode) {
    return {};
  }
  const title = `${episodeCode(episode.number)}: ${episode.title}`;

  return {
    title,
    description: episode.summary,
    openGraph: {
      title: `${site.name} ${title}`,
      description: episode.summary,
      type: 'website',
      images: episode.cover ? [absolute(episode.cover)] : undefined,
    },
  };
}

export default async function EpisodePage({ params }: Params) {
  const episode = await getEpisode((await params).slug);
  if (!episode) {
    notFound();
  }
  const code = episodeCode(episode.number);

  return (
    <article>
      <header className="episode-head">
        <div className="card-cover">
          {episode.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={asset(episode.cover)} alt={`${code} cover art`} />
          ) : (
            <span className="cover-fallback">{code}</span>
          )}
        </div>
        <div>
          <p className="eyebrow">{code}</p>
          <h1>{episode.title}</h1>
          <dl className="stats">
            <div>
              <dt>Mixed by</dt>
              <dd>{episode.dj}</dd>
            </div>
            <div>
              <dt>Released</dt>
              <dd>
                <time dateTime={episode.date}>{formatDate(episode.date)}</time>
              </dd>
            </div>
            {episode.duration && (
              <div>
                <dt>Length</dt>
                <dd>{episode.duration}</dd>
              </div>
            )}
            {episode.tracklist.length > 0 && (
              <div>
                <dt>Tracks</dt>
                <dd>{episode.tracklist.length}</dd>
              </div>
            )}
          </dl>
        </div>
      </header>

      <EpisodePlayer episode={episode} />

      {episode.html && <div className="prose" dangerouslySetInnerHTML={{ __html: episode.html }} />}

      {episode.labels.length > 0 && (
        <section aria-labelledby="labels">
          <h2 id="labels">Labels played</h2>
          <ul className="labels-played">
            {episode.labels.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </section>
      )}

      {episode.shorts.length > 0 && (
        <section aria-labelledby="clips">
          <h2 id="clips">Clips</h2>
          <div className="clips">
            {episode.shorts.map((src) => (
              <video key={src} src={asset(src)} controls playsInline preload="metadata" />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
