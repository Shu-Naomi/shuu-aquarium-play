// A narrow desktop window still uses the desktop layout.
function wantsMobileLandscape(device) {
  const hints = device.userAgentData;
  return hints?.mobile === true || hints?.platform === 'Android' ||
    /Android|iPhone|iPad|iPod/i.test(device.userAgent || '') ||
    (device.platform === 'MacIntel' && device.maxTouchPoints > 1);
}

const root = document.documentElement;
const mobileLandscape = wantsMobileLandscape(navigator);
root.dataset.aquariumDisplay = mobileLandscape ? 'mobile' : 'desktop';

// Android can resize only its visual viewport when browser controls or an IME
// appear. Keep the stage's far edges on screen, including after a saved tab resumes.
const visible = window.visualViewport;
if (mobileLandscape && visible) {
  function capEdge(property, size, offset, layoutSize) {
    const edge = Math.floor(offset + size);
    const clipped = Math.abs(visible.scale - 1) < .001 && size > 0 && edge > 0 && edge < layoutSize - 1;
    const value = clipped ? edge + 'px' : '';
    if (root.style.getPropertyValue(property) !== value) root.style.setProperty(property, value);
  }
  function syncVisibleArea() {
    capEdge('--visible-right', visible.width, visible.offsetLeft, window.innerWidth);
    capEdge('--visible-bottom', visible.height, visible.offsetTop, window.innerHeight);
  }
  for (const event of ['resize', 'scroll']) visible.addEventListener(event, syncVisibleArea);
  for (const event of ['resize', 'orientationchange', 'pageshow']) window.addEventListener(event, syncVisibleArea);
  document.addEventListener('fullscreenchange', syncVisibleArea);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncVisibleArea(); });
  syncVisibleArea();
}

const toggle = document.getElementById('fullscreen-toggle');
const label = toggle.querySelector('.fullscreen-label');
const message = document.getElementById('display-message');
const standaloneMode = window.matchMedia('(display-mode: standalone)');
const fullscreenMode = window.matchMedia('(display-mode: fullscreen)');
const heldPointers = new Set();
const entryClearanceMs = 7000;
let noticeTimer, entryTimer;
let entryExpired = false, orientationLocked = false;
let pending = false, lastToggle = -Infinity;

function dismissNotice() {
  clearTimeout(noticeTimer);
  message.hidden = true;
}

function announce(text) {
  clearTimeout(noticeTimer);
  message.textContent = text;
  message.hidden = false;
  noticeTimer = setTimeout(() => { message.hidden = true; }, 5500);
}

function clearEntry() {
  clearTimeout(entryTimer);
  delete root.dataset.fullscreenEntry;
  heldPointers.clear();
  entryExpired = false;
}

function allowForBrowserNotice() {
  clearEntry();
  root.dataset.fullscreenEntry = '';
  entryTimer = setTimeout(() => {
    entryExpired = true;
    if (!heldPointers.size) clearEntry();
  }, entryClearanceMs);
}

// Restore the dock between gestures, so it never moves away from a held finger.
window.addEventListener('pointerdown', event => {
  if (root.dataset.fullscreenEntry !== undefined) heldPointers.add(event.pointerId);
}, {capture:true, passive:true});
function releasePointer(event) {
  if (heldPointers.delete(event.pointerId) && entryExpired && !heldPointers.size) {
    entryTimer = setTimeout(() => { if (!heldPointers.size) clearEntry(); }, 0);
  }
}
for (const type of ['pointerup','pointercancel']) window.addEventListener(type, releasePointer, {capture:true, passive:true});

function appWindow() {
  // A browser-level full screen (such as F11) also needs no nested element request.
  return !document.fullscreenElement && (standaloneMode.matches || navigator.standalone === true || fullscreenMode.matches);
}

function syncFullscreen() {
  const active = Boolean(document.fullscreenElement);
  toggle.hidden = appWindow();
  label.textContent = active ? '解除' : '全画面';
  toggle.title = active ? '全画面を解除' : '全画面表示';
  toggle.setAttribute('aria-label', toggle.title);
  toggle.setAttribute('aria-pressed', String(active));
  if (!active) {
    clearEntry();
    if (orientationLocked) {
      screen.orientation?.unlock?.();
      orientationLocked = false;
    }
  }
}

async function lockLandscape() {
  if (!mobileLandscape || !screen.orientation?.lock) return;
  try {
    await screen.orientation.lock('landscape');
    orientationLocked = true;
    // The user may already have exited while the OS was rotating.
    syncFullscreen();
  } catch {
    // The existing rotated layout handles a device that keeps its current orientation.
  }
}

document.addEventListener('fullscreenchange', syncFullscreen);
standaloneMode.addEventListener('change', syncFullscreen);
fullscreenMode.addEventListener('change', syncFullscreen);
window.addEventListener('pagehide', () => { clearEntry(); dismissNotice(); });
window.addEventListener('pageshow', syncFullscreen);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearEntry(); else syncFullscreen();
});
syncFullscreen();

// The only entry point is an explicit press in an ordinary browser tab.
toggle.addEventListener('click', async () => {
  const now = performance.now();
  if (pending || appWindow() || now - lastToggle < 550) return;
  lastToggle = now;
  pending = true;
  dismissNotice();
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (!document.fullscreenEnabled || !root.requestFullscreen) {
      announce('このブラウザでは全画面にできないよ。今の表示で遊べるよ。');
    } else {
      await root.requestFullscreen();
      if (document.fullscreenElement === root && !document.hidden) {
        allowForBrowserNotice();
        void lockLandscape();
      }
    }
  } catch {
    announce('全画面を切り替えられなかったよ。今の表示で遊べるよ。');
  } finally {
    pending = false;
    syncFullscreen();
  }
});
