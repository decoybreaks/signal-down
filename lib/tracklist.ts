export type Track = {
  time: string; // "m:ss" or "h:mm:ss" into the mix
  seconds: number;
  artist: string;
  title: string;
  label?: string;
};

export function toSeconds(time: string): number {
  return time
    .split(':')
    .map(Number)
    .reduce((total, part) => total * 60 + (Number.isFinite(part) ? part : 0), 0);
}

// 04:12 Artist - Title [Label]
// 1:02:30 Artist - Title
const LINE = /^(\d{1,2}:\d{2}(?::\d{2})?)\s+(.+?)\s+[-–—]\s+(.+?)(?:\s*\[([^\]]+)\])?\s*$/;

/**
 * Reads a SIGNAL_DOWN_001.tracklist.txt file: one track per line,
 * `time Artist - Title [Label]`. The label is optional. Blank lines and
 * lines starting with # are skipped. Lines that don't match are reported
 * through `onSkip` so a typo doesn't silently drop a track.
 */
export function parseTracklist(text: string, onSkip?: (line: string, lineNo: number) => void): Track[] {
  const tracks: Track[] = [];
  text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .forEach((raw, i) => {
      const line = raw.trim();
      if (!line || line.startsWith('#')) {
        return;
      }
      const m = LINE.exec(line);
      if (!m) {
        onSkip?.(line, i + 1);

        return;
      }
      const [, time, artist, title, label] = m;
      tracks.push({ time, seconds: toSeconds(time), artist, title, label: label?.trim() || undefined });
    });

  return tracks.sort((a, b) => a.seconds - b.seconds);
}
