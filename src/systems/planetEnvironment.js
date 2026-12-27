export const ENVIRONMENT_PROFILES = Object.freeze({
  'kepler-outpost': { gravity: 0.92, temperatureC: -18, weather: 'dust-wind', windStrength: 0.42, visibility: 0.78, breathable: false },
  'vesper-9': { gravity: 1.08, temperatureC: 74, weather: 'ashfall', windStrength: 0.68, visibility: 0.46, breathable: false },
  nacre: { gravity: 0.84, temperatureC: 6, weather: 'ocean-storm', windStrength: 0.83, visibility: 0.34, breathable: false },
  orison: { gravity: 0.31, temperatureC: -96, weather: 'ice-haze', windStrength: 0.27, visibility: 0.62, breathable: false }
});

export function getEnvironment(planetId) {
  return ENVIRONMENT_PROFILES[planetId] ?? ENVIRONMENT_PROFILES['kepler-outpost'];
}

export function applyGravity(acceleration, planetId) {
  const profile = getEnvironment(planetId);
  const value = Number(acceleration);
  return Math.max(0, Number.isFinite(value) ? value : 0) * profile.gravity;
}

export function advanceWeather(profile, elapsedSeconds, target = {}) {
  const elapsed = Number(elapsedSeconds);
  const phase = Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0;
  // Always derive from the planet's original profile, never from the previous
  // frame's weather result; this prevents frame-by-frame visibility drift.
  const baseWind = clamp(profile.baseWindStrength ?? profile.windStrength, 0, 1, 0);
  const baseVisibility = clamp(profile.baseVisibility ?? profile.visibility, 0.12, 1, 1);
  // Resolve the planet's fixed weather phase once for all cycle calculations.
  const phaseOffset = planetPhase(profile.weather);
  const slowCycle = Math.sin(phase * 0.021 + phaseOffset);
  const fastCycle = Math.sin(phase * 0.071 + phaseOffset * 1.7);
  const gustCycle = Math.sin(phase * 0.43 + phaseOffset * 2.3);
  const stormIntensity = clamp(0.5 + slowCycle * 0.28 + fastCycle * 0.22, 0, 1, 0.5);
  const gustStrength = clamp(baseWind + fastCycle * 0.09 + gustCycle * 0.06, 0, 1, baseWind);
  const visibility = clamp(baseVisibility - Math.max(0, stormIntensity - 0.45) * 0.22 + Math.max(0, 0.35 - stormIntensity) * 0.08, 0.12, 1, baseVisibility);
  const precipitation = clamp(
    (profile.weather === 'ashfall' || profile.weather === 'ice-haze' ? 0.28 : 0.12) +
    stormIntensity * 0.52 + Math.max(0, gustCycle) * 0.18,
    0, 1, 0
  );
  Object.assign(target, profile);
  target.baseWindStrength = baseWind;
  target.baseVisibility = baseVisibility;
  target.windStrength = gustStrength;
  target.gustStrength = gustStrength;
  target.stormIntensity = stormIntensity;
  target.precipitation = precipitation;
  target.visibility = visibility;
  target.windDirection = (phase * 0.012 + planetPhase(profile.weather) * 0.35) % (Math.PI * 2);
  return target;
}

const WEATHER_PHASES = Object.freeze({
  'dust-wind': 0.4,
  ashfall: 1.7,
  'ocean-storm': 2.8,
  'ice-haze': 4.1
});

function planetPhase(weatherType) {
  return WEATHER_PHASES[weatherType] ?? 0;
}

function clamp(value, min, max, fallback) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.min(max, Math.max(min, numeric)) : fallback;
}
