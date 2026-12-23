import type { Track } from '@/lib/episodes';

type Props = {
  tracks: Track[];
  active?: number;
  /** When given, timestamps become buttons that jump the player there. */
  onSeek?: (seconds: number) => void;
};

export default function Tracklist({ tracks, active = -1, onSeek }: Props) {
  return (
    <ol className="tracklist">
      {tracks.map((t, i) => (
        <li
          key={i}
          className={i === active ? 'is-active' : undefined}
          aria-current={i === active ? 'true' : undefined}
        >
          {onSeek ? (
            <button
              className="tl-time mono"
              onClick={() => onSeek(t.seconds)}
              aria-label={`Play from ${t.time}`}
            >
              {t.time}
            </button>
          ) : (
            <span className="tl-time mono">{t.time}</span>
          )}
          <span className="tl-track">
            <span className="tl-artist">{t.artist}</span>
            <span className="tl-title">{t.title}</span>
          </span>
          <span className="tl-label">{t.label}</span>
        </li>
      ))}
    </ol>
  );
}
