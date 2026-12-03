// Use device identity rather than viewport orientation: narrow desktop windows are not phones.
function wantsMobileLandscape(device) {
  const hints = device.userAgentData;
  return hints?.mobile === true || hints?.platform === 'Android' ||
    /Android|iPhone|iPad|iPod/i.test(device.userAgent || '') ||
    (device.platform === 'MacIntel' && device.maxTouchPoints > 1);
}

const mobileLandscape = wantsMobileLandscape(navigator);
document.documentElement.dataset.aquariumDisplay = mobileLandscape ? 'mobile' : 'desktop';

const toggle = document.getElementById('fullscreen-toggle');
const label = toggle.querySelector('.fullscreen-label');
const message = document.getElementById('display-message');
let statusTimer;
let orientationLocked = false;
let entering = false;

function announce(text) {
  clearTimeout(statusTimer);
  message.textContent = text;
  message.hidden = false;
  statusTimer = setTimeout(() => { message.hidden = true; }, 5500);
}

function syncFullscreen() {
  const active = Boolean(document.fullscreenElement);
  label.textContent = active ? '解除' : '全画面';
  toggle.title = active ? '全画面を解除' : '全画面表示';
  toggle.setAttribute('aria-label', toggle.title);
  toggle.setAttribute('aria-pressed', String(active));
  if (!active && orientationLocked) {
    screen.orientation?.unlock?.();
    orientationLocked = false;
  }
}

document.addEventListener('fullscreenchange', syncFullscreen);
toggle.addEventListener('click', async () => {
  if (entering) return;
  entering = true;
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    const root = document.documentElement;
    if (!document.fullscreenEnabled || !root.requestFullscreen) {
      announce(mobileLandscape ? '全画面にするには、Chromeでこのページを開いてね。' : 'このブラウザでは全画面にできないよ。今のウィンドウで遊べるよ。');
      return;
    }
    // The click supplies transient user activation for the full-screen request.
    await root.requestFullscreen();
    if (!mobileLandscape) return;
    try {
      await screen.orientation.lock('landscape');
      orientationLocked = true;
      syncFullscreen();
    } catch {
      announce('全画面に切り替えたよ。画面の向きはゲーム側で合わせるよ。');
    }
  } catch {
    announce('この画面では全画面に切り替えられなかったよ。今の表示のまま遊べるよ。');
  } finally {
    entering = false;
    syncFullscreen();
  }
});
