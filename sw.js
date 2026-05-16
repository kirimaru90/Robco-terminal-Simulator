// Bump this constant whenever any file in SHELL_URLS changes content.
// The new version's activate handler deletes prior caches;
// the next navigation gets fresh shell.
const CACHE_VERSION = 'robco-v2';

const MARKED_CDN = 'https://cdn.jsdelivr.net/npm/marked/marked.min.js';

const SHELL_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-192-maskable.png',
  './icons/icon-512-maskable.png',
  './suoni/click.mp3',
  './suoni/data_terminal.mp3',
  './suoni/old-typing.mp3',
  './suoni/selection.mp3',
  './suoni/typing.mp3',
  './dati/manifest.json',
  './src/main.js',
  './src/engine/typewriter.js',
  './src/engine/sounds.js',
  './src/engine/keynav.js',
  './src/engine/back-history.js',
  './src/engine/hidden-tape.js',
  './src/engine/login-fictional.js',
  './src/screens/boot.js',
  './src/screens/terminal.js',
  './src/screens/login-fictional.js',
  './src/styles/terminal.css',
];

const OFFLINE_HTML = `<!DOCTYPE html>
<html lang="it">
<head><meta charset="UTF-8"><title>RobCo — Offline</title>
<style>
  body{background:#0a0a0a;color:#33ff00;font-family:'Courier New',Courier,monospace;
       display:flex;align-items:center;justify-content:center;height:100vh;margin:0;
       text-shadow:0 0 5px #33ff00;text-align:center;}
</style></head>
<body><div><h2>ARCHIVIO NON DISPONIBILE OFFLINE</h2><p>RICONNETTERSI ALLA RETE</p></div></body>
</html>`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(async (cache) => {
      await cache.addAll(SHELL_URLS);
      await cache.add(MARKED_CDN).catch(() => {});
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_VERSION);
  const cached = await cache.match(request);
  const networkPromise = fetch(request).then((response) => {
    if (response.ok) cache.put(request, response.clone());
    return response;
  }).catch(() => null);
  return cached || await networkPromise;
}

async function cacheFirstWithOfflineFallback(request) {
  const cache = await caches.open(CACHE_VERSION);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (_) {
    if (request.mode === 'navigate') {
      return new Response(OFFLINE_HTML, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }
    throw _;
  }
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const isContent = url.origin === self.location.origin && url.pathname.startsWith('/dati/');
  event.respondWith(
    isContent ? staleWhileRevalidate(event.request) : cacheFirstWithOfflineFallback(event.request)
  );
});
