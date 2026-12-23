import Link from 'next/link';
import { episodeCode, formatDate, nextReleaseDate, type Episode } from '@/lib/episodes';
import { asset } from '@/lib/paths';

const TEASER_ARTISTS = 5;

/** Homepage feature: the newest episode as a big poster that sends people to its page. */
export default function LatestEpisode({ episode }: { episode: Episode }) {
  const code = episodeCode(episode.number);
  const number = String(episode.number).padStart(3, '0');
  const href = `/episodes/${episode.slug}/`;
  const artists = [...new Set(episode.tracklist.map((t) => t.artist))];
  const teaser = artists.slice(0, TEASER_ARTISTS);
  const more = artists.length - teaser.length;
  const next = nextReleaseDate();

  return (
    <section className="latest" aria-labelledby="latest-title">
      <span className="latest-number" aria-hidden="true">
        {number}
      </span>

      <Link href={href} className="latest-cover" tabIndex={-1} aria-hidden="true">
        {episode.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={asset(episode.cover)} alt="" />
        ) : (
          <span className="cover-fallback">{code}</span>
        )}
      </Link>

      <div className="latest-body">
        <p className="latest-kicker">
          <span className="latest-live" aria-hidden="true" />
          Latest transmission
        </p>
        <p className="latest-code">{code}</p>
        <h2 id="latest-title" className="latest-title">
          <Link href={href}>{episode.title}</Link>
        </h2>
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

        {teaser.length > 0 && (
          <p className="latest-teaser">
            {teaser.join(' · ')}
            {more > 0 && <span className="muted"> + {more} more</span>}
          </p>
        )}

        <div className="latest-actions">
          <Link href={href} className="btn btn-primary btn-big">
            <svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18">
              <path d="M7 4.5v15l13-7.5z" fill="currentColor" />
            </svg>
            Listen now
          </Link>
          <Link href="/episodes/" className="btn">
            All episodes
          </Link>
        </div>

        <p className="latest-next mono">
          Next episode: <time dateTime={next}>Friday {formatDate(next)}</time>
        </p>
      </div>
    </section>
  );
}
