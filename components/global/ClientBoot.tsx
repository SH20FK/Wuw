'use client';
import { useMusic } from '@/hooks/useMusic';

/**
 * Boots the ListenBrainz now-playing polling. The accent colour is applied by
 * AccentSplash (and by the inline script in the document head before first paint).
 */
export function ClientBoot() {
  useMusic();
  return null;
}