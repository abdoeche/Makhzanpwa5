// ══════════════════════════════════════════════
// مخزوني — Service Worker v2
// غيّر CACHE_VERSION عند كل نشر جديد
// ══════════════════════════════════════════════
const CACHE_VERSION = 'mkhzni-v3.0.0';
const CACHE_NAME = `mkhzni-cache-${CACHE_VERSION}`;

// App Shell — مسارات مطلقة (تبدأ بـ /) لتتطابق مع scope=/
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-72.png',
  '/icons/icon-96.png',
  '/icons/icon-128.png',
  '/icons/icon-144.png',
  '/icons/icon-152.png',
  '/icons/icon-192.png',
  '/icons/icon-384.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-192.png',
  '/icons/icon-maskable-512.png'
];

// ── INSTALL ──────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

// ── ACTIVATE: حذف الكاشات القديمة ────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k.startsWith('mkhzni-cache-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// ── FETCH: Cache-First + Stale-While-Revalidate ──
self.addEventListener('fetch', (event) => {
  // فقط GET
  if (event.request.method !== 'GET') return;

  // فقط نفس النطاق (same-origin)
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      // دائماً حاول تحديث الكاش من الشبكة في الخلفية
      const networkPromise = fetch(event.request)
        .then((res) => {
          if (res && res.status === 200 && res.type !== 'opaque') {
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, res.clone()));
          }
          return res;
        })
        .catch(() => {
          // أوفلاين: للصفحات أعد index.html
          if (event.request.mode === 'navigate') {
            return caches.match('/index.html');
          }
          return Response.error();
        });

      // إن وُجد في الكاش: أعده فوراً (سرعة) والشبكة تحدّث في الخلفية
      // إن لم يوجد: انتظر الشبكة
      return cached || networkPromise;
    })
  );
});

// ── رسائل من الصفحة ───────────────────────────
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
