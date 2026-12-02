import { APP_VERSION, BUILD_ID } from './version.js';

const scope = new URL(self.registration.scope);
const cachePrefix = 'shuu-aquarium-game:pages:' + scope.pathname + ':';
const releaseCache = cachePrefix + APP_VERSION + ':' + BUILD_ID;
const indexURL = new URL('index.html', scope).href;
const graphics = [
  'small', 'medium', 'large', 'round', 'plant', 'bench', 'sign', 'lamp',
  'shop', 'wall', 'door', 'bench-back', 'sign-back', 'shop-back', 'wall-tile'
];
const shell = [
  'index.html', 'style.css', 'app.js', 'model.js', 'simulation.js', 'scene.js',
  'life-art.js', 'walk.js', 'display.js', 'input-space.js', 'version.js', 'pwa.js',
  'economy.js', 'operations.js', 'fixture-art.js', 'livestock.js', 'modes.js', 'ambient.js',
  'manifest.webmanifest', 'assets/ui-pixels.png', 'assets/icon-192.png', 'assets/icon-512.png',
  ...graphics.map(name => 'assets/' + name + '.webp')
];
const publicURLs = new Set(shell.map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  // Commit the complete offline game as one batch. On failure the old worker keeps serving.
  event.waitUntil(caches.open(releaseCache).then(cache => cache.addAll(
    [...publicURLs].map(url => new Request(url, { cache: 'reload' }))
  )));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(cachePrefix) && name !== releaseCache)
      .map(name => caches.delete(name)));
    // No skipWaiting: an older release and its assets stay together until its last client closes.
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  url.search = '';
  url.hash = '';
  const key = url.href === scope.href ? indexURL : url.href;
  if (!publicURLs.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(releaseCache);
    return (await cache.match(key)) || fetch(event.request);
  })());
});
