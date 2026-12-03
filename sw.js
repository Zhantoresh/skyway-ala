// SkyWay ALA service worker (hand-written).
// The build step (vite.config.js) replaces two placeholders:
//   __BUILD_VERSION__  — a hash of all built files: every deploy gets a new cache
//   __PRECACHE_URLS__  — every file of the build (JS, CSS, fonts, icons, offline.html)
//
// Strategies:
//   app shell (index.html + built files)   cache-first, pre-cached at install
//   page navigations                       cached index.html (hash routes) → offline.html as the last resort
//   live data: weather, exchange rates     network-first, falls back to the last cached answer
//   map tiles (OpenStreetMap)              cache-first, max 300 tiles
//   Firebase / Google APIs, radar          never cached here (Firestore has its own offline cache,
//                                          and an old radar picture would be misleading)
const VERSION = "5cf77ca3db";
const PRECACHE_URLS = [
  "assets/AboutPage-FyCql9ME.js",
  "assets/BoardingPassPage-BRb3CVU8.js",
  "assets/BookingPage-G0V3okI0.js",
  "assets/CalendarPage-ChgFpAo0.js",
  "assets/DashboardPage-Dkb5oAZ4.js",
  "assets/FavoritesPage-DYgVvHzQ.js",
  "assets/FollowPage-CEm_ewAl.js",
  "assets/Icon-DofPGQOc.js",
  "assets/JoinTripPage-Ci8gEAci.js",
  "assets/MyBookingsPage-BVaIYxCy.js",
  "assets/OfflinePage-BUZDrnYA.js",
  "assets/ProfileLayout-DgtRx83w.js",
  "assets/ProfileOverview-Ce2SwIvn.js",
  "assets/RadarPage-BssGLyxT.js",
  "assets/SavedPage-DSq3LBQK.js",
  "assets/SettingsPage-C23ubXOh.js",
  "assets/TripDetailsPage-BmdLPTxf.js",
  "assets/TripFormPage-BHynPFRL.js",
  "assets/TripsPage-p3qZBy-w.js",
  "assets/app-BupB9KgV.js",
  "assets/cache-CE8dMKrc.js",
  "assets/calendar-CbRf6pqr.js",
  "assets/firebase-CJM0rFWW.js",
  "assets/golos-text-cyrillic-400-normal-BwL4n7Pb.woff",
  "assets/golos-text-cyrillic-400-normal-C7us6pn1.woff2",
  "assets/golos-text-cyrillic-500-normal-BSLQUuP1.woff2",
  "assets/golos-text-cyrillic-500-normal-hXinzVVQ.woff",
  "assets/golos-text-cyrillic-700-normal-BKmY45Ip.woff2",
  "assets/golos-text-cyrillic-700-normal-ClsrbE7_.woff",
  "assets/golos-text-cyrillic-ext-400-normal-Bo67NYBq.woff2",
  "assets/golos-text-cyrillic-ext-400-normal-D592xEk3.woff",
  "assets/golos-text-cyrillic-ext-500-normal-CLsu_eDI.woff2",
  "assets/golos-text-cyrillic-ext-500-normal-InHNvB7v.woff",
  "assets/golos-text-cyrillic-ext-700-normal-D3ZaBy6G.woff2",
  "assets/golos-text-cyrillic-ext-700-normal-DPkDx3rk.woff",
  "assets/golos-text-latin-400-normal-Coi1FYaD.woff2",
  "assets/golos-text-latin-400-normal-DOuJOmdK.woff",
  "assets/golos-text-latin-500-normal-BQo4s7Kn.woff",
  "assets/golos-text-latin-500-normal-BznAvurO.woff2",
  "assets/golos-text-latin-700-normal-CxmN_Nfd.woff2",
  "assets/golos-text-latin-700-normal-DAuVRgMH.woff",
  "assets/index-B0BGs_HP.js",
  "assets/index-vWXZxhN8.css",
  "assets/leaflet-2Mb_XsVl.js",
  "assets/leaflet-vh-t_kPv.css",
  "assets/martian-mono-cyrillic-500-normal-CQ32KwDP.woff",
  "assets/martian-mono-cyrillic-500-normal-DejhKr-t.woff2",
  "assets/martian-mono-latin-500-normal-BWC8e-kx.woff2",
  "assets/martian-mono-latin-500-normal-BsOs1ffX.woff",
  "assets/react-C8423BLb.js",
  "assets/rolldown-runtime-Dl_DZoUm.js",
  "assets/schedule-BlCib316.js",
  "assets/state-EShk0J1N.js",
  "assets/useTranslation-C2pqOgoe.js",
  "assets/useTrips-CceueLL8.js",
  "favicon.svg",
  "icons/apple-touch-icon.png",
  "icons/badge-96.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-512.png",
  "index.html",
  "manifest.webmanifest",
  "offline.html"
];

const PREFIX = "skyway";
const SHELL_CACHE = `${PREFIX}-shell-${VERSION}`;
const DATA_CACHE = `${PREFIX}-data-v1`;
const TILE_CACHE = `${PREFIX}-tiles-v1`;
const CURRENT_CACHES = [SHELL_CACHE, DATA_CACHE, TILE_CACHE];

const BASE = new URL("./", self.location).href;
const INDEX_URL = new URL("index.html", BASE).href;
const OFFLINE_URL = new URL("offline.html", BASE).href;

const DATA_HOSTS = ["api.open-meteo.com", "cdn.jsdelivr.net", "latest.currency-api.pages.dev"];
const TILE_HOST = /(^|\.)tile\.openstreetmap\.org$/;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: "reload" })))),
  );
  // no skipWaiting(): a new version waits until the passenger presses "Update" in the banner
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name.startsWith(PREFIX) && !CURRENT_CACHES.includes(name)).map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    event.respondWith(request.mode === "navigate" ? appShell(request) : cacheFirst(request, SHELL_CACHE));
    return;
  }
  if (DATA_HOSTS.includes(url.hostname)) {
    event.respondWith(networkFirst(request));
    return;
  }
  if (TILE_HOST.test(url.hostname)) {
    event.respondWith(cacheFirst(request, TILE_CACHE, 300));
  }
  // everything else (Firebase, Google sign-in, radar APIs): straight to the network
});

async function appShell(request) {
  const cached = await caches.match(INDEX_URL, { ignoreSearch: true, ignoreVary: true });
  if (cached) return cached;
  try {
    return await fetch(request);
  } catch {
    return (await caches.match(OFFLINE_URL, { ignoreVary: true })) ?? new Response("Offline", { status: 503 });
  }
}

// built files have hashes in their names, so a cached copy is always correct
async function cacheFirst(request, cacheName, maxEntries = 80) {
  const cached = await caches.match(request, { ignoreSearch: cacheName === SHELL_CACHE, ignoreVary: true });
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok || response.type === "opaque") {
      const cache = await caches.open(cacheName);
      await cache.put(request, response.clone());
      trim(cache, maxEntries);
    }
    return response;
  } catch {
    return Response.error();
  }
}

// fresh data when online; the last saved answer when offline
async function networkFirst(request) {
  const cache = await caches.open(DATA_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    trim(cache, 60);
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreVary: true });
    return cached ?? Response.error();
  }
}

async function trim(cache, maxEntries) {
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - maxEntries))) await cache.delete(key);
}

// clicking a system notification opens (or focuses) the app on the right page
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const link = event.notification.data?.link ?? "";
  const target = `${BASE}#${link || "/"}`;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const existing = windows.find((client) => client.url.startsWith(BASE));
      if (existing) {
        await existing.focus();
        return existing.navigate(target);
      }
      return self.clients.openWindow(target);
    })(),
  );
});
