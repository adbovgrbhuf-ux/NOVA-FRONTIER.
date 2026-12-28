import test from 'node:test';
import assert from 'node:assert/strict';
import {
  loadSave,
  writeSave,
  completeMission,
  exportSave,
  importSave,
  resetSave
} from '../src/systems/saveManager.js';
import {
  createNavigationState,
  plotRoute,
  arriveAtDestination
} from '../src/systems/navigation.js';

function installLocalStorage(initial = null) {
  const values = new Map();
  if (initial !== null) values.set('nova-frontier-mission-protocol-save-v1', initial);
  globalThis.localStorage = {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
  return values;
}

test('fresh profile starts with safe campaign and resource defaults', () => {
  installLocalStorage();
  const save = loadSave();
  assert.equal(save.missionId, 1);
  assert.equal(save.resources.fuel, 100);
  assert.deepEqual(save.completedMissions, []);
});

test('corrupt local JSON falls back without crashing startup', () => {
  installLocalStorage('{broken');
  const save = loadSave();
  assert.equal(save.missionId, 1);
  assert.equal(save.navigation.currentPlanet, 'kepler-outpost');
});

test('save normalization clamps resources and filters invalid inventory', () => {
  installLocalStorage();
  const result = writeSave({
    missionId: 4,
    resources: { credits: 90, fuel: 150, oxygen: -5, shipPower: 55, researchData: 8 },
    inventory: { credits: 90, items: { alloy: 3, crystal: -8, unknown: 99 } }
  });
  assert.equal(result.ok, true);
  assert.equal(result.state.resources.fuel, 100);
  assert.equal(result.state.resources.oxygen, 0);
  assert.deepEqual(result.state.inventory.items, {
    alloy: 3, crystal: 0, 'bio-sample': 0, 'data-core': 0
  });
});

test('mission completion is idempotent and never moves campaign backwards', () => {
  const first = completeMission({ missionId: 3, completedMissions: [1] }, 3);
  const repeated = completeMission(first, 3);
  const older = completeMission({ missionId: 8, completedMissions: [] }, 2);
  assert.deepEqual(first.completedMissions, [1, 3]);
  assert.deepEqual(repeated.completedMissions, [1, 3]);
  assert.equal(first.missionId, 4);
  assert.equal(older.missionId, 8);
});

test('exported profile imports with vehicle and crew progress intact', () => {
  const source = {
    missionId: 5,
    completedMissions: [1, 2, 3, 4],
    vehicle: { roverDeployed: true, battery: 42, upgradeLevel: 1 },
    crewExperience: { elena: 6 }
  };
  const restored = importSave(exportSave(source));
  assert.equal(restored.vehicle.roverDeployed, true);
  assert.equal(restored.vehicle.battery, 42);
  assert.equal(restored.crewExperience.elena, 6);
});

test('invalid imported save is rejected before it can replace a profile', () => {
  assert.throws(() => importSave('{"version":1,"missionId":99}'), /Invalid NOVA FRONTIER/);
  assert.throws(() => importSave(''), /non-empty text file/);
});

test('route plotting charges fuel once and rejects duplicate destination', () => {
  const initial = createNavigationState();
  const plotted = plotRoute(initial, 'vesper-9', 10);
  const duplicate = plotRoute(plotted.navigation, 'vesper-9', 5);
  assert.equal(plotted.ok, true);
  assert.equal(plotted.fuelCost, 5);
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.reason, 'route-already-plotted');
  assert.equal(duplicate.navigation.destination, 'vesper-9');
});

test('arrival updates current planet and visited history', () => {
  const plotted = plotRoute(createNavigationState(), 'nacre', 20);
  const arrived = arriveAtDestination(plotted.navigation);
  assert.equal(arrived.currentPlanet, 'nacre');
  assert.equal(arrived.destination, null);
  assert.equal(arrived.routeStatus, 'arrived');
  assert.ok(arrived.visited.includes('nacre'));
});

test('navigation rejects unknown destinations, current location, and low fuel', () => {
  const initial = createNavigationState();
  assert.equal(plotRoute(initial, 'unknown-world', 20).reason, 'unknown-destination');
  assert.equal(plotRoute(initial, 'kepler-outpost', 20).reason, 'already-here');
  assert.equal(plotRoute(initial, 'orison', 4).reason, 'insufficient-fuel');
});

test('reset removes persisted profile and returns defaults', () => {
  const storage = installLocalStorage('{"version":1,"missionId":7}');
  const save = resetSave();
  assert.equal(save.missionId, 1);
  assert.equal(storage.has('nova-frontier-mission-protocol-save-v1'), false);
});

import { CAMPAIGN, CREW, getMission, getChapterForMission } from '../src/data/campaign.js';

test('campaign contains ten unique missions across six chapters', () => {
  const missions = CAMPAIGN.flatMap(chapter => chapter.missions);
  assert.equal(CAMPAIGN.length, 6);
  assert.equal(missions.length, 10);
  assert.deepEqual(missions.map(mission => mission.id), [1,2,3,4,5,6,7,8,9,10]);
  assert.equal(new Set(missions.map(mission => mission.id)).size, 10);
  assert.equal(getMission(10).title, 'The Final Protocol');
  assert.equal(getChapterForMission(9).chapter, 5);
});

test('official crew roster includes commander and all core roles', () => {
  const ids = CREW.map(member => member.id);
  assert.equal(ids.length, 8);
  assert.equal(new Set(ids).size, 8);
  assert.ok(ids.includes('abdullah'));
  assert.ok(ids.includes('nova'));
  assert.ok(CREW.some(member => member.role === 'Chief Engineer'));
  assert.ok(CREW.some(member => member.role === 'Scientist'));
});
