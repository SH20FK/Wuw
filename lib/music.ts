/**
 * Общие типы данных о прослушиваниях. Источник — ListenBrainz, наружу
 * (в компоненты) отдаются уже нормализованные треки и артисты, без
 * Last.fm-специфичных полей вроде `image[]['#text']` и `@attr`.
 */

export const MUSIC_USER = 'SH20FK';
export const MUSIC_PROFILE_URL = `https://listenbrainz.org/user/${MUSIC_USER}/`;

export type MusicTrack = {
  name: string;
  artist: string;
  album?: string;
  /** Прямой URL настоящей обложки. Нет обложки — поля нет, рисуем монограмму. */
  cover?: string;
  /** Ссылка на страницу трека в ListenBrainz (или профиль, если id нет). */
  url: string;
  /** Unix-время прослушивания в секундах. */
  playedAt?: number;
  /** true, только если ListenBrainz сейчас отдаёт playing-now. */
  isPlaying?: boolean;
  /** Небольшой превью-фрагмент из iTunes (только у текущего трека). */
  previewUrl?: string;
};

export type TopTrack = MusicTrack & {
  /** Сколько раз трек звучал в выбранном периоде. */
  playcount: number;
};

export type MusicArtist = {
  name: string;
  /** Фото из Deezer. */
  cover?: string;
  url: string;
  /** Сколько раз артист звучал в выбранном периоде. */
  playcount: number;
};

export type MusicStats = {
  /** Всего прослушиваний за всю историю аккаунта. */
  listens: number;
  /** Прослушиваний за последние 7 дней (по сырым событиям). */
  weekListens: number;
};

export type MusicRange = 'all' | 'week';

export type NowResponse = { track: MusicTrack | null };
export type RecentResponse = { tracks: MusicTrack[] };
export type TopTracksResponse = { tracks: TopTrack[]; unavailable?: boolean };
export type TopArtistsResponse = { artists: MusicArtist[]; unavailable?: boolean };