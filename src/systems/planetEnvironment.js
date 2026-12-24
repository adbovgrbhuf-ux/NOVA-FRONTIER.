export const ENVIRONMENT_PROFILES = {
  'kepler-outpost': { gravity: 0.92, temperatureC: -18, weather: 'dust-wind', windStrength: 0.42, visibility: 0.78, breathable: false },
  'vesper-9': { gravity: 1.08, temperatureC: 74, weather: 'ashfall', windStrength: 0.68, visibility: 0.46, breathable: false },
  nacre: { gravity: 0.84, temperatureC: 6, weather: 'ocean-storm', windStrength: 0.83, visibility: 0.34, breathable: false },
  orison: { gravity: 0.31, temperatureC: -96, weather: 'ice-haze', windStrength: 0.27, visibility: 0.62, breathable: false }
};

export function getEnvironment(planetId) {
  return ENVIRONMENT_PROFILES[planetId] ?? ENVIRONMENT_PROFILES['kepler-outpost'];
}

export function applyGravity(acceleration, planetId) {
  const profile = getEnvironment(planetId);
  return Math.max(0, Number(acceleration) || 0) * profile.gravity;
}

export function advanceWeather(profile, elapsedSeconds) {
  const phase = Math.max(0, Number(elapsedSeconds) || 0);
  const variation = Math.sin(phase * 0.07) * 0.08 + Math.sin(phase * 0.021) * 0.05;
  return {
    ...profile,
    windStrength: Math.min(1, Math.max(0, profile.windStrength + variation)),
    visibility: Math.min(1, Math.max(0.12, profile.visibility - Math.max(0, variation) * 0.4))
  };
}
