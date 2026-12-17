// Keeps a copy of the toolkit so it opens without internet.
// The page: online it always comes fresh from the site (and the copy is updated); offline, the copy is used.
// The pictures (src/images/...?v=<hash>): kept from the first visit, and whenever the page lists new ones.
//   A changed picture gets a new ?v=, so a kept copy is never out of date; ones the page stops listing are dropped.
// The page registers this file (see src/shell/js/19-startup.js). Changing CACHE throws old copies away.
const CACHE = "pt-offline-2";
const PAGE = new URL("./", self.location).href;
const IMG_DIR = new URL("src/images/", self.location).pathname;

// keep the page, then every picture it lists that isn't kept yet; drop pictures it no longer lists
async function keep(res) {
  const c = await caches.open(CACHE);
  const text = await res.clone().text();
  await c.put(PAGE, res);
  const want = new Set(
    [...text.matchAll(/"(src\/images\/[^"?]+\?v=[0-9a-f]+)"/g)].map((m) => new URL(m[1], PAGE).href),
  );
  const have = new Set((await c.keys()).map((r) => r.url).filter((u) => u !== PAGE));
  await Promise.all([...have].filter((u) => !want.has(u)).map((u) => c.delete(u)));
  const missing = [...want].filter((u) => !have.has(u));
  // a few at a time; a picture that fails now is tried again next visit
  for (let i = 0; i < missing.length; i += 16)
    await Promise.all(
      missing.slice(i, i + 16).map((u) =>
        fetch(u)
          .then((r) => r.ok && c.put(u, r))
          .catch(() => {}),
      ),
    );
}

self.addEventListener("install", (e) => {
  e.waitUntil(
    fetch(PAGE, { cache: "no-cache" })
      .then((res) => res.ok && keep(res))
      .catch(() => {})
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
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // a picture: the kept copy if there is one, else the network
  if (url.pathname.startsWith(IMG_DIR)) {
    e.respondWith(caches.open(CACHE).then((c) => c.match(req).then((r) => r || fetch(req))));
    return;
  }
  // opening the toolkit itself (index.html, with or without ?query); everything else goes straight to the network
  if (
    req.mode !== "navigate" ||
    !(url.pathname === new URL(PAGE).pathname || url.pathname.endsWith("/index.html"))
  )
    return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) e.waitUntil(keep(res.clone()));
        return res;
      })
      .catch(() => caches.match(PAGE).then((r) => r || Response.error())),
  );
});
