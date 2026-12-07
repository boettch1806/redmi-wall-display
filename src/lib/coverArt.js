function hasMediaToken(url) {
  try {
    const parsed = new URL(url);
    return parsed.searchParams.has('token') || parsed.searchParams.has('authSig');
  } catch {
    return false;
  }
}

/**
 * Resolve a Home Assistant entity_picture for an <img> or an authenticated fetch.
 * Absolute URLs are kept as-is. Relative paths are joined to the HA origin.
 * The long-lived token is never written into the URL.
 */
export function resolveMediaUrl(haUrl, entityPicture) {
  if (typeof entityPicture !== 'string') return null;
  const picture = entityPicture.trim();
  if (!picture) return null;

  if (picture.startsWith('//')) {
    const src = `https:${picture}`;
    return { src, mode: 'direct', hasMediaToken: hasMediaToken(src) };
  }

  if (/^https?:\/\//i.test(picture)) {
    let sameHost = false;
    if (haUrl) {
      try {
        sameHost = new URL(picture).origin === new URL(haUrl).origin;
      } catch {
        sameHost = false;
      }
    }
    return {
      src: picture,
      mode: sameHost ? 'ha' : 'direct',
      hasMediaToken: hasMediaToken(picture),
    };
  }

  if (!haUrl) return null;
  const base = String(haUrl).replace(/\/+$/, '');
  const path = picture.startsWith('/') ? picture : `/${picture}`;
  const src = `${base}${path}`;
  return { src, mode: 'ha', hasMediaToken: hasMediaToken(src) };
}
