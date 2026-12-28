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

const PLANET_IDS = new Set(['kepler-outpost', 'vesper-9', 'nacre', 'orison']);
const GRAPHICS_LEVELS = new Set(['low', 'medium', 'high', 'ultra']);
const CAMERA_MODES = new Set(['first-person', 'third-person']);
const TRADE_GOOD_IDS = ['alloy', 'crystal', 'bio-sample', 'data-core'];

function finiteNumber(value, fallback, min = 0, max = Number.MAX_SAFE_INTEGER) {
  let number;
  try {
    number = Number(value);
  } catch {
    number = Number.NaN;
  }
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

function normalizeSave(parsed) {
  const defaults = cloneDefault();
  const completedMissions = Array.isArray(parsed.completedMissions)
    ? [...new Set(parsed.completedMissions.filter(id => Number.isInteger(id) && id >= 1 && id <= 10))].sort((a, b) => a - b)
    : defaults.completedMissions;
  const discoveredEntries = Array.isArray(parsed.discoveredEntries)
    ? [...new Set(parsed.discoveredEntries.filter(entry => typeof entry === 'string' && entry.length > 0 && entry.length <= 128))].slice(0, 500)
    : defaults.discoveredEntries;
  const asRecord = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const rawResources = asRecord(parsed.resources);
  const rawSettings = asRecord(parsed.settings);
  const rawNavigation = asRecord(parsed.navigation);
  const rawInventory = asRecord(parsed.inventory);
  const rawInventoryItems = asRecord(rawInventory.items);
  const inventory = {
    credits: Math.floor(finiteNumber(rawInventory.credits, finiteNumber(rawResources.credits, defaults.resources.credits))),
    items: Object.fromEntries(TRADE_GOOD_IDS.map(id => [id, Math.floor(finiteNumber(rawInventoryItems[id], 0))]))
  };
  const currentPlanet = PLANET_IDS.has(rawNavigation.currentPlanet) ? rawNavigation.currentPlanet : defaults.navigation.currentPlanet;
  const destination = PLANET_IDS.has(rawNavigation.destination) && rawNavigation.destination !== currentPlanet
    ? rawNavigation.destination : null;
  const visited = Array.isArray(rawNavigation.visited)
    ? [...new Set(rawNavigation.visited.filter(id => PLANET_IDS.has(id)))]
    : [...defaults.navigation.visited];
  if (!visited.includes(currentPlanet)) visited.push(currentPlanet);
  const language = ['en', 'ar', 'tr'].includes(rawSettings.language) ? rawSettings.language : defaults.settings.language;
  const graphics = GRAPHICS_LEVELS.has(rawSettings.graphics) ? rawSettings.graphics : defaults.settings.graphics;
  const camera = CAMERA_MODES.has(rawSettings.camera) ? rawSettings.camera : defaults.settings.camera;
  return {
    ...defaults,
    ...parsed,
    missionId: Number.isInteger(parsed.missionId) ? Math.min(11, Math.max(1, parsed.missionId)) : defaults.missionId,
    inventory,
    resources: {
      credits: finiteNumber(rawResources.credits, defaults.resources.credits),
      researchData: finiteNumber(rawResources.researchData, defaults.resources.researchData),
      fuel: finiteNumber(rawResources.fuel, defaults.resources.fuel, 0, 100),
      shipPower: finiteNumber(rawResources.shipPower, defaults.resources.shipPower, 0, 100),
      oxygen: finiteNumber(rawResources.oxygen, defaults.resources.oxygen, 0, 100)
    },
    settings: {
      ...DEFAULT_SAVE.settings,
      ...rawSettings,
      language,
      graphics,
      camera,
      subtitles: typeof rawSettings.subtitles === 'boolean' ? rawSettings.subtitles : defaults.settings.subtitles,
      voiceVolume: finiteNumber(rawSettings.voiceVolume, defaults.settings.voiceVolume, 0, 1),
      musicVolume: finiteNumber(rawSettings.musicVolume, defaults.settings.musicVolume, 0, 1),
      effectsVolume: finiteNumber(rawSettings.effectsVolume, defaults.settings.effectsVolume, 0, 1)
    },
    navigation: {
      ...DEFAULT_SAVE.navigation,
      ...rawNavigation,
      currentPlanet,
      destination,
      routeStatus: destination ? 'plotted' : rawNavigation.routeStatus === 'arrived' ? 'arrived' : 'idle',
      visited
    },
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
  try {
    const source = state && typeof state === 'object' && !Array.isArray(state) ? state : {};
    const snapshot = normalizeSave({ ...source, version: 1 });
    snapshot.updatedAt = new Date().toISOString();
    localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot));
    return { ok: true, state: snapshot };
  } catch (error) {
    console.error('NOVA local save failed.', error);
    return { ok: false, error };
  }
}

export function completeMission(state, missionId) {
  if (!state || typeof state !== 'object' || !Number.isInteger(missionId) || missionId < 1 || missionId > 10) return state;
  const existing = Array.isArray(state.completedMissions)
    ? state.completedMissions.filter(id => Number.isInteger(id) && id >= 1 && id <= 10)
    : [];
  const completedMissions = [...new Set([...existing, missionId])].sort((a, b) => a - b);
  const currentMission = Number.isInteger(state.missionId) ? state.missionId : 1;
  return { ...state, completedMissions, missionId: Math.min(11, Math.max(1, currentMission, missionId + 1)) };
}

export function resetSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (error) { console.warn('NOVA save reset failed.', error); }
  return cloneDefault();
}

export function exportSave(state) {
  const source = state && typeof state === 'object' && !Array.isArray(state) ? state : {};
  const snapshot = normalizeSave({ ...source, version: 1 });
  snapshot.updatedAt = new Date().toISOString();
  return JSON.stringify(snapshot, null, 2);
}

export function importSave(jsonText) {
  if (typeof jsonText !== 'string' || jsonText.length === 0 || jsonText.length > 2_000_000) {
    throw new TypeError('Save data must be a non-empty text file under 2 MB.');
  }
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)
    || parsed.version !== 1 || !Number.isInteger(parsed.missionId) || parsed.missionId < 1 || parsed.missionId > 11) {
    throw new Error('Invalid NOVA FRONTIER save file.');
  }
  return normalizeSave(parsed);
}
