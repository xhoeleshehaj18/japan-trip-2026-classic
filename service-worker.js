"use strict";

const VERSION = "2026.08.30-1";
const CACHE_PREFIX = "japan-trip-2026";
const PRECACHE = `${CACHE_PREFIX}-precache-${VERSION}`;
const PAGES = `${CACHE_PREFIX}-pages-${VERSION}`;
const STATIC = `${CACHE_PREFIX}-static-${VERSION}`;
const MAP_TILES = `${CACHE_PREFIX}-osm-tiles-${VERSION}`;
const APP_SHELL = new URL("./index.html", self.registration.scope).href;
const OFFLINE_PAGE = new URL("./offline.html", self.registration.scope).href;
const MAX_STATIC_ENTRIES = 160;
const MAX_TILE_ENTRIES = 96;

// Every entry is local to this site's scope. The required shell is cached
// atomically; richer media is best-effort so one missing photo cannot prevent
// the offline app from installing.
const toScopedUrls = (paths) => paths.map((path) => new URL(path, self.registration.scope).href);
const REQUIRED_PRECACHE_URLS = toScopedUrls([
  "./index.html",
  "./trip.enc.json",
  "./offline.html",
  "./manifest.webmanifest",
  "./japan_trip_features.css",
  "./japan_trip_features.js",
  "./japan_trip_map_data.js",
  "./vendor/leaflet/leaflet.css",
  "./vendor/leaflet/leaflet.js",
  "./japan_trip_assets/icon-192.png"
]);
const OPTIONAL_PRECACHE_URLS = toScopedUrls([
  "./vendor/leaflet/images/marker-icon.png",
  "./vendor/leaflet/images/marker-icon-2x.png",
  "./vendor/leaflet/images/marker-shadow.png",
  "./japan_trip_assets/icon-512.png",
  "./japan_trip_assets/apple-touch-icon.png",
  "./japan_trip_assets/hero-route-2026.png",
  "./japan_trip_assets/hero-route-2026.webp",
  "./japan_trip_assets/todaiji-daibutsuden.webp",
  "./japan_trip_food/ajinoya.jpg",
  "./japan_trip_food/bubba-gump.jpg",
  "./japan_trip_food/daikokuya-tempura.jpg",
  "./japan_trip_food/ginza-kagari.jpg",
  "./japan_trip_food/gion-duck-noodles.jpg",
  "./japan_trip_food/gyukatsu-motomura.jpg",
  "./japan_trip_food/hyotan-gyoza.jpg",
  "./japan_trip_food/kappe-tei.jpg",
  "./japan_trip_food/mario-cafe.jpg",
  "./japan_trip_food/shizuka-nara.jpg",
  "./japan_trip_food/sushi-kuni.jpg",
  "./japan_trip_food/tonkatsu-maisen.jpg",
  "./japan_trip_food/tonkatsu-yamabe.jpg",
  "./japan_trip_food/torikita.jpg",
  "./japan_trip_food/ueshima-coffee.jpg",
  "./japan_trip_food/uobei-shibuya.jpg",
  "./japan_trip_food/yokaro.jpg"
]);

async function precacheUrl(cache, url) {
  const response = await fetch(new Request(url, { cache: "reload" }));
  if (!response.ok) throw new Error(`Unable to precache ${url}: HTTP ${response.status}`);
  await cache.put(url, response);
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(PRECACHE);
    await Promise.all(REQUIRED_PRECACHE_URLS.map((url) => precacheUrl(cache, url)));
    await Promise.allSettled(OPTIONAL_PRECACHE_URLS.map((url) => precacheUrl(cache, url)));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  const currentCaches = new Set([PRECACHE, PAGES, STATIC, MAP_TILES]);
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(`${CACHE_PREFIX}-`) && !currentCaches.has(key))
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function trimCache(cacheName, maximumEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maximumEntries) return;
  await Promise.all(keys.slice(0, keys.length - maximumEntries).map((request) => cache.delete(request)));
}

async function networkFirstPage(request) {
  const cache = await caches.open(PAGES);
  try {
    const response = await fetch(request);
    if (!response.ok) throw new Error(`Navigation failed with HTTP ${response.status}`);
    await cache.put(request, response.clone());
    return response;
  } catch {
    return (await cache.match(request, { ignoreSearch: true }))
      || (await caches.match(APP_SHELL, { ignoreSearch: true }))
      || (await caches.match(OFFLINE_PAGE, { ignoreSearch: true }))
      || Response.error();
  }
}

async function cacheFirst(request, cacheName, maximumEntries) {
  const cached = await caches.match(request, { ignoreSearch: true });
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok || response.type === "opaque") {
    const cache = await caches.open(cacheName);
    await cache.put(request, response.clone());
    await trimCache(cacheName, maximumEntries);
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const isOsmTile = /(^|\.)tile\.openstreetmap\.org$/i.test(url.hostname);
  if (isOsmTile) {
    event.respondWith(cacheFirst(request, MAP_TILES, MAX_TILE_ENTRIES));
    return;
  }

  if (url.origin !== self.location.origin) return;

  const isHtml = request.mode === "navigate" || request.destination === "document" || url.pathname.endsWith(".html");
  if (isHtml) {
    event.respondWith(networkFirstPage(request));
    return;
  }

  event.respondWith(cacheFirst(request, STATIC, MAX_STATIC_ENTRIES));
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }
  if (event.data?.type === "CLEAR_RUNTIME_CACHES") {
    event.waitUntil(Promise.all([PAGES, STATIC, MAP_TILES].map((name) => caches.delete(name))));
  }
});
