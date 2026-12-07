import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https:",
  "connect-src 'self' https: wss:",
  "worker-src 'self'",
  "manifest-src 'self'",
].join('; ');

function productionHardening() {
  return {
    name: 'production-hardening',
    apply: 'build',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const meta = `<meta http-equiv="Content-Security-Policy" content="${CSP}">`;
        if (html.includes('Content-Security-Policy')) return html;
        return html.replace('<head>', `<head>\n    ${meta}`);
      },
    },
    generateBundle(_options, bundle) {
      const files = new Set([
        './index.html',
        './manifest.json',
        './icon-192.png',
        './icon-512.png',
      ]);
      for (const name of Object.keys(bundle)) {
        if (name === 'sw.js') continue;
        files.add(`./${name}`);
      }
      const precache = [...files];
      const joined = precache.join('|');
      let hash = 0;
      for (let i = 0; i < joined.length; i += 1) {
        hash = Math.imul(31, hash) + joined.charCodeAt(i);
      }
      const cacheName = `wall-${(hash >>> 0).toString(36)}`;
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: serviceWorkerSource(cacheName, precache),
      });
    },
  };
}

function serviceWorkerSource(cacheName, precache) {
  return `const CACHE = ${JSON.stringify(cacheName)};
const PRECACHE = ${JSON.stringify(precache)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          return (
            (await caches.match('./index.html')) ||
            new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
          );
        }
        return new Response('', { status: 504, statusText: 'Offline' });
      })
  );
});
`;
}

export default defineConfig({
  plugins: [react(), productionHardening()],
  base: './',
});
