/* Hi-Tech service worker: shell cached for a network blip, cloud data never cached.
   Bump SHELL_VERSION when the shell changes so old copies are dropped. */
const SHELL_VERSION = 'hitech-shell-v71';
const SHELL = ['./', './index.html', './manifest.json',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL_VERSION).then(c => c.addAll(SHELL)).catch(() => {}));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== SHELL_VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // never cache or intercept the shared data
  if (url.hostname.indexOf('firebasedatabase') >= 0 || url.pathname.indexOf('doc2.json') >= 0) return;
  if (url.origin !== location.origin) return;

  // pages: network first, so a new build always arrives; cache only as a fallback
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(SHELL_VERSION).then(c => c.put('./index.html', copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  // static files: cache first
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(SHELL_VERSION).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    }))
  );
});
