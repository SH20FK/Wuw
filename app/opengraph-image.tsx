import { ImageResponse } from 'next/og';

export const runtime = 'edge';

export const alt = 'Alexander Salamatin (SH20FK) — Portfolio';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

const USER = process.env.LISTENBRAINZ_USER || 'SH20FK';
const TOKEN = process.env.LISTENBRAINZ_TOKEN;
const BASE_URL = 'https://api.listenbrainz.org';

function mapListen(listen: any, isNowPlaying: boolean) {
  const md = listen?.track_metadata || {};
  const mm = md.mbid_mapping || {};
  const ai = md.additional_info || {};
  const release = mm.caa_release_mbid || mm.release_mbid || ai.release_mbid || md.release_mbid || '';
  const caaId = mm.caa_id || ai.caa_id;
  const image = release && caaId
    ? `https://coverartarchive.org/release/${release}/${caaId}-500.jpg`
    : release
      ? `https://coverartarchive.org/release/${release}/front-500`
      : '';
  return {
    name: md.track_name || mm.recording_name || '',
    artist: md.artist_name || mm.artists?.[0]?.artist_credit_name || '',
    album: md.release_name || '',
    image,
    isNowPlaying,
  };
}

async function getNowPlaying() {
  try {
    const headers: Record<string, string> = {
      'User-Agent': `SH20FK-Portfolio/1.0.0 ( ${process.env.LISTENBRAINZ_CONTACT || 'https://sh20fk.ru'} )`,
      ...(TOKEN ? { Authorization: `Token ${TOKEN}` } : {}),
    };
    const user = encodeURIComponent(USER);

    const nowRes = await fetch(`${BASE_URL}/1/user/${user}/playing-now`, { headers, next: { revalidate: 15 }, signal: AbortSignal.timeout(3000) });
    if (nowRes.ok) {
      const now = await nowRes.json();
      const active = now?.payload?.listens?.[0];
      if (active) return mapListen(active, true);
    }

    const res = await fetch(`${BASE_URL}/1/user/${user}/listens?count=1`, { headers, next: { revalidate: 15 }, signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const data = await res.json();
    const latest = data?.payload?.listens?.[0];
    return latest ? mapListen(latest, false) : null;
  } catch (e) {
    console.error('OG Image fetch failed:', e);
  }
  return null;
}

function getAccentColor(artist: string, track: string): string {
  const str = `${artist}-${track}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colors = [
    '#B8AD9E',
    '#7A8A97',
    '#D97757',
    '#828D95',
    '#A6807B',
    '#8C9FA6',
    '#9E8F80',
    '#A18E97',
  ];
  return colors[Math.abs(hash) % colors.length];
}

export default async function Image() {
  const track = await getNowPlaying();
  const hasNowPlaying = track && track.isNowPlaying;
  
  const accentColor = track 
    ? getAccentColor(track.artist, track.name) 
    : '#B8AD9E';

  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          backgroundColor: '#0E0C0F',
          color: '#EAE5DC',
          padding: '80px',
          fontFamily: 'sans-serif',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '-150px',
            right: '-150px',
            width: '600px',
            height: '600px',
            borderRadius: '50%',
            background: `radial-gradient(circle, ${accentColor}33 0%, rgba(14,12,15,0) 70%)`,
          }}
        />

        <div
          style={{
            display: 'flex',
            width: '100%',
            justifyContent: 'space-between',
            alignItems: 'center',
            zIndex: 10,
          }}
        >
          <div
            style={{
              fontSize: '24px',
              fontWeight: 700,
              letterSpacing: '2px',
              color: '#B8AD9E',
            }}
          >
            [SH20FK]
          </div>
          <div
            style={{
              fontSize: '14px',
              letterSpacing: '1.5px',
              opacity: 0.6,
              color: '#EAE5DC',
            }}
          >
            {track ? (hasNowPlaying ? '🔴 LIVE NOW PLAYING' : '🕒 RECENTLY PLAYED') : 'PORTFOLIO ARCHIVE'}
          </div>
        </div>

        {track ? (
          <div
            style={{
              display: 'flex',
              width: '100%',
              justifyContent: 'space-between',
              alignItems: 'center',
              zIndex: 10,
              marginTop: '40px',
              marginBottom: '40px',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                maxWidth: '620px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  marginBottom: '16px',
                }}
              >
                <div
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    backgroundColor: hasNowPlaying ? '#10B981' : '#7A8A97',
                    marginRight: '8px',
                  }}
                />
                <span style={{ 
                  fontSize: '12px', 
                  fontWeight: 600, 
                  letterSpacing: '1px', 
                  color: hasNowPlaying ? '#1B9F72' : '#7A8A97' 
                }}>
                  {hasNowPlaying ? 'СЛУШАЮ СЕЙЧАС (LISTENBRAINZ)' : 'НЕДАВНО СЛУШАЛ (LISTENBRAINZ)'}
                </span>
              </div>
              <div
                style={{
                  fontSize: '52px',
                  fontWeight: 800,
                  lineHeight: 1.1,
                  marginBottom: '12px',
                  color: '#EAE5DC',
                }}
              >
                {track.name}
              </div>
              <div
                style={{
                  fontSize: '28px',
                  color: accentColor,
                  fontWeight: 600,
                  marginBottom: '4px',
                }}
              >
                {track.artist}
              </div>
              <div
                style={{
                  fontSize: '18px',
                  color: '#5A5664',
                  fontStyle: 'italic',
                }}
              >
                {track.album || ''}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                position: 'relative',
                width: '360px',
                height: '240px',
                alignItems: 'center',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '220px',
                  height: '220px',
                  borderRadius: '50%',
                  border: '4px solid #181620',
                  background: 'radial-gradient(circle, #100e12 10%, #1c1822 40%, #100e12 90%)',
                  position: 'absolute',
                  right: '0px',
                  top: '10px',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
                }}
              >
                <div
                  style={{
                    width: '76px',
                    height: '76px',
                    borderRadius: '50%',
                    backgroundColor: '#0E0C0F',
                    border: `3px solid ${accentColor}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <div
                    style={{
                      width: '16px',
                      height: '16px',
                      borderRadius: '50%',
                      backgroundColor: accentColor,
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  width: '240px',
                  height: '240px',
                  borderRadius: '12px',
                  border: '1px solid rgba(184, 173, 158, 0.15)',
                  backgroundColor: '#181620',
                  position: 'absolute',
                  left: '0px',
                  top: '0px',
                  boxShadow: '0 25px 50px -12px rgba(0,0,0,0.8)',
                  overflow: 'hidden',
                }}
              >
                {track.image ? (
                  <img
                    src={track.image}
                    alt={track.album || 'Album Art'}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                ) : (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      width: '100%',
                      height: '100%',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: `linear-gradient(135deg, #181620 0%, ${accentColor}33 100%)`,
                      color: '#EAE5DC',
                      padding: '24px',
                      textAlign: 'center',
                    }}
                  >
                    <span style={{ fontSize: '14px', fontWeight: 600, color: '#B8AD9E' }}>
                      {track.album || 'ALBUM'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              width: '100%',
              justifyContent: 'space-between',
              alignItems: 'center',
              zIndex: 10,
              marginTop: '40px',
              marginBottom: '40px',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                maxWidth: '700px',
              }}
            >
              <div
                style={{
                  fontSize: '60px',
                  fontWeight: 800,
                  lineHeight: 1.1,
                  marginBottom: '12px',
                  color: '#EAE5DC',
                }}
              >
                Alexander Salamatin
              </div>
              <div
                style={{
                  fontSize: '24px',
                  color: accentColor,
                  fontWeight: 600,
                  marginBottom: '20px',
                }}
              >
                Creative Frontend Developer & UI Engineer
              </div>
              <div
                style={{
                  fontSize: '18px',
                  color: '#7A8A97',
                  maxWidth: '550px',
                  lineHeight: 1.5,
                }}
              >
                Разработка физически плавных интерфейсов, кастомных решений, шейдерной графики и инструментов с высокой производительностью.
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                justifyContent: 'center',
                padding: '24px',
                borderRadius: '12px',
                border: '1px solid rgba(184, 173, 158, 0.1)',
                backgroundColor: '#181620',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: accentColor, marginRight: '6px' }} />
                <span style={{ fontSize: '12px', color: '#B8AD9E', fontWeight: 600, letterSpacing: '1px' }}>STATUS</span>
              </div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: '#EAE5DC' }}>ALWAYS CREATING</div>
              <div style={{ fontSize: '12px', color: '#5A5664', marginTop: '12px' }}>sh20fk.ru</div>
            </div>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            width: '100%',
            justifyContent: 'space-between',
            alignItems: 'center',
            zIndex: 10,
            borderTop: '1px solid rgba(184, 173, 158, 0.08)',
            paddingTop: '20px',
          }}
        >
          <div style={{ fontSize: '13px', color: '#5A5664', letterSpacing: '1px' }}>
            sh20fk • built with integrity
          </div>
          <div style={{ fontSize: '13px', color: '#5A5664', letterSpacing: '1.5px' }}>
            /WORK /MUSIC /CONTACT
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
