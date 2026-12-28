import * as THREE from 'three';
import { createPlayerAvatar } from './world/playerAvatar.js';
import './style.css';
import { loadSave, writeSave, completeMission } from './systems/saveManager.js';
import { applyLanguage, translate } from './systems/localization.js';
import { renderCampaignPanel } from './ui/campaignUI.js';
import { getDialogue, getFinalEpilogue } from './data/storyDialogue.js';
import { requestLandscapeMode, watchOrientation } from './systems/orientation.js';
import { createLandingZone } from './world/landingZone.js';
import { createPlanetWorlds } from './world/planetWorlds.js';
import { createPlanetSites } from './world/planetSites.js';
import { createOrisonCave } from './world/orisonCave.js';
import { createVesperResearchRelay } from './world/vesperResearchRelay.js';
import { createVesperSentinel } from './world/vesperSentinel.js';
import { createNacreObservatory } from './world/nacreObservatory.js';
import { createPlanetFauna } from './world/planetFauna.js';
import { createShipState, simulateSuitAndShip } from './systems/shipSystems.js';
import { LIFEFORM_CATALOG, scanLifeform } from './data/xenobiologyCatalog.js';
import { createGatePuzzle, pressGateSymbol } from './systems/puzzleSystem.js';
import { getEnvironment, advanceWeather } from './systems/planetEnvironment.js';
import { createCrewState, assignCrewTask, updateCrewCondition } from './systems/crewSystem.js';
import { createInventory, trade } from './systems/economy.js';
import { createShipBridge } from './world/shipBridge.js';
import { createShipExterior } from './world/shipExterior.js';
import { createShipInterior } from './world/shipInterior.js';
import { createSurveyRover, createRoverExtractionEffect } from './world/surveyRover.js';
import { createRoverScannerGuide } from './world/roverScannerGuide.js';
import { createNavigationState, plotRoute, arriveAtDestination } from './systems/navigation.js';
import { resolveCircleCollisions } from './systems/worldCollision.js';
import { getNearestGroundSignal, getGroundSignalContacts, getGroundScannerProgress, getGroundSignalNodes, GROUND_SCANNER_RANGE, GROUND_SCANNER_LOCK_RANGE, getGroundScannerRange, getGroundScannerLockRange } from './systems/groundScanner.js';

const mount = document.querySelector('#scene');
window.__novaDiagnostic?.('MAIN MODULE RUNNING');
const startScreen = document.querySelector('#start-screen');
const startButton = document.querySelector('#start-button');
const objective = document.querySelector('#objective');
const oxygenReadout = document.querySelector('#oxygen');
const powerReadout = document.querySelector('#suit-power');
const hudMeters = document.querySelectorAll('.hud-card .meter i');
const hint = document.querySelector('#hint');
const toast = document.querySelector('#toast');
const xenobiologyAlert = document.querySelector('#xenobiology-alert');
const xenobiologyAlertTitle = document.querySelector('#xenobiology-alert-title');
const xenobiologyAlertName = document.querySelector('#xenobiology-alert-name');
const xenobiologyAlertStatus = document.querySelector('#xenobiology-alert-status');
const campaignPanel = document.querySelector('#campaign-panel');
const crewTaskButton = document.querySelector('#crew-task-button');
const tradeButton = document.querySelector('#trade-button');
const systemsStatus = document.querySelector('#systems-status');
const crewConditionReadout = document.querySelector('#crew-condition-readout');
const bridgeButton = document.querySelector('#bridge-button');
const bridgePanel = document.querySelector('#bridge-panel');
const bridgeStatus = document.querySelector('#bridge-status');
const routeButtons = document.querySelectorAll('[data-destination]');
const routeFuel = document.querySelector('#route-fuel');
const jumpButton = document.querySelector('#jump-button');
const locationLabel = document.querySelector('#location-name');
const interiorPanel = document.querySelector('#interior-panel');
const interiorStatus = document.querySelector('#interior-status');
const interiorButtons = document.querySelectorAll('[data-ship-room]');
const roomActionButton = document.querySelector('#room-action-button');
const roomActionStatus = document.querySelector('#room-action-status');
const languageSelect = document.querySelector('#language-select');
const dialogueBox = document.querySelector('#dialogue-box');
const dialogueSpeaker = document.querySelector('#dialogue-speaker');
const dialogueText = document.querySelector('#dialogue-text');
const dialogueNext = document.querySelector('#dialogue-next');
let dialogueLines = [];
let dialogueIndex = 0;
let dialoguePurpose = 'opening';

let saveState = loadSave();
let shipState = createShipState(saveState.resources);
let saveAccumulator = 0;
let crewReadoutAccumulator = 0;
let crewOperationUiAccumulator = 0;
const safeCrewMetric = (value, fallback, min, max) => {
  let numeric;
  try {
    numeric = Number(value);
  } catch {
    return fallback;
  }
  return Number.isFinite(numeric) ? Math.min(max, Math.max(min, numeric)) : fallback;
};
const savedCrewMap = value => value && typeof value === 'object' && !Array.isArray(value)
  ? value
  : {};
let crewOperationProgress = { ...savedCrewMap(saveState.crewOperationProgress) };
let crewExperience = { ...savedCrewMap(saveState.crewExperience) };
const crewLevel = crewId => Math.min(5, Math.floor(safeCrewMetric(crewExperience[crewId], 0, 0, 15) / 3));
const crewSpecializations = {
  adrian: 'survey-landing-zone',
  elena: 'analyze-planetary-readings',
  sarah: 'secure-expedition-perimeter',
  marcus: 'inspect-ship-power-grid',
  kareem: 'catalog-ancient-artifacts',
  hassan: 'coordinate-resource-logistics'
};
const getCrewOperationDuration = (taskId, crewId) => {
  const base = crewOperationDurations[taskId] ?? 150;
  const levelFactor = 1 - crewLevel(crewId) * 0.05;
  const specialistFactor = crewSpecializations[crewId] === taskId ? 0.85 : 1;
  const memberTrust = crewState.find(member => member.id === crewId)?.trust ?? 50;
  const trustFactor = THREE.MathUtils.clamp(1.1 - memberTrust / 500, 0.9, 1.1);
  return Math.max(60, base * levelFactor * specialistFactor * trustFactor);
};
const crewOperationDurations = {
  'survey-landing-zone': 120,
  'analyze-planetary-readings': 150,
  'secure-expedition-perimeter': 135,
  'inspect-ship-power-grid': 120,
  'catalog-ancient-artifacts': 180,
  'coordinate-resource-logistics': 150
};
let lowResourceAlerted = false;
let lifeformCatalog = LIFEFORM_CATALOG.map(item => ({ ...item, scanStatus: saveState.discoveredEntries.includes(item.id) ? 'scanned' : 'unknown' }));
let gatePuzzle = createGatePuzzle([2, 0, 1]);
let worldElapsed = 0;
let currentWeather;
let crewState = createCrewState().map(member => ({
  ...member,
  trust: safeCrewMetric(savedCrewMap(saveState.crewTrust)[member.id], member.trust, 0, 100),
  fatigue: safeCrewMetric(savedCrewMap(saveState.crewFatigue)[member.id], member.fatigue, 0, 100),
  experience: safeCrewMetric(savedCrewMap(saveState.crewExperience)[member.id], 0, 0, 15)
}));
if (Array.isArray(saveState.crewAssignments)) {
  const validCrewIds = new Set(crewState.map(member => member.id));
  const validCrewTaskIds = new Set(Object.keys(crewOperationDurations));
  for (const assignment of saveState.crewAssignments) {
    // Old, edited, or partially corrupted local saves must never abort game startup.
    if (!assignment || typeof assignment !== 'object'
      || !validCrewIds.has(assignment.crewId)
      || !validCrewTaskIds.has(assignment.taskId)) continue;
    try {
      crewState = assignCrewTask(crewState, assignment.crewId, assignment.taskId);
    } catch (error) {
      console.warn('NOVA ignored an invalid saved crew assignment.', error);
    }
  }
}
let crewAssignmentIndex = 0;
const crewAssignments = [
  { crewId: 'adrian', taskId: 'survey-landing-zone', label: 'ADRIAN · PILOT · SURVEY LANDING ZONE' },
  { crewId: 'elena', taskId: 'analyze-planetary-readings', label: 'ELENA · SCIENCE · ANALYZE PLANETARY READINGS' },
  { crewId: 'sarah', taskId: 'secure-expedition-perimeter', label: 'SARAH · SECURITY · SECURE EXPEDITION PERIMETER' },
  { crewId: 'marcus', taskId: 'inspect-ship-power-grid', label: 'MARCUS · ENGINEERING · INSPECT POWER GRID' },
  { crewId: 'kareem', taskId: 'catalog-ancient-artifacts', label: 'KAREEM · RESEARCH · CATALOG ARTIFACTS' },
  { crewId: 'hassan', taskId: 'coordinate-resource-logistics', label: 'HASSAN · OPERATIONS · COORDINATE LOGISTICS' }
];
// Resume assignment rotation after reload and prioritize crew members without an active task.
const activeCrewIds = new Set(crewState.filter(member => member.assignedTask).map(member => member.id));
const nextUnassignedIndex = crewAssignments.findIndex(item => !activeCrewIds.has(item.crewId));
crewAssignmentIndex = nextUnassignedIndex >= 0 ? nextUnassignedIndex : 0;
function updateCrewConditionReadout() {
  if (!crewConditionReadout) return;
  const average = Math.round(crewState.reduce((sum, member) => sum + member.fatigue, 0) / Math.max(1, crewState.length));
  const mostFatigued = [...crewState].sort((a, b) => b.fatigue - a.fatigue)[0];
  const level = mostFatigued?.fatigue >= 75 ? 'REST REQUIRED' : mostFatigued?.fatigue >= 45 ? 'RECOVERY ADVISED' : 'CREW NOMINAL';
  const activeOperations = crewState.filter(member => member.assignedTask);
  const operationProgress = activeOperations.length
    ? Math.round(activeOperations.reduce((sum, member) => {
      const duration = getCrewOperationDuration(member.assignedTask, member.id);
      const elapsed = safeCrewMetric(crewOperationProgress[member.id], 0, 0, duration);
      return sum + THREE.MathUtils.clamp(elapsed / duration, 0, 1) * 100;
    }, 0) / activeOperations.length)
    : 0;
  const operationTelemetry = activeOperations.length
    ? ` · OPS ${activeOperations.length} ACTIVE · AVG PROGRESS ${operationProgress}%`
    : ' · NO ACTIVE OPERATIONS';
  crewConditionReadout.textContent = `CREW CONDITION · AVG FATIGUE ${average}% · ${mostFatigued?.name?.toUpperCase() ?? 'CREW'} ${Math.round(mostFatigued?.fatigue ?? 0)}% · ${level}${operationTelemetry}`;
}

let inventory = saveState.inventory ?? createInventory();
let navigation = createNavigationState(saveState.navigation);
currentWeather = getEnvironment(navigation.currentPlanet);
inventory.credits = saveState.resources.credits ?? inventory.credits;
let language = applyLanguage(saveState.settings.language);
languageSelect.value = language;
renderCampaignPanel(campaignPanel, saveState, language);

const orientationNotice = document.querySelector('#orientation-notice');
watchOrientation(({ landscape, touch }) => {
  orientationNotice?.classList.toggle('is-visible', touch && !landscape);
});

languageSelect.addEventListener('change', () => {
  language = applyLanguage(languageSelect.value);
  saveState.settings.language = language;
  const saved = writeSave(saveState);
  renderCampaignPanel(campaignPanel, saveState, language);
  showToast(saved.ok ? translate('saveReady', language) : 'LOCAL SAVE UNAVAILABLE');
});

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x879aa5);
scene.fog = new THREE.FogExp2(0x879aa5, 0.0018);

const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 1400);
camera.position.set(0, 3, 12);
let openingCinematicActive = false;
let openingCameraRestore = null;
let openingShotPosition = new THREE.Vector3(-82, 15, 48);
let openingShotTarget = new THREE.Vector3(-64, 7, 16);
const cinematicLookTarget = new THREE.Vector3(-64, 7, 16);
const cinematicCameraGoal = new THREE.Vector3(-82, 15, 48);
const openingShots = {
  'NOVA AI': { position: [-82, 15, 48], target: [-64, 7, 16] },
  Adrian: { position: [-31, 11, 34], target: [-64, 8, 16] },
  Elena: { position: [-48, 20, -15], target: [-64, 8, 16] },
  Marcus: { position: [-82, 9, -19], target: [-64, 7, 16] },
  Sarah: { position: [-96, 14, 30], target: [-64, 8, 16] },
  Abdullah: { position: [-53, 13, 59], target: [-64, 8, 16] }
};
const epilogueShots = {
  'NOVA AI': { position: [-104, 25, 62], target: [-64, 7, 16] },
  Adrian: { position: [-36, 19, 58], target: [-64, 8, 16] },
  Elena: { position: [-34, 17, -30], target: [-64, 8, 16] },
  Kareem: { position: [-92, 24, -26], target: [-64, 8, 16] },
  Marcus: { position: [-108, 12, -16], target: [-64, 7, 16] },
  Sarah: { position: [-112, 18, 36], target: [-64, 8, 16] },
  Abdullah: { position: [-49, 24, 76], target: [-64, 8, 16] }
};
function beginOpeningCinematic() {
  const shots = dialoguePurpose === 'final-epilogue' ? epilogueShots : openingShots;
  const firstShot = shots['NOVA AI'];
  openingCameraRestore = { position: camera.position.clone(), yaw, pitch };
  openingCinematicActive = true;
  camera.position.set(...firstShot.position);
  openingShotPosition.set(...firstShot.position);
  openingShotTarget.set(...firstShot.target);
  cinematicLookTarget.copy(camera.position).add(new THREE.Vector3(0, 0, -1));
}
function setOpeningShot(speaker) {
  const shots = dialoguePurpose === 'final-epilogue' ? epilogueShots : openingShots;
  const shot = shots[speaker] ?? shots['NOVA AI'];
  openingShotPosition.set(...shot.position);
  openingShotTarget.set(...shot.target);
}
function endOpeningCinematic() {
  if (!openingCameraRestore) return;
  camera.position.copy(openingCameraRestore.position);
  yaw = openingCameraRestore.yaw;
  pitch = openingCameraRestore.pitch;
  camera.rotation.order = 'YXZ';
  camera.rotation.set(pitch - 0.22, yaw, 0);
  openingCameraRestore = null;
  openingCinematicActive = false;
}
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
mount.appendChild(renderer.domElement);
window.__novaDiagnostic?.('3D RENDERER CREATED');

const playerAvatar = createPlayerAvatar(scene);
const shipBridge = createShipBridge(scene);
for (const member of crewState) {
  if (member.assignedTask) {
    const duration = getCrewOperationDuration(member.assignedTask, member.id);
    const progress = safeCrewMetric(crewOperationProgress[member.id], 0, 0, duration) / duration;
    shipBridge.userData.setCrewActivity?.(member.id, member.assignedTask, progress);
  }
}
const shipExterior = createShipExterior(scene);
shipBridge.position.set(0, 0, 45);
const shipBridgeLight = new THREE.PointLight(0x54d9f2, 8, 80);
shipBridgeLight.position.set(0, 8, 45);
scene.add(shipBridgeLight);
let inBridge = false;
let activeShipRoom = 'bridge';
let roverDeployed = Boolean(saveState.vehicle?.roverDeployed);
const shipInterior = createShipInterior(scene);
shipInterior.setVehicleDeployed(roverDeployed);
const surveyRover = createSurveyRover(scene);
surveyRover.setDeployed(roverDeployed);
surveyRover.setRecoveredSampleKinds(['alloy', 'crystal', 'artifact'].filter(kind => saveState.discoveredEntries.some(id => id.endsWith(`-${kind}-vein`) || id.endsWith(`-${kind}-seam`) || id.endsWith(`-${kind}-trace`))));
let roverDriving = false;
let roverMotorTemperature = 24;
let roverThermalProtection = false;
let roverUpgradeLevel = THREE.MathUtils.clamp(Math.floor(Number(saveState.vehicle?.upgradeLevel ?? 0)), 0, 3);
const getRoverBatteryCapacity = () => 100 + roverUpgradeLevel * 20;
let roverBattery = THREE.MathUtils.clamp(Number(saveState.vehicle?.battery ?? 100), 0, getRoverBatteryCapacity());
let roverBatteryAlerted = false;
const roverDashboard = document.querySelector('#rover-dashboard');
const roverSpeedReadout = document.querySelector('#rover-speed');
const roverPowerReadout = document.querySelector('#rover-power');
const roverSolarStatus = document.querySelector('#rover-solar-status');
const roverScannerUpgradeReadout = document.querySelector('#rover-scanner-upgrade-readout');
const roverSuspensionReadout = document.querySelector('#rover-suspension-readout');
const roverTemperatureReadout = document.querySelector('#rover-temperature');
const roverLightStatus = document.querySelector('#rover-light-status');
const roverBrakeIndicator = document.querySelector('#rover-brake-indicator');
const roverDriveButton = document.querySelector('#rover-drive-button');
const roverDriveStatus = document.querySelector('#rover-drive-status');
const roverScanButton = document.querySelector('#rover-scan');
const groundScannerAlert = document.querySelector('#ground-scanner-alert');
const groundScannerName = document.querySelector('#ground-scanner-name');
const groundScannerStatus = document.querySelector('#ground-scanner-status');
const groundScannerProgress = document.querySelector('#ground-scanner-progress');
let scannerCooldown = 0;
let sentinelPromptShown = false;
const roverExtractionEffects = [];
if (roverDriveButton) roverDriveButton.hidden = !roverDeployed || inBridge;

scene.add(new THREE.HemisphereLight(0xc8e8ff, 0x28313a, 2.0));
const sun = new THREE.DirectionalLight(0xffe4c2, 3.2);
sun.position.set(-90, 140, 70);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 0.5;
sun.shadow.camera.far = 420;
sun.shadow.camera.left = -190;
sun.shadow.camera.right = 190;
sun.shadow.camera.top = 190;
sun.shadow.camera.bottom = -190;
sun.shadow.bias = -0.00012;
sun.shadow.normalBias = 0.025;
scene.add(sun);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), new THREE.MeshStandardMaterial({ color: 0x777d78, roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x59666b, roughness: 1 });
const ridgeGroup = new THREE.Group();
for (let i = 0; i < 34; i++) {
  const h = 12 + Math.random() * 35;
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(12 + Math.random() * 18, h, 5), ridgeMat);
  mesh.position.set((Math.random() - .5) * 420, h / 2 - 3, -90 - Math.random() * 230);
  mesh.rotation.y = Math.random() * Math.PI;
  mesh.receiveShadow = true;
  ridgeGroup.add(mesh);
}
scene.add(ridgeGroup);

const planet = new THREE.Mesh(new THREE.SphereGeometry(28, 48, 48), new THREE.MeshStandardMaterial({ color: 0x9c9b91, roughness: 1 }));
planet.position.set(105, 70, -250);
scene.add(planet);
const planetPalettes = {
  'kepler-outpost': { fog: 0x879aa5, ground: 0x777d78, planet: 0x9c9b91 },
  'vesper-9': { fog: 0x6b4638, ground: 0x6b5148, planet: 0x9a5e42 },
  nacre: { fog: 0x526b78, ground: 0x536a70, planet: 0x397e99 },
  orison: { fog: 0x9db8c9, ground: 0xb4c4cc, planet: 0xc5dce8 }
};
const initialPalette = planetPalettes[navigation.currentPlanet] ?? planetPalettes['kepler-outpost'];
scene.fog.color.set(initialPalette.fog);
scene.background = scene.fog.color.clone();
ground.material.color.set(initialPalette.ground);
planet.material.color.set(initialPalette.planet);
if (locationLabel) locationLabel.textContent = navigation.currentPlanet.toUpperCase();


const starPositions = [];
for (let i = 0; i < 1800; i++) starPositions.push((Math.random() - .5) * 900, 40 + Math.random() * 360, -120 - Math.random() * 650);
const starsGeo = new THREE.BufferGeometry();
starsGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
scene.add(new THREE.Points(starsGeo, new THREE.PointsMaterial({ color: 0xd9efff, size: 1.1 })));

const beacon = new THREE.Group();
beacon.position.set(0, 0, -24);
const base = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.8, 3, 8), new THREE.MeshStandardMaterial({ color: 0x303d46, metalness: .7, roughness: .35 }));
base.position.y = 1.5;
base.castShadow = true;
beacon.add(base);
const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 1), new THREE.MeshStandardMaterial({ color: 0x38dfff, emissive: 0x087b9d, emissiveIntensity: 2.2, metalness: .4, roughness: .2 }));
core.position.y = 4;
beacon.add(core);
const lifeform = new THREE.Mesh(new THREE.SphereGeometry(0.65, 20, 16), new THREE.MeshStandardMaterial({ color: 0x9cffd5, emissive: 0x1d805a, emissiveIntensity: 1.4, roughness: .3 }));
lifeform.position.set(8, 0.8, -34);
lifeform.visible = false;
scene.add(lifeform);
const archiveMarker = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.2, 0.35), new THREE.MeshStandardMaterial({ color: 0x9b7848, metalness: .45, roughness: .5, emissive: 0x3b2408 }));
archiveMarker.position.set(24, 1.2, -75);
scene.add(archiveMarker);
const beam = new THREE.PointLight(0x39dfff, 22, 30);
beam.position.y = 5;
beacon.add(beam);
scene.add(beacon);
const landingZone = createLandingZone(scene);
const planetWorlds = createPlanetWorlds(scene);
const roverScannerGuide = createRoverScannerGuide(scene);
const planetSites = createPlanetSites(scene);
const orisonCave = createOrisonCave(scene);
const vesperResearchRelay = createVesperResearchRelay(scene);
const vesperSentinel = createVesperSentinel(scene);
const sentinelScanProgress = () => Math.min(3, [1, 2, 3].filter(stage => saveState.discoveredEntries.includes(`vesper-sentinel-scan-${stage}`)).length);
vesperSentinel.setScanProgress(sentinelScanProgress());
vesperSentinel.setActive(navigation.currentPlanet === 'vesper-9' && saveState.missionId >= 6 && !saveState.discoveredEntries.includes('vesper-sentinel-disabled'));
const nacreObservatory = createNacreObservatory(scene);
const planetFauna = createPlanetFauna(scene);
planetFauna.setActive(navigation.currentPlanet);
planetWorlds.setActive(navigation.currentPlanet);
planetWorlds.setDiscoveredEntries(saveState.discoveredEntries);
planetSites.setActive(navigation.currentPlanet);
const keplerObjects = [ground, ridgeGroup, beacon, archiveMarker, landingZone, shipExterior];
for (const object of keplerObjects) object.visible = navigation.currentPlanet === 'kepler-outpost';

const keys = {};
let inOrisonCave = false;
let inVesperRelay = false;
let inNacreObservatory = false;
let cavePuzzle = createGatePuzzle([1, 2, 0]);
let yaw = 0, pitch = 0, started = false, inspected = saveState.discoveredEntries.includes('signal-beacon');
const velocity = new THREE.Vector3();
const direction = new THREE.Vector3();
let jumpVelocity = 0;
let jumpHeight = 0;
let jumpLatch = false;
const clock = new THREE.Clock();

addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'KeyE' && started && dialogueBox.hidden) interactNearby();
  if (e.code === 'KeyR' && started && dialogueBox.hidden) scanGroundResources();
  if (e.code.startsWith('Digit') && started && dialogueBox.hidden) enterGateSymbol(Number(e.code.slice(5)) - 1);
});
addEventListener('keyup', e => keys[e.code] = false);

document.querySelectorAll('[data-move]').forEach(button => {
  const code = button.dataset.move;
  button.addEventListener('pointerdown', event => {
    event.preventDefault();
    keys[code] = true;
    button.setPointerCapture?.(event.pointerId);
  });
  const release = event => { event.preventDefault(); keys[code] = false; };
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('lostpointercapture', () => { keys[code] = false; });
});
roverScanButton?.addEventListener('click', scanGroundResources);
document.querySelector('#touch-interact').addEventListener('click', () => {
  if (started && dialogueBox.hidden) interactNearby();
});
const touchJumpButton = document.querySelector('#touch-jump');
touchJumpButton?.addEventListener('pointerdown', event => {
  event.preventDefault();
  if (!started || !dialogueBox.hidden) return;
  keys.Space = true;
  touchJumpButton.setPointerCapture?.(event.pointerId);
});
const releaseJump = event => { event.preventDefault(); keys.Space = false; };
touchJumpButton?.addEventListener('pointerup', releaseJump);
touchJumpButton?.addEventListener('pointercancel', releaseJump);
touchJumpButton?.addEventListener('lostpointercapture', () => { keys.Space = false; });

let touchLookPoint = null;
renderer.domElement.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse' && started && dialogueBox.hidden) {
    touchLookPoint = { x: event.clientX, y: event.clientY };
    renderer.domElement.setPointerCapture?.(event.pointerId);
  }
});
renderer.domElement.addEventListener('pointermove', event => {
  if (event.pointerType === 'mouse' || !touchLookPoint || !started) return;
  const dx = event.clientX - touchLookPoint.x;
  const dy = event.clientY - touchLookPoint.y;
  yaw -= dx * .004;
  pitch = THREE.MathUtils.clamp(pitch - dy * .004, -1.35, 1.35);
  touchLookPoint = { x: event.clientX, y: event.clientY };
});
const endTouchLook = () => { touchLookPoint = null; };
renderer.domElement.addEventListener('pointerup', endTouchLook);
renderer.domElement.addEventListener('pointercancel', endTouchLook);
renderer.domElement.addEventListener('click', () => {
  if (started && document.pointerLockElement !== renderer.domElement) renderer.domElement.requestPointerLock?.();
});
addEventListener('mousemove', e => {
  if (!started || document.pointerLockElement !== renderer.domElement) return;
  yaw -= e.movementX * .002;
  pitch -= e.movementY * .002;
  pitch = THREE.MathUtils.clamp(pitch, -1.35, 1.35);
});
let startActionTriggered = false;
function startGame() {
  if (startActionTriggered) return;
  startActionTriggered = true;
  window.__novaDiagnostic?.('START HANDLER ENTERED');
  try {
    // Never block the start action on Android WebView fullscreen/orientation APIs.
    // Some native WebView implementations expose these APIs but do not settle
    // their promises, which previously left the start screen covering the game.
    started = true;
    startScreen.style.display = 'none';
    requestLandscapeMode().catch(error => {
      console.info('Optional landscape/fullscreen request was unavailable.', error);
    });
    dialogueLines = getDialogue(language);
    dialoguePurpose = 'opening';
    dialogueIndex = 0;
    beginOpeningCinematic();
    showDialogueLine();
    hint.textContent = 'WASD / arrows move · E scan/interact · near gate use 3, 1, 2';
    window.__novaDiagnostic?.('OPENING DIALOGUE DISPLAYED');
  } catch (error) {
    // Recover visibly instead of leaving the start button permanently disabled.
    started = false;
    startActionTriggered = false;
    startScreen.style.display = '';
    window.__novaDiagnostic?.('START FAILED · ' + (error?.message || String(error)));
    console.error('NOVA start sequence failed:', error);
    showToast('START FAILED · ' + (error?.message || 'Check runtime diagnostics'));
  }
}
// Start on the earliest available input. Pointer events are preferred, while
// touchstart is a compatibility fallback for older Android WebViews that do not
// dispatch PointerEvent reliably. The one-shot guard absorbs duplicate events.
startButton.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse') {
    event.preventDefault();
    startGame();
  }
}, { passive: false });
startButton.addEventListener('touchstart', event => {
  event.preventDefault();
  startGame();
}, { passive: false });
startButton.addEventListener('pointerup', event => {
  if (event.pointerType !== 'mouse') {
    event.preventDefault();
    startGame();
  }
}, { passive: false });
startButton.addEventListener('click', startGame);
window.__novaDiagnostic?.('START HANDLERS READY');

dialogueNext.addEventListener('click', () => {
  dialogueIndex += 1;
  if (dialogueIndex >= dialogueLines.length) {
    dialogueBox.hidden = true;
    dialogueLines = [];
    endOpeningCinematic();
    if (dialoguePurpose === 'final-epilogue') {
      dialoguePurpose = 'opening';
      showToast('NOVA AI: Campaign epilogue archived. Mission Protocol complete.');
      return;
    }
    if (!saveState.completedMissions.includes(1)) {
      saveState = completeMission(saveState, 1);
      writeSave(saveState);
      renderCampaignPanel(campaignPanel, saveState, language);
    }
    if (matchMedia('(pointer:fine)').matches) renderer.domElement.requestPointerLock?.();
    showToast('NOVA AI: Opening briefing complete. Awaiting your command.');
    return;
  }
  showDialogueLine();
});

function showDialogueLine() {
  const line = dialogueLines[dialogueIndex];
  if (!line) return;
  dialogueSpeaker.textContent = line.speaker.toUpperCase();
  dialogueText.textContent = line.text;
  if (openingCinematicActive) setOpeningShot(line.speaker);
  dialogueNext.textContent = dialogueIndex === dialogueLines.length - 1 ? 'BEGIN MISSION' : 'CONTINUE';
  dialogueBox.hidden = false;
}


function persistShipState() {
  saveState.navigation = navigation;
  saveState.resources = { ...saveState.resources, fuel: shipState.fuel, shipPower: shipState.power, oxygen: shipState.oxygen, credits: inventory.credits };
  saveState.inventory = inventory;
  saveState.crewFatigue = Object.fromEntries(crewState.map(member => [member.id, member.fatigue]));
  saveState.crewTrust = Object.fromEntries(crewState.map(member => [member.id, member.trust]));
  saveState.crewAssignments = crewState.filter(member => member.assignedTask).map(member => ({ crewId: member.id, taskId: member.assignedTask }));
  saveState.crewOperationProgress = { ...crewOperationProgress };
  saveState.crewExperience = { ...crewExperience };
  saveState.vehicle = { ...(saveState.vehicle ?? {}), roverDeployed, battery: roverBattery, upgradeLevel: roverUpgradeLevel };
  writeSave(saveState);
}

function setBridgeMode(enabled) {
  inBridge = enabled;
  if (enabled) setRoverDriving(false);
  activeShipRoom = enabled ? 'bridge' : 'exterior';
  shipBridge.visible = enabled;
  shipInterior.setRoom(null);
  interiorPanel.hidden = !enabled;
  bridgePanel.hidden = !enabled;
  bridgeButton.textContent = enabled ? 'EXIT SHIP INTERIOR' : 'ENTER NOVA-01 BRIDGE';
  if (enabled) {
    camera.position.set(0, 3, 35);
    yaw = 0; pitch = 0;
    bridgeStatus.textContent = 'COMMAND BRIDGE ONLINE · NOVA-01';
    updateRoutePanel();
    enterShipRoom('bridge');
  } else {
    camera.position.set(0, 3, 12);
    yaw = 0; pitch = 0;
    activeShipRoom = 'exterior';
    if (interiorStatus) interiorStatus.textContent = 'EXTERIOR EXPLORATION';
  }
}

function updateRoutePanel() {
  if (routeFuel) routeFuel.textContent = `FUEL ${Math.floor(shipState.fuel)}% · ${navigation.routeStatus.toUpperCase()}`;
  if (jumpButton) jumpButton.disabled = !navigation.destination;
  if (bridgeStatus) {
    const destination = navigation.destination ? navigation.destination.toUpperCase() : 'NO DESTINATION';
    bridgeStatus.textContent = `CURRENT ${navigation.currentPlanet.toUpperCase()} · ROUTE ${destination}`;
  }
}

function enterShipRoom(roomId) {
  if (!inBridge || !shipInterior.hasRoom(roomId)) return;
  activeShipRoom = roomId;
  shipBridge.visible = roomId === 'bridge';
  shipInterior.setRoom(roomId === 'bridge' ? null : roomId);
  const room = shipInterior.getRoomInfo(roomId);
  if (interiorStatus) interiorStatus.textContent = `NOVA-01 · ${room.label} ONLINE`;
  if (roomActionButton) {
    const entries = saveState.discoveredEntries ?? [];
    const finalProtocol = saveState.missionId === 10;
    const archiveCount = ['vesper-relay-log-01','vesper-relay-log-02','vesper-relay-log-03']
      .filter(id => entries.includes(id)).length;
    const missionEightBriefing = saveState.missionId === 8 && !saveState.completedMissions.includes(8);
    const missionSixSentinel = saveState.missionId === 6 && !saveState.completedMissions.includes(6);
    const actions = {
      bridge: finalProtocol
        ? entries.includes('final-protocol-core-stabilized') ? 'CONFIRM RETURN VECTOR' : entries.includes('final-protocol-authorized') ? 'FINAL PROTOCOL · ENGINEERING PENDING' : 'AUTHORIZE FINAL PROTOCOL'
        : missionEightBriefing ? `REVIEW VESPER ARCHIVE · ${archiveCount}/3`
          : missionSixSentinel ? entries.includes('vesper-sentinel-disabled') ? 'SENTINEL CORE SECURED' : `TRACK VESPER SENTINEL · SCAN ${sentinelScanProgress()}/3`
            : 'RUN BRIDGE DIAGNOSTICS',
      engine: finalProtocol && entries.includes('final-protocol-authorized') && !entries.includes('final-protocol-core-stabilized')
        ? 'STABILIZE NETWORK CORE'
        : 'CHARGE SHIP POWER · 1 ALLOY',
      quarters: 'RESTORE SUIT + REST CREW',
      hangar: roverDeployed ? 'RECALL SURVEY ROVER' : 'DEPLOY SURVEY ROVER'
    };
    roomActionButton.textContent = actions[roomId] ?? 'RUN ROOM SYSTEM';
  }
  const roverUpgradeButton = document.querySelector('#rover-upgrade-button');
  if (roverUpgradeButton) {
    roverUpgradeButton.hidden = roomId !== 'hangar';
    roverUpgradeButton.disabled = roverUpgradeLevel >= 3;
    roverUpgradeButton.textContent = roverUpgradeLevel >= 3 ? 'ROVER UPGRADE MAX · LEVEL 3' : `UPGRADE ROVER · L${roverUpgradeLevel + 1} · +20% BATTERY / +8m SCAN · 2 ALLOY / 1 CRYSTAL / 50 CR`;
  }
  if (roomActionStatus) {
    const entries = saveState.discoveredEntries ?? [];
    const archiveCount = ['vesper-relay-log-01','vesper-relay-log-02','vesper-relay-log-03']
      .filter(id => entries.includes(id)).length;
    roomActionStatus.textContent = roomId === 'hangar'
      ? `SURVEY ROVER ${roverDeployed ? 'DEPLOYED' : 'DOCKED'}`
      : roomId === 'bridge' && saveState.missionId === 8
        ? `COMMAND BRIEFING · VESPER RECORDS ${archiveCount}/3`
        : roomId === 'bridge' && saveState.missionId === 6 && !saveState.completedMissions.includes(6)
          ? entries.includes('vesper-sentinel-disabled') ? 'VESPER SENTINEL DISABLED · CORE DATA SECURED' : `VESPER SENTINEL CORE SCAN · ${sentinelScanProgress()}/3`
          : 'SYSTEMS READY · LOCAL SAVE ENABLED';
  }
  interiorButtons.forEach(button => button.classList.toggle('is-active', button.dataset.shipRoom === roomId));
  showToast(`NOVA AI: ${room.label} access granted.`);
}
interiorButtons.forEach(button => button.addEventListener('click', () => enterShipRoom(button.dataset.shipRoom)));
document.querySelector('#rover-upgrade-button')?.addEventListener('click', () => {
  if (!inBridge || activeShipRoom !== 'hangar') return;
  if (roverUpgradeLevel >= 3) { showToast('ROVER SYSTEMS: Maximum upgrade level reached.'); return; }
  const alloy = inventory.items.alloy ?? 0;
  const crystal = inventory.items.crystal ?? 0;
  if (alloy < 2 || crystal < 1 || inventory.credits < 50) {
    showToast(`UPGRADE DENIED: Need 2 alloy, 1 energy crystal and 50 credits. Current: ${alloy} alloy · ${crystal} crystal · ${inventory.credits} credits.`);
    return;
  }
  inventory = { ...inventory, credits: inventory.credits - 50, items: { ...inventory.items, alloy: alloy - 2, crystal: crystal - 1 } };
  roverUpgradeLevel += 1;
  roverBattery = Math.min(getRoverBatteryCapacity(), roverBattery + 20);
  if (roverPowerReadout) roverPowerReadout.textContent = `${Math.round(roverBattery)} / ${getRoverBatteryCapacity()}`;
  const upgradeButton = document.querySelector('#rover-upgrade-button');
  if (upgradeButton) {
    upgradeButton.disabled = roverUpgradeLevel >= 3;
    upgradeButton.textContent = roverUpgradeLevel >= 3 ? 'ROVER UPGRADE MAX · LEVEL 3' : `UPGRADE ROVER · L${roverUpgradeLevel + 1} · 2 ALLOY / 1 CRYSTAL / 50 CR`;
  }
  if (roomActionStatus) roomActionStatus.textContent = `ROVER POWER SYSTEM · LEVEL ${roverUpgradeLevel} · CAPACITY ${getRoverBatteryCapacity()}%`;
  updateGroundScannerHUD();
  persistShipState();
  renderCampaignPanel(campaignPanel, saveState, language);
  showToast(`ROVER UPGRADE COMPLETE: LEVEL ${roverUpgradeLevel} · BATTERY +20% · SOLAR +18% · SCANNER RANGE ${getGroundScannerRange(roverUpgradeLevel)}m.`);
});

roomActionButton?.addEventListener('click', () => {
  if (!inBridge) return;
  if (activeShipRoom === 'engine') {
    if (saveState.missionId === 10 && !saveState.completedMissions.includes(10)
      && (saveState.discoveredEntries ?? []).includes('final-protocol-authorized')
      && !(saveState.discoveredEntries ?? []).includes('final-protocol-core-stabilized')) {
      saveState.discoveredEntries = [...new Set([...(saveState.discoveredEntries ?? []), 'final-protocol-core-stabilized'])];
      if (roomActionStatus) roomActionStatus.textContent = 'NETWORK CORE STABLE · RETURN SYSTEMS READY';
      showToast('MARCUS: Network core stabilized. ADRIAN: Return vector can now be plotted.');
      persistShipState();
      if (roomActionButton) roomActionButton.textContent = 'CHARGE SHIP POWER · 1 ALLOY';
      return;
    }
    if (saveState.missionId === 5 && !saveState.completedMissions.includes(5)) {
      shipState.power = Math.min(100, shipState.power + 25);
      shipState.fuel = Math.max(0, shipState.fuel - 1);
      if (roomActionStatus) roomActionStatus.textContent = 'AUXILIARY POWER STABLE · STORM SHIELD ONLINE';
      showToast('MARCUS: Auxiliary power restored. NOVA AI confirms the storm shield is stable.');
      finishMission(5, 'MISSION 05 COMPLETE · NOVA-01 stabilized and clear of the cosmic storm.');
      persistShipState();
      return;
    }
    if ((inventory.items.alloy ?? 0) < 1) { showToast('ENGINE ROOM: One Structural Alloy is required.'); return; }
    inventory = { ...inventory, items: { ...inventory.items, alloy: inventory.items.alloy - 1 } };
    shipState.power = Math.min(100, shipState.power + 25);
    showToast('ENGINE ROOM: Power core charged by 25% using 1 alloy.');
  } else if (activeShipRoom === 'quarters') {
    shipState.oxygen = Math.min(100, shipState.oxygen + 20);
    shipState.power = Math.min(100, shipState.power + 5);
    crewState = updateCrewCondition(crewState, 150, true).map(member => ({
      ...member,
      trust: Math.min(100, member.trust + (member.fatigue <= 35 ? 2 : 1))
    }));
    saveState.crewFatigue = Object.fromEntries(crewState.map(member => [member.id, member.fatigue]));
    saveState.crewTrust = Object.fromEntries(crewState.map(member => [member.id, member.trust]));
    const averageFatigue = Math.round(crewState.reduce((sum, member) => sum + member.fatigue, 0) / Math.max(1, crewState.length));
    const recoveredMembers = crewState.filter(member => member.fatigue <= 35).length;
    if (roomActionStatus) roomActionStatus.textContent = `CREW REST COMPLETE · AVG FATIGUE ${averageFatigue}% · TRUST UPDATED`;
    updateCrewConditionReadout();
    persistShipState();
    renderCampaignPanel(campaignPanel, saveState, language);
    showToast(`CREW QUARTERS: Recovery cycle complete. Average fatigue ${averageFatigue}% · ${recoveredMembers} crew members well-rested · trust improved.`);
  } else if (activeShipRoom === 'hangar') {
    roverDeployed = !roverDeployed;
    shipInterior.setVehicleDeployed(roverDeployed);
    surveyRover.setDeployed(roverDeployed);
    if (roverDeployed) surveyRover.setPose(new THREE.Vector3(camera.position.x, planetWorlds.getSurfaceHeight(navigation.currentPlanet, camera.position.x, camera.position.z - 5), camera.position.z - 5), yaw);
    if (!roverDeployed) setRoverDriving(false);
    else if (roverDriveButton) roverDriveButton.hidden = inBridge;
    if (roomActionButton) roomActionButton.textContent = roverDeployed ? 'RECALL SURVEY ROVER' : 'DEPLOY SURVEY ROVER';
    if (roomActionStatus) roomActionStatus.textContent = `SURVEY ROVER ${roverDeployed ? 'DEPLOYED' : 'DOCKED'}`;
    showToast(`HANGAR: Survey rover ${roverDeployed ? 'deployed' : 'recalled'}.`);
    persistShipState();
  } else {
    if (activeShipRoom === 'bridge' && saveState.missionId === 6 && !saveState.completedMissions.includes(6)) {
      const sentinelSecured = (saveState.discoveredEntries ?? []).includes('vesper-sentinel-disabled');
      if (!sentinelSecured) {
        showToast(`NOVA AI: Vesper-9 sentinel core scan is incomplete · ${sentinelScanProgress()}/3. Return to the sentinel and complete all three scan stages.`);
        return;
      }
      finishMission(6, 'MISSION 06 COMPLETE · Vesper-9 sentinel core secured and research data recovered.');
    } else if (activeShipRoom === 'bridge' && saveState.missionId === 8 && !saveState.completedMissions.includes(8)) {
      const evidenceCount = ['vesper-relay-log-01','vesper-relay-log-02','vesper-relay-log-03']
        .filter(id => saveState.discoveredEntries.includes(id)).length;
      if (evidenceCount < 3) {
        if (roomActionStatus) roomActionStatus.textContent = `BRIEFING LOCKED · VESPER RECORDS ${evidenceCount}/3`;
        if (roomActionButton) roomActionButton.textContent = `REVIEW VESPER ARCHIVE · ${evidenceCount}/3`;
        showToast(`NOVA AI: Commander briefing locked. Vesper-9 research records recovered: ${evidenceCount}/3.`);
        return;
      }
      showToast('SARAH: Security recommends a controlled approach. ELENA: The signal is connected to the ancient network. Your command is confirmed.');
      finishMission(8, 'MISSION 08 COMPLETE · Abdullah authorizes the expedition to the network core.');
    } else if (activeShipRoom === 'bridge' && saveState.missionId === 10 && !saveState.completedMissions.includes(10)) {
      const entries = saveState.discoveredEntries ?? [];
      if (!entries.includes('orison-ancient-core')) {
        showToast('NOVA AI: Final protocol unavailable. Recover the ancient network core first.');
        return;
      }
      if (!entries.includes('final-protocol-authorized')) {
        saveState.discoveredEntries = [...entries, 'final-protocol-authorized'];
        if (roomActionStatus) roomActionStatus.textContent = 'FINAL PROTOCOL AUTHORIZED · ENGINEERING CHECK REQUIRED';
        showToast('ABDULLAH: Authorize the return protocol. NOVA AI: Authorization accepted. Marcus must stabilize the network core before departure.');
        persistShipState();
        if (roomActionButton) roomActionButton.textContent = 'FINAL PROTOCOL · ENGINEERING PENDING';
        return;
      }
      if (!entries.includes('final-protocol-core-stabilized')) {
        showToast('NOVA AI: Return vector locked. Visit the Engine Room and stabilize the network core first.');
        return;
      }
      showToast('ADRIAN: Return vector confirmed. ELENA: Research archive secured. SARAH: Crew accounted for. MARCUS: NOVA-01 systems stable. ABDULLAH: Bring everyone home.');
      finishMission(10, 'CAMPAIGN COMPLETE · NOVA-01 and its crew are cleared for the journey home.');
    } else {
      showToast('COMMAND BRIDGE: Navigation and ship systems are online.');
    }
  }
  persistShipState();
});
bridgeButton?.addEventListener('click', () => setBridgeMode(!inBridge));
function setRoverDriving(enabled) {
  roverDriving = Boolean(enabled && roverDeployed && !inBridge);
  if (roverDriveButton) roverDriveButton.hidden = !roverDeployed || inBridge;
  if (roverDriveButton) roverDriveButton.textContent = roverDriving ? 'EXIT ROVER' : 'DRIVE SURVEY ROVER';
  if (roverDriveStatus) roverDriveStatus.textContent = roverDriving ? 'ROVER CONTROL ACTIVE · THROTTLE / BRAKE' : roverDeployed ? 'ROVER READY OUTSIDE SHIP' : 'ROVER DOCKED';
  const roverBrakeButton = document.querySelector('#rover-brake');
  if (roverBrakeButton) roverBrakeButton.hidden = !roverDriving;
  if (touchJumpButton) touchJumpButton.hidden = roverDriving || inBridge;
  if (roverDashboard) roverDashboard.hidden = !roverDriving;
  if (roverScanButton) roverScanButton.hidden = !roverDriving;
  if (groundScannerAlert) groundScannerAlert.hidden = !roverDriving;
  surveyRover.setDriveEffects(roverDriving, false);
  if (roverDriving) {
    surveyRover.setPose(new THREE.Vector3(camera.position.x, 0, camera.position.z - 3), yaw);
    showToast('SURVEY ROVER: Drive controls engaged.');
  } else if (enabled === false && roverDeployed) showToast('SURVEY ROVER: Control returned to on-foot mode.');
}
roverDriveButton?.addEventListener('click', () => setRoverDriving(!roverDriving));
addEventListener('keydown', event => {
  if (event.code === 'KeyB' && started && dialogueBox.hidden && !inOrisonCave && !inVesperRelay && !inNacreObservatory) setBridgeMode(!inBridge);
});
routeButtons.forEach(button => button.addEventListener('click', () => {
  const result = plotRoute(navigation, button.dataset.destination, shipState.fuel);
  if (!result.ok) {
    const messages = { 'unknown-destination': 'NAVIGATION ERROR: Unknown destination.', 'already-here': 'NAVIGATION: You are already at this location.', 'insufficient-fuel': 'NAVIGATION ERROR: Not enough fuel. Route requires 5%. ' };
    showToast(messages[result.reason] ?? 'NAVIGATION ERROR');
    return;
  }
  shipState.fuel = Math.max(0, shipState.fuel - result.fuelCost);
  navigation = result.navigation;
  persistShipState();
  updateRoutePanel();
  showToast(`NAV COMPUTER: Route plotted for ${result.target.name}. 5% fuel reserved.`);
}));

jumpButton?.addEventListener('click', () => {
  if (!navigation.destination) return;
  navigation = arriveAtDestination(navigation);
  currentWeather = getEnvironment(navigation.currentPlanet);
  worldElapsed = 0;
  const palette = planetPalettes[navigation.currentPlanet] ?? planetPalettes['kepler-outpost'];
  scene.fog.color.set(palette.fog);
  scene.background = scene.fog.color.clone();
  ground.material.color.set(palette.ground);
  planet.material.color.set(palette.planet);
  planetWorlds.setActive(navigation.currentPlanet);
  planetSites.setActive(navigation.currentPlanet);
  planetFauna.setActive(navigation.currentPlanet);
  vesperSentinel.setActive(navigation.currentPlanet === 'vesper-9' && saveState.missionId >= 6 && !saveState.discoveredEntries.includes('vesper-sentinel-disabled'));
  orisonCave.setVisible(false);
  inOrisonCave = false;
  vesperResearchRelay.setVisible(false);
  inVesperRelay = false;
  nacreObservatory.setVisible(false);
  inNacreObservatory = false;
  camera.position.set(0, 3, 12);
  yaw = 0; pitch = 0;
  const onKepler = navigation.currentPlanet === 'kepler-outpost';
  for (const object of keplerObjects) object.visible = onKepler;
  planet.visible = true;
  const planetNames = { 'kepler-outpost': 'KEPLER OUTPOST', 'vesper-9': 'VESPER-9', nacre: 'NACRE', orison: 'ORISON' };
  if (locationLabel) locationLabel.textContent = planetNames[navigation.currentPlanet] ?? navigation.currentPlanet.toUpperCase();
  objective.textContent = `Arrived at ${planetNames[navigation.currentPlanet] ?? navigation.currentPlanet}`;
  persistShipState();
  updateRoutePanel();
  setBridgeMode(false);
  showToast(`NOVA AI: Arrival confirmed at ${planetNames[navigation.currentPlanet]}. Planetary environment updated.`);
});

function finishMission(missionId, message) {
  if (saveState.completedMissions.includes(missionId)) return;
  saveState = completeMission(saveState, missionId);
  inventory.credits += 25;
  saveState.resources.credits = inventory.credits;
  saveState.resources = { ...saveState.resources, fuel: shipState.fuel, shipPower: shipState.power, oxygen: shipState.oxygen, credits: inventory.credits };
  saveState.inventory = inventory;
  const result = writeSave(saveState);
  renderCampaignPanel(campaignPanel, saveState, language);
  objective.textContent = `Mission ${missionId} complete`;
  hint.textContent = result.ok ? `Next: ${saveState.missionId <= 10 ? 'Mission ' + saveState.missionId : 'Campaign complete'}` : 'Save unavailable on this device';
  showToast(message);
  if (missionId === 10 && saveState.completedMissions.includes(10)) {
    dialogueLines = getFinalEpilogue(language);
    dialoguePurpose = 'final-epilogue';
    dialogueIndex = 0;
    beginOpeningCinematic();
    showDialogueLine();
    if (matchMedia('(pointer:fine)').matches) document.exitPointerLock?.();
  }
}

function assignNextCrewOperation() {
  let assignment = null;
  let hasAvailableCrew = false;
  for (let offset = 0; offset < crewAssignments.length; offset += 1) {
    const index = (crewAssignmentIndex + offset) % crewAssignments.length;
    const candidate = crewAssignments[index];
    const member = crewState.find(item => item.id === candidate.crewId);
    if (!member || member.assignedTask) continue;
    hasAvailableCrew = true;
    if (member.fatigue < 75) {
      assignment = candidate;
      crewAssignmentIndex = (index + 1) % crewAssignments.length;
      break;
    }
  }
  if (!assignment) {
    if (!hasAvailableCrew) {
      if (systemsStatus) systemsStatus.textContent = 'ALL CREW OPERATIONS OCCUPIED · CURRENT ASSIGNMENTS PRESERVED';
      showToast('NOVA AI: All six field specialists already have active operations. Existing assignments were preserved.');
    } else {
      if (systemsStatus) systemsStatus.textContent = 'AVAILABLE CREW FATIGUED · RETURN TO CREW QUARTERS FOR RECOVERY';
      showToast('NOVA AI: Available crew members need recovery before a new operation can be assigned. Active assignments were preserved.');
    }
    return;
  }
  crewState = assignCrewTask(crewState, assignment.crewId, assignment.taskId)
    .map(member => member.id === assignment.crewId
      ? { ...member, trust: Math.min(100, member.trust + 5), fatigue: Math.min(100, member.fatigue + 4) }
      : member);
  shipBridge.userData.setCrewActivity?.(assignment.crewId, assignment.taskId);
  saveState.crewTrust = Object.fromEntries(crewState.map(member => [member.id, member.trust]));
  saveState.crewFatigue = Object.fromEntries(crewState.map(member => [member.id, member.fatigue]));
  saveState.crewAssignments = crewState
    .filter(member => member.assignedTask)
    .map(member => ({ crewId: member.id, taskId: member.assignedTask }));
  crewOperationProgress[assignment.crewId] = 0;
  saveState.crewOperationProgress = { ...crewOperationProgress };
  saveState.crewExperience = { ...crewExperience };
  const result = writeSave(saveState);
  renderCampaignPanel(campaignPanel, saveState, language);
  updateCrewConditionReadout();
  const member = crewState.find(item => item.id === assignment.crewId);
  if (crewTaskButton) crewTaskButton.textContent = 'ASSIGN NEXT CREW OPERATION';
  if (systemsStatus) systemsStatus.textContent = `${assignment.label} · TRUST ${member.trust}% · FATIGUE ${Math.round(member.fatigue)}% · ${result.ok ? 'SAVED' : 'SAVE UNAVAILABLE'}`;
  showToast(`${member.name.toUpperCase()}: Operation accepted. Fitness check passed · assignment saved to NOVA-01 crew roster.`);
}
crewTaskButton?.addEventListener('click', assignNextCrewOperation);

tradeButton?.addEventListener('click', () => {
  const result = trade(inventory, 'alloy', 1, 'buy');
  if (!result.ok) { showToast('TRADE DENIED: Complete a mission to earn credits first.'); return; }
  inventory = result.inventory;
  saveState.inventory = inventory;
  saveState.resources.credits = inventory.credits;
  writeSave(saveState);
  if (systemsStatus) systemsStatus.textContent = `CREDITS ${inventory.credits} · ALLOY ${inventory.items.alloy}`;
  showToast('TRADE COMPLETE: 1 structural alloy added to NOVA-01 inventory.');
});

function enterNacreObservatory() {
  if (navigation.currentPlanet !== 'nacre' || inNacreObservatory || inOrisonCave || inVesperRelay || inBridge || roverDriving) return;
  inNacreObservatory = true;
  planetWorlds.setActive('__none__');
  planetSites.setActive('__none__');
  planetFauna.setActive('__none__');
  for (const object of keplerObjects) object.visible = false;
  ground.visible = false;
  planet.visible = false;
  nacreObservatory.setVisible(true);
  camera.position.set(0, 3, 6);
  yaw = 0; pitch = 0;
  objective.textContent = 'Investigate the submerged Nacre ocean observatory';
  hint.textContent = 'Inspect three observatory archives · E / INTERACT · return through the pressure hatch';
  showToast('NOVA AI: Pressure hatch sealed. Observatory systems are operating on reserve power.');
}

function leaveNacreObservatory() {
  inNacreObservatory = false;
  nacreObservatory.setVisible(false);
  planetWorlds.setActive(navigation.currentPlanet);
  planetSites.setActive(navigation.currentPlanet);
  planetFauna.setActive(navigation.currentPlanet);
  ground.visible = false;
  planet.visible = true;
  camera.position.set(22, 3, -50);
  yaw = 0; pitch = 0;
  objective.textContent = 'Survey the Nacre ocean observatory';
  hint.textContent = 'Nacre surface exploration resumed';
  showToast('NOVA AI: Pressure hatch opened. Returned to the Nacre surface.');
}

function inspectNacreArchive() {
  const nearby = nacreObservatory.getArchives()
    .map(record => ({...record,distance:camera.position.distanceTo(record.position)}))
    .filter(record => record.distance < 6)
    .sort((a,b)=>a.distance-b.distance)[0];
  if (!nearby) {
    showToast('NOVA AI: Move closer to a glowing observatory archive terminal.');
    return;
  }
  if (saveState.discoveredEntries.includes(nearby.id)) {
    showToast(`ARCHIVE: ${nearby.title} is already stored in the mission journal.`);
    const archiveCount = ['vesper-relay-log-01','vesper-relay-log-02','vesper-relay-log-03']
      .filter(id => saveState.discoveredEntries.includes(id)).length;
    if (archiveCount === 3 && saveState.missionId === 7 && !saveState.completedMissions.includes(7)) {
      finishMission(7, 'MISSION 07 COMPLETE · All Vesper-9 laboratory records recovered and transmitted.');
    }
    return;
  }
  saveState.discoveredEntries=[...new Set([...saveState.discoveredEntries,nearby.id])];
  saveState.resources.researchData=(saveState.resources.researchData??0)+1;
  inventory.credits+=10;
  saveState.resources.credits=inventory.credits;
  persistShipState();
  renderCampaignPanel(campaignPanel,saveState,language);
  showToast(nearby.text+' · RESEARCH +1 · CREDITS +10');
  const archiveCount = ['vesper-relay-log-01','vesper-relay-log-02','vesper-relay-log-03']
    .filter(id => saveState.discoveredEntries.includes(id)).length;
  if (archiveCount === 3 && saveState.missionId === 7 && !saveState.completedMissions.includes(7)) {
    finishMission(7, 'MISSION 07 COMPLETE · All Vesper-9 laboratory records recovered and transmitted.');
  }
}

function enterVesperRelay() {
  if (navigation.currentPlanet !== 'vesper-9' || inVesperRelay || inOrisonCave || inBridge || roverDriving) return;
  inVesperRelay = true;
  planetWorlds.setActive('__none__');
  planetSites.setActive('__none__');
  planetFauna.setActive('__none__');
  for (const object of keplerObjects) object.visible = false;
  ground.visible = false;
  planet.visible = false;
  vesperResearchRelay.setVisible(true);
  camera.position.set(0, 3, 6);
  yaw = 0; pitch = 0;
  objective.textContent = 'Investigate the abandoned Vesper-9 research relay';
  hint.textContent = 'Inspect the three research terminals · E / INTERACT · exit through the entrance';
  showToast('NOVA AI: Relay interior powered. Three archived research records detected.');
}

function leaveVesperRelay() {
  inVesperRelay = false;
  vesperResearchRelay.setVisible(false);
  planetWorlds.setActive(navigation.currentPlanet);
  planetSites.setActive(navigation.currentPlanet);
  planetFauna.setActive(navigation.currentPlanet);
  ground.visible = false;
  planet.visible = true;
  camera.position.set(-18, 3, -42);
  yaw = 0; pitch = 0;
  objective.textContent = 'Survey the Vesper-9 research relay';
  hint.textContent = 'Planetary surface exploration resumed';
  showToast('NOVA AI: Returned to the Vesper-9 surface.');
}

function inspectVesperRelayRecord() {
  const records = vesperResearchRelay.getRecords();
  const nearby = records
    .map(record => ({...record, distance: camera.position.distanceTo(record.position)}))
    .filter(record => record.distance < 6)
    .sort((a,b) => a.distance-b.distance)[0];
  if (!nearby) {
    showToast('NOVA AI: Move closer to a highlighted research terminal.');
    return;
  }
  if (saveState.discoveredEntries.includes(nearby.id)) {
    showToast(`ARCHIVE: ${nearby.title} is already stored in the mission journal.`);
    const recoveredCount = ['vesper-relay-log-01','vesper-relay-log-02','vesper-relay-log-03']
      .filter(id => saveState.discoveredEntries.includes(id)).length;
    if (recoveredCount === 3 && saveState.missionId === 7 && !saveState.completedMissions.includes(7)) {
      finishMission(7, 'MISSION 07 COMPLETE · All Vesper-9 laboratory records recovered and transmitted.');
    }
    return;
  }
  saveState.discoveredEntries = [...new Set([...saveState.discoveredEntries, nearby.id])];
  saveState.resources.researchData = (saveState.resources.researchData ?? 0) + 1;
  inventory.credits += 10;
  saveState.resources.credits = inventory.credits;
  persistShipState();
  renderCampaignPanel(campaignPanel, saveState, language);
  showToast(nearby.text + ' · RESEARCH +1 · CREDITS +10');
  const archiveCount = ['vesper-relay-log-01','vesper-relay-log-02','vesper-relay-log-03']
    .filter(id => saveState.discoveredEntries.includes(id)).length;
  if (archiveCount === 3 && saveState.missionId === 7 && !saveState.completedMissions.includes(7)) {
    finishMission(7, 'MISSION 07 COMPLETE · All Vesper-9 laboratory records recovered and transmitted.');
  }
}

function enterOrisonCave() {
  if (navigation.currentPlanet !== 'orison' || inOrisonCave || inBridge || roverDriving) return;
  inOrisonCave = true;
  planetWorlds.setActive('__none__');
  planetSites.setActive('__none__');
  planetFauna.setActive('__none__');
  for (const object of keplerObjects) object.visible = false;
  ground.visible = false;
  planet.visible = false;
  orisonCave.setVisible(true);
  camera.position.set(0, 3, 9);
  yaw = 0; pitch = 0;
  objective.textContent = saveState.missionId === 9
    ? 'MISSION 09 · Recover the ancient network core'
    : 'Explore the Orison ice cave';
  hint.textContent = saveState.missionId === 9
    ? 'Reach the ancient console · activate symbols 2, 3, then 1'
    : 'Find the ancient console · E / INTERACT';
  showToast('NOVA AI: Cave interior mapped. Unknown energy signature detected.');
}

function leaveOrisonCave() {
  inOrisonCave = false;
  orisonCave.setVisible(false);
  planetWorlds.setActive(navigation.currentPlanet);
  planetSites.setActive(navigation.currentPlanet);
  planetFauna.setActive(navigation.currentPlanet);
  ground.visible = false;
  planet.visible = true;
  camera.position.set(-20, 3, -39);
  yaw = 0; pitch = 0;
  objective.textContent = 'Survey the Orison ice cave entrance';
  hint.textContent = 'Planetary surface exploration resumed';
  showToast('NOVA AI: Returned to the Orison surface.');
}

function interactNearby() {
  if (inNacreObservatory) {
    if (camera.position.distanceTo(nacreObservatory.getExitPosition()) < 7) { leaveNacreObservatory(); return; }
    inspectNacreArchive();
    return;
  }
  if (inVesperRelay) {
    if (camera.position.distanceTo(vesperResearchRelay.getExitPosition()) < 7) { leaveVesperRelay(); return; }
    inspectVesperRelayRecord();
    return;
  }
  if (inOrisonCave) {
    if (camera.position.distanceTo(orisonCave.getExitPosition()) < 7) { leaveOrisonCave(); return; }
    if (camera.position.distanceTo(orisonCave.getPuzzlePosition()) < 7) {
      showToast('KAREEM: Ancient console detected. Activate symbols 2, 3, then 1.');
      return;
    }
    showToast('NOVA AI: Explore the cave chamber. The exit is behind you.');
    return;
  }
  const sentinelContact = vesperSentinel.getNearby(camera.position, 10);
  if (sentinelContact) {
    const nextStage = Math.min(3, sentinelScanProgress() + 1);
    if (nextStage < 3) {
      saveState.discoveredEntries = [...new Set([...saveState.discoveredEntries, `vesper-sentinel-scan-${nextStage}`])];
      vesperSentinel.setScanProgress(nextStage);
      persistShipState();
      showToast(`SENTINEL CORE SCAN · STAGE ${nextStage}/3 · ALIGNMENT DATA RECORDED.`);
    } else if (vesperSentinel.deactivate()) {
      saveState.discoveredEntries = [...new Set([...saveState.discoveredEntries, 'vesper-sentinel-scan-3', 'vesper-sentinel-disabled'])];
      saveState.resources.researchData = (saveState.resources.researchData ?? 0) + 2;
      inventory.credits += 20;
      saveState.resources.credits = inventory.credits;
      persistShipState();
      renderCampaignPanel(campaignPanel, saveState, language);
      if (saveState.missionId === 6 && !saveState.completedMissions.includes(6)) {
        finishMission(6, 'ELENA: Three-phase sentinel core scan complete. Research +2 · Credits +20. Mission 06 complete.');
      } else {
        showToast('SENTINEL CORE STABILIZED: Research +2 · Credits +20.');
      }
    }
    return;
  }
  const beaconDistance = camera.position.distanceTo(beacon.position);
  const archiveDistance = camera.position.distanceTo(archiveMarker.position);
  if (beaconDistance < 10) {
    if (!inspected) {
      inspected = true;
      saveState.discoveredEntries = [...new Set([...saveState.discoveredEntries, 'signal-beacon'])];
      writeSave(saveState);
    }
    if (!saveState.completedMissions.includes(2)) finishMission(2, 'NOVA AI: Signal recovered. Mission 02 complete.');
    else showToast('NOVA AI: Signal data is already stored in the ship archive.');
    return;
  }
  const nearbyFauna = planetFauna.getNearby(camera.position, 10);
  if (nearbyFauna) {
    if (saveState.discoveredEntries.includes(nearbyFauna.id)) {
      showToast(`XENOBIOLOGY: ${nearbyFauna.name} is already catalogued.`);
      return;
    }
    const result = scanLifeform(lifeformCatalog, nearbyFauna.id);
    if (result.ok) {
      planetFauna.triggerScan(nearbyFauna.id, camera.position);
      lifeformCatalog = result.catalog;
      saveState.discoveredEntries = [...new Set([...saveState.discoveredEntries, result.entry.id])];
      saveState.resources.researchData = (saveState.resources.researchData ?? 0) + 1;
      inventory.credits += 10;
      const catalogComplete = LIFEFORM_CATALOG.every(entry => saveState.discoveredEntries.includes(entry.id));
      const completionRewardKey = 'xenobiology-complete-reward';
      const earnedCatalogReward = catalogComplete && !saveState.discoveredEntries.includes(completionRewardKey);
      if (earnedCatalogReward) {
        saveState.discoveredEntries.push(completionRewardKey);
        saveState.resources.researchData += 3;
        inventory.credits += 100;
      }
      saveState.resources.credits = inventory.credits;
      persistShipState();
      renderCampaignPanel(campaignPanel, saveState, language);
      playScanSound();
      showToast(earnedCatalogReward
        ? `ELENA: ${result.entry.name} scanned. FULL XENOBIOLOGY CATALOG COMPLETE · BONUS RESEARCH +3 · CREDITS +100.`
        : `ELENA: ${result.entry.name} scanned. ${result.entry.classification} recorded · RESEARCH +1 · CREDITS +10.`);
    }
    return;
  }
  if (archiveDistance < 9) {
    if (!saveState.completedMissions.includes(3)) {
      saveState.discoveredEntries = [...new Set([...saveState.discoveredEntries, 'ancient-archive-markings'])];
      finishMission(3, 'KAREEM: Ancient markings documented. Mission 03 complete.');
    } else {
      showToast('KAREEM: The gate symbols are an ordered activation sequence. Use keys 3, 1, then 2.');
    }
    return;
  }
  const activeSite = planetSites.getTargets().find(site => site.planetId === navigation.currentPlanet && camera.position.distanceTo(site.position) < site.radius);
  if (activeSite) {
    if (activeSite.id === 'orison-cave') {
      enterOrisonCave();
      return;
    }
    if (activeSite.id === 'vesper-relay') {
      enterVesperRelay();
      return;
    }
    if (activeSite.id === 'nacre-observatory') {
      enterNacreObservatory();
      return;
    }
    if (saveState.discoveredEntries.includes(activeSite.discovery)) {
      showToast(`NOVA AI: ${activeSite.label} has already been documented.`);
    } else {
      saveState.discoveredEntries = [...new Set([...saveState.discoveredEntries, activeSite.discovery])];
      saveState.resources.researchData = (saveState.resources.researchData ?? 0) + 1;
      inventory.credits += 10;
      saveState.resources.credits = inventory.credits;
      persistShipState();
      renderCampaignPanel(campaignPanel, saveState, language);
      showToast(`ELENA: ${activeSite.label} scanned. Research data +1 · Credits +10.`);
    }
    return;
  }
  if (camera.position.distanceTo(new THREE.Vector3(24, 0, -78)) < 14) {
    showToast('KAREEM: Activate the gate symbols in sequence: 3, 1, 2.');
    return;
  }
  showToast('NOVA AI: No interactive object in range. Move closer to a local discovery site or mission object.');
}

function enterGateSymbol(symbolIndex) {
  if (inOrisonCave) {
    if (camera.position.distanceTo(orisonCave.getPuzzlePosition()) > 8) return;
    cavePuzzle = pressGateSymbol(cavePuzzle, symbolIndex);
    orisonCave.setPuzzleProgress(cavePuzzle.input.length, cavePuzzle.solved);
    if (cavePuzzle.solved) {
      const firstCoreRecovery = !saveState.discoveredEntries.includes('orison-ancient-core');
      if (firstCoreRecovery) {
        saveState.discoveredEntries = [...new Set([...saveState.discoveredEntries, 'orison-ancient-core'])];
        saveState.resources.researchData = (saveState.resources.researchData ?? 0) + 3;
        inventory.credits += 30;
        saveState.resources.credits = inventory.credits;
        persistShipState();
        renderCampaignPanel(campaignPanel, saveState, language);
      }
      showToast(firstCoreRecovery ? 'ELENA: Ancient ice-core data recovered. Research +3 · Credits +30.' : 'ELENA: Previously recovered network core data verified.');
      if (saveState.missionId === 9 && !saveState.completedMissions.includes(9)) {
        finishMission(9, 'MISSION 09 COMPLETE · The ancient network core has been recovered.');
      }
    } else if (cavePuzzle.input.length === 0 && cavePuzzle.attempts > 0) {
      orisonCave.setPuzzleProgress(0, false);
      showToast('CONSOLE ACCESS DENIED. Try symbols 2, 3, 1.');
    } else {
      showToast(`CAVE SYMBOL ${symbolIndex + 1} ACCEPTED · ${cavePuzzle.input.length}/3`);
    }
    return;
  }
  if (camera.position.distanceTo(new THREE.Vector3(24, 0, -78)) > 14) return;
  gatePuzzle = pressGateSymbol(gatePuzzle, symbolIndex);
  if (gatePuzzle.solved) {
    saveState.discoveredEntries = [...new Set([...saveState.discoveredEntries, 'ancient-star-map'])];
    finishMission(4, 'NOVA AI: Ancient star map recovered. Mission 04 complete.');
    return;
  }
  if (gatePuzzle.input.length === 0 && gatePuzzle.attempts > 0) {
    showToast('GATE ACCESS DENIED. Sequence reset. Try 3, 1, 2.');
  } else {
    showToast(`GATE SYMBOL ${symbolIndex + 1} ACCEPTED · ${gatePuzzle.input.length}/3`);
  }
}

let scanAudioContext = null;
function playScanSound() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  try {
    scanAudioContext ??= new AudioContextClass();
    if (scanAudioContext.state === 'suspended') scanAudioContext.resume();
    const now = scanAudioContext.currentTime;
    const oscillator = scanAudioContext.createOscillator();
    const gain = scanAudioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(620, now);
    oscillator.frequency.exponentialRampToValueAtTime(1040, now + 0.16);
    oscillator.frequency.exponentialRampToValueAtTime(780, now + 0.34);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    oscillator.connect(gain);
    gain.connect(scanAudioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.44);
  } catch (error) {
    console.warn('Scan audio unavailable:', error);
  }
}



function playExtractionSound(kind) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  try {
    scanAudioContext ??= new AudioContextClass();
    if (scanAudioContext.state === 'suspended') scanAudioContext.resume();
    const now = scanAudioContext.currentTime;
    const notes = kind === 'artifact' ? [330, 495, 660] : kind === 'crystal' ? [440, 660, 880] : [220, 330, 440];
    notes.forEach((frequency, index) => {
      const oscillator = scanAudioContext.createOscillator();
      const gain = scanAudioContext.createGain();
      oscillator.type = index === 0 ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(frequency, now + index * 0.075);
      oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.35, now + index * 0.075 + 0.24);
      gain.gain.setValueAtTime(0.0001, now + index * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.075, now + index * 0.075 + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.075 + 0.3);
      oscillator.connect(gain);
      gain.connect(scanAudioContext.destination);
      oscillator.start(now + index * 0.075);
      oscillator.stop(now + index * 0.075 + 0.32);
    });
  } catch (error) {
    console.warn('Resource extraction audio unavailable:', error);
  }
}

function scanGroundResources() {
  if (!roverDriving) {
    showToast('GROUND SCANNER: Enter the Survey Rover to use this system.');
    return;
  }
  if (scannerCooldown > 0) {
    showToast(`GROUND SCANNER: Recharging · ${scannerCooldown.toFixed(1)}s`);
    return;
  }
  const signal = getNearestGroundSignal(navigation.currentPlanet, surveyRover.group.position, yaw, saveState.discoveredEntries);
  if (!signal || signal.distance > getGroundScannerRange(roverUpgradeLevel)) {
    showToast('GROUND SCANNER: No mineral or archaeological signal in range.');
    return;
  }
  if (signal.distance > getGroundScannerLockRange(roverUpgradeLevel)) {
    showToast(`GROUND SCANNER: Signal at ${Math.round(signal.distance)}m · Move closer.`);
    return;
  }
  const scanEnergyCost = 2.5 + roverUpgradeLevel * 0.35;
  if (roverBattery < scanEnergyCost) {
    showToast(`GROUND SCANNER: INSUFFICIENT ROVER POWER · NEED ${scanEnergyCost.toFixed(1)}%`);
    return;
  }
  // A successful high-resolution ground scan draws power from the rover battery.
  roverBattery = Math.max(0, roverBattery - scanEnergyCost);
  if (roverPowerReadout) roverPowerReadout.textContent = `${Math.round(roverBattery)} / ${getRoverBatteryCapacity()}`;
  saveState.discoveredEntries = [...new Set([...saveState.discoveredEntries, signal.id])];
  const planetSurvey = getGroundScannerProgress(navigation.currentPlanet, saveState.discoveredEntries);
  const surveyRewardKey = `ground-survey-complete-${navigation.currentPlanet}`;
  const planetSurveyCompleted = planetSurvey.total > 0
    && planetSurvey.recovered === planetSurvey.total
    && !saveState.discoveredEntries.includes(surveyRewardKey);
  if (planetSurveyCompleted) {
    saveState.discoveredEntries.push(surveyRewardKey);
    saveState.resources.researchData = Number(saveState.resources.researchData ?? 0) + 3;
    inventory.credits += 50;
  }
  const recoveredSampleKinds = ['alloy', 'crystal', 'artifact'].filter(kind => saveState.discoveredEntries.some(id => id.endsWith(`-${kind}-vein`) || id.endsWith(`-${kind}-seam`) || id.endsWith(`-${kind}-trace`)));
  surveyRover.setRecoveredSampleKinds(recoveredSampleKinds);
  planetWorlds.setDiscoveredEntries(saveState.discoveredEntries);
  roverExtractionEffects.push(createRoverExtractionEffect(scene, new THREE.Vector3(signal.x, 0, signal.z), signal.kind));
  surveyRover.triggerExtraction();
  if (signal.kind === 'alloy') {
    inventory = { ...inventory, items: { ...inventory.items, alloy: (inventory.items.alloy ?? 0) + 1 } };
    inventory.credits += 8;
    showToast('RESOURCE RECOVERED: +1 STRUCTURAL ALLOY · +8 CREDITS');
  } else if (signal.kind === 'crystal') {
    inventory = { ...inventory, items: { ...inventory.items, crystal: (inventory.items.crystal ?? 0) + 1 } };
    inventory.credits += 12;
    showToast('RESOURCE RECOVERED: +1 ENERGY CRYSTAL · +12 CREDITS');
  } else {
    saveState.resources.researchData = (saveState.resources.researchData ?? 0) + 2;
    inventory.credits += 20;
    showToast('ANCIENT TRACE RECOVERED: +2 RESEARCH DATA · +20 CREDITS');
  }
  if (planetSurveyCompleted) {
    showToast(`PLANET SURVEY COMPLETE · ${navigation.currentPlanet.toUpperCase()} · BONUS +3 RESEARCH DATA · +50 CREDITS`);
  }
  saveState.resources.credits = inventory.credits;
  scannerCooldown = 2.5;
  persistShipState();
  renderCampaignPanel(campaignPanel, saveState, language);
  playScanSound();
}

function updateGroundScannerHUD() {
  if (roverScannerUpgradeReadout) roverScannerUpgradeReadout.textContent = `SCANNER L${roverUpgradeLevel} · RANGE ${getGroundScannerRange(roverUpgradeLevel)}m · LOCK ${getGroundScannerLockRange(roverUpgradeLevel)}m`;
  const progress = getGroundScannerProgress(navigation.currentPlanet, saveState.discoveredEntries);
  const surveyedPlanets = ['kepler-outpost', 'vesper-9', 'nacre', 'orison'];
  const expeditionTotals = surveyedPlanets.reduce((totals, planetId) => {
    const nodes = getGroundSignalNodes(planetId);
    totals.total += nodes.length;
    totals.recovered += nodes.filter(node => saveState.discoveredEntries.includes(node.id)).length;
    return totals;
  }, { recovered: 0, total: 0 });
  if (groundScannerProgress) groundScannerProgress.textContent = `PLANET ${progress.recovered}/${progress.total} · EXPEDITION ${expeditionTotals.recovered}/${expeditionTotals.total}`;
  if (!roverDriving) {
    roverScannerGuide.update(surveyRover.group.position, null, navigation.currentPlanet, false, worldElapsed, getGroundScannerRange(roverUpgradeLevel));
    if (groundScannerAlert) groundScannerAlert.hidden = true;
    return;
  }
  const signalContacts = getGroundSignalContacts(navigation.currentPlanet, surveyRover.group.position, yaw, saveState.discoveredEntries);
  const signal = signalContacts[0] ?? null;
  roverScannerGuide.update(surveyRover.group.position, signal, navigation.currentPlanet, Boolean(signal && signal.distance <= getGroundScannerRange(roverUpgradeLevel)), worldElapsed, getGroundScannerRange(roverUpgradeLevel));
  const inRange = Boolean(signal && signal.distance <= getGroundScannerRange(roverUpgradeLevel));
  if (groundScannerAlert) groundScannerAlert.hidden = !inRange;
  if (roverScanButton) {
    roverScanButton.hidden = false;
    roverScanButton.disabled = !signal || signal.distance > getGroundScannerLockRange(roverUpgradeLevel) || scannerCooldown > 0;
    roverScanButton.textContent = scannerCooldown > 0 ? `SCAN ${scannerCooldown.toFixed(1)}s` : 'SCAN';
  }
  if (!inRange) {
    if (groundScannerName) groundScannerName.textContent = 'SEARCHING PLANETARY SURFACE';
    if (groundScannerStatus) groundScannerStatus.textContent = 'NO SIGNAL · DRIVE TO EXPLORE';
    return;
  }
  if (groundScannerName) groundScannerName.textContent = signal.label;
  if (groundScannerStatus) {
    const scanRange = getGroundScannerRange(roverUpgradeLevel);
    const lockRange = getGroundScannerLockRange(roverUpgradeLevel);
    const signalStrength = Math.max(0, Math.min(100, Math.round((1 - signal.distance / scanRange) * 100)));
    const lockQuality = signal.distance <= lockRange ? 'STABLE LOCK' : 'WEAK LOCK';
    const visibleContacts = signalContacts.filter(contact => contact.distance <= scanRange);
    const contactReadout = visibleContacts
      .slice(0, 3)
      .map(contact => `${contact.kind.toUpperCase()} ${contact.direction} ${Math.round(contact.distance)}m`)
      .join(' · ');
    const primaryStatus = signal.distance <= lockRange
      ? `LOCKED · ${signal.direction} · ${Math.round(signal.distance)}m · SIGNAL ${signalStrength}% · PRESS R / SCAN`
      : `SIGNAL ${signalStrength}% · ${signal.direction} · ${Math.round(signal.distance)}m · ${lockQuality} · MOVE CLOSER`;
    groundScannerStatus.textContent = `${primaryStatus} · IN RANGE ${visibleContacts.length}: ${contactReadout || 'NONE IN RANGE'}`;
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove('show'), 2600);
}

function animate() {
  requestAnimationFrame(animate);
  window.__novaFrameDiagnostic?.();
  const frameDelta = clock.getDelta();
  const dt = Number.isFinite(frameDelta) ? THREE.MathUtils.clamp(frameDelta, 0, 0.05) : 0;
  scannerCooldown = Math.max(0, scannerCooldown - dt);
  for (let index = roverExtractionEffects.length - 1; index >= 0; index -= 1) {
    if (!roverExtractionEffects[index].update(dt)) {
      roverExtractionEffects[index].dispose();
      roverExtractionEffects.splice(index, 1);
    }
  }
  worldElapsed = Number.isFinite(worldElapsed) ? Math.max(0, worldElapsed + dt) : 0;
  if (openingCinematicActive && !dialogueBox.hidden) {
    const cameraBlend = 1 - Math.exp(-2.4 * dt);
    cinematicCameraGoal.copy(openingShotPosition);
    cinematicCameraGoal.x += Math.sin(worldElapsed * 0.22) * 0.32;
    cinematicCameraGoal.y += Math.sin(worldElapsed * 0.31) * 0.12;
    camera.position.lerp(cinematicCameraGoal, cameraBlend);
    cinematicLookTarget.lerp(openingShotTarget, 1 - Math.exp(-1.8 * dt));
    camera.lookAt(cinematicLookTarget);
  }
  shipExterior.userData.update?.(dt, worldElapsed);
  // Skip bridge crew, hologram, and monitor animation while the bridge is hidden.
  if (shipBridge.visible) shipBridge.userData.update?.(dt, worldElapsed);
  shipInterior.update?.(dt, worldElapsed);
  orisonCave.update?.(dt, worldElapsed);
  currentWeather = advanceWeather(currentWeather, worldElapsed);
  scene.fog.density = 0.0014 + (1 - currentWeather.visibility) * 0.0018;
  core.rotation.y += dt * .8;
  core.rotation.x += dt * .25;
  beam.intensity = 18 + Math.sin(clock.elapsedTime * 2) * 4;
  planetWorlds.update(dt, worldElapsed);
  planetSites.update(worldElapsed);
  planetFauna.update(dt, worldElapsed, camera.position);
  vesperSentinel.update(dt, worldElapsed);
  const sentinelContact = started ? vesperSentinel.getNearby(camera.position, 24) : null;
  if (sentinelContact && !sentinelPromptShown) {
    sentinelPromptShown = true;
    showToast('ANCIENT SENTINEL DETECTED · APPROACH AND PRESS E TO SCAN ITS CONTROL CORE.');
  } else if (!sentinelContact) {
    sentinelPromptShown = false;
  }
  const scannerBlocked = inBridge || inOrisonCave || inVesperRelay || inNacreObservatory;
  const faunaContact = started && !scannerBlocked ? planetFauna.getNearby(camera.position, 22) : null;
  if (xenobiologyAlert) {
    xenobiologyAlert.hidden = !faunaContact;
    if (faunaContact) {
      const alreadyScanned = saveState.discoveredEntries.includes(faunaContact.id);
      xenobiologyAlertTitle.textContent = alreadyScanned ? 'LIFEFORM CATALOGUED' : 'LIFEFORM DETECTED';
      xenobiologyAlertName.textContent = faunaContact.name.toUpperCase();
      const specimenRecord = lifeformCatalog.find(entry => entry.id === faunaContact.id);
      const cataloguedCount = lifeformCatalog.filter(entry => saveState.discoveredEntries.includes(entry.id)).length;
      const catalogProgress = `CATALOG ${cataloguedCount}/${lifeformCatalog.length}`;
      const rangeReadout = `${Math.round(faunaContact.distance)}m · ${specimenRecord?.classification ?? 'UNCLASSIFIED'} · ${catalogProgress}`;
      xenobiologyAlertStatus.textContent = alreadyScanned
        ? `CATALOGUED · ${rangeReadout} · DATA STORED`
        : faunaContact.distance > 10
          ? `APPROACH TO 10m · ${rangeReadout}`
          : `SCAN READY · ${rangeReadout} · PRESS E / INTERACT`;
    }
  }
  if (started && dialogueBox.hidden) {
    crewState = updateCrewCondition(crewState, dt, false);
    let crewOperationCompleted = false;
    for (const member of crewState) {
      if (!member.assignedTask) continue;
      const duration = getCrewOperationDuration(member.assignedTask, member.id);
      const elapsed = Math.min(duration, Math.max(0, Number(crewOperationProgress[member.id] ?? 0) + dt));
      crewOperationProgress[member.id] = elapsed;
      shipBridge.userData.setCrewActivity?.(member.id, member.assignedTask, elapsed / duration);
      if (elapsed < duration) continue;
      const completedTask = member.assignedTask;
      shipBridge.userData.setCrewActivity?.(member.id, null);
      crewState = assignCrewTask(crewState, member.id, null).map(item => item.id === member.id
        ? { ...item, trust: Math.min(100, item.trust + 3), fatigue: Math.max(0, item.fatigue - 2) }
        : item);
      delete crewOperationProgress[member.id];
      const previousLevel = crewLevel(member.id);
      const isSpecialistOperation = crewSpecializations[member.id] === completedTask;
      const earnedExperience = isSpecialistOperation ? 2 : 1;
      crewExperience[member.id] = Math.min(15, Number(crewExperience[member.id] ?? 0) + earnedExperience);
      const promotedLevel = crewLevel(member.id);
      if (promotedLevel > previousLevel) {
        crewState = crewState.map(item => item.id === member.id
          ? { ...item, trust: Math.min(100, item.trust + 2) }
          : item);
      }
      saveState.crewExperience = { ...crewExperience };
      inventory.credits += 12;
      if (completedTask === 'analyze-planetary-readings' || completedTask === 'catalog-ancient-artifacts' || completedTask === 'survey-landing-zone') {
        saveState.resources.researchData = Number(saveState.resources.researchData ?? 0) + 1;
      }
      let specialistReward = '';
      if (crewSpecializations[member.id] === completedTask) {
        if (member.id === 'elena' || member.id === 'kareem') {
          saveState.resources.researchData = Number(saveState.resources.researchData ?? 0) + 1;
          specialistReward = ' · SPECIALIST BONUS: +1 RESEARCH DATA';
        } else if (member.id === 'marcus') {
          shipState.power = Math.min(100, shipState.power + 5);
          specialistReward = ' · SPECIALIST BONUS: +5 SHIP POWER';
        } else if (member.id === 'sarah') {
          crewState = crewState.map(item => item.id === member.id
            ? { ...item, trust: Math.min(100, item.trust + 2) }
            : item);
          specialistReward = ' · SPECIALIST BONUS: +2 TRUST';
        } else {
          inventory.credits += 6;
          specialistReward = ' · SPECIALIST BONUS: +6 CREDITS';
        }
      }
      crewOperationCompleted = true;
      const completedMember = crewState.find(item => item.id === member.id);
      const promotionNotice = promotedLevel > previousLevel ? ` · PROMOTED TO CREW LEVEL ${promotedLevel + 1} · TRUST +2` : '';
      showToast(`NOVA AI: ${completedMember.name.toUpperCase()} completed ${completedTask.replaceAll('-', ' ').toUpperCase()} · +${earnedExperience} XP · +12 CREDITS${specialistReward}${promotionNotice}.`);
    }
    saveState.crewOperationProgress = { ...crewOperationProgress };
    crewOperationUiAccumulator += dt;
    if (crewOperationCompleted || crewOperationUiAccumulator >= 3) {
      crewOperationUiAccumulator = 0;
      saveState.crewAssignments = crewState.filter(member => member.assignedTask).map(member => ({ crewId: member.id, taskId: member.assignedTask }));
      saveState.crewTrust = Object.fromEntries(crewState.map(member => [member.id, member.trust]));
      saveState.crewFatigue = Object.fromEntries(crewState.map(member => [member.id, member.fatigue]));
      saveState.crewOperationProgress = { ...crewOperationProgress };
      saveState.crewExperience = { ...crewExperience };
      saveState.resources.credits = inventory.credits;
      saveState.inventory = inventory;
      renderCampaignPanel(campaignPanel, saveState, language);
      if (crewOperationCompleted) persistShipState();
    }
    crewReadoutAccumulator += dt;
    if (crewReadoutAccumulator >= 3) {
      crewReadoutAccumulator = 0;
      updateCrewConditionReadout();
    }
    const roomPowerLoad = activeShipRoom === 'quarters' ? 0.05 : activeShipRoom === 'engine' ? 0.18 : 0.12;
    shipState = simulateSuitAndShip(shipState, dt, { sealed: inBridge || roverDriving, powerLoad: roverDriving ? 0.2 : roomPowerLoad });
    if (oxygenReadout) oxygenReadout.textContent = `${Math.round(shipState.oxygen)}%`;
    if (powerReadout) powerReadout.textContent = `${Math.round(shipState.power)}%`;
    if (hudMeters[0]) hudMeters[0].style.width = `${shipState.oxygen}%`;
    if (hudMeters[1]) hudMeters[1].style.width = `${shipState.power}%`;
    const fuelReadout = document.querySelector('#fuel');
    if (fuelReadout) fuelReadout.textContent = `${Math.round(shipState.fuel)}%`;
    if (hudMeters[2]) hudMeters[2].style.width = `${shipState.fuel}%`;
    if (shipState.alert === 'warning' && !lowResourceAlerted) {
      lowResourceAlerted = true;
      showToast('SUIT WARNING: Resource levels are low. Return to a safe area.');
    }
    saveAccumulator += dt;
    if (saveAccumulator >= 15) {
      saveAccumulator = 0;
      // Use the complete persistence path so autosaves include crew progress,
      // assignments, trust, experience, navigation, inventory and rover state.
      persistShipState();
    }
    camera.rotation.order = 'YXZ';
    camera.rotation.x = pitch - 0.22;
    direction.set(0, 0, 0);
    if (keys.KeyW || keys.ArrowUp) direction.z -= 1;
    if (keys.KeyS || keys.ArrowDown) direction.z += 1;
    if (keys.KeyA || keys.ArrowLeft) direction.x -= 1;
    if (keys.KeyD || keys.ArrowRight) direction.x += 1;
    direction.normalize();
    const forwardInput = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    const lateralInput = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const braking = roverDriving && (keys.Space || keys.KeyX);
    let speed;
    let response;
    let roverSlopeGradientX = 0;
    let roverSlopeGradientZ = 0;
    let roverUphillLoad = 0;
    let roverContactStability = 1;
    let surfaceProfile = null;
    let forwardGrade = 0;
    let slopeGrip = 1;
    let contactGripFactor = 1;
    if (roverDriving) {
      const boost = keys.ShiftLeft || keys.ShiftRight;
      surfaceProfile = surveyRover.getDriveProfile(navigation.currentPlanet);
      // Estimate the local ground gradient from the active planet heightfield.
      // This gives the rover distinct uphill/downhill handling on every terrain.
      const roverSampleX = camera.position.x;
      const roverSampleZ = camera.position.z - 3.4;
      const slopeSampleDistance = 2.5;
      roverSlopeGradientX = (
        planetWorlds.getSurfaceHeight(navigation.currentPlanet, roverSampleX + slopeSampleDistance, roverSampleZ)
        - planetWorlds.getSurfaceHeight(navigation.currentPlanet, roverSampleX - slopeSampleDistance, roverSampleZ)
      ) / (slopeSampleDistance * 2);
      roverSlopeGradientZ = (
        planetWorlds.getSurfaceHeight(navigation.currentPlanet, roverSampleX, roverSampleZ + slopeSampleDistance)
        - planetWorlds.getSurfaceHeight(navigation.currentPlanet, roverSampleX, roverSampleZ - slopeSampleDistance)
      ) / (slopeSampleDistance * 2);
      forwardGrade = roverSlopeGradientX * -Math.sin(yaw) + roverSlopeGradientZ * -Math.cos(yaw);
      roverUphillLoad = THREE.MathUtils.clamp(forwardGrade, 0, 0.65);
      slopeGrip = THREE.MathUtils.clamp(1 - Math.hypot(roverSlopeGradientX, roverSlopeGradientZ) * 1.4, 0.62, 1);
      const uphillSpeedFactor = THREE.MathUtils.clamp(1 - Math.max(0, forwardGrade) * 0.65 + Math.max(0, -forwardGrade) * 0.12, 0.72, 1.08);
      const thermalSpeedLimit = roverMotorTemperature >= 95 ? 0.62 : roverMotorTemperature >= 85 ? 0.82 : 1;
      const baseSpeed = roverBattery <= 0 ? 0 : (forwardInput < 0 ? 5 : roverThermalProtection ? (boost ? 10 : 8) : boost ? 18 : 11) * thermalSpeedLimit;
      speed = baseSpeed * surfaceProfile.speed * uphillSpeedFactor;
      // Reduced six-wheel ground contact lowers steering authority on uneven terrain.
      const suspensionTelemetry = surveyRover.getSuspensionTelemetry();
      roverContactStability = suspensionTelemetry.contactStability;
      // Base traction on the weakest supported side/axle, not only the
      // six-wheel average, which can conceal a wheel pair losing the ground.
      const weakestZoneGrip = THREE.MathUtils.clamp(
        0.68 + suspensionTelemetry.weakestSupportZone * 0.32, 0.68, 1
      );
      // During a turn, the outside wheels carry the main lateral support.
      // Use that side's measured contact instead of treating both turns alike.
      const outsideTurnSupport = lateralInput > 0
        ? suspensionTelemetry.leftContactCoverage
        : lateralInput < 0
          ? suspensionTelemetry.rightContactCoverage
          : suspensionTelemetry.weakestSupportZone;
      const cornerSupportGrip = THREE.MathUtils.clamp(
        0.72 + outsideTurnSupport * 0.28, 0.72, 1
      );
      contactGripFactor = THREE.MathUtils.clamp(0.55 + suspensionTelemetry.contactLoad * 0.45, 0.55, 1)
        * suspensionTelemetry.contactStability
        * weakestZoneGrip
        * cornerSupportGrip;
      const steeringScale = THREE.MathUtils.clamp(Math.abs(velocity.length()) / 7, 0.28, 1)
        * surfaceProfile.steering * slopeGrip * contactGripFactor;
      const steeringDirection = forwardInput < 0 ? -1 : 1;
      if (!braking && lateralInput !== 0) {
        yaw += lateralInput * 1.15 * steeringScale * steeringDirection * dt;
      }
      if (braking) direction.set(0, 0, 0);
      else direction.set(0, 0, -forwardInput);
      const coastResponse = forwardInput !== 0 ? 4.2 : 2.6 / surfaceProfile.rollingResistance;
      response = braking ? 1 - Math.exp(-15 * dt) : 1 - Math.exp(-coastResponse * dt);
      surveyRover.setSteering(lateralInput * 0.42 * surfaceProfile.steering);
    } else {
      speed = keys.ShiftLeft ? 15 : 8;
      response = 1 - Math.exp(-10 * dt);
    }
    direction.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    camera.rotation.y = yaw;
    velocity.lerp(direction.multiplyScalar(speed), response);
    if (roverDriving && !braking) {
      // Gravity pulls the rover downhill even when the throttle is released.
      // Apply the horizontal component of the local terrain gradient before grip damping.
      const slopeMagnitude = Math.hypot(roverSlopeGradientX, roverSlopeGradientZ);
      const gravityScale = 9.81 / Math.sqrt(1 + slopeMagnitude * slopeMagnitude);
      velocity.x -= roverSlopeGradientX * gravityScale * dt;
      velocity.z -= roverSlopeGradientZ * gravityScale * dt;
      const coastingSpeedLimit = Math.max(speed, 5) * 1.18;
      const coastingSpeed = Math.hypot(velocity.x, velocity.z);
      if (coastingSpeed > coastingSpeedLimit) {
        const speedScale = coastingSpeedLimit / coastingSpeed;
        velocity.x *= speedScale;
        velocity.z *= speedScale;
      }
    }
    if (roverDriving) {
      // Resolve rover velocity into forward and sideways components.
      // Use the same biome profile that drives speed, steering and rolling resistance.
      const traction = surfaceProfile.traction * slopeGrip * contactGripFactor
        * roverContactStability;
      const forwardAxis = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      const sideAxis = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      const forwardVelocity = velocity.dot(forwardAxis);
      const sideVelocity = velocity.dot(sideAxis);
      const slipDamping = 1 - Math.exp(-(braking ? 18 : 5.5 + traction * 5) * dt);
      const correctedSideVelocity = THREE.MathUtils.lerp(sideVelocity, 0, slipDamping);
      velocity.x = forwardAxis.x * forwardVelocity + sideAxis.x * correctedSideVelocity;
      velocity.z = forwardAxis.z * forwardVelocity + sideAxis.z * correctedSideVelocity;
    }
    const previousPosition = camera.position.clone();
    camera.position.addScaledVector(velocity, dt);
    if (!inBridge && !inNacreObservatory && !inVesperRelay && !inOrisonCave) {
      const collisionRadius = roverDriving ? 3.15 : 0.85;
      const surfaceColliders = navigation.currentPlanet === 'kepler-outpost'
        ? (landingZone.userData.collisionCircles ?? [])
        : planetWorlds.getCollisionCircles(navigation.currentPlanet);
      if (roverDriving) {
        // Resolve around the rover center rather than the trailing camera position.
        const previousRoverPosition = previousPosition.clone();
        const desiredRoverPosition = camera.position.clone();
        previousRoverPosition.z -= 3.4;
        desiredRoverPosition.z -= 3.4;
        const resolvedRoverPosition = resolveCircleCollisions(previousRoverPosition, desiredRoverPosition, surfaceColliders, collisionRadius);
        const collisionPushX = resolvedRoverPosition.x - desiredRoverPosition.x;
        const collisionPushZ = resolvedRoverPosition.z - desiredRoverPosition.z;
        const collisionPushLength = Math.hypot(collisionPushX, collisionPushZ);
        if (collisionPushLength > 0.0001) {
          // Remove only velocity directed into the obstacle; preserve tangential motion.
          const normalX = collisionPushX / collisionPushLength;
          const normalZ = collisionPushZ / collisionPushLength;
          const inwardSpeed = velocity.x * normalX + velocity.z * normalZ;
          if (inwardSpeed < 0) {
            if (inwardSpeed < -0.8) {
              surveyRover.applyCollisionImpact(normalX, normalZ, -inwardSpeed);
            }
            velocity.x -= normalX * inwardSpeed;
            velocity.z -= normalZ * inwardSpeed;
          }
        }
        camera.position.x = resolvedRoverPosition.x;
        camera.position.z = resolvedRoverPosition.z + 3.4;
      } else {
        camera.position.copy(resolveCircleCollisions(previousPosition, camera.position, surfaceColliders, collisionRadius));
      }
    }
    const canJump = started && !roverDriving && !inBridge && !inNacreObservatory && !inVesperRelay && !inOrisonCave;
    if (canJump && keys.Space && !jumpLatch && jumpHeight <= 0.001) {
      jumpVelocity = 7.2;
      jumpLatch = true;
    }
    if (!keys.Space) jumpLatch = false;
    if (canJump && (jumpHeight > 0 || jumpVelocity > 0)) {
      jumpVelocity -= 18.5 * dt;
      jumpHeight = Math.max(0, jumpHeight + jumpVelocity * dt);
      if (jumpHeight === 0) jumpVelocity = 0;
    } else if (!canJump) {
      jumpHeight = 0;
      jumpVelocity = 0;
    }
    camera.position.y = (roverDriving ? 5.2 : 3) + (canJump ? jumpHeight : 0);
    if (inNacreObservatory || inVesperRelay || inOrisonCave) {
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -20, 20);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -17, 18);
      camera.position.y = 3;
    }
    if (inOrisonCave) {
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -20, 20);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -17, 18);
      camera.position.y = 3;
    }
    if (roverDriving) {
      surveyRover.setPose(new THREE.Vector3(camera.position.x, planetWorlds.getSurfaceHeight(navigation.currentPlanet, camera.position.x, camera.position.z - 3.4), camera.position.z - 3.4), yaw);
      const roverForward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      const signedForwardSpeed = velocity.dot(roverForward);
      const roverSuspension = surveyRover.getSuspensionTelemetry();
      const roverSurfaceTraction = surveyRover.getDriveProfile(navigation.currentPlanet).traction
        * THREE.MathUtils.clamp(0.55 + roverSuspension.contactLoad * 0.45, 0.55, 1)
        * roverSuspension.contactStability
        * THREE.MathUtils.clamp(0.68 + roverSuspension.contactCoverage * 0.32, 0.68, 1);
      surveyRover.roll(
        signedForwardSpeed * dt,
        forwardInput,
        roverSurfaceTraction,
        dt,
        lateralInput * 0.42 * surveyRover.getDriveProfile(navigation.currentPlanet).steering,
        keys.Space || keys.KeyX,
        forwardGrade
      );
      surveyRover.updateSuspension(
        worldElapsed,
        velocity.length(),
        navigation.currentPlanet,
        dt,
        (sampleX, sampleZ) => planetWorlds.getSurfaceHeight(navigation.currentPlanet, sampleX, sampleZ)
      );
      surveyRover.updateDust(
        dt,
        velocity.length(),
        navigation.currentPlanet,
        roverSurfaceTraction,
        forwardInput,
        braking
      );
      surveyRover.updateSensor(dt, worldElapsed, velocity.length() > 0.5);
      surveyRover.updateExtractionArm(dt);
      const brakingNow = keys.Space || keys.KeyX;
      const reversingNow = forwardInput < -0.05 && !brakingNow;
      // Drive lighting follows the live vehicle state: headlamps, brake lamps,
      // and reverse lamps are updated continuously while the rover is deployed.
      surveyRover.setDriveEffects(roverDriving, brakingNow, roverDriving && reversingNow);
      const boostingNow = keys.ShiftLeft || keys.ShiftRight;
      const uphillPowerLoad = velocity.length() > 0.5 ? roverUphillLoad * 0.026 : 0;
      const roverDrain = (boostingNow ? 0.055 : brakingNow ? 0.009 : velocity.length() > 0.5 ? 0.022 : 0.009) + uphillPowerLoad;
      const solarCharge = surveyRover.getSolarChargeRate(navigation.currentPlanet, worldElapsed, roverUpgradeLevel);
      // Regenerative braking converts a portion of the rover's kinetic energy
      // back into battery charge; downhill braking recovers slightly more.
      const downhillRecovery = Math.max(0, -forwardGrade) * 0.008;
      const regenerativeCharge = brakingNow && velocity.length() > 1.5
        ? Math.min(0.022, 0.004 + velocity.length() * 0.00075 + downhillRecovery)
        : 0;
      const netBatteryRate = solarCharge + regenerativeCharge - roverDrain;
      roverBattery = THREE.MathUtils.clamp(roverBattery + netBatteryRate * dt, 0, getRoverBatteryCapacity());
      if (roverSolarStatus) {
        roverSolarStatus.textContent = regenerativeCharge > 0.003
          ? `REGENERATIVE BRAKING +${(regenerativeCharge * 60).toFixed(1)}%/MIN`
          : netBatteryRate > 0.003 ? `SOLAR CHARGING +${(netBatteryRate * 60).toFixed(1)}%/MIN`
            : netBatteryRate < -0.003 ? `POWER DRAW ${(Math.abs(netBatteryRate) * 60).toFixed(1)}%/MIN` : 'BATTERY STABLE';
        roverSolarStatus.dataset.state = regenerativeCharge > 0.003 || netBatteryRate > 0.003 ? 'charging' : netBatteryRate < -0.003 ? 'draining' : 'stable';
      }
      roverMotorTemperature = THREE.MathUtils.clamp(
        roverMotorTemperature + (boostingNow ? (roverThermalProtection ? 1.2 : 7.5) : velocity.length() > 0.5 ? 2.1 : 0.35) * dt
          + (velocity.length() > 0.5 ? roverUphillLoad * 2.8 : 0) * dt
          - (roverThermalProtection || brakingNow || velocity.length() < 0.5 ? 3.2 : 1.1) * dt,
        20, 112
      );
      if (!roverThermalProtection && roverMotorTemperature >= 95) roverThermalProtection = true;
      else if (roverThermalProtection && roverMotorTemperature <= 82) roverThermalProtection = false;
      if (roverSpeedReadout) roverSpeedReadout.textContent = (velocity.length() * 3.6).toFixed(1);
      if (roverSuspensionReadout) {
        const suspension = surveyRover.getSuspensionTelemetry();
        const load = Math.round(suspension.contactLoad * 100);
        const pitch = (suspension.pitch * 57.2958).toFixed(1);
        const roll = (suspension.roll * 57.2958).toFixed(1);
        roverSuspensionReadout.textContent = `SUSPENSION LOAD ${load}% · PITCH ${pitch}° · ROLL ${roll}°`;
        roverSuspensionReadout.dataset.state = load >= 82 ? 'warning' : load >= 58 ? 'loaded' : 'stable';
        const wheelReadouts = document.querySelectorAll('[data-rover-wheel-load]');
        suspension.wheelLoads.forEach((wheelLoad, index) => {
          const readout = wheelReadouts[index];
          if (!readout) return;
          readout.textContent = `${['LF', 'LM', 'LR', 'RF', 'RM', 'RR'][index]} ${wheelLoad}%`;
          readout.dataset.state = wheelLoad >= 82 ? 'warning' : wheelLoad >= 58 ? 'loaded' : 'stable';
        });
      }
      if (roverPowerReadout) roverPowerReadout.textContent = `${Math.round(roverBattery)} / ${getRoverBatteryCapacity()}`;
      if (roverBattery <= 0 && !roverBatteryAlerted) {
        roverBatteryAlerted = true;
        showToast('ROVER POWER EMPTY: Return to the NOVA-01 hangar to recharge.');
      }
      if (roverTemperatureReadout) roverTemperatureReadout.textContent = Math.round(roverMotorTemperature);
      if (roverTemperatureReadout) roverTemperatureReadout.dataset.state = roverMotorTemperature >= 95 ? 'warning' : roverMotorTemperature >= 75 ? 'hot' : 'normal';
      if (roverSolarStatus && roverMotorTemperature >= 95) {
        roverSolarStatus.textContent = 'THERMAL PROTECTION · REDUCE THROTTLE';
        roverSolarStatus.dataset.state = 'warning';
      }
      if (roverLightStatus) roverLightStatus.textContent = 'HEADLAMPS ACTIVE';
      if (roverBrakeIndicator) {
        roverBrakeIndicator.textContent = brakingNow ? 'BRAKE ACTIVE' : boostingNow ? 'BOOST ACTIVE' : 'BRAKE OFF';
        roverBrakeIndicator.classList.toggle('is-active', brakingNow);
      }
      // Reverse lamps must switch off while the service brake is engaged.
      surveyRover.setDriveEffects(true, brakingNow, forwardInput < 0 && !brakingNow);
      camera.position.y = surveyRover.group.position.y + 5.2;
      camera.position.x -= Math.sin(yaw) * 3.2;
      camera.position.z += Math.cos(yaw) * 3.2;
    }
    playerAvatar.update(camera.position, yaw, dt, velocity.length(), roverDriving || inBridge || inNacreObservatory || inVesperRelay || inOrisonCave, jumpHeight);
    if (!roverDriving) {
      roverMotorTemperature = THREE.MathUtils.max(24, roverMotorTemperature - 4 * dt);
      if (inBridge && activeShipRoom === 'hangar' && roverDeployed) {
        roverBattery = THREE.MathUtils.clamp(roverBattery + 7 * dt, 0, getRoverBatteryCapacity());
        if (roverBattery > 5) roverBatteryAlerted = false;
      }
    }
    const insideShip = inBridge;
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, insideShip ? -10 : -180, insideShip ? 10 : 180);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, insideShip ? 31 : -280, insideShip ? 58 : 80);
  }
  updateGroundScannerHUD();
  renderer.render(scene, camera);
}
animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2.5));
});

// Mobile browsers may suspend or discard a tab without firing beforeunload.
// Persist the same complete state when the document is backgrounded or page-hidden.
function clearMovementInput() {
  for (const code of Object.keys(keys)) keys[code] = false;
  jumpLatch = false;
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    clearMovementInput();
    persistShipState();
  }
});

// Release held movement controls when Android or the browser takes focus away.
addEventListener('blur', clearMovementInput);
addEventListener('pagehide', () => {
  clearMovementInput();
  persistShipState();
});
addEventListener('beforeunload', persistShipState);
