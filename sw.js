/* InOMS service worker: keeps the app installable and loads the shell offline.
   Live data (Firebase) is never cached here. */
const SHELL = 'inoms-shell-v2', META = 'inoms-meta';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'])).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== SHELL && k !== META).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;           // Firebase and CDNs go straight to the network

  if (u.pathname.endsWith('/manifest.webmanifest')) {                        // branded manifest written by the page
    e.respondWith(
      caches.open(META).then(c => c.match('manifest.webmanifest')).then(m =>
        m || fetch(r))
    );
    return;
  }

  if (r.mode === 'navigate') {                                               // network first, cached shell when offline
    e.respondWith(
      fetch(r).then(res => {
        const copy = res.clone();
        caches.open(SHELL).then(c => c.put('./', copy));
        return res;
      }).catch(() => caches.match('./'))
    );
  }
});
