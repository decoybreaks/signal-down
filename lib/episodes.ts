import fs from 'node:fs/promises';
import path from 'node:path';
import { marked } from 'marked';
import { parseTracklist, type Track } from './tracklist';

export type { Track } from './tracklist';
export { toSeconds } from './tracklist';

/*
 * Episodes come from the media bucket (Cloudflare R2). The folder is named
 * exactly like the episode ID; the files inside are lowercase:
 *
 *   manifest.json                     the episode IDs: { "episodes": ["SIGNAL_DOWN_001"] }
 *   SIGNAL_DOWN_001/
 *     manifest.json                   this episode's title, date, player and so on
 *     signal_down_001.mp3
 *     signal_down_001.tracklist.txt
 *     cover.jpg                       (optional, name it in the episode manifest)
 *     shorts/short_01.mp4             (optional, list them in the episode manifest)
 *
 * MEDIA_URL is the bucket's public address, e.g. https://media.your-domain.com.
 * Without it, the site reads the sample copy in public/media/ instead, so it
 * still runs locally with no bucket. See docs/cloudflare-r2-setup.md.
 */

const MEDIA_URL = (process.env.MEDIA_URL ?? '').replace(/\/$/, '');
const LOCAL_DIR = path.join(process.cwd(), 'public', 'media');
const LOCAL_BASE = '/media'; // asset() adds the base path where these are used
// Busts Cloudflare's cache so each build sees the latest manifests and tracklists.
const BUILD_STAMP = Date.now();
// Episode IDs (= folder names): letters, digits, _ and -. Files inside use the ID in lowercase.
const ID_PATTERN = /^[A-Za-z0-9_-]+$/;

export type PlayerMode = 'own' | 'mixcloud' | 'both';

/** The top-level manifest.json: which episodes exist, by ID. */
type Index = { episodes: string[] };

/** <ID>/manifest.json: one episode's details. */
type EpisodeManifest = {
  /** Optional, e.g. SIGNAL_DOWN_001. If given it must match the ID in the top-level manifest. */
  id?: string;
  title: string;
  date: string;
  /** Who mixed it, shown as "Mixed by <dj>". */
  dj: string;
  summary?: string;
  description?: string;
  duration?: string;
  mixcloud?: string;
  player?: PlayerMode;
  download?: boolean;
  cover?: string;
  shorts?: string[];
  /** Full URL that replaces <ID>/<id>.mp3, e.g. for testing with another file. */
  mp3?: string;
};

export type Episode = {
  id: string;
  slug: string;
  number: number;
  title: string;
  date: string; // YYYY-MM-DD, the release date
  dj: string;
  mp3?: string;
  mp3Bytes?: number;
  mixcloud?: string;
  cover?: string;
  duration?: string;
  player: PlayerMode;
  download: boolean;
  tracklist: Track[];
  labels: string[];
  shorts: string[];
  summary: string;
  html: string;
};

const isUrl = (s: string) => /^https?:\/\//.test(s);

/** Public URL of a file in the bucket (or in public/media when running locally). */
function fileUrl(...parts: string[]): string {
  const rel = parts.map(encodeURIComponent).join('/');

  return `${MEDIA_URL || LOCAL_BASE}/${rel}`;
}

/** Reads a text file from the bucket, or from public/media locally. Missing file -> undefined. */
async function readText(rel: string): Promise<string | undefined> {
  if (MEDIA_URL) {
    const res = await fetch(`${MEDIA_URL}/${rel}?v=${BUILD_STAMP}`, { cache: 'force-cache' });
    if (res.status === 404) {
      return undefined;
    }
    if (!res.ok) {
      throw new Error(`Could not load ${MEDIA_URL}/${rel}: HTTP ${res.status}`);
    }

    return res.text();
  }
  try {
    return await fs.readFile(path.join(LOCAL_DIR, rel), 'utf8');
  } catch {
    return undefined;
  }
}

/** Reads and parses a JSON file. Missing file -> undefined. */
async function readJson<T>(rel: string): Promise<T | undefined> {
  const text = await readText(rel);
  if (text === undefined) {
    return undefined;
  }
  try {
    return JSON.parse(text) as T;
  } catch (e) {
    throw new Error(`${rel} is not valid JSON: ${(e as Error).message}`);
  }
}

/** File size for podcast apps. Only asked of real URLs; failures are ignored. */
async function contentLength(url: string): Promise<number | undefined> {
  if (!isUrl(url)) {
    return undefined;
  }
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      cache: 'force-cache',
      signal: AbortSignal.timeout(10000),
    });
    const n = Number(res.headers.get('content-length'));

    return res.ok && n > 0 ? n : undefined;
  } catch {
    return undefined;
  }
}

function checkIndex(index: Index | undefined): string[] {
  if (!index || !Array.isArray(index.episodes)) {
    throw new Error('manifest.json needs an "episodes" list, like { "episodes": ["SIGNAL_DOWN_001"] }');
  }
  const ids = index.episodes;
  ids.forEach((id, i) => {
    if (typeof id !== 'string' || !ID_PATTERN.test(id)) {
      throw new Error(
        `manifest.json episode #${i + 1} (${JSON.stringify(id)}) must be an ID like SIGNAL_DOWN_001`,
      );
    }
  });
  const lower = ids.map((id) => id.toLowerCase());
  const dupes = ids.filter((_, i) => lower.indexOf(lower[i]) !== i);
  if (dupes.length) {
    throw new Error(`manifest.json lists ${dupes.join(', ')} more than once`);
  }

  return ids;
}

function checkEpisode(id: string, ep: EpisodeManifest | undefined): asserts ep is EpisodeManifest {
  const where = `${id}/manifest.json`;
  if (!ep) {
    throw new Error(`manifest.json lists "${id}", but ${where} was not found`);
  }
  if (typeof ep !== 'object' || Array.isArray(ep)) {
    throw new Error(`${where}: expected an object like { "title": "...", "date": "2026-12-01" }`);
  }
  if (ep.id !== undefined && String(ep.id).toLowerCase() !== id.toLowerCase()) {
    throw new Error(
      `${where}: "id" is "${ep.id}" but manifest.json lists "${id}". Remove "id" or make them match.`,
    );
  }
  if (typeof ep.title !== 'string' || !ep.title) {
    throw new Error(`${where}: "title" is missing`);
  }
  if (typeof ep.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(ep.date)) {
    throw new Error(`${where}: "date" must look like 2026-12-01`);
  }
  if (typeof ep.dj !== 'string' || !ep.dj.trim()) {
    throw new Error(`${where}: "dj" is missing, e.g. "dj": "Decoy"`);
  }
  if (ep.player && !['own', 'mixcloud', 'both'].includes(ep.player)) {
    throw new Error(`${where}: "player" must be own, mixcloud or both`);
  }
}

async function buildEpisode(id: string): Promise<Episode> {
  // SIGNAL_DOWN_001/signal_down_001.mp3: the folder keeps the ID's case, file names are lowercase.
  const name = id.toLowerCase();
  const ep = await readJson<EpisodeManifest>(`${id}/manifest.json`);
  checkEpisode(id, ep);

  const tracklistText = await readText(`${id}/${name}.tracklist.txt`);
  const badLines: string[] = [];
  const tracklist = tracklistText
    ? parseTracklist(tracklistText, (line, n) => badLines.push(`  line ${n}: ${line}`))
    : [];
  // Stop the build rather than publish a tracklist with tracks missing.
  if (badLines.length) {
    throw new Error(
      `${id}/${name}.tracklist.txt has ${badLines.length} line(s) that can't be read.\n` +
        `Each line should look like: 04:12 Artist - Title [Label]\n${badLines.join('\n')}`,
    );
  }

  const mp3 = ep.mp3 || fileUrl(id, `${name}.mp3`);
  const description = (ep.description ?? '').trim();

  return {
    id,
    // SIGNAL_DOWN_001 -> /episodes/signal-down-001/
    slug: name.replace(/_/g, '-'),
    number: Number(id.match(/(\d+)$/)?.[1] ?? 0),
    title: ep.title,
    date: ep.date,
    dj: ep.dj.trim(),
    mp3,
    mp3Bytes: await contentLength(mp3),
    mixcloud: ep.mixcloud || undefined,
    cover: ep.cover ? (isUrl(ep.cover) ? ep.cover : fileUrl(id, ep.cover)) : undefined,
    duration: ep.duration,
    player: ep.player ?? 'own',
    download: ep.download === true,
    tracklist,
    labels: [...new Set(tracklist.map((t) => t.label).filter((l): l is string => !!l))],
    shorts: (ep.shorts ?? []).map((s) => (isUrl(s) ? s : fileUrl(id, 'shorts', s))),
    summary: ep.summary ?? description.split('\n\n')[0]?.replace(/[*_`#>]/g, '') ?? '',
    html: description ? marked.parse(description, { async: false }) : '',
  };
}

async function loadAll(): Promise<Episode[]> {
  const index = await readJson<Index>('manifest.json');
  if (!index) {
    console.warn(`[episodes] No manifest.json found ${MEDIA_URL ? `at ${MEDIA_URL}` : 'in public/media'}`);

    return [];
  }

  return Promise.all(checkIndex(index).map(buildEpisode));
}

// One load per build. In `next dev` it reloads on every request so edits show up.
let cache: Promise<Episode[]> | undefined;
function all(): Promise<Episode[]> {
  if (process.env.NODE_ENV !== 'production') {
    return loadAll();
  }

  return (cache ??= loadAll());
}

/** Today's date in UTC as YYYY-MM-DD. Episodes go live on their date (UTC). */
function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Published episodes, newest first. Anything dated in the future is left out.
 * Set SHOW_FUTURE=1 when running `npm run dev` to preview upcoming episodes.
 */
export async function getEpisodes(): Promise<Episode[]> {
  const showFuture = process.env.SHOW_FUTURE === '1';
  const now = today();

  return (await all())
    .filter((e) => showFuture || e.date <= now)
    .sort((a, b) => b.date.localeCompare(a.date) || b.number - a.number);
}

export async function getEpisode(slug: string): Promise<Episode | undefined> {
  return (await getEpisodes()).find((e) => e.slug === slug);
}

/** Episodes come out on the second Friday of each month. Returns the next one after today (UTC), as YYYY-MM-DD. */
export function nextReleaseDate(from = today()): string {
  const [y, m] = from.split('-').map(Number);
  for (let i = 0; i < 3; i++) {
    const first = new Date(Date.UTC(y, m - 1 + i, 1));
    const offset = (5 - first.getUTCDay() + 7) % 7; // days to the first Friday
    const second = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1 + offset + 7));
    const iso = second.toISOString().slice(0, 10);
    if (iso > from) {
      return iso;
    }
  }

  return from;
}

export function formatDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function episodeCode(n: number): string {
  return `SIGNAL DOWN ${String(n).padStart(3, '0')}`;
}
