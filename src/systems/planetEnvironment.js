export const ENVIRONMENT_PROFILES = Object.freeze({
  'kepler-outpost': { gravity: 0.92, temperatureC: -18, weather: 'dust-wind', windStrength: 0.42, visibility: 0.78, breathable: false },
  'vesper-9': { gravity: 1.08, temperatureC: 74, weather: 'ashfall', windStrength: 0.68, visibility: 0.46, breathable: false },
  nacre: { gravity: 0.84, temperatureC: 6, weather: 'ocean-storm', windStrength: 0.83, visibility: 0.34, breathable: false },
  orison: { gravity: 0.31, temperatureC: -96, weather: 'ice-haze', windStrength: 0.27, visibility: 0.62, breathable: false }
});

export function getEnvironment(planetId) {
  if (typeof planetId === 'string' && Object.prototype.hasOwnProperty.call(ENVIRONMENT_PROFILES, planetId)) {
    return ENVIRONMENT_PROFILES[planetId];
  }
  return ENVIRONMENT_PROFILES['kepler-outpost'];
}

export function applyGravity(acceleration, planetId) {
  const profile = getEnvironment(planetId);
  let value = 0;
  try {
    value = Number(acceleration);
  } catch {
    value = 0;
  }
  return Math.max(0, Number.isFinite(value) ? value : 0) * profile.gravity;
}

export function advanceWeather(profile, elapsedSeconds, target = {}) {
  const source = profile && typeof profile === 'object' && !Array.isArray(profile)
    ? profile
    : ENVIRONMENT_PROFILES['kepler-outpost'];
  const output = target && typeof target === 'object' && !Array.isArray(target) ? target : {};
  let elapsed;
  try {
    elapsed = Number(elapsedSeconds);
  } catch {
    elapsed = Number.NaN;
  }
  const phase = Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0;
  const baseWind = clamp(source.baseWindStrength ?? source.windStrength, 0, 1, 0);
  const baseVisibility = clamp(source.baseVisibility ?? source.visibility, 0.12, 1, 1);
  const weatherType = typeof source.weather === 'string' ? source.weather : 'dust-wind';
  const phaseOffset = planetPhase(weatherType);
  const slowCycle = Math.sin(phase * 0.021 + phaseOffset);
  const fastCycle = Math.sin(phase * 0.071 + phaseOffset * 1.7);
  const gustCycle = Math.sin(phase * 0.43 + phaseOffset * 2.3);
  const stormIntensity = clamp(0.5 + slowCycle * 0.28 + fastCycle * 0.22, 0, 1, 0.5);
  const gustStrength = clamp(baseWind + fastCycle * 0.09 + gustCycle * 0.06, 0, 1, baseWind);
  const visibility = clamp(baseVisibility - Math.max(0, stormIntensity - 0.45) * 0.22 + Math.max(0, 0.35 - stormIntensity) * 0.08, 0.12, 1, baseVisibility);
  const precipitation = clamp(
    (weatherType === 'ashfall' || weatherType === 'ice-haze' ? 0.28 : 0.12) +
    stormIntensity * 0.52 + Math.max(0, gustCycle) * 0.18,
    0, 1, 0
  );
  Object.assign(output, source);
  output.baseWindStrength = baseWind;
  output.baseVisibility = baseVisibility;
  output.windStrength = gustStrength;
  output.gustStrength = gustStrength;
  output.stormIntensity = stormIntensity;
  output.precipitation = precipitation;
  output.visibility = visibility;
  output.windDirection = (phase * 0.012 + phaseOffset * 0.35) % (Math.PI * 2);
  return output;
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
  let numeric;
  try {
    numeric = Number(value);
  } catch {
    return fallback;
  }
  return Number.isFinite(numeric) ? Math.min(max, Math.max(min, numeric)) : fallback;
}
