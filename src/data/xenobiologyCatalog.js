export const LIFEFORM_CATALOG = [
  { id: 'silica-crawler', name: 'Silica Crawler', classification: 'Unclassified microfauna', habitat: 'Mineral-rich rock fields', scanStatus: 'unknown', notes: 'Trace movement detected in mineral deposits. Biological origin unconfirmed.' },
  { id: 'vesper-spore', name: 'Vesper Spore Colony', classification: 'Possible fungal analogue', habitat: 'Vesper-9 volcanic caverns', scanStatus: 'unknown', notes: 'Dormant samples show unusual energy response.' },
  { id: 'nacre-drifter', name: 'Nacre Drifter', classification: 'Aquatic organism', habitat: 'Nacre upper ocean layers', scanStatus: 'unknown', notes: 'Long-range sonar returns indicate a coordinated moving signature.' },
  { id: 'orison-lumen', name: 'Orison Lumen', classification: 'Subsurface organism', habitat: 'Orison ice caverns', scanStatus: 'unknown', notes: 'Bioluminescent traces observed beneath translucent ice.' }
];

export function scanLifeform(catalog, lifeformId) {
  if (!Array.isArray(catalog) || typeof lifeformId !== 'string' || !lifeformId) {
    return { ok: false, reason: 'unknown-target', catalog: Array.isArray(catalog) ? catalog : [] };
  }
  const target = catalog.find(item => item && item.id === lifeformId);
  if (!target) return { ok: false, reason: 'unknown-target', catalog };
  const updated = catalog.map(item => item && item.id === lifeformId
    ? { ...item, scanStatus: 'scanned' }
    : item);
  return { ok: true, entry: { ...target, scanStatus: 'scanned' }, catalog: updated };
}

export function getScannedLifeforms(catalog) {
  if (!Array.isArray(catalog)) return [];
  return catalog.filter(item => item && item.scanStatus === 'scanned');
}
