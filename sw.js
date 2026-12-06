/**
 * MGIT PYQ Hub - Service Worker (Feature 1)
 * Strategy:
 * - Network-first for documents, scripts and styles so a deploy is picked up
 *   on the next load instead of being one refresh behind.
 * - Cache-first with a background refresh for images, fonts and the manifest.
 * - Cached shell fallback when the network is unavailable.
 * - External Drive, Gemini and Tally requests always go straight to the network.
 */

const CACHE_NAME = 'mgit-hub-v2026.12.06-fee6ff3';

const STATIC_ASSETS = [
  './',
  'index.html',
  'style.css',
  'party-celebration.css',
  'css/theme-dark.css',
  'css/study-library.css',
  'theme.js',
  'app.js',
  'party-celebration.js',
  'scope-map.js',
  'rich-text.js',
  'mascot.js',
  'activity-tracker.js',
  'practice-runner.js',
  'pwa-install.js',
  'data/pyq-runtime.js',
  'data/semesters-catalog.js',
  'notes-content-index.js',
  'manifest.webmanifest',
  'assets/icons/icon.svg'
];

const CORE_SHELL_URLS = new Set([
  './',
  'index.html',
  'style.css',
  'party-celebration.css',
  'css/theme-dark.css',
  'css/study-library.css',
  'app.js',
  'party-celebration.js',
  'scope-map.js',
  'data/pyq-runtime.js',
  'data/semesters-catalog.js',
  'notes-content-index.js'
]);

const NETWORK_FIRST_DESTINATIONS = new Set(['document', 'script', 'style']);

// Install Event
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      const results = await Promise.allSettled(
        STATIC_ASSETS.map(async (url) => {
          await cache.add(url);
          return url;
        })
      );
      results.forEach((res, idx) => {
        if (res.status === 'rejected') {
          const failedUrl = STATIC_ASSETS[idx];
          if (CORE_SHELL_URLS.has(failedUrl)) {
            throw res.reason;
          }
          console.warn('[SW Optional Precache Failed]', failedUrl, res.reason);
        }
      });
    })
  );
});

// Activate Event
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.map((key) => (key.startsWith('mgit-hub-') && key !== CACHE_NAME ? caches.delete(key) : undefined))
      ))
      .then(() => self.clients.claim())
  );
});

function cachePut(request, response) {
  if (!response || response.status !== 200 || response.type !== 'basic') {
    return response;
  }
  const copy = response.clone();
  caches.open(CACHE_NAME)
    .then((cache) => cache.put(request, copy))
    .catch(() => { /* Cache quota or opaque response - ignore. */ });
  return response;
}

function networkFirst(event) {
  return fetch(event.request)
    .then((response) => cachePut(event.request, response))
    .catch(() => caches.match(event.request).then((cached) => {
      if (cached) return cached;
      if (event.request.mode === 'navigate') return caches.match('index.html');
      return Response.error();
    }));
}

function cacheFirst(event) {
  return caches.match(event.request).then((cached) => {
    if (cached) {
      // Refresh in the background for the next visit.
      fetch(event.request)
        .then((response) => cachePut(event.request, response))
        .catch(() => { /* Offline - keep the cached copy. */ });
      return cached;
    }
    return fetch(event.request).then((response) => cachePut(event.request, response));
  });
}

// Fetch Event
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // 1. Bypass the SW for external APIs, Google Drive, Gemini and Tally.
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/') ||
    url.hostname.includes('drive.google.com') ||
    url.hostname.includes('generativelanguage.googleapis.com') ||
    url.hostname.includes('tally.so')
  ) {
    return;
  }

  // 1.5 Solution datasets and JSON data: always network first so updates load instantly
  if (url.pathname.includes('/data/solutions/') || url.pathname.includes('/solutions/') || url.pathname.endsWith('.json')) {
    event.respondWith(networkFirst(event));
    return;
  }

  // 2. Navigation and code/assets that ship with a deploy: network first.
  if (event.request.mode === 'navigate' || NETWORK_FIRST_DESTINATIONS.has(event.request.destination)) {
    event.respondWith(networkFirst(event));
    return;
  }

  // 3. Everything else (icons, fonts, manifest): cache first + refresh.
  event.respondWith(cacheFirst(event));
});
