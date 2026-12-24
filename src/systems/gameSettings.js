import { writeSave } from './saveManager.js';

export function updateSetting(saveState, key, value) {
  const allowed = ['language', 'subtitles', 'voiceVolume', 'musicVolume', 'effectsVolume', 'graphics', 'camera'];
  if (!allowed.includes(key)) throw new Error(`Unsupported setting: ${key}`);
  const next = { ...saveState, settings: { ...saveState.settings, [key]: value } };
  const result = writeSave(next);
  return { state: result.ok ? result.state : next, saved: result.ok };
}

export const SETTING_OPTIONS = {
  graphics: ['low', 'medium', 'high', 'ultra'],
  camera: ['first-person', 'third-person'],
  language: ['ar', 'en', 'tr']
};
