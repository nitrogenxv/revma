const VERSION = '9ff2c7e8b2705b25';
const FILES = [["apple-touch-icon.png","sha256-VexAmMrd3OuNUAdwnFMOVDKXvSsWUP/uEztSspxrAfE="],["assets/CanvasPool-lkFcsDJE.js","sha256-vD4tVz+j+4MSDrfenQgNr0IeulSST7X0ZspEmYd+kxY="],["assets/CanvasRenderer-D0JZ-pjI.js","sha256-8br5WHAMG4cUxnkRBdEDm7to+HzAtUUAfL4cz2oTNQ4="],["assets/RenderTargetSystem-BhZ6h15L.js","sha256-OWTEbWMjmAyrQW14Ai7Hm7Hel99xdWJpqq2wXgF50zQ="],["assets/WebGLRenderer-Drim13WF.js","sha256-n6KQajL6PG35I7zxOI/VybE0GQDh8eZgwmbYrCrxAlQ="],["assets/WebGPURenderer-V-u9yZUe.js","sha256-L94T4MDWBo7p4q68cXhts+U8dLLataB9vUytfrdHnfE="],["assets/browserAll-BbLQXU8M.js","sha256-nhFi0EK0EwARXivmb78kDZ7MJyEgJWCi8Xu352K+SCQ="],["assets/canvasUtils-C-EbNozP.js","sha256-YFuh5RopnaWmzMTrGQqDstVkDKGW8PDEGfy3CyPonAE="],["assets/getTexelRangeBoxes-DdRRXxK_.js","sha256-MukldGIgWQDwpOFIKTsaQ8Wn9L5ofkJXycKGpnyQiyg="],["assets/index-BW-UeQWO.css","sha256-oq+3dbLNhwobMgRsphwJ8Sxqh5py95nTHzpQtXqcNOM="],["assets/index-C0YIcxxI.js","sha256-R+JcuAwTAWAYz3fBuamO9i7fsZv/nv+e7lxx7y0WP08="],["assets/init-DR8W-e4d.js","sha256-CV4j6N//1lrr7zPHvYPmNNMY5ZdLAntlFUWYFXPSmVc="],["assets/lab-BgDZFEQc.css","sha256-ugG6jyaaMWVRUfvcgZ3g9c/WRwssrLh2g5accF96Zlw="],["assets/lab-DcilMxqM.js","sha256-hxsucQdhU3Iy+yGaD3eXE4Jjn9Z/xro8zDaPhC1M35A="],["assets/webworkerAll-BgHzJcV_.js","sha256-mlZEHtJ5dHKpb74QGTZnx9SxMc4S/8zzRZXpPr65yG8="],["icon-192.png","sha256-Fzk8WtcPfLIEgyIcuLXdnV0UGF8VxmEtt4nK4mlbS9I="],["icon-512.png","sha256-AeGQ5+OeNDEsbsiX6vSvsxcx5G/eEFTAAoD5HSKkANM="],["icon.svg","sha256-wBjklMutq+vU3AojPdh5GD235k4dBe/cYrejQEL/jdA="],["index.html","sha256-F+sV5VHREM7We2vsH0V77JDXtk3fGzvFPUEKmZQTgZc="],["levels.json?v=edcdcc72","sha256-7c3MctGLKrHb6iftIIQihoiJRK3CZRZk45DBjlFQdhU="],["manifest.webmanifest","sha256-r5WUK8z+3u+2JVVnmpbl3pvHhf4UOY1Q/7s57gR3ii4="]];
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
    .then(stamp)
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
