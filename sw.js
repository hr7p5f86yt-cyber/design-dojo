/* オフライン用キャッシュ。ファイルを更新したら VERSION を上げる */
const VERSION = 'dd-v1.4.0';
const CORE = [
  './', 'index.html', 'style.css', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-512.png',
  'js/app.js', 'js/ai.js', 'js/samples.js', 'js/lessons.js', 'js/textbook.js', 'js/textbook-figs.js', 'js/illust.js', 'js/drills.js',
  'js/editor-core.js', 'js/vector-ops.js', 'js/editor.js', 'js/review.js', 'js/analyze.js', 'js/settings.js',
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== 'dd-fonts').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.hostname === 'generativelanguage.googleapis.com') return; // AIは常にネット
  if (url.hostname.includes('fonts.g')) { // フォントは一度取れたら保存
    e.respondWith(caches.open('dd-fonts').then(async c => {
      const hit = await c.match(e.request); if (hit) return hit;
      const res = await fetch(e.request); if (res.ok || res.type === 'opaque') c.put(e.request, res.clone()); return res;
    }));
    return;
  }
  if (url.origin === location.origin) { // 自分のファイル：ネット優先、だめならキャッシュ
    e.respondWith(fetch(e.request).then(res => {
      const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })));
  }
});
