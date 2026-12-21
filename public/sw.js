/* Roadmap Hub service worker.
 *
 * - On install: precache the home page, every /learn/<course> page it links to,
 *   and the JS/CSS/font files those pages need → whole app works offline.
 * - Pages: network-first (fresh content when online), cached copy when offline/slow.
 * - /_next/static/*: cache-first (filenames are content-hashed).
 * - Everything else same-origin (icons, manifest, images): stale-while-revalidate.
 *
 * Progress, notes and ticks live in localStorage, so they work offline as-is.
 * Bump VERSION to force a clean re-precache.
 */
const VERSION = "v1";
const PAGES = `rh-pages-${VERSION}`;
const ASSETS = `rh-assets-${VERSION}`;
const MAX_ASSETS = 400;
const NAV_TIMEOUT_MS = 4000;

const ORIGIN = self.location.origin;

/** /learn/seo/, /learn/seo.html and /learn/seo all share one cache key. */
function normalize(pathname) {
  let path = pathname.replace(/\.html$/, "");
  if (path.length > 1) path = path.replace(/\/+$/, "");
  return path || "/";
}

function pageKey(pathname) {
  return new Request(ORIGIN + normalize(pathname));
}

const isHtml = (response) => (response.headers.get("content-type") || "").includes("text/html");

/** Redirected responses can't be served for navigations; rebuild a plain one. */
async function clean(response) {
  if (!response.redirected) return response;
  const body = await response.blob();
  const headers = new Headers();
  headers.set("content-type", response.headers.get("content-type") || "text/html; charset=utf-8");
  return new Response(body, { status: response.status, statusText: response.statusText, headers });
}

async function trim(cache, max) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i += 1) await cache.delete(keys[i]);
}

/** Find /_next/static/... URLs inside HTML / CSS (including Next's relative chunk refs). */
function findAssets(text) {
  const found = new Set();
  const pattern = /(?:\/_next\/)?static\/(?:chunks|media|css)\/[^"'\\\s)<>?]+/g;
  for (const match of text.matchAll(pattern)) {
    const path = match[0].startsWith("/_next/") ? match[0] : `/_next/${match[0]}`;
    found.add(path);
  }
  return [...found];
}

async function cacheAsset(path, seen) {
  if (seen.has(path)) return;
  seen.add(path);
  const cache = await caches.open(ASSETS);
  const request = new Request(ORIGIN + path);
  let response = await cache.match(request);
  if (!response) {
    response = await fetch(request);
    if (!response.ok) return;
    await cache.put(request, response.clone());
  }
  if (path.endsWith(".css")) {
    const css = await response.clone().text();
    await Promise.allSettled(findAssets(css).map((asset) => cacheAsset(asset, seen)));
  }
}

async function cachePage(path, seen) {
  const response = await fetch(path, { credentials: "same-origin" });
  if (!response.ok) return "";
  const page = await clean(response);
  if (!isHtml(page)) return "";
  const html = await page.clone().text();
  const cache = await caches.open(PAGES);
  await cache.put(pageKey(new URL(response.url).pathname), page);
  await Promise.allSettled(findAssets(html).map((asset) => cacheAsset(asset, seen)));
  return html;
}

async function precache() {
  const seen = new Set();
  const home = await cachePage("/", seen);
  const courses = [...new Set([...home.matchAll(/href="(\/learn\/[a-z0-9-]+)\/?"/g)].map((m) => m[1]))];
  await Promise.allSettled(courses.map((path) => cachePage(path, seen)));
  await Promise.allSettled(
    ["/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png"].map(
      async (path) => {
        const cache = await caches.open(ASSETS);
        const response = await fetch(path);
        if (response.ok) await cache.put(new Request(ORIGIN + path), response);
      },
    ),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([PAGES, ASSETS]);
      for (const name of await caches.keys()) {
        if (name.startsWith("rh-") && !keep.has(name)) await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

async function handleNavigate(request, url) {
  const cache = await caches.open(PAGES);
  const key = pageKey(url.pathname);
  const cached = await cache.match(key);

  const network = fetch(request).then(async (response) => {
    if (response.ok && isHtml(response)) {
      await cache.put(key, await clean(response.clone()));
    }
    return response;
  });

  if (cached) {
    // Online → fresh page. Offline or slower than the timeout → cached copy.
    return Promise.race([
      network.catch(() => cached),
      new Promise((resolve) => setTimeout(() => resolve(cached), NAV_TIMEOUT_MS)),
    ]);
  }

  try {
    return await network;
  } catch {
    const home = await cache.match(pageKey("/"));
    if (home) return home;
    return new Response("অফলাইন — ইন্টারনেট সংযোগ নেই এবং এই পাতা এখনো সংরক্ষিত হয়নি।", {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSETS);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
    await trim(cache, MAX_ASSETS);
  }
  return response;
}

async function staleWhileRevalidate(request, event) {
  const cache = await caches.open(ASSETS);
  const cached = await cache.match(request);
  const refresh = fetch(request)
    .then(async (response) => {
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })
    .catch(() => undefined);
  if (cached) {
    event.waitUntil(refresh);
    return cached;
  }
  return (await refresh) || Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== ORIGIN) return;
  if (url.pathname === "/sw.js") return;
  if (request.headers.get("RSC")) return;

  if (request.mode === "navigate") {
    event.respondWith(handleNavigate(request, url));
  } else if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request));
  } else {
    event.respondWith(staleWhileRevalidate(request, event));
  }
});
