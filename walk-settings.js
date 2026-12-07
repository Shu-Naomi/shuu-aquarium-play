export const LOOK_SETTINGS_KEY = 'shuu-aquarium-game:walk-look:1';
export const DEFAULT_LOOK_SETTINGS = Object.freeze({invertY: false, sensitivity: 1});

export function normalizeLookSettings(value) {
  const sensitivity = Number.isFinite(value?.sensitivity)
    ? Math.round(Math.max(.5, Math.min(2, value.sensitivity)) * 20) / 20
    : DEFAULT_LOOK_SETTINGS.sensitivity;
  return {invertY: value?.invertY === true, sensitivity};
}

export function loadLookSettings(storage) {
  try {
    const saved = (storage ?? globalThis.localStorage).getItem(LOOK_SETTINGS_KEY);
    return normalizeLookSettings(JSON.parse(saved));
  } catch {
    return {...DEFAULT_LOOK_SETTINGS};
  }
}

export function saveLookSettings(settings, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(LOOK_SETTINGS_KEY, JSON.stringify(normalizeLookSettings(settings)));
    return true;
  } catch {
    return false;
  }
}
