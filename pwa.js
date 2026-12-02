import { APP_VERSION, BUILD_ID } from './version.js';

const badge = document.getElementById('app-version');
const version = 'v' + APP_VERSION + (BUILD_ID === 'local' ? '' : ' · ' + BUILD_ID.slice(0, 7));
function showVersion(waiting) {
  if (!badge) return;
  badge.textContent = waiting ? version + ' ↻ 更新する' : version;
  badge.title = waiting ? '更新画面を開く' : '潮音水族館 v' + APP_VERSION + ' · ' + BUILD_ID;
  badge.setAttribute('aria-label', waiting ? version + '。更新画面を開く' : badge.title);
  if (waiting) badge.href = new URL('./update.html', import.meta.url).href;
  else badge.removeAttribute('href');
}
showVersion(false);

async function registerGameWorker() {
  const root = new URL('./', import.meta.url);
  const registration = await navigator.serviceWorker.register(new URL('sw.js', root), {
    type: 'module',
    scope: root.href,
    updateViaCache: 'none'
  });

  function notifyWaiting() {
    showVersion(Boolean(registration.waiting && navigator.serviceWorker.controller));
  }

  function watchInstallation() {
    const worker = registration.installing;
    if (worker) worker.addEventListener('statechange', notifyWaiting);
    notifyWaiting();
  }
  registration.addEventListener('updatefound', watchInstallation);
  navigator.serviceWorker.addEventListener('controllerchange', notifyWaiting);
  watchInstallation();
}

if (window.isSecureContext && 'serviceWorker' in navigator) {
  // An embedded browser can disable service workers while the online game still works.
  registerGameWorker().catch(() => {});
}
