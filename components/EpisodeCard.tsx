import Link from 'next/link';
import { episodeCode, formatDate, type Episode } from '@/lib/episodes';
import { asset } from '@/lib/paths';

export default function EpisodeCard({ episode }: { episode: Episode }) {
  const code = episodeCode(episode.number);

  return (
    <Link href={`/episodes/${episode.slug}/`} className="card">
      <div className="card-cover">
        {episode.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={asset(episode.cover)} alt="" loading="lazy" />
        ) : (
          <span className="cover-fallback">{code}</span>
        )}
      </div>
      <div className="card-body">
        <span className="card-code">{code}</span>
        <h3 className="card-title">{episode.title}</h3>
        <div className="card-foot">
          <span className="card-dj">
            Mixed by <strong>{episode.dj}</strong>
          </span>
          <time className="card-date" dateTime={episode.date}>
            {formatDate(episode.date)}
          </time>
        </div>
      </div>
    </Link>
  );
}
