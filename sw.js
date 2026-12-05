/* Service worker Lumbung Rukun.
   - Halaman dan file sendiri: jaringan dulu (selalu versi terbaru), cadangan dari cache saat offline.
   - Pustaka Firebase (gstatic, berversi): cache dulu agar aplikasi tetap bisa dibuka offline.
   - Permintaan data Firebase (Firestore, Auth) TIDAK disentuh sama sekali. */
const CACHE = "lumbung-rukun-v1";
const SHELL = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Pustaka Firebase berversi: cache dulu
  if (url.origin === "https://www.gstatic.com" && url.pathname.includes("/firebasejs/")) {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }))
    );
    return;
  }

  // File milik sendiri: jaringan dulu, cache saat offline
  if (url.origin === self.location.origin) {
    e.respondWith(
      fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req).then(hit => hit || (req.mode === "navigate" ? caches.match("index.html") : undefined)))
    );
  }
  // selain itu (Firestore, Auth, dll): biarkan langsung ke jaringan
});
