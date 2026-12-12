// Keep the original action buttons as the source of truth. The game also
// changes pace on alerts, during shifts and when loading a different save.
const pace = document.querySelector('.pace');
const speedToggle = document.getElementById('speed-toggle');
const speedCaption = document.getElementById('speed-caption');
const toolsToggle = document.getElementById('tools-toggle');
let expanded = null;

function showMenu(toggle) {
  if (expanded) {
    expanded.button.setAttribute('aria-expanded', 'false');
    expanded.menu.hidden = true;
    expanded = null;
  }
  if (toggle) {
    const menu = document.getElementById(toggle.getAttribute('aria-controls'));
    menu.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    expanded = { button:toggle, menu };
  }
}

function syncPace() {
  const current = pace.querySelector('[data-speed][aria-pressed=true]');
  const fast = Number(current?.dataset.speed) > 1;
  const caption = fast ? current.textContent : current ? '倍速' : '早送り';
  if (speedCaption.textContent !== caption) speedCaption.textContent = caption;
  speedToggle.classList.toggle('selected', !current || fast);
  const locked = pace.querySelector('[data-speed="2"]').disabled;
  if (speedToggle.disabled !== locked) speedToggle.disabled = locked;
  if (speedToggle.disabled && expanded?.button === speedToggle) showMenu(null);
}

new MutationObserver(syncPace).observe(pace, {
  subtree:true, attributeFilter:['aria-pressed','disabled']
});
syncPace();

for (const button of [speedToggle, toolsToggle]) {
  button.addEventListener('click', () => showMenu(expanded?.button === button ? null : button));
}

// A tap to put away a palette must not put down a building underneath it.
document.addEventListener('pointerdown', event => {
  if (!expanded || expanded.menu.contains(event.target) || expanded.button.contains(event.target)) return;
  showMenu(null);
  if (event.target.id === 'world') event.stopPropagation();
}, true);

document.addEventListener('click', event => {
  if (!expanded || expanded.button.contains(event.target)) return;
  const inside = expanded.menu.contains(event.target);
  if (!inside || expanded.button === speedToggle || event.target.closest('#map-switch, #dock-position')) {
    const toggle = expanded.button;
    showMenu(null);
    if (inside && event.detail === 0) toggle.focus({preventScroll:true});
  }
}, true);

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !expanded) return;
  event.preventDefault();
  event.stopPropagation();
  const { button } = expanded;
  showMenu(null);
  button.focus({preventScroll:true});
}, true);
