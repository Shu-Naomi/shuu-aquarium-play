// Pointer clients are viewport pixels. Rendering and the game camera use untransformed
// layout pixels, even when a portrait browser displays the entire stage sideways.
export function pointerInElement(element, event, rotated = getComputedStyle(element).getPropertyValue('--aquarium-quarter-turn').trim() === '1') {
  const bounds = element.getBoundingClientRect();
  const u = (event.clientX - bounds.left) / (bounds.width || 1);
  const v = (event.clientY - bounds.top) / (bounds.height || 1);
  return {
    x: (rotated ? v : u) * element.offsetWidth,
    y: (rotated ? 1 - u : v) * element.offsetHeight
  };
}

export function onViewportChange(cancel, options) {
  window.addEventListener('resize', cancel, options);
  window.screen?.orientation?.addEventListener('change', cancel, options);
  document.addEventListener('fullscreenchange', cancel, options);
}

export function releasePointer(element, id) {
  if (id !== null && element.hasPointerCapture(id)) element.releasePointerCapture(id);
}
