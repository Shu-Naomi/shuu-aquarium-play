// The walk camera uses 16 angles and two elevations. The overhead map has
// a separate native grid, eight directions across and 28 poses down.
export const shuMapPath = 'assets/shu-map.png';
export const SHU_MAP_CELL = 46;
export function shuSheetPath(direction, close) {
  return 'assets/shu-' + (close ? 'close-' : 'walk-') + String(direction).padStart(2, '0') + '.png';
}
export const shuSheetPaths = [shuMapPath, ...[false, true].flatMap(close =>
  Array.from({length: 16}, (_, direction) => shuSheetPath(direction, close)))];
