import { APP_VERSION, BUILD_ID } from './version.js';

const badge = document.getElementById('app-version');
const version = 'v' + APP_VERSION + (BUILD_ID === 'local' ? '' : ' · ' + BUILD_ID.slice(0, 7));
if (badge) {
  badge.textContent = version;
  badge.title = '潮音水族館 v' + APP_VERSION + ' · ' + BUILD_ID;
}

async function registerGameWorker() {
  const root = new URL('./', import.meta.url);
  const registration = await navigator.serviceWorker.register(new URL('sw.js', root), {
    type: 'module',
    scope: root.href,
    updateViaCache: 'none'
  });

  function notifyWaiting() {
    if (registration.waiting && navigator.serviceWorker.controller && badge) {
      badge.textContent = version + ' ↻';
      badge.title = '更新を準備できたよ。開いている水族館をすべて閉じてから起動すると切り替わるよ。';
      badge.setAttribute('aria-label', version + '。' + badge.title);
    }
  }

  function watchInstallation() {
    const worker = registration.installing;
    if (worker) worker.addEventListener('statechange', notifyWaiting);
    notifyWaiting();
  }
  registration.addEventListener('updatefound', watchInstallation);
  watchInstallation();
}

if (window.isSecureContext && 'serviceWorker' in navigator) {
  // An embedded browser can disable service workers while the online game still works.
  registerGameWorker().catch(() => {});
}
