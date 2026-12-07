import { APP_VERSION, BUILD_ID } from './version.js';
import { shuSheetPaths } from './shu-sheets.js';
import { fishSheetPaths } from './fish-sheets.js';

const scope = new URL(self.registration.scope);
const cachePrefix = 'shuu-aquarium-game:pages:' + scope.pathname + ':';
const releaseCache = cachePrefix + APP_VERSION + ':' + BUILD_ID;
const indexURL = new URL('index.html', scope).href;
const updateURL = new URL('update.html', scope).href;
const graphics = [
  'small', 'medium', 'large', 'round', 'plant', 'bench', 'sign', 'lamp',
  'wall', 'door', 'bench-back', 'sign-back', 'wall-tile', 'large-deep'
];
const shell = [
  'index.html', 'style.css', 'app.js', 'model.js', 'simulation.js', 'scene.js',
  'life-art.js', 'walk.js', 'walk-settings.js', 'walk-exhibits.js', 'walk-tank-art.js', 'walk-reef.js', 'display.js', 'input-space.js', 'version.js', 'pwa.js',
  'economy.js', 'operations.js', 'commerce.js', 'commercial-ledger.js', 'fixture-art.js', 'entrance-art.js', 'livestock.js', 'modes.js', 'ambient.js',
  'venue-pixels.js', 'market-art.js', 'amenity-art.js',
  'staff-people.js', 'staff-conditions.js', 'staff-service.js', 'staff-relations.js', 'personnel-ui.js', 'personnel-ui.css',
  'arrival-balance.js', 'venue-growth.js', 'venue-ranking.js', 'ranking-view.js', 'venue-honors.js', 'venue-honors.css', 'trend-chart.js', 'trend-chart.css',
  'status-data.js', 'status-dashboard.js', 'status-dashboard.css', 'staff-status.css', 'detail-status.css',
  'staff-work.js', 'staff-stations.js', 'staff-assignments.js', 'staff-art.js', 'staff-display.js',
  'animal-records.js', 'animal-care.js', 'care-balance.js', 'care-supplies.js', 'care-alerts.js', 'care-ui.js',
  'advisor.js', 'shu.js', 'shu-art.js', 'building-art.js', 'edge-walls.js', 'build-batch.js', 'joint-tanks.js', 'joint-art.js', 'joint-livestock.js',
  'walk-shu.js', 'walk-shu-light.js', 'shu-footprints.js', 'shu-sheets.js', ...shuSheetPaths,
  'fish-sprite.js', 'fish-swim.js', 'fish-forms.js', 'fish-sheet-layout.js', 'fish-sheets.js', ...fishSheetPaths,
  'manifest.webmanifest', 'assets/ui-pixels.png', 'assets/icon-192.png', 'assets/icon-512.png',
  'assets/closure-anemonefish.png', 'assets/closure-tang.png', 'assets/closure-angelfish.png', 'assets/walk-reef.png',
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
    await self.clients.claim();
  })());
});

function clientPage(client) {
  if (client?.type !== 'window') return '';
  const url = new URL(client.url);
  url.search = '';
  url.hash = '';
  return url.href;
}

self.addEventListener('message', event => {
  const request = event.data;
  const port = event.ports[0];
  if (request?.type !== 'aquarium-update' || !port) return;

  const reply = status => port.postMessage({ version: APP_VERSION, build: BUILD_ID, status });
  event.waitUntil((async () => {
    if ((request.version != null && request.version !== APP_VERSION) ||
        (request.build != null && request.build !== BUILD_ID)) return reply('different');
    if (request.activate !== true) return reply('current');
    if (clientPage(event.source) !== updateURL ||
        request.version !== APP_VERSION || request.build !== BUILD_ID) return reply('denied');
    if (!self.registration.waiting) return reply('current');

    // A waiting worker has no controlled windows yet. Include the older worker's
    // clients and first-load windows, but only count this game's entry points.
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const playing = windows.some(client => {
      const page = clientPage(client);
      return page === scope.href || page === indexURL;
    });
    if (playing) return reply('busy');
    await self.skipWaiting();
    reply('activating');
  })().catch(() => reply('denied')));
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
