import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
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

import { createInventory, trade } from '../src/systems/economy.js';
import { createCrewState, assignCrewTask, updateCrewCondition } from '../src/systems/crewSystem.js';
import { createGatePuzzle, pressGateSymbol, resetGatePuzzle } from '../src/systems/puzzleSystem.js';
import { createShipState, simulateSuitAndShip, refuel, recharge } from '../src/systems/shipSystems.js';
import { getEnvironment, applyGravity, advanceWeather } from '../src/systems/planetEnvironment.js';
import { getGroundSignalContacts, getGroundScannerProgress } from '../src/systems/groundScanner.js';

test('economy transactions preserve credits and stock invariants', () => {
  const empty = createInventory();
  const denied = trade(empty, 'alloy', 1, 'buy');
  assert.equal(denied.ok, false);
  assert.equal(denied.reason, 'insufficient-credits');
  const funded = { ...empty, credits: 100 };
  const bought = trade(funded, 'alloy', 2, 'buy');
  assert.equal(bought.ok, true);
  assert.equal(bought.inventory.credits, 76);
  assert.equal(bought.inventory.items.alloy, 2);
  const sold = trade(bought.inventory, 'alloy', 1, 'sell');
  assert.equal(sold.ok, true);
  assert.equal(sold.inventory.credits, 84);
  assert.equal(sold.inventory.items.alloy, 1);
  assert.equal(trade(empty, 'alloy', 1, 'sell').reason, 'insufficient-stock');
  assert.equal(trade(funded, 'unknown-good', 1, 'buy').reason, 'invalid-order');
});

test('crew assignments and condition updates remain bounded', () => {
  const crew = createCrewState();
  assert.equal(crew.length, 8);
  const assigned = assignCrewTask(crew, 'marcus', 'repair-reactor');
  assert.equal(assigned.find(member => member.id === 'marcus').assignedTask, 'repair-reactor');
  const worked = updateCrewCondition(assigned, 3600);
  assert.ok(worked.find(member => member.id === 'marcus').fatigue <= 100);
  const rested = updateCrewCondition(worked, 3600, true);
  assert.ok(rested.every(member => member.fatigue >= 0 && member.fatigue <= 100));
  assert.throws(() => assignCrewTask(crew, 'missing-member', 'task'), /Unknown crew member/);
});

test('gate puzzle only solves the exact sequence and can reset', () => {
  let puzzle = createGatePuzzle([2, 0, 1]);
  puzzle = pressGateSymbol(puzzle, 2);
  puzzle = pressGateSymbol(puzzle, 0);
  puzzle = pressGateSymbol(puzzle, 1);
  assert.equal(puzzle.solved, true);
  assert.equal(puzzle.attempts, 1);
  assert.equal(pressGateSymbol(puzzle, 0).solved, true);
  const reset = resetGatePuzzle(puzzle);
  assert.equal(reset.solved, false);
  assert.deepEqual(reset.input, []);
  let wrong = createGatePuzzle([2, 0, 1]);
  wrong = pressGateSymbol(wrong, 0);
  wrong = pressGateSymbol(wrong, 0);
  wrong = pressGateSymbol(wrong, 1);
  assert.equal(wrong.solved, false);
  assert.deepEqual(wrong.input, []);
});

test('ship simulation clamps resources and recovery never exceeds limits', () => {
  const ship = createShipState({ fuel: 120, shipPower: 40, oxygen: 30 });
  assert.equal(ship.fuel, 100);
  const running = simulateSuitAndShip(ship, 2, { sealed: false });
  assert.ok(running.power < ship.power);
  assert.ok(running.oxygen < ship.oxygen);
  assert.equal(refuel({ fuel: 95 }, 20).fuel, 100);
  assert.equal(recharge({ power: 95 }, 20).power, 100);
});

test('planet environments provide bounded weather and gravity values', () => {
  assert.equal(getEnvironment('vesper-9').gravity, 1.08);
  assert.ok(applyGravity(10, 'orison') > 0);
  const weather = advanceWeather(getEnvironment('nacre'), 120);
  assert.ok(weather.windStrength >= 0 && weather.windStrength <= 1);
  assert.ok(weather.visibility >= 0.12 && weather.visibility <= 1);
  assert.ok(weather.precipitation >= 0 && weather.precipitation <= 1);
});

test('ground scanner returns sorted contacts and tracks discovered samples', () => {
  const contacts = getGroundSignalContacts('kepler-outpost', { x: 0, z: 0 });
  assert.equal(contacts.length, 3);
  assert.ok(contacts[0].distance <= contacts[1].distance);
  const first = contacts[0];
  const progress = getGroundScannerProgress('kepler-outpost', [first.id]);
  assert.equal(progress.recovered, 1);
  assert.equal(progress.total, 3);
  assert.equal(getGroundSignalContacts('kepler-outpost', { x: 0, z: 0 }, 0, [first.id]).length, 2);
});


test('trade rejects fractional, non-finite and unsafe quantities without changing inventory', () => {
  const inventory = { credits: 500, items: { alloy: 4, crystal: 2, 'bio-sample': 0, 'data-core': 0 } };
  for (const quantity of [0.5, 1.25, NaN, Infinity, -1, Number.MAX_SAFE_INTEGER + 1]) {
    const result = trade(inventory, 'alloy', quantity, 'buy');
    assert.equal(result.ok, false, String(quantity));
    assert.equal(result.reason, 'invalid-order', String(quantity));
    assert.equal(inventory.credits, 500);
    assert.equal(inventory.items.alloy, 4);
  }
});

test('trade rejects credit overflow and leaves the original inventory untouched', () => {
  const inventory = {
    credits: Number.MAX_SAFE_INTEGER,
    items: { alloy: 1, crystal: 0, 'bio-sample': 0, 'data-core': 0 }
  };
  const result = trade(inventory, 'alloy', 1, 'sell');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'transaction-overflow');
  assert.equal(inventory.credits, Number.MAX_SAFE_INTEGER);
  assert.equal(inventory.items.alloy, 1);
});

test('save round-trip preserves inventory, language, graphics and navigation history', () => {
  installLocalStorage();
  const source = {
    missionId: 6,
    inventory: { credits: 275, items: { alloy: 3, crystal: 2, 'bio-sample': 1, 'data-core': 0 } },
    settings: { language: 'ar', graphics: 'ultra', camera: 'third-person', subtitles: false },
    navigation: { currentPlanet: 'nacre', destination: null, routeStatus: 'arrived', visited: ['kepler-outpost', 'nacre'] }
  };
  const restored = importSave(exportSave(source));
  assert.equal(restored.inventory.credits, 275);
  assert.equal(restored.inventory.items.alloy, 3);
  assert.equal(restored.settings.language, 'ar');
  assert.equal(restored.settings.graphics, 'ultra');
  assert.equal(restored.settings.camera, 'third-person');
  assert.equal(restored.settings.subtitles, false);
  assert.deepEqual(restored.navigation.visited, ['kepler-outpost', 'nacre']);
});

test('save import sanitizes invalid settings and navigation without losing valid progress', () => {
  const imported = importSave(JSON.stringify({
    version: 1,
    missionId: 11,
    completedMissions: [1, 1, 4, 99, '6'],
    discoveredEntries: ['archive-a', '', 42, 'archive-a'],
    settings: {
      language: 'xx',
      graphics: 'cinematic-unknown',
      camera: 'overhead',
      subtitles: 'false',
      voiceVolume: 4,
      musicVolume: -2,
      effectsVolume: 'not-a-number'
    },
    navigation: {
      currentPlanet: 'not-a-planet',
      destination: 'not-a-planet',
      routeStatus: 'in-transit',
      visited: ['nacre', 'nacre', 'unknown', 'orison']
    }
  }));
  assert.equal(imported.missionId, 11);
  assert.deepEqual(imported.completedMissions, [1, 4]);
  assert.deepEqual(imported.discoveredEntries, ['archive-a']);
  assert.equal(imported.settings.language, 'en');
  assert.equal(imported.settings.graphics, 'high');
  assert.equal(imported.settings.camera, 'first-person');
  assert.equal(imported.settings.subtitles, true);
  assert.equal(imported.settings.voiceVolume, 1);
  assert.equal(imported.settings.musicVolume, 0);
  assert.equal(imported.settings.effectsVolume, 0.8);
  assert.equal(imported.navigation.currentPlanet, 'kepler-outpost');
  assert.equal(imported.navigation.destination, null);
  assert.equal(imported.navigation.routeStatus, 'idle');
  assert.deepEqual(imported.navigation.visited, ['nacre', 'orison', 'kepler-outpost']);
});

test('save import rejects non-object payloads and unsupported versions', () => {
  for (const payload of ['null', '[]', '"save"', '{"version":2,"missionId":1}', '{"version":1,"missionId":0}']) {
    assert.throws(() => importSave(payload), /Invalid NOVA FRONTIER/);
  }
});

test('campaign mission data is complete and every mission has actionable beats', () => {
  const missions = CAMPAIGN.flatMap(chapter => chapter.missions);
  for (const mission of missions) {
    assert.equal(typeof mission.title, 'string');
    assert.ok(mission.title.length > 0);
    assert.equal(typeof mission.location, 'string');
    assert.ok(mission.location.length > 0);
    assert.equal(typeof mission.objective, 'string');
    assert.ok(mission.objective.length > 0);
    assert.ok(Array.isArray(mission.beats) && mission.beats.length >= 3);
    assert.ok(mission.beats.every(beat => typeof beat === 'string' && beat.length > 0));
  }
  assert.deepEqual(CREW.map(member => member.id), [
    'abdullah', 'adrian', 'elena', 'sarah', 'marcus', 'kareem', 'hassan', 'nova'
  ]);
});

test('sealed ship oxygen consumption is lower than exposed exploration', () => {
  const initial = createShipState({ fuel: 80, shipPower: 70, oxygen: 60 });
  const sealed = simulateSuitAndShip(initial, 2, { sealed: true });
  const exposed = simulateSuitAndShip(initial, 2, { sealed: false });
  assert.equal(sealed.oxygen, 59.84);
  assert.equal(exposed.oxygen, 59.6);
  assert.ok(sealed.oxygen > exposed.oxygen);
  assert.equal(initial.oxygen, 60);
});

test('ship simulation handles invalid elapsed time and never mutates its input', () => {
  const initial = createShipState({ fuel: 40, shipPower: 1, oxygen: 1 });
  const snapshot = structuredClone(initial);
  const invalid = simulateSuitAndShip(initial, Number.NaN, { sealed: false });
  const capped = simulateSuitAndShip(initial, 999, { sealed: false });
  assert.deepEqual(initial, snapshot);
  assert.equal(invalid.power, initial.power);
  assert.equal(invalid.oxygen, initial.oxygen);
  assert.equal(capped.power, 0.76);
  assert.equal(capped.oxygen, 0.6);
  assert.equal(capped.alert, 'warning');
});

test('ship resource recovery is bounded, immutable, and refreshes alert state', () => {
  const initial = { fuel: 10, power: 10, oxygen: 15, hullIntegrity: 100, temperature: 21 };
  const refueled = refuel(initial, 5);
  const recharged = recharge(initial, 10);
  assert.equal(initial.fuel, 10);
  assert.equal(initial.power, 10);
  assert.equal(refueled.fuel, 15);
  assert.equal(refueled.alert, 'warning');
  assert.equal(recharged.power, 20);
  assert.equal(recharged.alert, 'warning');
  assert.equal(refuel(initial, -50).fuel, 10);
  assert.equal(recharge(initial, Number.POSITIVE_INFINITY).power, 10);
});

import { resolveCircleCollisions } from '../src/systems/worldCollision.js';

class TestVector3 {
  constructor(x, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  clone() { return new TestVector3(this.x, this.y, this.z); }
}

test('swept surface collision prevents fast movement crossing a rock footprint', () => {
  const previous = new TestVector3(-5, 3, 0);
  const desired = new TestVector3(5, 3, 0);
  const resolved = resolveCircleCollisions(previous, desired, [{ x: 0, z: 0, radius: 1 }], 0.5);
  assert.ok(resolved.x <= -1.5 + 1e-6);
  assert.equal(resolved.y, 3);
  assert.equal(resolved.z, 0);
  assert.equal(previous.x, -5);
  assert.equal(desired.x, 5);
});

test('swept collision blocks a fast inward move starting exactly at rock contact', () => {
  const previous = new TestVector3(-1.5, 0, 0);
  const desired = new TestVector3(5, 0, 0);
  const resolved = resolveCircleCollisions(previous, desired, [{ x: 0, z: 0, radius: 1 }], 0.5);
  assert.ok(resolved.x <= -1.5 + 1e-6);
  assert.equal(resolved.z, 0);
});

test('swept collision recovers an embedded start before a fast move can cross a rock', () => {
  const previous = new TestVector3(-0.5, 0, 0);
  const desired = new TestVector3(5, 0, 0);
  const resolved = resolveCircleCollisions(previous, desired, [{ x: 0, z: 0, radius: 1 }], 0.5);
  assert.ok(resolved.x <= -1.5 + 1e-6);
  assert.ok(Math.hypot(resolved.x, resolved.z) >= 1.5 - 1e-6);
  assert.equal(previous.x, -0.5);
});

test('surface collision slides along an obstacle without entering its footprint', () => {
  const previous = new TestVector3(-5, 0, -1);
  const desired = new TestVector3(5, 0, -1);
  const resolved = resolveCircleCollisions(previous, desired, [{ x: 0, z: 0, radius: 1 }], 0.5);
  assert.ok(Math.hypot(resolved.x, resolved.z) >= 1.5 - 1e-6);
  assert.ok(resolved.x > -5);
  assert.ok(resolved.z < 0);
});

test('surface collision ignores malformed obstacles and handles an empty collider list', () => {
  const previous = new TestVector3(0, 0, 0);
  const desired = new TestVector3(4, 2, 3);
  const resolved = resolveCircleCollisions(previous, desired, [
    null, { x: Number.NaN, z: 0, radius: 2 }, { x: 0, z: 0, radius: -1 }
  ], 0.5);
  assert.deepEqual(resolved, desired);
  assert.notEqual(resolved, desired);
  assert.deepEqual(resolveCircleCollisions(previous, desired, null, 0.5), desired);
});


test('startup page queues an early touch or pointer press until the game module is ready', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const startupScript = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0]?.[1];
  assert.ok(startupScript, 'startup diagnostic script must exist');

  const listeners = new Map();
  let statusPanel = null;
  const document = {
    addEventListener(type, handler) {
      const handlers = listeners.get(type) ?? [];
      handlers.push(handler);
      listeners.set(type, handlers);
    },
    getElementById(id) {
      return id === 'nova-startup-status' ? statusPanel : null;
    },
    createElement() {
      return { style: {}, textContent: '' };
    },
    body: {
      appendChild(element) {
        statusPanel = element;
      }
    }
  };
  const window = { addEventListener() {} };
  runInNewContext(startupScript, { window, document });

  const startEvent = {
    target: { closest: selector => selector === '#start-button' ? {} : null },
    pointerType: 'touch'
  };
  for (const eventName of ['pointerdown', 'touchstart', 'click']) {
    const handlers = listeners.get(eventName) ?? [];
    assert.ok(handlers.length > 0, eventName + ' must be captured before module initialization');
    handlers.forEach(handler => handler(startEvent));
    assert.equal(window.__novaStartRequested, true, eventName + ' must queue the start request');
    assert.match(statusPanel.textContent, /START INPUT QUEUED/);
    window.__novaStartRequested = false;
  }

  // Once main.js has registered the real button handlers, later taps must not
  // leave a stale early-start request waiting on the window object.
  window.__novaGameReady = true;
  for (const eventName of ['pointerdown', 'touchstart', 'click']) {
    (listeners.get(eventName) ?? []).forEach(handler => handler(startEvent));
    assert.equal(window.__novaStartRequested, false, eventName + ' must not queue after game readiness');
  }
});


test('main module DOM selectors remain present in the startup document', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const documentIds = new Set([...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]));
  const selectors = [...main.matchAll(/document\.querySelector\(['"]#([^'"]+)['"]\)/g)]
    .map(match => match[1]);
  assert.ok(selectors.length > 0, 'main module must declare its DOM contract');
  const missing = [...new Set(selectors.filter(id => !documentIds.has(id)))];
  assert.deepEqual(missing, [], 'every main-module ID selector must exist in index.html');
});


test('focus loss clears held movement and stale touch-look input', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const reset = main.match(/function clearMovementInput\(\) \{([\s\S]*?)\n\}/);
  assert.ok(reset, 'main module must provide a movement reset handler');
  assert.match(reset[1], /keys\[code\] = false/);
  assert.match(reset[1], /jumpLatch = false/);
  assert.match(reset[1], /touchLookPoint = null/);
});
