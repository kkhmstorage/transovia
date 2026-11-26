// Keeps the app itself available offline. Business data is handled by Firestore's own offline cache.
const CACHE = 'transovia-v1';
const SHELL = ['./', 'index.html', 'styles.css', 'firebase-config.js', 'js/main.js', 'js/store.js', 'js/util.js', 'js/ui.js', 'js/common.js', 'js/views1.js', 'js/views2.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'js/vendor/qrcode.js', 'track.html'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const cacheable = u.origin === location.origin || /gstatic\.com\/firebasejs|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(u.href);
  if (!cacheable || /firestore\.googleapis|identitytoolkit|securetoken/.test(u.href)) return;
  // network first for our own files (so updates arrive), cache fallback when offline
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(ca => ca.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: u.pathname.endsWith('track.html') })));
});
