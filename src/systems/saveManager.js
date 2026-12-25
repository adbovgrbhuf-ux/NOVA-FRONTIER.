const SAVE_KEY = 'nova-frontier-mission-protocol-save-v1';

const DEFAULT_SAVE = Object.freeze({
  version: 1,
  missionId: 1,
  completedMissions: [],
  discoveredEntries: [],
  resources: { credits: 0, researchData: 0, fuel: 100, shipPower: 100, oxygen: 100 },
  settings: { language: 'en', subtitles: true, voiceVolume: 0.8, musicVolume: 0.45, effectsVolume: 0.8, graphics: 'high', camera: 'first-person' },
  navigation: { currentPlanet: 'kepler-outpost', destination: null, routeStatus: 'idle', visited: ['kepler-outpost'] },
  updatedAt: null
});

const cloneDefault = () => JSON.parse(JSON.stringify(DEFAULT_SAVE));

function normalizeSave(parsed) {
  const defaults = cloneDefault();
  const completedMissions = Array.isArray(parsed.completedMissions)
    ? [...new Set(parsed.completedMissions.filter(id => Number.isInteger(id) && id >= 1 && id <= 10))].sort((a, b) => a - b)
    : defaults.completedMissions;
  const discoveredEntries = Array.isArray(parsed.discoveredEntries)
    ? [...new Set(parsed.discoveredEntries.filter(entry => typeof entry === 'string' && entry.length > 0))]
    : defaults.discoveredEntries;
  return {
    ...defaults,
    ...parsed,
    resources: { ...DEFAULT_SAVE.resources, ...(parsed.resources ?? {}) },
    settings: { ...DEFAULT_SAVE.settings, ...(parsed.settings ?? {}) },
    navigation: { ...DEFAULT_SAVE.navigation, ...(parsed.navigation ?? {}) },
    completedMissions,
    discoveredEntries
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return cloneDefault();
    const parsed = JSON.parse(raw);
    if (parsed?.version !== 1) return cloneDefault();
    return normalizeSave(parsed);
  } catch (error) {
    console.warn('NOVA save could not be read; starting with a fresh local profile.', error);
    return cloneDefault();
  }
}

export function writeSave(state) {
  const snapshot = { ...state, updatedAt: new Date().toISOString() };
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot));
    return { ok: true, state: snapshot };
  } catch (error) {
    console.error('NOVA local save failed.', error);
    return { ok: false, error };
  }
}

export function completeMission(state, missionId) {
  const completedMissions = [...new Set([...state.completedMissions, missionId])].sort((a, b) => a - b);
  return { ...state, completedMissions, missionId: Math.min(11, Math.max(state.missionId, missionId + 1)) };
}

export function resetSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (error) { console.warn('NOVA save reset failed.', error); }
  return cloneDefault();
}

export function exportSave(state) {
  return JSON.stringify({ ...state, updatedAt: new Date().toISOString() }, null, 2);
}

export function importSave(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (parsed?.version !== 1 || !Number.isInteger(parsed.missionId) || parsed.missionId < 1 || parsed.missionId > 11) {
    throw new Error('Invalid NOVA FRONTIER save file.');
  }
  return normalizeSave(parsed);
}
