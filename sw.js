const CACHE_NAME = 'bluedot-v90';
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=89',
  './raw_decoder.js',
  './webgl_engine.js?v=90',
  './inpaint_engine.js',
  './layer_compositor.js?v=87',
  './bluedot_ai.js?v=86',
  './i18n.js?v=90',
  './app.js?v=90',
  './video_webgl.js?v=90',
  './video_exporter.js?v=86',
  './vendor/mediabunny/mediabunny.min.mjs',
  './video_app.js?v=90',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (event.request.headers && event.request.headers.has('range')) return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    // Network-first for the app shell: a deploy must win over the cached HTML,
    // otherwise the page keeps loading old scripts. Cache is the offline fallback.
    event.respondWith(
      fetch(event.request).then((response) => {
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', clone)).catch(() => {});
        return response;
      }).catch(() => caches.match('./index.html').then((cached) => cached || caches.match('./')))
    );
    return;
  }

  // Stale-while-revalidate for static assets: instant offline-first load,
  // while silently refreshing cached JS/CSS/manifest in the background.
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(event.request).then((cached) => {
        const networkFetch = fetch(event.request).then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            cache.put(event.request, response.clone()).catch(() => {});
          }
          return response;
        }).catch(() => cached);
        return cached || networkFetch;
      })
    )
  );
});
