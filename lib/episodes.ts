import fs from 'node:fs/promises';
import path from 'node:path';
import { marked } from 'marked';
import { parseTracklist, type Track } from './tracklist';

export type { Track } from './tracklist';
export { toSeconds } from './tracklist';

/*
 * Episodes come from a manifest.json in the media bucket (Cloudflare R2):
 *
 *   manifest.json
 *   SIGNAL_DOWN_001/
 *     SIGNAL_DOWN_001.mp3
 *     SIGNAL_DOWN_001.tracklist.txt
 *     cover.jpg               (optional, name it in the manifest)
 *     shorts/short_01.mp4     (optional, list them in the manifest)
 *
 * MEDIA_URL is the bucket's public address, e.g. https://media.your-domain.com.
 * Without it, the site reads the sample copy in public/media/ instead, so it
 * still runs locally with no bucket. See docs/cloudflare-r2-setup.md.
 */

const MEDIA_URL = (process.env.MEDIA_URL ?? '').replace(/\/$/, '');
const LOCAL_DIR = path.join(process.cwd(), 'public', 'media');
const LOCAL_BASE = '/media'; // asset() adds the base path where these are used
// Busts Cloudflare's cache so each build sees the latest manifest and tracklists.
const BUILD_STAMP = Date.now();

export type PlayerMode = 'own' | 'mixcloud' | 'both';

type ManifestEpisode = {
  id: string;
  title: string;
  date: string;
  summary?: string;
  description?: string;
  duration?: string;
  mixcloud?: string;
  player?: PlayerMode;
  download?: boolean;
  cover?: string;
  shorts?: string[];
  /** Full URL that replaces <id>/<id>.mp3, e.g. for testing with another file. */
  mp3?: string;
};

type Manifest = { episodes: ManifestEpisode[] };

export type Episode = {
  id: string;
  slug: string;
  number: number;
  title: string;
  date: string; // YYYY-MM-DD, the release date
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

function check(ep: ManifestEpisode, i: number) {
  const where = `manifest.json episode #${i + 1}${ep?.id ? ` (${ep.id})` : ''}`;
  if (!ep || typeof ep.id !== 'string' || !/^[A-Za-z0-9_-]+$/.test(ep.id)) {
    throw new Error(`${where}: "id" must be a folder name like SIGNAL_DOWN_001`);
  }
  if (typeof ep.title !== 'string' || !ep.title) {
    throw new Error(`${where}: "title" is missing`);
  }
  if (typeof ep.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(ep.date)) {
    throw new Error(`${where}: "date" must look like 2026-12-01`);
  }
  if (ep.player && !['own', 'mixcloud', 'both'].includes(ep.player)) {
    throw new Error(`${where}: "player" must be own, mixcloud or both`);
  }
}

async function buildEpisode(ep: ManifestEpisode): Promise<Episode> {
  const { id } = ep;
  const tracklistText = await readText(`${id}/${id}.tracklist.txt`);
  const badLines: string[] = [];
  const tracklist = tracklistText
    ? parseTracklist(tracklistText, (line, n) => badLines.push(`  line ${n}: ${line}`))
    : [];
  // Stop the build rather than publish a tracklist with tracks missing.
  if (badLines.length) {
    throw new Error(
      `${id}/${id}.tracklist.txt has ${badLines.length} line(s) that can't be read.\n` +
        `Each line should look like: 04:12 Artist - Title [Label]\n${badLines.join('\n')}`,
    );
  }

  const mp3 = ep.mp3 || fileUrl(id, `${id}.mp3`);
  const description = (ep.description ?? '').trim();

  return {
    id,
    slug: id.toLowerCase().replace(/_/g, '-'),
    number: Number(id.match(/(\d+)$/)?.[1] ?? 0),
    title: ep.title,
    date: ep.date,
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
  const text = await readText('manifest.json');
  if (!text) {
    console.warn(`[episodes] No manifest.json found ${MEDIA_URL ? `at ${MEDIA_URL}` : 'in public/media'}`);

    return [];
  }
  let manifest: Manifest;
  try {
    manifest = JSON.parse(text);
  } catch (e) {
    throw new Error(`manifest.json is not valid JSON: ${(e as Error).message}`);
  }
  const list = Array.isArray(manifest?.episodes) ? manifest.episodes : [];
  list.forEach(check);

  return Promise.all(list.map(buildEpisode));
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
