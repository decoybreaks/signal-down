'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Track } from '@/lib/episodes';

type Props = {
  tracks: Track[];
  active?: number;
  /** When given, timestamps become buttons that jump the player there. */
  onSeek?: (seconds: number) => void;
  /** Scroll inside its own box and follow the current track. Used in the player. */
  scroll?: boolean;
};

// After the listener scrolls the list themselves, wait this long before following the music again.
const HANDS_OFF_MS = 8000;

export default function Tracklist({ tracks, active = -1, onSeek, scroll = false }: Props) {
  const box = useRef<HTMLOListElement>(null);
  const touchedAt = useRef(0);
  const [more, setMore] = useState(false);

  const markTouched = () => {
    touchedAt.current = Date.now();
  };

  // Fade the bottom edge only while there is more list below.
  const updateMore = useCallback(() => {
    const el = box.current;
    if (el) {
      setMore(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
    }
  }, []);

  useEffect(() => {
    if (!scroll) {
      return;
    }
    updateMore();
    window.addEventListener('resize', updateMore);

    return () => window.removeEventListener('resize', updateMore);
  }, [scroll, updateMore]);

  // Keep the playing track in view, one row below the top, unless the listener is browsing the list.
  useEffect(() => {
    const el = box.current;
    if (!scroll || !el || active < 0 || Date.now() - touchedAt.current < HANDS_OFF_MS) {
      return;
    }
    const row = el.children[active] as HTMLElement | undefined;
    if (!row) {
      return;
    }
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ top: Math.max(0, row.offsetTop - row.offsetHeight), behavior: smooth ? 'smooth' : 'auto' });
  }, [active, scroll]);

  const classes = ['tracklist', scroll && 'is-scroll', scroll && more && 'has-more']
    .filter(Boolean)
    .join(' ');

  return (
    <ol
      ref={box}
      className={classes}
      onScroll={scroll ? updateMore : undefined}
      onWheel={scroll ? markTouched : undefined}
      onTouchMove={scroll ? markTouched : undefined}
      onKeyDown={scroll ? markTouched : undefined}
      tabIndex={scroll ? 0 : undefined}
      aria-label={scroll ? 'Tracklist' : undefined}
    >
      {tracks.map((t, i) => (
        <li
          key={i}
          className={i === active ? 'is-active' : undefined}
          aria-current={i === active ? 'true' : undefined}
        >
          {onSeek ? (
            <button
              className="tl-time mono"
              onClick={() => {
                // Picking a track hands the list back to the music.
                touchedAt.current = 0;
                onSeek(t.seconds);
              }}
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
