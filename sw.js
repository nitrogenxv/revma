const VERSION = 'e358ad8c27c21e3b';
const FILES = [["apple-touch-icon.png","sha256-VexAmMrd3OuNUAdwnFMOVDKXvSsWUP/uEztSspxrAfE="],["assets/CanvasPool-BIrmRkK9.js","sha256-Vfyhs7OH+ceoe18aoB7dez9p9Gc3ZvU+g07wM6iWp+E="],["assets/CanvasRenderer-Dn9W0klV.js","sha256-bD7yOCy9ZjnnsUmCEN0CngbCPjSwEgrXo6ngk03bJeU="],["assets/RenderTargetSystem-BfKz3GcK.js","sha256-S0SwT2jtq0z3sqjVprAYW5DSBFTfWLOU/D0/gBuw72c="],["assets/WebGLRenderer-byyzTGTK.js","sha256-1GEyk/b2jEQhrlfprc6Cmu8ElNNjcpzk+LVL6v5aDg8="],["assets/WebGPURenderer-DZJWktP6.js","sha256-1BL6QOin8F4/Eq5RWLWP/BVzXNhH5ciDzRNjraRuEiE="],["assets/boards.worker-DLbVZh2D.js","sha256-g8XM7wewUUpWpAPMaZx1QVJv4AGZmh7zA0KTlMHEytI="],["assets/browserAll-ChhLCXfJ.js","sha256-wBRBI0M13NYf0ExlNhdx9vutMk8pXsMEHhBMkF9ZugM="],["assets/canvasUtils-C6k32_rt.js","sha256-isUWGJjV1ejVKQZXJ4rLLNNeiH9krMEhKzxbjfgBD6k="],["assets/getTexelRangeBoxes-DEcvO04y.js","sha256-Zt1h+1CVruA1JdaM9wR2u9Pz0T4t8tBYolMuxid0Kuo="],["assets/index-CTTK0OwB.js","sha256-iFAynsvooQ8j5TdcmVESnKvHnwzKgtH7m5rMJC8cWtU="],["assets/index-D425XKZB.css","sha256-VBUI9bdhFxEk+p/tKgtjT2k0ko70BYLMZjmj0AYBXoI="],["assets/init-DNb2tPP6.js","sha256-gAsx3jnYMPNBIW9hQzB0Bk9yOHhtQzao/gFY8mp52rQ="],["assets/lab-BSYJ8l3G.js","sha256-9zxHUHqoCS3OfAxYIzdl+C0wfCXaHL4tHEbtGjs7aOM="],["assets/lab-BgDZFEQc.css","sha256-ugG6jyaaMWVRUfvcgZ3g9c/WRwssrLh2g5accF96Zlw="],["assets/webworkerAll-D2kRmI0F.js","sha256-6nQqRuW5eKPB2Ox2HEMaDfvJHDM7fBZ26r7uuBzqcG0="],["daily.json?v=254bbfa5","sha256-JUu/pXxK67JwRGXKzOvYQz3fY4QppQkma5wMhyWZtr4="],["icon-192.png","sha256-Fzk8WtcPfLIEgyIcuLXdnV0UGF8VxmEtt4nK4mlbS9I="],["icon-512.png","sha256-AeGQ5+OeNDEsbsiX6vSvsxcx5G/eEFTAAoD5HSKkANM="],["icon.svg","sha256-wBjklMutq+vU3AojPdh5GD235k4dBe/cYrejQEL/jdA="],["index.html","sha256-GmxqGIS/pUMizIgn73Kwjc5V+pxVg4pFvxNliLgMuD0="],["levels.json?v=0b82a49d","sha256-C4Kkncp6oebk1Jk/W3bl+IWfr4vWB4GWhLh4RQX7RYY="],["manifest.webmanifest","sha256-MECaIR8RJxz0uop04Dzw/ayoxj8CZkslZqoVW1YoaMQ="]];
// The service worker: the whole build in one cache, so the game starts with no network.
//
// Around a reopening, WebKit can have the old and the new worker both at work: either one may be asked for the files of
// either version. So every file a page asks for has its content in its address (assets/ by Vite, the level files by ?v=),
// any worker answers it from any of this game's caches, and the version before the newest is kept.
// The build (vite.config.ts) puts VERSION and FILES ([path, sha256] of every file) in front of this and writes sw.js.
/* global VERSION, FILES */

// The origin is shared with other sites: only caches named like this are ever touched.
const PREFIX = `revma:${registration.scope}:`;
const NAME = PREFIX + VERSION;
const INDEX = new URL('index.html', registration.scope).href;
/** In the cache of every version that has been active: when it last became so. */
const STAMP = new URL('__active', registration.scope).href;
/** The addresses whose content never changes. */
const PINNED = ['assets/', 'levels.json?v=', 'daily.json?v='].map((path) => new URL(path, registration.scope).href);
const LIST = new Set(FILES.map(([path]) => new URL(path, registration.scope).href));

/** All or nothing: every file past the HTTP cache, and each must be the one of this build (not a stale CDN copy). */
async function install() {
  const had = await caches.has(NAME); // never delete a cache that may be in use
  const cache = await caches.open(NAME);
  try {
    await Promise.all(
      FILES.map(async ([path, integrity]) => {
        // A missing file and a wrong one both fail as a bare TypeError: the name of the file goes with it.
        const response = await fetch(path, { cache: 'reload', integrity }).catch((error) => {
          throw new Error(`${path}: ${error.name}`);
        });
        if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
        // Safari refuses a redirected response as the answer to a navigation.
        await cache.put(path, response.redirected ? new Response(response.body, response) : response);
      }),
    );
  } catch (error) {
    if (!had) await caches.delete(NAME);
    throw error;
  }
}

/** Tells every page how filling the cache went: '' or the short name of what went wrong. */
async function tell(error) {
  const offline = !error ? '' : error.name === 'Error' ? error.message : error.name;
  for (const client of await clients.matchAll({ type: 'window', includeUncontrolled: true })) client.postMessage({ offline });
}

// No skipWaiting here: an update waits until the game is closed, or until the page asks for it.
addEventListener('install', (event) => {
  event.waitUntil(
    install().catch(async (error) => {
      await tell(error);
      throw error;
    }),
  );
});

const find = (name, key) => caches.match(key, { cacheName: name, ignoreVary: true }); // never creates a cache
const others = async () => (await caches.keys()).filter((n) => n.startsWith(PREFIX) && n !== NAME);

/** Marks this version's cache as one that was in use just now. */
const stamp = async () => (await caches.open(NAME)).put(STAMP, new Response(String(Date.now())));

/** The refill that is running, if any: a second one would fetch everything again, and could delete what the first writes. */
let filling;
/** An emptied cache is filled and stamped again, or the next version's tidy() would take it for one that never ran. */
const refill = () =>
  (filling ??= install()
    // Not if a newer version has tidied it away meanwhile: stamp() would bring it back empty, as the version to keep.
    .then(async () => (await caches.has(NAME)) && stamp())
    .finally(() => {
      filling = undefined;
    }));

/** Deletes the old caches, all but the one that was active before this one: its pages may still be loading. */
async function tidy() {
  await stamp();
  if (registration.installing) return; // its cache is being filled; the next activation tidies
  const old = await others();
  const stamps = await Promise.all(old.map(async (name) => Number((await (await find(name, STAMP))?.text()) ?? 0)));
  const last = Math.max(0, ...stamps);
  await Promise.all(old.filter((_, i) => !last || stamps[i] !== last).map((name) => caches.delete(name)));
}

addEventListener('activate', (event) => {
  // claim(): after the first visit, offline works without a reload.
  event.waitUntil(tidy().then(() => clients.claim()));
});

// 'apply': the page asks for the waiting version. It has made sure that no other window of the game is open (offline.ts).
// 'refill': the page has found the cache emptied, which iOS can do under a worker that stays.
addEventListener('message', (event) => {
  if (event.data === 'apply') event.waitUntil(skipWaiting());
  if (event.data === 'refill') event.waitUntil(refill().then(() => tell(), tell));
});

addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  let key = request.url;
  if (request.mode === 'navigate') {
    const url = new URL(key);
    url.search = url.hash = '';
    key = url.href === registration.scope ? INDEX : url.href;
  }
  if (!LIST.has(key) && !PINNED.some((start) => key.startsWith(start))) return;
  event.respondWith(answer(key).then((found) => found ?? fetch(request)));
});

/** This version's file, or else the one of another version under the same address. */
async function answer(key) {
  const own = await find(NAME, key);
  if (own) return own;
  for (const name of await others()) {
    const found = await find(name, key);
    if (found) return found;
  }
}
