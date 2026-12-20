// FORM's service worker. The build fills in the two constants, so every release is one complete, named set of files.
// Training data is never here: it lives in the page's own storage and is not touched by updates or cache clean-up.
'use strict';
const SHELL = 'form-shell-8d5ca6179be8';
const FILES = ["assets/details-BHmgbm4j.json","assets/index-BluQcHAx.js","assets/index-Ca-UHpBP.json","assets/index-Cmea7HcF.css","assets/seed-DO0Xlk4T.json","icon-180.png","icon-192.png","icon-512.png","icon-maskable-512.png","icon.svg","index.html","manifest.webmanifest","muscles/abductors.webp","muscles/adductors.webp","muscles/anterior-deltoid.webp","muscles/biceps-brachii.webp","muscles/brachialis.webp","muscles/brachioradialis.webp","muscles/erector-spinae.webp","muscles/forearm-extensors.webp","muscles/forearm-flexors.webp","muscles/gastrocnemius.webp","muscles/gluteus-maximus.webp","muscles/gluteus-medius.webp","muscles/hamstrings.webp","muscles/hip-flexors.webp","muscles/infraspinatus-teres-minor.webp","muscles/lateral-deltoid.webp","muscles/latissimus-dorsi.webp","muscles/obliques.webp","muscles/pectoralis-major.webp","muscles/posterior-deltoid.webp","muscles/quadriceps.webp","muscles/rectus-abdominis.webp","muscles/rhomboids.webp","muscles/serratus-anterior.webp","muscles/soleus.webp","muscles/tibialis-anterior.webp","muscles/transverse-abdominis.webp","muscles/trapezius.webp","muscles/triceps-brachii.webp"];
const MEDIA = 'form-media-v1';
const PAGE = new URL('./', self.registration.scope).href;
const inScope = path => new URL(path, PAGE).href;

/** An earlier build keeps its copy in a form-offline cache. If that build lives in a folder above this one, it is still in use. */
const neighbour = async name => (await (await caches.open(name)).keys()).some(r => r.url !== PAGE && r.url.endsWith('/') && PAGE.startsWith(r.url));

self.addEventListener('install', event => {
  // All or nothing: a half-downloaded release never becomes active.
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    await cache.addAll(FILES.map(f => new Request(f === 'index.html' ? PAGE : inScope(f), {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Keep the release before this one: a page opened with it may still ask for its own files.
    const shells = (await caches.keys()).filter(k => k.startsWith('form-shell-')), keep = new Set([SHELL, ...shells.filter(k => k !== SHELL).slice(-1)]);
    await Promise.all((await caches.keys()).filter(k => k.startsWith('form-shell-') && !keep.has(k)).map(k => caches.delete(k)));
    for (const k of await caches.keys()) if (k.startsWith('form-offline-') && !await neighbour(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

// File names change with their content, so the address alone decides. Some servers add a Vary header that would hide the match.
const loose = {ignoreSearch: true, ignoreVary: true};
async function shell(request) {
  const page = request.mode === 'navigate', current = await caches.open(SHELL);
  const hit = page ? await current.match(PAGE, loose) : await current.match(request.url, loose) ?? await caches.match(request.url, loose);
  return hit ?? fetch(request);
}

async function media(request) {
  const cache = await caches.open(MEDIA), hit = await cache.match(request.url, {ignoreVary: true});
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone()).catch(() => { /* storage full: still shown, just not kept */ });
  return response;
}

self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(PAGE)) return;
  const path = url.href.slice(PAGE.length).split(/[?#]/)[0];
  if (path === 'version.json' || path === 'sw.js') return;
  if (request.mode === 'navigate' && path !== '' && path !== 'index.html') return;
  event.respondWith(path.startsWith('exercises/') ? media(request) : shell(request));
});
