// Tunza PWA Service Worker
const CACHE_NAME = 'tunza-cache-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Let network requests pass through normally for video playback & API calls
  if (event.request.url.includes('/api/') || event.request.url.includes('youtube') || event.request.url.includes('vimeo')) {
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request).catch(() => cached);
    })
  );
});
