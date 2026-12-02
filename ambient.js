import { isCreator } from './modes.js';

// One screen-sized pass per view. The HUD, selection handles and touch controls
// keep their regular contrast as the creator previews a different time of day.
export function drawAmbientLight(ctx, state, x, y, width, height) {
  if (!isCreator(state)) return;
  const hour = (state.minute % 1440) / 60;
  const twilight = Math.min(1, Math.max(0, (8 - hour) / 3, (hour - 17) / 3));
  const light = state.creatorSettings.lighting;
  const darkness = twilight * 0.42 + (light === 'dim' ? 0.2 : light === 'bright' ? -0.16 : 0);
  if (!darkness) return;
  ctx.save();
  ctx.fillStyle = darkness > 0 ? '#102c51' : '#fff1c8';
  ctx.globalAlpha = Math.abs(darkness);
  ctx.fillRect(x, y, width, height);
  ctx.restore();
}
