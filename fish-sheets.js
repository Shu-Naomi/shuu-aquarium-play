// Pixel atlases used by the walk renderer, the offline cache and the Pages build.
import { FISH_FORMS } from './fish-forms.js';

export const fishSheetPaths = Object.freeze(
  ['assets/swim-overview.png', ...Object.keys(FISH_FORMS).flatMap(id => ['assets/swim-' + id + '.png', 'assets/swim-' + id + '-depth.png'])]
);
