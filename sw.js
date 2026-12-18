// غيّري رقم النسخة كل ما تعدّلي في اللعبة عشان المستخدمين ياخدوا التحديث
const CACHE = 'neon-arena-v1';
const PEERJS = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
const FILES = [
  './', './index.html', './manifest.json',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(async c => {
      await c.addAll(FILES);
      try { await c.add(PEERJS); } catch (_) {}   // مكتبة اللعب أونلاين
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const mine = url.origin === location.origin || req.url === PEERJS;
  if (!mine) return; // باقي الطلبات (QR، سيرفر الأونلاين) تعدّي عادي

  // الصفحة نفسها: جرّبي النت الأول عشان التحديثات توصل، ولو مفيش نت استخدمي النسخة المحفوظة
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }
  // باقي الملفات: من الكاش بسرعة وتتحدّث في الخلفية
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
