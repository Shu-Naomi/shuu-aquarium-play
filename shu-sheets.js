// Every sheet has four columns of 168 × 168 cells and one fixed floor anchor.
export function shuSheetPath(direction, close) {
  return 'assets/shu-' + (close ? 'close-' : 'walk-') + String(direction).padStart(2, '0') + '.png';
}
export const shuSheetPaths = [false, true].flatMap(close =>
  Array.from({length: 16}, (_, direction) => shuSheetPath(direction, close)));
