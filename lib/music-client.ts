import type {
  MusicRange,
  MusicStats,
  NowResponse,
  RecentResponse,
  TopArtistsResponse,
  TopTracksResponse,
} from '@/lib/music';

const TTL_NOW = 8_000;
const TTL_RECENT_LIST = 20_000;
const TTL_CHARTS = 5 * 60_000;
const TTL_STATS = 30 * 60_000;

type Entry = { at: number; data: any };

const cache = new Map<string, Entry>();
const inflight = new Map<string, Promise<any>>();

function ttlFor(query: string) {
  if (query.includes('section=now')) return TTL_NOW;
  if (query.includes('section=recent')) return TTL_RECENT_LIST;
  if (query.includes('section=stats')) return TTL_STATS;
  return TTL_CHARTS;
}

export function readMusicCache(query: string) {
  const entry = cache.get(query);
  if (!entry) return null;
  if (Date.now() - entry.at > ttlFor(query)) {
    cache.delete(query);
    return null;
  }
  return entry.data;
}

const STORAGE_PREFIX = 'sh20fk_music_v1:';
const STORAGE_MAX_AGE = 24 * 60 * 60_000;

function readStorageFallback(query: string): any | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + query);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Entry;
    if (!parsed || typeof parsed.at !== 'number' || Date.now() - parsed.at > STORAGE_MAX_AGE) {
      window.localStorage.removeItem(STORAGE_PREFIX + query);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeStorageFallback(query: string, data: any) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_PREFIX + query, JSON.stringify({ at: Date.now(), data }));
  } catch {
  }
}

export function seedMusicCache(query: string, data: any) {
  cache.set(query, { at: Date.now(), data });
  writeStorageFallback(query, data);
}

async function musicRequest<T>(query: string, options: { force?: boolean } = {}): Promise<T | null> {
  if (!options.force) {
    const hit = readMusicCache(query);
    if (hit) return hit as T;

    const pending = inflight.get(query);
    if (pending) return pending as Promise<T>;
  }

  const request: Promise<T | null> = fetch(`/api/music?${query}`)
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => {
      if (data && !data.error) {
        seedMusicCache(query, data);
        return data as T;
      }
      return readStorageFallback(query) as T | null;
    })
    .catch(() => readStorageFallback(query) as T | null)
    .finally(() => {
      if (inflight.get(query) === request) inflight.delete(query);
    });

  inflight.set(query, request);
  return request;
}

export const musicClient = {
  now: () => musicRequest<NowResponse>('section=now'),

  recent: (limit = 12, options: { force?: boolean } = {}) =>
    musicRequest<RecentResponse>(`section=recent&limit=${limit}`, options),

  topTracks: (range: MusicRange = 'week', limit = 8) =>
    musicRequest<TopTracksResponse>(`section=top-tracks&range=${range}&limit=${limit}`),

  topArtists: (range: MusicRange = 'week', limit = 6) =>
    musicRequest<TopArtistsResponse>(`section=top-artists&range=${range}&limit=${limit}`),

  stats: () => musicRequest<MusicStats>('section=stats'),
};