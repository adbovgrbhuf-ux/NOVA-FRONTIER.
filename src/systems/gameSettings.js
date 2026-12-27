import { writeSave } from './saveManager.js';

const VOLUME_SETTINGS = new Set(['voiceVolume', 'musicVolume', 'effectsVolume']);
const BOOLEAN_SETTINGS = new Set(['subtitles']);

function validateSetting(key, value) {
  if (typeof key !== 'string' || key.length === 0) {
    throw new Error('Setting key must be a non-empty string.');
  }

  if (Object.hasOwn(SETTING_OPTIONS, key)) {
    if (!SETTING_OPTIONS[key].includes(value)) {
      throw new Error(`Invalid value for setting "${key}".`);
    }
    return value;
  }

  if (VOLUME_SETTINGS.has(key)) {
    let volume;
    try {
      volume = Number(value);
    } catch {
      volume = Number.NaN;
    }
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
  if (!saveState || typeof saveState !== 'object' || Array.isArray(saveState)) {
    throw new Error('A valid save state is required to update game settings.');
  }

  const validatedValue = validateSetting(key, value);
  const currentSettings = saveState.settings && typeof saveState.settings === 'object' && !Array.isArray(saveState.settings)
    ? saveState.settings
    : {};
  const next = {
    ...saveState,
    settings: { ...currentSettings, [key]: validatedValue }
  };
  const result = writeSave(next);
  return { state: result.ok ? result.state : next, saved: result.ok };
}

export const SETTING_OPTIONS = Object.freeze({
  graphics: Object.freeze(['low', 'medium', 'high', 'ultra']),
  camera: Object.freeze(['first-person', 'third-person']),
  language: Object.freeze(['ar', 'en', 'tr'])
});
