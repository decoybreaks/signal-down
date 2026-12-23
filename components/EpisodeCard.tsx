import Link from 'next/link';
import { episodeCode, showDate, type Episode } from '@/lib/episodes';
import { asset } from '@/lib/paths';
import { site } from '@/site.config';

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
        <span className="card-code mono">
          {code} · {showDate(episode)}
        </span>
        <h3>{episode.title}</h3>
        <p className="card-labels">Selected and mixed by {site.artist}</p>
      </div>
    </Link>
  );
}
