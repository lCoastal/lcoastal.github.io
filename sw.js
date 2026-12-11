// Keeps a copy of the toolkit so it opens without internet.
// Online, the page always comes fresh from the site (and the copy is updated); offline, the copy is used.
// The page registers this file (see src/shell/js/19-startup.js). Changing CACHE throws old copies away.
const CACHE = "pt-offline-1";
const PAGE = new URL("./", self.location).href;

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.add(PAGE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  // only opening the toolkit itself (index.html, with or without ?query); everything else goes straight to the network
  if (req.method !== "GET" || req.mode !== "navigate") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !(url.pathname === new URL(PAGE).pathname || url.pathname.endsWith("/index.html"))) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put(PAGE, copy)));
        }
        return res;
      })
      .catch(() => caches.match(PAGE).then((r) => r || Response.error())),
  );
});
