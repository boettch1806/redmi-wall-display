import { useEffect, useState } from 'react';
import { resolveMediaUrl } from '../lib/coverArt.js';

export function useAuthedImage(haUrl, haToken, entityPicture) {
  const [src, setSrc] = useState(null);

  useEffect(() => {
    const resolved = resolveMediaUrl(haUrl, entityPicture);
    if (!resolved) {
      setSrc(null);
      return undefined;
    }

    if (resolved.mode === 'direct') {
      setSrc(resolved.src);
      return undefined;
    }

    const controller = new AbortController();
    let objectUrl;
    let cancelled = false;

    const applyFallback = () => {
      if (cancelled) return;
      setSrc(resolved.hasMediaToken ? resolved.src : null);
    };

    (async () => {
      try {
        const response = await fetch(resolved.src, {
          headers: haToken ? { Authorization: `Bearer ${haToken}` } : undefined,
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          signal: controller.signal,
        });
        if (!response.ok) {
          applyFallback();
          return;
        }
        const blob = await response.blob();
        objectUrl = URL.createObjectURL(blob);
        if (!cancelled) setSrc(objectUrl);
      } catch (err) {
        if (err?.name === 'AbortError') return;
        applyFallback();
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [haUrl, haToken, entityPicture]);

  return src;
}
