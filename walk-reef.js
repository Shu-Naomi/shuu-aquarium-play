// Transparent stands of coral and freshwater plants, cut from the game's
// aquarium art. Their bases are the floor anchors in the walking camera.
const frames = [
  [1, 23, 126, 71], [129, 16, 125, 78], [265, 22, 109, 72],
  [390, 32, 115, 62], [551, 16, 50, 78], [660, 52, 87, 42],
  [805, 58, 53, 36]
];
export function reefAspect(index) {
  const frame=frames[index];
  return frame[2]/frame[3];
}

let atlas;
const sprites = [];

export function reefCluster(index) {
  if (!atlas) {
    atlas = new Image();
    atlas.onload = () => {
      frames.forEach(([x, y, width, height], i) => {
        const sprite = document.createElement('canvas');
        sprite.width = width;
        sprite.height = height;
        sprite.getContext('2d').drawImage(atlas, x, y, width, height, 0, 0, width, height);
        sprites[i] = sprite;
      });
    };
    atlas.src = new URL('./assets/walk-reef.png', import.meta.url).href;
  }
  return sprites[index] || null;
}
