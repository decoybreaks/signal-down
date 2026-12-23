'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Track } from '@/lib/episodes';
import Tracklist from './Tracklist';

type Props = {
  src: string;
  title: string;
  code: string;
  artist: string;
  cover?: string;
  tracklist: Track[];
};

function clock(total: number): string {
  if (!Number.isFinite(total) || total < 0) {
    total = 0;
  }
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = Math.floor(total % 60);
  const mm = h ? String(m).padStart(2, '0') : String(m);

  return `${h ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`;
}

export default function AudioPlayer({ src, title, code, artist, cover, tracklist }: Props) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);

  const active = tracklist.reduce((idx, t, i) => (time >= t.seconds ? i : idx), -1);
  const nowPlaying = active >= 0 ? tracklist[active] : undefined;

  const seek = useCallback((seconds: number, play = false) => {
    const el = audio.current;
    if (!el) {
      return;
    }
    el.currentTime = Math.max(0, Math.min(seconds, el.duration || seconds));
    setTime(el.currentTime);
    if (play) {
      void el.play();
    }
  }, []);

  const toggle = useCallback(() => {
    const el = audio.current;
    if (!el) {
      return;
    }
    if (el.paused) {
      void el.play();
    } else {
      el.pause();
    }
  }, []);

  // Start position from a shared link, e.g. ?t=754
  useEffect(() => {
    const t = Number(new URLSearchParams(window.location.search).get('t'));
    if (t > 0 && audio.current) {
      const el = audio.current;
      const jump = () => seek(t);
      if (el.readyState >= 1) {
        jump();
      } else {
        el.addEventListener('loadedmetadata', jump, { once: true });
      }
    }
  }, [seek]);

  // Lock-screen and headphone controls
  useEffect(() => {
    if (!('mediaSession' in navigator)) {
      return;
    }
    const ms = navigator.mediaSession;
    ms.metadata = new MediaMetadata({
      title: nowPlaying ? `${nowPlaying.artist} – ${nowPlaying.title}` : title,
      artist: artist,
      album: `${code}: ${title}`,
      artwork: cover ? [{ src: new URL(cover, window.location.href).href, sizes: '512x512' }] : [],
    });
  }, [nowPlaying, title, artist, code, cover]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) {
      return;
    }
    const ms = navigator.mediaSession;
    const el = audio.current;
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => void el?.play()],
      ['pause', () => el?.pause()],
      ['seekbackward', (d) => el && seek(el.currentTime - (d.seekOffset ?? 15))],
      ['seekforward', (d) => el && seek(el.currentTime + (d.seekOffset ?? 30))],
      ['seekto', (d) => d.seekTime != null && seek(d.seekTime)],
      ['previoustrack', () => el && seek(prevStart(tracklist, el.currentTime))],
      ['nexttrack', () => el && seek(nextStart(tracklist, el.currentTime) ?? el.currentTime)],
    ];
    for (const [action, handler] of handlers) {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        /* action not supported in this browser */
      }
    }

    return () => {
      for (const [action] of handlers) {
        try {
          ms.setActionHandler(action, null);
        } catch {}
      }
    };
  }, [seek, tracklist]);

  async function share() {
    const url = new URL(window.location.href);
    url.searchParams.set('t', String(Math.floor(time)));
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link', url.toString());
    }
  }

  const pct = duration ? (time / duration) * 100 : 0;
  const bufPct = duration ? (buffered / duration) * 100 : 0;

  return (
    <div className={tracklist.length > 0 ? 'player has-tracklist' : 'player'}>
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onProgress={(e) => {
          const b = e.currentTarget.buffered;
          if (b.length) {
            setBuffered(b.end(b.length - 1));
          }
        }}
        onError={() => setError(true)}
      />

      <div className="player-main">
        <button
          className="play-btn"
          onClick={toggle}
          aria-label={playing ? 'Pause' : 'Play'}
          disabled={error}
        >
          {playing ? (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="6" y="5" width="4" height="14" />
              <rect x="14" y="5" width="4" height="14" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 4.5v15l13-7.5z" />
            </svg>
          )}
        </button>

        <div className="player-body">
          <div className="player-now">
            <span className="player-code">{code}</span>
            <span className="player-track">
              {error
                ? 'Audio unavailable right now'
                : nowPlaying
                  ? `${nowPlaying.artist} – ${nowPlaying.title}`
                  : title}
            </span>
          </div>

          <div className="scrub" style={{ '--pct': `${pct}%`, '--buf': `${bufPct}%` } as React.CSSProperties}>
            <div className="scrub-buf" />
            <div className="scrub-fill" />
            {duration > 0 &&
              tracklist.map((t, i) => (
                <span
                  key={i}
                  className="scrub-mark"
                  style={{ left: `${(t.seconds / duration) * 100}%` }}
                  aria-hidden="true"
                />
              ))}
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={1}
              value={time}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Seek"
              aria-valuetext={`${clock(time)} of ${clock(duration)}`}
            />
          </div>

          <div className="player-meta">
            <span className="mono">
              {clock(time)} / {clock(duration)}
            </span>
            <span className="player-actions">
              <button onClick={() => seek(time - 15)} aria-label="Back 15 seconds">
                −15
              </button>
              <button onClick={() => seek(time + 30)} aria-label="Forward 30 seconds">
                +30
              </button>
              <button onClick={share}>{copied ? 'Link copied' : 'Share this moment'}</button>
            </span>
          </div>
        </div>
      </div>

      {tracklist.length > 0 && (
        <Tracklist tracks={tracklist} active={active} onSeek={(s) => seek(s, true)} scroll />
      )}
    </div>
  );
}

function prevStart(tracks: Track[], now: number): number {
  const starts = tracks.map((t) => t.seconds).filter((s) => s < now - 3);

  return starts.length ? starts[starts.length - 1] : 0;
}

function nextStart(tracks: Track[], now: number): number | undefined {
  return tracks.map((t) => t.seconds).find((s) => s > now + 1);
}
