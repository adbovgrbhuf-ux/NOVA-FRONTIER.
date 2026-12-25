import { writeSave } from './saveManager.js';

const VOLUME_SETTINGS = new Set(['voiceVolume', 'musicVolume', 'effectsVolume']);
const BOOLEAN_SETTINGS = new Set(['subtitles']);

function validateSetting(key, value) {
  if (Object.hasOwn(SETTING_OPTIONS, key)) {
    if (!SETTING_OPTIONS[key].includes(value)) {
      throw new Error(`Invalid value for setting "${key}".`);
    }
    return value;
  }

  if (VOLUME_SETTINGS.has(key)) {
    const volume = Number(value);
    if (!Number.isFinite(volume) || volume < 0 || volume > 1) {
      throw new Error(`Setting "${key}" must be between 0 and 1.`);
    }
    return volume;
  }

  if (BOOLEAN_SETTINGS.has(key)) {
    if (typeof value !== 'boolean') {
      throw new Error(`Setting "${key}" must be a boolean.`);
    }
    return value;
  }

  throw new Error(`Unsupported setting: ${key}`);
}

export function updateSetting(saveState, key, value) {
  const validatedValue = validateSetting(key, value);
  const next = {
    ...saveState,
    settings: { ...saveState.settings, [key]: validatedValue }
  };
  const result = writeSave(next);
  return { state: result.ok ? result.state : next, saved: result.ok };
}

export const SETTING_OPTIONS = {
  graphics: ['low', 'medium', 'high', 'ultra'],
  camera: ['first-person', 'third-person'],
  language: ['ar', 'en', 'tr']
};
