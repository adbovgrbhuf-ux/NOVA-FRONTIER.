const SCAN_NODES = {
  'kepler-outpost': [
    { id: 'kepler-alloy-vein', kind: 'alloy', label: 'STRUCTURAL ALLOY DEPOSIT', x: 34, z: -48 },
    { id: 'kepler-crystal-seam', kind: 'crystal', label: 'ENERGY CRYSTAL VEIN', x: -42, z: -112 },
    { id: 'kepler-ancient-trace', kind: 'artifact', label: 'ANCIENT SIGNAL TRACE', x: 52, z: -96 }
  ],
  'vesper-9': [
    { id: 'vesper-alloy-vein', kind: 'alloy', label: 'STRUCTURAL ALLOY DEPOSIT', x: 34, z: -30 },
    { id: 'vesper-crystal-seam', kind: 'crystal', label: 'ENERGY CRYSTAL VEIN', x: -48, z: -108 },
    { id: 'vesper-ancient-trace', kind: 'artifact', label: 'ANCIENT SIGNAL TRACE', x: 48, z: -142 }
  ],
  nacre: [
    { id: 'nacre-alloy-vein', kind: 'alloy', label: 'STRUCTURAL ALLOY DEPOSIT', x: -44, z: -34 },
    { id: 'nacre-crystal-seam', kind: 'crystal', label: 'ENERGY CRYSTAL VEIN', x: 48, z: -116 },
    { id: 'nacre-ancient-trace', kind: 'artifact', label: 'ANCIENT SIGNAL TRACE', x: -58, z: -142 }
  ],
  orison: [
    { id: 'orison-alloy-vein', kind: 'alloy', label: 'STRUCTURAL ALLOY DEPOSIT', x: 38, z: -32 },
    { id: 'orison-crystal-seam', kind: 'crystal', label: 'ENERGY CRYSTAL VEIN', x: -44, z: -108 },
    { id: 'orison-ancient-trace', kind: 'artifact', label: 'ANCIENT SIGNAL TRACE', x: 48, z: -142 }
  ]
};

const DIRECTIONS = ['FRONT', 'FRONT RIGHT', 'RIGHT', 'BACK RIGHT', 'BACK', 'BACK LEFT', 'LEFT', 'FRONT LEFT'];

function safeNumber(value, fallback = NaN) {
  try {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  } catch {
    return fallback;
  }
}

export function getGroundSignalContacts(planetId, position, heading = 0, discoveredEntries = []) {
  if (!position) return [];
  const x = safeNumber(position.x);
  const z = safeNumber(position.z);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return [];
  const safeHeading = safeNumber(heading, 0);
  const discovered = new Set(Array.isArray(discoveredEntries) ? discoveredEntries : []);
  return (SCAN_NODES[planetId] ?? [])
    .filter(node => !discovered.has(node.id))
    .map(node => {
      const dx = node.x - x;
      const dz = node.z - z;
      const distance = Math.hypot(dx, dz);
      if (!Number.isFinite(distance)) return null;
      let relative = Math.atan2(dx, -dz) - safeHeading;
      relative = ((relative + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const sector = Math.round(relative / (Math.PI / 4) + 8) % 8;
      return { ...node, distance, direction: DIRECTIONS[sector] };
    })
    .filter(contact => contact !== null)
    .sort((a, b) => a.distance - b.distance);
}

export function getNearestGroundSignal(planetId, position, heading = 0, discoveredEntries = []) {
  if (!position) return null;
  const x = safeNumber(position.x);
  const z = safeNumber(position.z);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  const safeHeading = safeNumber(heading, 0);
  const nodes = SCAN_NODES[planetId] ?? [];
  const discovered = new Set(Array.isArray(discoveredEntries) ? discoveredEntries : []);
  let nearest = null;
  let nearestDistance = Infinity;
  for (const node of nodes) {
    if (discovered.has(node.id)) continue;
    const dx = node.x - x;
    const dz = node.z - z;
    const distance = Math.hypot(dx, dz);
    if (!Number.isFinite(distance)) continue;
    if (distance < nearestDistance) {
      nearest = node;
      nearestDistance = distance;
    }
  }
  if (!nearest) return null;
  let relative = Math.atan2(nearest.x - x, -(nearest.z - z)) - safeHeading;
  relative = ((relative + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  const sector = Math.round(relative / (Math.PI / 4) + 8) % 8;
  return { ...nearest, distance: nearestDistance, direction: DIRECTIONS[sector] };
}

export function getGroundScannerProgress(planetId, discoveredEntries = []) {
  const nodes = SCAN_NODES[planetId] ?? [];
  const discovered = new Set(Array.isArray(discoveredEntries) ? discoveredEntries : []);
  const recovered = nodes.reduce((count, node) => count + Number(discovered.has(node.id)), 0);
  return { recovered, total: nodes.length };
}

export const GROUND_SCANNER_RANGE = 48;
export const GROUND_SCANNER_LOCK_RANGE = 15;
export function getGroundScannerRange(upgradeLevel = 0) {
  const level = safeNumber(upgradeLevel, 0);
  const safeLevel = Math.max(0, Math.min(3, Math.floor(level)));
  return GROUND_SCANNER_RANGE + safeLevel * 8;
}
export function getGroundScannerLockRange(upgradeLevel = 0) {
  const level = safeNumber(upgradeLevel, 0);
  const safeLevel = Math.max(0, Math.min(3, Math.floor(level)));
  return GROUND_SCANNER_LOCK_RANGE + safeLevel * 2;
}
export function getGroundSignalNodes(planetId) {
  return (SCAN_NODES[planetId] ?? []).map(node => ({ ...node }));
}
