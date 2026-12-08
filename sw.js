/* Fluus service worker — offline-first app shell */

const CACHE = "fluus-v48";

const SHELL = [
  ".",
  "index.html",
  "css/styles.css",
  "js/main.js",
  "js/i18n.js",
  "js/config.js",
  "js/dom.js",
  "js/icons.js",
  "js/state.js",
  "js/viewState.js",
  "js/persist.js",
  "js/sync.js",
  "js/events.js",
  "js/utils/format.js",
  "js/utils/dates.js",
  "js/utils/period.js",
  "js/utils/words.js",
  "js/ui/toast.js",
  "js/ui/sheets.js",
  "js/ui/theme.js",
  "js/ui/keypad.js",
  "js/ui/tabs.js",
  "js/render/hero.js",
  "js/render/chips.js",
  "js/render/overview.js",
  "js/render/insights.js",
  "js/render/history.js",
  "js/render/shell.js",
  "js/features/addSheet.js",
  "js/features/budget.js",
  "js/features/moveSheet.js",
  "js/features/inbox.js",
  "js/features/pending.js",
  "js/features/accountSheet.js",
  "js/features/categorySheet.js",
  "js/features/settings.js",
  "manifest.webmanifest",
  "icons/icon-192.png?v=2",
  "icons/icon-512.png?v=2",
  "icons/apple-touch-icon.png?v=2",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Google Fonts + jsDelivr (supabase client): stale-while-revalidate
  if (
    url.hostname.includes("fonts.googleapis.com") ||
    url.hostname.includes("fonts.gstatic.com") ||
    url.hostname.includes("cdn.jsdelivr.net")
  ) {
    e.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        const fresh = fetch(req)
          .then((res) => { cache.put(req, res.clone()); return res; })
          .catch(() => cached);
        return cached || fresh;
      })
    );
    return;
  }

  if (url.origin !== location.origin) return;

  // config.js: network-first so key changes apply immediately
  if (url.pathname.endsWith("/config.js")) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // navigations fall back to the app shell when offline
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match("index.html")));
    return;
  }

  // same-origin assets: cache-first, from this version's cache only, so a
  // leftover older cache can never serve stale files
  e.respondWith(
    caches.open(CACHE).then((c) => c.match(req)).then(
      (cached) =>
        cached ||
        fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
    )
  );
});
