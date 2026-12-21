
export const MUSIC_USER = 'SH20FK';
export const MUSIC_PROFILE_URL = `https://listenbrainz.org/user/${MUSIC_USER}/`;
export const LASTFM_PROFILE_URL = `https://www.last.fm/user/${MUSIC_USER}`;

export type MusicTrack = {
  name: string;
  artist: string;
  album?: string;
  cover?: string;
  url: string;
  playedAt?: number;
  isPlaying?: boolean;
  previewUrl?: string;
};

export type TopTrack = MusicTrack & {
  playcount: number;
};

export type MusicArtist = {
  name: string;
  cover?: string;
  url: string;
  playcount: number;
};

export type MusicStats = {
  listens: number;
  weekListens: number;
};

export type MusicRange = 'all' | 'week';

export type NowResponse = { track: MusicTrack | null };
export type RecentResponse = { tracks: MusicTrack[] };
export type TopTracksResponse = { tracks: TopTrack[]; unavailable?: boolean };
export type TopArtistsResponse = { artists: MusicArtist[]; unavailable?: boolean };