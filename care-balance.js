// Fictional game balance. Length is the reference for a newly acquired
// individual, load is stocking pressure per fish, and portion is feed units.
export const CARE_PROFILES = {
  tang:  { temperature: [23, 28], diet: 'flakes',  portion: 2, lengthCm: 19,  load: 1.1 },
  clown: { temperature: [24, 28], diet: 'pellets', portion: 1, lengthCm: 7,   load: .7 },
  ray:   { temperature: [22, 27], diet: 'frozen',  portion: 4, lengthCm: 95,  load: 2.0 },
  shark: { temperature: [23, 28], diet: 'frozen',  portion: 8, lengthCm: 420, load: 3.8 },
  jelly: { temperature: [18, 25], diet: 'frozen',  portion: 1, lengthCm: 16,  load: .7 },
  carp:  { temperature: [18, 25], diet: 'pellets', portion: 3, lengthCm: 36,  load: 1.5 },
  tetra: { temperature: [23, 28], diet: 'flakes',  portion: 1, lengthCm: 3,   load: .5 },
  arowana: { temperature: [25, 29], diet: 'frozen', portion: 5, lengthCm: 36, load: 4.2 },
  discus: { temperature: [26, 29], diet: 'pellets', portion: 2, lengthCm: 10, load: 1.3 },
  guppy: { temperature: [22, 27], diet: 'flakes', portion: 1, lengthCm: 2.8, load: .45 },
  bichir: { temperature: [24, 28], diet: 'frozen', portion: 3, lengthCm: 19, load: 2.3 },
  bannerfish: { temperature: [24, 28], diet: 'frozen', portion: 2, lengthCm: 12, load: 1.5 },
  cardinalfish: { temperature: [24, 28], diet: 'frozen', portion: 1, lengthCm: 5, load: .7 }
};

export const CARE_LEVELS = ['正常', '注意', '要対応', '危険'];

export const CARE_BALANCE = {
  initialHunger: 22, initialHealth: 95, initialStress: 8,
  stepMinutes: 60, graceMinutes: 1440, initialQuality: 96,
  freshTemperature: 24, marineTemperature: 25, minTemperature: 10, maxTemperature: 32,
  temperatureStep: .6, baseFiltration: 74, levelFiltration: 6,
  baseWaste: .16, densityWaste: .62, wearPerHour: .012, serviceRepair: 6,
  dailyGrowthFraction: .025, hungerPerHour: 1.15, firstFeedAt: 22, feedAt: 40, fedHunger: 12,
  waterChangeAt: 88, waterChangeGain: 12,
  // Inspections are useful even before a display needs intervention.
  cooldown: { feed: 180, change: 90, test: 480, observe: 480 },
  health: [82, 62, 35], quality: [76, 54, 30], hunger: [62, 80, 94],
  stress: [42, 65, 85], density: [1, 1.35, 2], filtration: [45, 25, 10],
  temperatureGap: [1, 3, 6]
};

// Healthy and caution ranges keep their existing appeal. Between 要対応
// and 危険, use the worse of health and water without charging both twice.
export function displayConcern(health, quality) {
  function severity(value, [, action, danger]) {
    return Number.isFinite(value) ? (action - value) / (action - danger) : 0;
  }
  return Math.min(1, Math.max(0, severity(health, CARE_BALANCE.health),
    severity(quality, CARE_BALANCE.quality)));
}
