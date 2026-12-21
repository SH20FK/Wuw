import { NextRequest, NextResponse } from 'next/server';
import {
  MUSIC_PROFILE_URL,
  MUSIC_USER,
  type MusicArtist,
  type MusicRange,
  type MusicStats,
  type MusicTrack,
  type TopTrack,
} from '@/lib/music';

export const dynamic = 'force-dynamic';

/**
 * Данные о прослушиваниях берём из ListenBrainz (Last.fm API стал платным).
 *
 * Клиент не ходит в ListenBrainz напрямую — только через этот маршрут:
 *   GET /api/music?section=now
 *   GET /api/music?section=recent&limit=12
 *   GET /api/music?section=top-tracks&range=week|all&limit=8
 *   GET /api/music?section=top-artists&range=week|all&limit=6
 *   GET /api/music?section=stats
 *
 * Токен (LISTENBRAINZ_TOKEN) не обязателен для публичных прослушиваний, но
 * если он задан — уходит в Authorization и снимает ограничения приватности.
 */

const TOKEN = process.env.LISTENBRAINZ_TOKEN;
const USER = process.env.LISTENBRAINZ_USER || MUSIC_USER;
const LB_BASE = 'https://api.listenbrainz.org';

// Каждый внешний сервис получает жёсткий таймаут, чтобы один зависший провайдер
// не блокировал выдачу обложек на десятки секунд (см. enrich-логику ниже).
const UPSTREAM_TIMEOUT_MS = 2500;
const fetchWithTimeout = (url: string, init: RequestInit = {}, timeoutMs = UPSTREAM_TIMEOUT_MS) =>
  fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });

const LB_HEADERS: Record<string, string> = {
  'User-Agent': 'SH20FK-Portfolio/1.0.0 ( salamatinsana111@gmail.com )',
  ...(TOKEN ? { Authorization: `Token ${TOKEN}` } : {}),
};

type RawListen = any;

/* --------------------------------------------------------------- ListenBrainz */

/** GET к ListenBrainz. 204 (нет статистики / пусто) — это не ошибка, а null. */
async function lbGet(path: string, timeoutMs = 4500): Promise<{ status: number; json: any }> {
  const res = await fetch(LB_BASE + path, {
    headers: LB_HEADERS,
    cache: 'no-store',
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (res.status === 204) return { status: 204, json: null };
  if (!res.ok) throw new Error(`ListenBrainz ${res.status}`);
  return { status: res.status, json: await res.json() };
}

function isMissingOrPlaceholderCover(url: string | null | undefined): boolean {
  if (!url) return true;
  const u = url.toLowerCase();
  return (
    u.includes('default_image') ||
    u.includes('lastfm_avatar') ||
    u.includes('static/images') ||
    u.includes('noimage') ||
    u.includes('no-image') ||
    u.includes('placeholder') ||
    u === ''
  );
}

/**
 * Обложка из Cover Art Archive по данным маппинга ListenBrainz.
 * caa_id — id конкретной картинки в релизе, он точнее, чем «front».
 */
function coverFromCaa(meta: {
  release_mbid?: string;
  caa_release_mbid?: string;
  caa_id?: number | string;
}): string {
  const caaId = meta.caa_id;
  const release = meta.caa_release_mbid || meta.release_mbid || '';
  if (release && caaId) return `https://coverartarchive.org/release/${release}/${caaId}-500.jpg`;
  if (release) return `https://coverartarchive.org/release/${release}/front-500`;
  return '';
}

/** Слушание из ListenBrainz → нормализованный трек. */
function listenToTrack(listen: RawListen): MusicTrack {
  const md = listen?.track_metadata || {};
  const ai = md.additional_info || {};
  const mm = md.mbid_mapping || {};

  const recordingMbid = mm.recording_mbid || ai.recording_mbid || '';
  const cover = coverFromCaa({
    release_mbid: mm.release_mbid || md.release_mbid || ai.release_mbid,
    caa_release_mbid: mm.caa_release_mbid || ai.caa_release_mbid,
    caa_id: mm.caa_id || ai.caa_id,
  });

  const track: MusicTrack = {
    name: md.track_name || mm.recording_name || '',
    artist: md.artist_name || mm.artists?.[0]?.artist_credit_name || '',
    url: recordingMbid ? `https://listenbrainz.org/track/${recordingMbid}/` : MUSIC_PROFILE_URL,
  };
  if (md.release_name) track.album = md.release_name;
  if (cover) track.cover = cover;
  if (typeof listen?.listened_at === 'number') track.playedAt = listen.listened_at;
  if (listen?.playing_now === true) track.isPlaying = true;
  return track;
}

/** Уникальность прослушивания: импорт из Last.fm и Pano Scrobbler шлют дубли. */
function listenKey(listen: RawListen): string {
  const md = listen?.track_metadata || {};
  const artist = String(md.artist_name || '').toLowerCase().trim();
  const track = String(md.track_name || '').toLowerCase().trim();
  return `${listen?.listened_at ?? 'now'}|${artist}|${track}`;
}

function dedupeListens(listens: RawListen[]): RawListen[] {
  const seen = new Set<string>();
  const out: RawListen[] = [];
  for (const listen of listens) {
    const key = listenKey(listen);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(listen);
  }
  return out;
}

function artistMbidOf(listen: RawListen): string {
  const md = listen?.track_metadata || {};
  return md.mbid_mapping?.artist_mbids?.[0] || md.mbid_mapping?.artists?.[0]?.artist_mbid || md.additional_info?.artist_mbids?.[0] || '';
}

/* ------------------------------------------------------------ обложки-фолбэки */

async function searchiTunes(term: string, country: string, limit: number): Promise<any[]> {
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=${limit}&country=${country}`;
    const res = await fetchWithTimeout(url, { next: { revalidate: 86400 } });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json.results) ? json.results : [];
  } catch {
    return [];
  }
}

const upgradeArtwork = (url100: string) =>
  url100.replace('100x100bb.jpg', '500x500bb.jpg').replace('100x100bb', '500x500bb');

function cleanString(str: string): string {
  if (!str) return '';
  return str
    .replace(/\(feat\.[^)]*\)/gi, '')
    .replace(/\[feat\.[^\]]*\]/gi, '')
    .replace(/\b(feat|ft|featuring)\b\.?/gi, '')
    .replace(/\(prod\.[^)]*\)/gi, '')
    .replace(/\[prod\.[^\]]*\]/gi, '')
    .replace(/\(remix[^)]*\)/gi, '')
    .replace(/\[remix[^\]]*\]/gi, '')
    .replace(/\(cover[^)]*\)/gi, '')
    .replace(/\[cover[^\]]*\]/gi, '')
    .replace(/\(studio version\)/gi, '')
    .replace(/\(live version\)/gi, '')
    .replace(/\(acoustic version\)/gi, '')
    .replace(/\(deluxe[^)]*\)/gi, '')
    .replace(/\(original[^)]*\)/gi, '')
    .replace(/\b(single|ep|lp|album version)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchiTunesArtworkFromCountry(
  cleanArtist: string,
  cleanTrack: string,
  c: string
): Promise<string | null> {
  const targetArtist = cleanArtist.toLowerCase();
  const targetTrack = cleanTrack.toLowerCase();

  // Attempt 1: Artist - Track
  let results = await searchiTunes(`${cleanArtist} - ${cleanTrack}`, c, 3);
  if (results.length > 0) {
    const matched = results.find((item: any) => {
      const art = (item.artistName || '').toLowerCase();
      const trk = (item.trackName || '').toLowerCase();
      return (art.includes(targetArtist) || targetArtist.includes(art)) &&
             (trk.includes(targetTrack) || targetTrack.includes(trk));
    }) || results[0];
    if (matched?.artworkUrl100) return upgradeArtwork(matched.artworkUrl100);
  }

  // Attempt 2: Artist + Track без дефиса
  results = await searchiTunes(`${cleanArtist} ${cleanTrack}`, c, 2);
  if (results[0]?.artworkUrl100) return upgradeArtwork(results[0].artworkUrl100);

  // Attempt 3: только трек + фильтр по артисту
  results = await searchiTunes(cleanTrack, c, 10);
  const match = results.find((item: any) => {
    const a = (item.artistName || '').toLowerCase();
    return a.includes(targetArtist) || targetArtist.includes(a);
  });
  if (match?.artworkUrl100) return upgradeArtwork(match.artworkUrl100);

  return null;
}

async function fetchiTunesArtwork(artist: string, trackName: string, country = 'us'): Promise<string | null> {
  const cleanArtist = cleanString(artist);
  const cleanTrack = cleanString(trackName);

  // Try relevant stores: Kazahkstan (extremely helpful for Russian releases), Russia, Ukraine, and United States
  const storeCountries = country === 'ru' ? ['kz', 'ru', 'ua', 'us'] : [country, 'kz', 'ru', 'us'];

  // Все регионы опрашиваются параллельно — раньше последовательный обход давал до 12 запросов подряд
  const covers = await Promise.all(
    storeCountries.map((c) => fetchiTunesArtworkFromCountry(cleanArtist, cleanTrack, c))
  );
  return covers.find(Boolean) ?? null;
}

async function fetchDeezerArtwork(artist: string, trackName: string): Promise<string | null> {
  const cleanArtist = cleanString(artist);
  const cleanTrack = cleanString(trackName);

  const queries = [
    `${cleanArtist} - ${cleanTrack}`,
    `${cleanArtist} ${cleanTrack}`,
    cleanTrack
  ];

  const searchQuery = async (query: string): Promise<string | null> => {
    try {
      const url = `https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=5`;
      const res = await fetchWithTimeout(url, { next: { revalidate: 86400 } });
      if (!res.ok) return null;
      const json = await res.json();
      if (!json.data || json.data.length === 0) return null;

      let bestMatch = null;
      if (query === cleanTrack) {
        bestMatch = json.data.find((item: any) => {
          const a = (item.artist?.name || '').toLowerCase();
          const target = cleanArtist.toLowerCase();
          return a.includes(target) || target.includes(a);
        });
      } else {
        bestMatch = json.data.find((item: any) =>
          item.artist?.name?.toLowerCase().includes(cleanArtist.toLowerCase()) ||
          cleanArtist.toLowerCase().includes(item.artist?.name?.toLowerCase())
        ) || json.data[0];
      }

      return bestMatch?.album?.cover_xl || bestMatch?.album?.cover_big || bestMatch?.album?.cover_medium || null;
    } catch {
      return null;
    }
  };

  // Параллельно, но приоритет сохраняем по порядку запросов
  const covers = await Promise.all(queries.map(searchQuery));
  return covers.find(Boolean) ?? null;
}

async function fetchMusicBrainzArtwork(artist: string, trackName: string): Promise<string | null> {
  try {
    const cleanArtist = cleanString(artist);
    const cleanTrack = cleanString(trackName);

    const query = `artist:"${cleanArtist}" AND recording:"${cleanTrack}"`;
    const url = `https://musicbrainz.org/ws/2/recording/?query=${encodeURIComponent(query)}&fmt=json`;
    const res = await fetchWithTimeout(url, {
      headers: { 'User-Agent': 'SH20FK-Portfolio/1.0.0 ( salamatinsana111@gmail.com )' },
      next: { revalidate: 86400 }
    }, 1800);
    if (res.ok) {
      const json = await res.json();
      if (json.recordings && json.recordings.length > 0) {
        for (const rec of json.recordings) {
          if (rec.releases && rec.releases.length > 0) {
            for (const rel of rec.releases) {
              if (rel.id) {
                return `https://coverartarchive.org/release/${rel.id}/front`;
              }
            }
          }
        }
      }
    }
  } catch (e) {
    console.error('MusicBrainz API fallback fetch error:', e);
  }
  return null;
}

// Небольшой кэш фолбэков в памяти процесса: /api/music дёргается каждые 10 секунд,
// и без него одни и те же обложки искались бы в upstream-сервисах заново.
const COVER_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const COVER_CACHE_MAX = 500;
const coverCache = new Map<string, { cover: string | null; ts: number }>();
let lastCoverCacheSweep = 0;

function getCachedCover(key: string): { hit: boolean; cover: string | null } {
  const entry = coverCache.get(key);
  if (!entry) return { hit: false, cover: null };
  if (Date.now() - entry.ts > COVER_CACHE_TTL_MS) {
    coverCache.delete(key);
    return { hit: false, cover: null };
  }
  return { hit: true, cover: entry.cover };
}

function setCachedCover(key: string, cover: string | null) {
  const now = Date.now();
  if (now - lastCoverCacheSweep > 60_000) {
    lastCoverCacheSweep = now;
    for (const [k, v] of coverCache) {
      if (now - v.ts > COVER_CACHE_TTL_MS) coverCache.delete(k);
    }
  }
  if (coverCache.size >= COVER_CACHE_MAX) {
    const oldest = coverCache.keys().next().value;
    if (oldest) coverCache.delete(oldest);
  }
  coverCache.set(key, { cover, ts: now });
}

async function getFallbackArtwork(artist: string, trackName: string): Promise<string | null> {
  const cacheKey = `${artist}|||${trackName}`.toLowerCase().trim();
  const cached = getCachedCover(cacheKey);
  if (cached.hit) return cached.cover;

  // 1. iTunes — первый и самый точный источник обложек.
  const hasCyrillic = /[\u0400-\u04FF]/.test(artist + ' ' + trackName);
  const iTunesCover = await fetchiTunesArtwork(artist, trackName, hasCyrillic ? 'ru' : 'us');
  if (iTunesCover) {
    setCachedCover(cacheKey, iTunesCover);
    return iTunesCover;
  }

  // 2. Deezer — быстрый второй эшелон
  const deezerCover = await fetchDeezerArtwork(artist, trackName);
  if (deezerCover) {
    setCachedCover(cacheKey, deezerCover);
    return deezerCover;
  }

  // 3. MusicBrainz / Cover Art Archive — последняя попытка, с укороченным таймаутом
  const musicBrainzCover = await fetchMusicBrainzArtwork(artist, trackName);
  setCachedCover(cacheKey, musicBrainzCover);
  return musicBrainzCover;
}

async function fetchiTunesPreviewAndArtwork(artist: string, trackName: string): Promise<{ previewUrl: string | null; artworkUrl: string | null }> {
  const cleanArtist = cleanString(artist);
  const cleanTrack = cleanString(trackName);
  const searchCountries = ['us', 'kz', 'ru'];

  const searchCountry = async (c: string) => {
    const results = await searchiTunes(`${cleanArtist} - ${cleanTrack}`, c, 3);
    if (results.length === 0) return null;
    const matched = results.find((item: any) => {
      const art = (item.artistName || '').toLowerCase();
      const trk = (item.trackName || '').toLowerCase();
      return (art.includes(cleanArtist.toLowerCase()) || cleanArtist.toLowerCase().includes(art)) &&
             (trk.includes(cleanTrack.toLowerCase()) || cleanTrack.toLowerCase().includes(trk));
    }) || results[0];
    if (!matched) return null;
    return {
      previewUrl: matched.previewUrl || null,
      artworkUrl: matched.artworkUrl100 ? upgradeArtwork(matched.artworkUrl100) : null,
    };
  };

  const results = (await Promise.all(searchCountries.map(searchCountry))).filter(Boolean) as Array<{
    previewUrl: string | null;
    artworkUrl: string | null;
  }>;

  // Предпочитаем результат с превью, иначе первый с обложкой
  return results.find((r) => r.previewUrl) || results.find((r) => r.artworkUrl) || { previewUrl: null, artworkUrl: null };
}

/**
 * У ListenBrainz нет фото артистов, поэтому тянем их из Deezer: там картинки
 * 1000x1000 и стабильный CDN. Кэш — на процесс, чтобы повторные запросы
 * /api/music не дёргали Deezer заново.
 */
const artistImageCache = new Map<string, { image: string | null; ts: number }>();

async function fetchDeezerArtistImage(artistName: string): Promise<string | null> {
  const clean = cleanString(artistName);
  if (!clean) return null;

  const key = clean.toLowerCase().trim();
  const cached = artistImageCache.get(key);
  if (cached && Date.now() - cached.ts < COVER_CACHE_TTL_MS) return cached.image;

  let image: string | null = null;
  try {
    const url = `https://api.deezer.com/search/artist?q=${encodeURIComponent(clean)}&limit=5`;
    const res = await fetchWithTimeout(url, { next: { revalidate: 86400 } });
    if (res.ok) {
      const json = await res.json();
      const target = clean.toLowerCase();
      const list: any[] = Array.isArray(json?.data) ? json.data : [];
      // Строгое совпадение имени, иначе берём первый результат с картинкой
      const exact = list.find((item) => (item?.name || '').toLowerCase().trim() === target);
      const best = exact || list.find((item) => {
        const name = (item?.name || '').toLowerCase();
        return name && (name.includes(target) || target.includes(name));
      }) || list[0];
      const raw = best?.picture_xl || best?.picture_big || best?.picture_medium || '';
      // Deezer отдаёт один и тот же файл в разных размерах — просим 500px,
      // этого хватает и на карточку 200px, и на retina.
      if (raw && !raw.includes('/images/artist//')) image = raw.replace(/\/1000x1000-/, '/500x500-');
    }
  } catch {
    image = null;
  }

  artistImageCache.set(key, { image, ts: Date.now() });
  if (artistImageCache.size > 300) {
    const oldest = artistImageCache.keys().next().value;
    if (oldest) artistImageCache.delete(oldest);
  }
  return image;
}

/* ------------------------------------------------------------ обогащение треков */

/**
 * Дотягивает обложки (Cover Art Archive → iTunes → Deezer → MusicBrainz)
 * и, для первых `previewCount` позиций, превью из iTunes.
 */
async function enrichTracks<T extends MusicTrack>(tracks: T[], previewCount = 0): Promise<T[]> {
  await Promise.all(
    tracks.map(async (track, index) => {
      let cover = isMissingOrPlaceholderCover(track.cover) ? '' : track.cover || '';

      if (index < previewCount) {
        const info = await fetchiTunesPreviewAndArtwork(track.artist, track.name);
        if (info.previewUrl) track.previewUrl = info.previewUrl;
        if (!cover && info.artworkUrl) cover = info.artworkUrl;
      }

      if (!cover) cover = (await getFallbackArtwork(track.artist, track.name)) || '';
      if (cover) track.cover = cover;
      else delete track.cover;
    })
  );
  return tracks;
}

async function enrichArtists(artists: MusicArtist[]): Promise<MusicArtist[]> {
  await Promise.all(
    artists.map(async (artist) => {
      if (isMissingOrPlaceholderCover(artist.cover)) delete artist.cover;
      if (artist.cover) return;
      const url = await fetchDeezerArtistImage(artist.name);
      if (url) artist.cover = url;
    })
  );
  return artists;
}

/* ---------------------------------------------------------- ответы по секциям */

const DAY_SECONDS = 24 * 60 * 60;
const WEEK_SECONDS = 7 * DAY_SECONDS;
const LISTENS_PAGE_SIZE = 1000;

const clampLimit = (value: string | null, fallback: number, max = 50) => {
  const n = parseInt(value || '', 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, 1), max) : fallback;
};

function asArray(value: any): any[] {
  return Array.isArray(value) ? value : value ? [value] : [];
}

async function getNow(): Promise<{ track: MusicTrack | null }> {
  try {
    const { json } = await lbGet(`/1/user/${encodeURIComponent(USER)}/playing-now`, 3500);
    const active = asArray(json?.payload?.listens).map(listenToTrack);
    if (active.length > 0) {
      const [track] = await enrichTracks(active.slice(0, 1), 1);
      return { track };
    }
  } catch {
    // playing-now — необязательный эндпоинт: упадёт — покажем последний трек.
  }

  const listens = await fetchListens(undefined, 5);
  const recent = dedupeListens(listens).slice(0, 1).map(listenToTrack);
  return { track: recent.length ? (await enrichTracks(recent, 1))[0] : null };
}

/** Страница сырых прослушиваний (от свежих к старым). */
async function fetchListens(maxTs: string | undefined, count: number): Promise<RawListen[]> {
  const qs = new URLSearchParams({ count: String(count) });
  if (maxTs) qs.set('max_ts', maxTs);
  const { json } = await lbGet(`/1/user/${encodeURIComponent(USER)}/listens?${qs}`);
  return asArray(json?.payload?.listens);
}

async function getRecent(limit: number): Promise<{ tracks: MusicTrack[] }> {
  // Берём с запасом: дубли от разных клиентов съедают часть страницы.
  const raw = await fetchListens(undefined, Math.min(limit * 2 + 10, LISTENS_PAGE_SIZE));
  const tracks = dedupeListens(raw).slice(0, limit).map(listenToTrack);
  return { tracks: await enrichTracks(tracks, 2) };
}

/* --- сырые прослушивания за период: общий кэш для недельных топов и статистики --- */

const WEEK_LISTENS_TTL_MS = 3 * 60_000;
let weekListensCache: { listens: RawListen[]; expires: number } | null = null;
let weekListensInflight: Promise<RawListen[]> | null = null;

async function getWeekListens(): Promise<RawListen[]> {
  if (weekListensCache && weekListensCache.expires > Date.now()) return weekListensCache.listens;
  if (weekListensInflight) return weekListensInflight;

  weekListensInflight = (async () => {
    const since = Math.floor(Date.now() / 1000) - WEEK_SECONDS;
    const pages: RawListen[] = [];
    let maxTs: string | undefined;

    // Неделя при ~50 прослушиваниях в день — это ~350 записей, хватает одной
    // страницы; вторая нужна, если выдалось несколько очень активных дней.
    for (let page = 0; page < 2; page++) {
      const batch = await fetchListens(maxTs, LISTENS_PAGE_SIZE);
      pages.push(...batch);
      const oldest = batch[batch.length - 1]?.listened_at ?? 0;
      if (batch.length < LISTENS_PAGE_SIZE || oldest < since) break;
      maxTs = new Date(oldest * 1000).toISOString();
    }

    const listens = dedupeListens(pages).filter((l) => (l.listened_at ?? 0) >= since);
    weekListensCache = { listens, expires: Date.now() + WEEK_LISTENS_TTL_MS };
    return listens;
  })().finally(() => {
    weekListensInflight = null;
  });

  return weekListensInflight;
}

/** Топы за неделю считаем по сырым событиям — это точный срез за 7 дней. */
function aggregateWeek(listens: RawListen[]) {
  const tracks = new Map<string, { track: MusicTrack; playcount: number }>();
  const artists = new Map<string, { artist: MusicArtist; playcount: number }>();

  for (const listen of listens) {
    if (listen?.playing_now) continue;
    const md = listen?.track_metadata || {};
    const track = listenToTrack(listen);
    if (!track.name || !track.artist) continue;

    const mbid = md.mbid_mapping?.recording_mbid || md.additional_info?.recording_mbid || '';
    const trackKey = mbid || `${track.artist.toLowerCase()}|${track.name.toLowerCase()}`;
    const trackEntry = tracks.get(trackKey);
    if (trackEntry) {
      trackEntry.playcount += 1;
    } else {
      tracks.set(trackKey, { track, playcount: 1 });
    }

    const artistKey = track.artist.toLowerCase().trim();
    const artistEntry = artists.get(artistKey);
    if (artistEntry) {
      artistEntry.playcount += 1;
    } else {
      const artistMbid = artistMbidOf(listen);
      artists.set(artistKey, {
        artist: {
          name: track.artist,
          url: artistMbid ? `https://listenbrainz.org/artist/${artistMbid}/` : MUSIC_PROFILE_URL,
          playcount: 1,
        },
        playcount: 1,
      });
    }
  }

  const topTracks = [...tracks.values()]
    .sort((a, b) => b.playcount - a.playcount)
    .map(({ track, playcount }) => ({ ...track, playcount }));
  const topArtists = [...artists.values()]
    .sort((a, b) => b.playcount - a.playcount)
    .map(({ artist, playcount }) => ({ ...artist, playcount }));

  return { topTracks, topArtists };
}

/* --- «за всё время» — считает сам ListenBrainz; пока статистика не посчитана, 204 --- */

async function getTopTracks(range: MusicRange, limit: number): Promise<{ tracks: TopTrack[]; unavailable?: boolean }> {
  if (range === 'week') {
    const { topTracks } = aggregateWeek(await getWeekListens());
    const tracks = topTracks.slice(0, limit) as TopTrack[];
    return { tracks: await enrichTracks(tracks) };
  }

  const { status, json } = await lbGet(`/1/stats/user/${encodeURIComponent(USER)}/recordings?range=all_time&count=${limit}`, 6000);
  if (status === 204 || !json?.payload) return { tracks: [], unavailable: true };

  const tracks: TopTrack[] = asArray(json.payload.recordings).slice(0, limit).map((item: any) => {
    const cover = coverFromCaa({
      release_mbid: item.release_mbid,
      caa_release_mbid: item.caa_release_mbid,
      caa_id: item.caa_id,
    });
    const track: TopTrack = {
      name: item.track_name || '',
      artist: item.artist_name || '',
      url: item.recording_mbid
        ? `https://listenbrainz.org/track/${item.recording_mbid}/`
        : MUSIC_PROFILE_URL,
      playcount: item.listen_count ?? 0,
    };
    if (item.release_name) track.album = item.release_name;
    if (cover) track.cover = cover;
    return track;
  });
  return { tracks: await enrichTracks(tracks) };
}

async function getTopArtists(range: MusicRange, limit: number): Promise<{ artists: MusicArtist[]; unavailable?: boolean }> {
  if (range === 'week') {
    const { topArtists } = aggregateWeek(await getWeekListens());
    return { artists: await enrichArtists(topArtists.slice(0, limit) as MusicArtist[]) };
  }

  const { status, json } = await lbGet(`/1/stats/user/${encodeURIComponent(USER)}/artists?range=all_time&count=${limit}`, 6000);
  if (status === 204 || !json?.payload) return { artists: [], unavailable: true };

  const artists: MusicArtist[] = asArray(json.payload.artists).slice(0, limit).map((item: any) => ({
    name: item.artist_name || '',
    url: item.artist_mbid ? `https://listenbrainz.org/artist/${item.artist_mbid}/` : MUSIC_PROFILE_URL,
    playcount: item.listen_count ?? 0,
  }));
  return { artists: await enrichArtists(artists) };
}

async function getStats(): Promise<MusicStats> {
  const [{ json }, week] = await Promise.all([
    lbGet(`/1/user/${encodeURIComponent(USER)}/listen-count`, 4000),
    getWeekListens().catch(() => [] as RawListen[]),
  ]);
  return {
    listens: json?.payload?.count ?? 0,
    weekListens: week.length,
  };
}

/* ------------------------------------------------------------------- кэш */

const RESPONSE_TTL: Record<string, number> = {
  now: 8_000,
  recent: 15_000,
  'top-tracks:week': 5 * 60_000,
  'top-tracks:all': 10 * 60_000,
  'top-artists:week': 5 * 60_000,
  'top-artists:all': 10 * 60_000,
  stats: 60_000,
};

const RESPONSE_CACHE_MAX = 40;
const responseCache = new Map<string, { data: any; expires: number }>();
const inflight = new Map<string, Promise<any>>();

function readResponseCache(key: string) {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (entry.expires < Date.now()) {
    responseCache.delete(key);
    return null;
  }
  // Освежаем порядок: Map хранит вставку, поэтому переставляем ключ в конец.
  responseCache.delete(key);
  responseCache.set(key, entry);
  return entry.data;
}

function writeResponseCache(key: string, data: any, ttl: number) {
  if (responseCache.size >= RESPONSE_CACHE_MAX) {
    const oldest = responseCache.keys().next().value;
    if (oldest) responseCache.delete(oldest);
  }
  responseCache.set(key, { data, expires: Date.now() + ttl });
}

/* ------------------------------------------------------------------- GET */

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const section = searchParams.get('section') || 'now';
  const range: MusicRange = searchParams.get('range') === 'all' ? 'all' : 'week';

  let cacheKey: string;
  let ttlKey: string;
  let loader: () => Promise<any>;

  switch (section) {
    case 'now':
      cacheKey = 'now';
      ttlKey = 'now';
      loader = getNow;
      break;
    case 'recent': {
      const limit = clampLimit(searchParams.get('limit'), 12, 50);
      cacheKey = `recent|${limit}`;
      ttlKey = 'recent';
      loader = () => getRecent(limit);
      break;
    }
    case 'top-tracks': {
      const limit = clampLimit(searchParams.get('limit'), 8, 50);
      cacheKey = `top-tracks|${range}|${limit}`;
      ttlKey = `top-tracks:${range}`;
      loader = () => getTopTracks(range, limit);
      break;
    }
    case 'top-artists': {
      const limit = clampLimit(searchParams.get('limit'), 6, 50);
      cacheKey = `top-artists|${range}|${limit}`;
      ttlKey = `top-artists:${range}`;
      loader = () => getTopArtists(range, limit);
      break;
    }
    case 'stats':
      cacheKey = 'stats';
      ttlKey = 'stats';
      loader = getStats;
      break;
    default:
      return NextResponse.json({ error: 'Unknown section' }, { status: 400 });
  }

  const cached = readResponseCache(cacheKey);
  if (cached) {
    return NextResponse.json(cached, { headers: { 'X-Music-Cache': 'hit' } });
  }

  try {
    // Одинаковые параллельные запросы (поллер + страница) ждут один и тот же промис.
    let pending = inflight.get(cacheKey);
    if (!pending) {
      pending = loader();
      inflight.set(cacheKey, pending);
      pending.finally(() => inflight.delete(cacheKey)).catch(() => {});
    }

    const data = await pending;
    writeResponseCache(cacheKey, data, RESPONSE_TTL[ttlKey] ?? 60_000);
    return NextResponse.json(data, { headers: { 'X-Music-Cache': 'miss' } });
  } catch (error: any) {
    // Ошибки не кэшируем: следующий запрос должен попробовать снова.
    return NextResponse.json({ error: error?.message || 'ListenBrainz request failed' }, { status: 502 });
  }
}