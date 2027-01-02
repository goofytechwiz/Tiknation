const CACHE = "tiknation-shell-v310";
const CORE = [
  "./",
  "./index.html",
  "./safety-handbook.html",
  "./styles.css?v=20270101-contrast-v2",
  "./contrast.css?v=20270101-accessibility-v4",
  "./kaevoryn-academy.css?v=20261231-live-video-v1",
  "./kaevoryn-academy.js?v=20270101-workshop-join-v1",
  "./kaevoryn-video.js?v=20261231-video-v1",
  "./magic-world.css?v=20261223-age-verification-lock-v1",
  "./nocturne-rebuild.css?v=20270101-v293",
  "./entertainment-world.css?v=20270102-active-destination-v3",
  "./grand-stage-3d.js?v=20270102-interaction-controls-v15",
  "./app.js?v=20270101-live-eligibility-v295",
  "./grand-stage-3d.js?v=20261221-dynamic-lights-v2",
  "./after-dark-3d.js?v=20261223-vip-canvas-bindings-v2",
  "./supabase-config.js",
  "./vendor/supabase.js?v=20261213-global-name-fix",
  "./manifest.json",
  "./tiknation-icon.svg"
];

self.addEventListener("message", event => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => Promise.allSettled(CORE.map(asset => cache.add(asset))))
      .then(results => {
        const failed = results.filter(result => result.status === "rejected").length;
        if (failed) console.warn(`[TikNation] ${failed} optional shell asset(s) could not be cached.`);
        return self.skipWaiting();
      })
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith("tiknation-shell-") && key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const path = url.pathname.toLowerCase();
  if (url.origin !== self.location.origin) return;

  const isHtml = request.mode === "navigate" ||
    path.endsWith("/index.html") ||
    path.endsWith("/tiknation/") ||
    path.endsWith("/tiknation");
  const isAppScript = path.endsWith("/app.js") || path.endsWith("/holovision.js") ||
    path.endsWith("/supabase-config.js");
  const isStylesheet = path.endsWith("/styles.css") || path.endsWith("/magic-world.css") || path.endsWith("/nocturne-rebuild.css") || path.endsWith("/entertainment-world.css");

  // Prefer the newest deployed app shell, while keeping the last good copy offline.
  if (isStylesheet || isHtml || isAppScript) {
    event.respondWith(
      fetch(request, { cache: "no-store" })
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request, { ignoreSearch: true }).then(cached => {
          if (cached) return cached;
          if (isStylesheet) return caches.match("./styles.css");
          if (isAppScript) return caches.match("./app.js");
          return caches.match("./index.html");
        }))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(() => caches.match("./index.html"));
    })
  );
});
