// A save's mode is chosen once, when its world is created or restored.
export const isCreator = state => state?.mode === 'creator';
// A creator can rehearse service without changing modes or running a ledger.
// The same flag that marks the first opening in management toggles rehearsals.
export const supportsService = state => state?.mode === 'management' || (isCreator(state) && state.hasOpened === true);
export const MAX_VISITORS = 18;
export const CREATOR_DEFAULTS = Object.freeze({
  visitors: 0, incidents: false, complaints: false, pauseBuilding: true, lighting: 'normal', careDeterioration: false
});

export function bindMode(state, mode) {
  if (mode !== 'management' && mode !== 'creator') throw new TypeError('Unknown aquarium mode');
  Object.defineProperty(state, 'mode', { value: mode, enumerable: true, writable: false, configurable: false });
  return state;
}

export function validCreatorSettings(settings) {
  return settings != null && Object.keys(settings).length === Object.keys(CREATOR_DEFAULTS).length &&
    Number.isInteger(settings.visitors) && settings.visitors >= 0 && settings.visitors <= MAX_VISITORS &&
    ['incidents', 'complaints', 'pauseBuilding', 'careDeterioration'].every(key => typeof settings[key] === 'boolean') &&
    ['normal', 'bright', 'dim'].includes(settings.lighting);
}
