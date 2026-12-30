const VERSION = '45bd314c734e9d73';
const FILES = [["apple-touch-icon.png","sha256-VexAmMrd3OuNUAdwnFMOVDKXvSsWUP/uEztSspxrAfE="],["assets/CanvasPool-CyVLbi57.js","sha256-1eAYwHTuiFBIWcOoSKV3mgHkebcyHsWCPFQR0JbbLK8="],["assets/CanvasRenderer-CdG9OwiQ.js","sha256-2/stw/HE9ntxy/5B4MRatfMI6yG317ZiwNlhSdUP35s="],["assets/RenderTargetSystem-DIsV0j9d.js","sha256-h0Jn/0dvo109QgxUqfaJiQi1jP7H3YA644DFuwNs9/k="],["assets/WebGLRenderer-BPT4sN19.js","sha256-cqIixmauVVBR8QtL8ZU1jSu6c+Xvej56dJLvZR5uy6g="],["assets/WebGPURenderer-CtUewkLl.js","sha256-yO9sXzQn/0tF6dCBaSLLHSMXugkWRZHJ0a2jvQo6fT8="],["assets/browserAll-g9wdH8a4.js","sha256-nD2dri2VI4qg6AjnnClD5SMa/gTl/2O5u3muRzf648w="],["assets/canvasUtils-CUzclXkc.js","sha256-qenfLkVIj1OlddiZHrmBaNXfrktd91E3vjXsF1bS5QI="],["assets/getTexelRangeBoxes-BR3q1f0l.js","sha256-EcKFAJYmLRJ7bZUlPfqrQp5sQyxg0vQGC6LagY+hn/U="],["assets/index-BKDQVIH8.css","sha256-1borPfpzmE2JXo+c09l6zwBmay26NBdgRt/r1pED9M0="],["assets/index-BNlod0zw.js","sha256-dLW4SPdC0UycSsnTaOA23eTADuj6u1fVSDYYOmZEjVE="],["assets/init-Cs7QN6gu.js","sha256-clfN9l8aQ5TI3df0QnYAL4zG0GKGAejPBEy6S1RoJNM="],["assets/lab-BKA0Kwob.js","sha256-46zFptfNvy8rRz3BwnglVKgxgR7/1jwKYVzhVzXG/ao="],["assets/lab-BgDZFEQc.css","sha256-ugG6jyaaMWVRUfvcgZ3g9c/WRwssrLh2g5accF96Zlw="],["assets/webworkerAll-B2eyo4Vf.js","sha256-6F2uBnCC2LNIckTPtYpqSv2/UOKYmNOsT1fJHwV9TGY="],["icon-192.png","sha256-Fzk8WtcPfLIEgyIcuLXdnV0UGF8VxmEtt4nK4mlbS9I="],["icon-512.png","sha256-AeGQ5+OeNDEsbsiX6vSvsxcx5G/eEFTAAoD5HSKkANM="],["icon.svg","sha256-wBjklMutq+vU3AojPdh5GD235k4dBe/cYrejQEL/jdA="],["index.html","sha256-Lep1xf1YCWK26p2kIen4ljwkeacgYw9bFsit8uQ0Ui0="],["levels.json?v=edcdcc72","sha256-7c3MctGLKrHb6iftIIQihoiJRK3CZRZk45DBjlFQdhU="],["manifest.webmanifest","sha256-r5WUK8z+3u+2JVVnmpbl3pvHhf4UOY1Q/7s57gR3ii4="]];
// The service worker: the whole build in one cache, so the game starts with no network.
//
// Around a reopening, WebKit can have the old and the new worker both at work: either one may be asked for the files of
// either version. So every file a page asks for has its content in its address (assets/ by Vite, levels.json by ?v=),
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
const PINNED = ['assets/', 'levels.json?v='].map((path) => new URL(path, registration.scope).href);
const LIST = new Set(FILES.map(([path]) => new URL(path, registration.scope).href));

/** All or nothing: every file past the HTTP cache, and each must be the one of this build (not a stale CDN copy). */
async function install() {
  const had = await caches.has(NAME); // never delete a cache that may be in use
  const cache = await caches.open(NAME);
  try {
    await Promise.all(
      FILES.map(async ([path, integrity]) => {
        const response = await fetch(path, { cache: 'reload', integrity });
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

// No skipWaiting here: an update waits until the game is closed, or until the page asks for it.
addEventListener('install', (event) => {
  event.waitUntil(install());
});

const find = (name, key) => caches.match(key, { cacheName: name, ignoreVary: true }); // never creates a cache
const others = async () => (await caches.keys()).filter((n) => n.startsWith(PREFIX) && n !== NAME);

/** Deletes the old caches, all but the one that was active before this one: its pages may still be loading. */
async function tidy() {
  await (await caches.open(NAME)).put(STAMP, new Response(String(Date.now())));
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

// The page asks for the waiting version. It has made sure that no other window of the game is open (offline.ts).
addEventListener('message', (event) => {
  if (event.data === 'apply') event.waitUntil(skipWaiting());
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
