const CACHE = 'kalemat-alyoum-ar-v67';
const PREFIX = 'kalemat-alyoum-ar-';
const LEGACY = ['kalemat-v35'];
function isOwnCache(k) { return (k.startsWith(PREFIX) || LEGACY.indexOf(k) !== -1) && k !== CACHE; }
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './data-words.js',
  './data-defs.js',
  './data-daily-extra.js',
  './data-practice-extra.js',
  './data-guesses.js',
  './data-guesses-b.js',
  './data-guesses-c.js',
  './data-anagrams.js',
  './data-anagrams-extra.js',
  './data-common.js',
  './core.js',
  './game-wordle.js',
  './game-define.js',
  './game-anagram.js',
  './game-missing.js',
  './data-ladders.js',
  './data-ladders-extra.js',
  './game-ladder.js',
  './app.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter(isOwnCache).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// شريط التحديث في الصفحة يطلب التفعيل: اللاعب هو اللي يقرر وقت التحديث
self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) return c.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('./');
    })
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then((hit) => {
      if (hit) return hit;
      return fetch(e.request).then((res) => {
        if (res.ok && (e.request.url.startsWith(self.location.origin) || e.request.url.includes('fonts.g'))) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      }).catch(() => new Response('offline', { status: 504, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
    })
  );
});
