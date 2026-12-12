import { APP_VERSION, BUILD_ID } from './version.js';

const version = 'v' + APP_VERSION + (BUILD_ID === 'local' ? '' : ' · ' + BUILD_ID.slice(0, 7));
function showVersion(waiting, published = '') {
  for (const id of ['app-version', 'foyer-version']) {
    const badge = document.getElementById(id);
    if (!badge) continue;
    const label = id === 'foyer-version' ? 'v' + APP_VERSION : version;
    badge.textContent = waiting ? label + ' ↻ 更新する' : label;
    badge.title = waiting ? '更新画面を開く' : '潮音水族館 v' + APP_VERSION + ' · ' + BUILD_ID;
    badge.setAttribute('aria-label', waiting ? label + '。更新画面を開く' : badge.title);
    if (waiting) {
      const updateURL = new URL('./update.html', import.meta.url);
      updateURL.searchParams.set('build', published || BUILD_ID);
      badge.href = updateURL.href;
    } else badge.removeAttribute('href');
  }
}
showVersion(false);

async function registerGameWorker() {
  const root = new URL('./', import.meta.url);
  const service = navigator.serviceWorker;
  let registration = await service.getRegistration(root.href);
  if (registration?.scope !== root.href) registration = undefined;
  let published = '';
  if (BUILD_ID !== 'local') {
    const url = new URL('release.json', root);
    url.searchParams.set('check', Date.now());
    try {
      const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (response.ok) {
        const manifest = await response.json();
        if (typeof manifest.build === 'string' && /^[a-f0-9]{12}$/.test(manifest.build)) published = manifest.build;
      }
    } catch {
      // An installed game can continue with its active worker offline.
    }
  }
  // An older controlled page may open while the next release is already waiting.
  // Only a fresh manifest can choose a different worker for an existing installation.
  if (published && published !== BUILD_ID) showVersion(true, published);
  if (published || !registration) {
    const url = new URL('sw.js', root);
    if (published || BUILD_ID !== 'local') url.searchParams.set('build', published || BUILD_ID);
    registration = await service.register(url, { type: 'module', scope: root.href, updateViaCache: 'none' });
  }

  function notifyWaiting() {
    showVersion(Boolean((published && published !== BUILD_ID) || (registration.waiting && service.controller)), published);
  }

  function watchInstallation() {
    const worker = registration.installing;
    if (worker) worker.addEventListener('statechange', notifyWaiting);
    notifyWaiting();
  }
  registration.addEventListener('updatefound', watchInstallation);
  service.addEventListener('controllerchange', notifyWaiting);
  watchInstallation();
}

if (window.isSecureContext && 'serviceWorker' in navigator) {
  // An embedded browser can disable service workers while the online game still works.
  registerGameWorker().catch(() => {});
}
