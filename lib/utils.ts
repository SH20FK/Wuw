import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const PLACEHOLDER_COVER_MARKERS = [
  'default_image',
  'lastfm_avatar',
  'noimage',
  'no-image',
  'placeholder',
];

export function isPlaceholderCover(url?: string | null): boolean {
  if (!url) return true;
  const value = url.toLowerCase();
  return PLACEHOLDER_COVER_MARKERS.some((marker) => value.includes(marker));
}

export function getTrackImage(track?: { cover?: string } | null): string {
  const url = track?.cover;
  return url && !isPlaceholderCover(url) ? url : '';
}

export function getArtistImage(artist?: { cover?: string } | null): string {
  const url = artist?.cover;
  return url && !isPlaceholderCover(url) ? url : '';
}



function computeAverageColor(imgUrl: string): Promise<string> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      return resolve('#D97757');
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = `/api/proxy-image?w=64&url=${encodeURIComponent(imgUrl)}`;
    
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve('#D97757');
      canvas.width = 16;
      canvas.height = 16;
      ctx.drawImage(img, 0, 0, 16, 16);
      try {
        const data = ctx.getImageData(0, 0, 16, 16).data;
        let r = 0, g = 0, b = 0, count = 0;
        
        for (let i = 0; i < data.length; i += 4) {
          const red = data[i];
          const green = data[i + 1];
          const blue = data[i + 2];
          const alpha = data[i + 3];
          
          if (alpha < 100) continue;
          
          const maxVal = Math.max(red, green, blue);
          const minVal = Math.min(red, green, blue);
          const diff = maxVal - minVal;
          
          if (diff > 15 && maxVal > 30) {
            r += red;
            g += green;
            b += blue;
            count++;
          }
        }
        
        if (count === 0) {
          for (let i = 0; i < data.length; i += 4) {
            const red = data[i];
            const green = data[i + 1];
            const blue = data[i + 2];
            const alpha = data[i + 3];
            if (alpha > 100 && (red + green + blue > 30)) {
              r += red;
              g += green;
              b += blue;
              count++;
            }
          }
        }
        
        if (count === 0) {
          return resolve('#D97757');
        }
        
        r = Math.floor(r / count);
        g = Math.floor(g / count);
        b = Math.floor(b / count);
        
        const max = Math.max(r, g, b);
        if (max < 140) {
          const boostFactor = 160 / (max || 1);
          r = Math.min(255, Math.floor(r * boostFactor));
          g = Math.min(255, Math.floor(g * boostFactor));
          b = Math.min(255, Math.floor(b * boostFactor));
        }
        
        resolve(`rgb(${r}, ${g}, ${b})`);
      } catch (e) {
        resolve('#D97757');
      }
    };
    img.onerror = () => {
      resolve('#D97757');
    };
  });
}

const averageColorCache = new Map<string, Promise<string>>();

export function getAverageColor(imgUrl: string): Promise<string> {
  if (!imgUrl) return Promise.resolve('#D97757');

  const cached = averageColorCache.get(imgUrl);
  if (cached) return cached;

  const pending = computeAverageColor(imgUrl).catch(() => '#D97757');
  averageColorCache.set(imgUrl, pending);

  if (averageColorCache.size > 40) {
    const oldest = averageColorCache.keys().next().value;
    if (oldest) averageColorCache.delete(oldest);
  }

  return pending;
}
