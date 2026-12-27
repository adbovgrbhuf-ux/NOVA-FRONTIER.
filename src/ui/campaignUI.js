import { CAMPAIGN, CREW, getChapterForMission, getMission } from '../data/campaign.js';
import { LIFEFORM_CATALOG } from '../data/xenobiologyCatalog.js';
import { getGroundSignalNodes } from '../systems/groundScanner.js';

export function renderCampaignPanel(root, saveState, language = 'en') {
  if (!root || typeof root !== 'object') return;
  const state = saveState && typeof saveState === 'object' && !Array.isArray(saveState) ? saveState : {};
  const safeNumber = (value, fallback = 0) => {
    try {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  };
  const missionValue = safeNumber(state.missionId, 1);
  const missionId = Number.isSafeInteger(missionValue) && missionValue >= 1 && missionValue <= 11 ? missionValue : 1;
  const completedMissions = Array.isArray(state.completedMissions)
    ? [...new Set(state.completedMissions.filter(value => Number.isSafeInteger(value) && value >= 1 && value <= 10))]
    : [];
  const discoveredEntries = Array.isArray(state.discoveredEntries)
    ? [...new Set(state.discoveredEntries.filter(value => typeof value === 'string' && value.length > 0 && value.length <= 120))]
    : [];
  const safeLanguage = ['en', 'ar', 'tr'].includes(language) ? language : 'en';
  const campaignComplete = missionId > 10 || completedMissions.includes(10);
  const mission = getMission(missionId);
  const chapter = getChapterForMission(missionId);
  const completed = new Set(completedMissions);
  const discovered = new Set(discoveredEntries);
  const scannedLifeforms = LIFEFORM_CATALOG.filter(item => discovered.has(item.id));
  const assignedCrew = Array.isArray(state.crewAssignments) ? state.crewAssignments.filter(item => item && typeof item === 'object' && typeof item.crewId === 'string' && typeof item.taskId === 'string') : [];
  const crewOperationProgress = state.crewOperationProgress && typeof state.crewOperationProgress === 'object' && !Array.isArray(state.crewOperationProgress) ? state.crewOperationProgress : {};
  const crewExperience = state.crewExperience && typeof state.crewExperience === 'object' && !Array.isArray(state.crewExperience) ? state.crewExperience : {};
  const crewLevel = crewId => Math.min(5, Math.floor(Math.max(0, safeNumber(crewExperience[crewId])) / 3));
  const crewSpecializations = { adrian: 'survey-landing-zone', elena: 'analyze-planetary-readings', sarah: 'secure-expedition-perimeter', marcus: 'inspect-ship-power-grid', kareem: 'catalog-ancient-artifacts', hassan: 'coordinate-resource-logistics' };
  const crewOperationDurations = { 'survey-landing-zone': 120, 'analyze-planetary-readings': 150, 'secure-expedition-perimeter': 135, 'inspect-ship-power-grid': 120, 'catalog-ancient-artifacts': 180, 'coordinate-resource-logistics': 150 };
  const operationDuration = (taskId, crewId) => Math.max(60, (crewOperationDurations[taskId] ?? 150) * (1 - crewLevel(crewId) * 0.05) * (crewSpecializations[crewId] === taskId ? 0.85 : 1));
  const crewTaskLabels = {
    'survey-landing-zone': 'SURVEY LANDING ZONE',
    'analyze-planetary-readings': 'ANALYZE PLANETARY READINGS',
    'secure-expedition-perimeter': 'SECURE EXPEDITION PERIMETER',
    'inspect-ship-power-grid': 'INSPECT SHIP POWER GRID',
    'catalog-ancient-artifacts': 'CATALOG ANCIENT ARTIFACTS',
    'coordinate-resource-logistics': 'COORDINATE RESOURCE LOGISTICS'
  };
  const crewNames = Object.fromEntries(CREW.map(member => [member.id, member.name]));
  const crewTrust = state.crewTrust && typeof state.crewTrust === 'object' && !Array.isArray(state.crewTrust) ? state.crewTrust : {};
  const crewFatigue = state.crewFatigue && typeof state.crewFatigue === 'object' && !Array.isArray(state.crewFatigue) ? state.crewFatigue : {};
  const crewCondition = (crewId) => {
    const fatigue = Math.max(0, Math.min(100, safeNumber(crewFatigue[crewId])));
    return { fatigue, status: fatigue >= 75 ? 'REST REQUIRED' : fatigue >= 45 ? 'RECOVERY ADVISED' : 'READY' };
  };

  const archiveIds = ['vesper-relay-log-01', 'vesper-relay-log-02', 'vesper-relay-log-03'];
  const archiveLabels = ['EVACUATION RECORD', 'THERMAL ANALYSIS', 'ELENA FIELD NOTES'];
  const stage = (label, done) => ({ label, done: Boolean(done) });
  let liveStages = [];
  if (mission.id === 6) {
    liveStages = [stage('SCAN A VESPER-9 LIFEFORM', discovered.has('vesper-spore'))];
  } else if (mission.id === 7) {
    liveStages = archiveIds.map((id, index) => stage(archiveLabels[index], discovered.has(id)));
  } else if (mission.id === 8) {
    liveStages = archiveIds.map((id, index) => stage(archiveLabels[index], discovered.has(id)));
    liveStages.push(stage('COMMANDER BRIEFING APPROVED', completed.has(8)));
  } else if (mission.id === 9) {
    liveStages = [stage('SOLVE THE ANCIENT CONSOLE AND RECOVER THE NETWORK CORE', discovered.has('orison-ancient-core'))];
  } else if (mission.id === 10) {
    liveStages = [
      stage('ANCIENT NETWORK CORE RECOVERED', discovered.has('orison-ancient-core')),
      stage('FINAL PROTOCOL AUTHORIZED', discovered.has('final-protocol-authorized')),
      stage('NETWORK CORE STABILIZED', discovered.has('final-protocol-core-stabilized')),
      stage('RETURN VECTOR CONFIRMED · CAMPAIGN COMPLETE', completed.has(10))
    ];
  }
  const liveStageMarkup = liveStages.length ? `<details class="mission-objective-steps mission-live-status" open>
    <summary>MISSION ${String(mission.id).padStart(2, '0')} · LIVE PROGRESS ${liveStages.filter(item => item.done).length}/${liveStages.length}</summary>
    <ol>${liveStages.map((item, index) => `<li class="${item.done ? 'is-complete' : 'is-pending'}"><span>${item.done ? '✓' : String(index + 1).padStart(2, '0')}</span>${item.label}</li>`).join('')}</ol>
  </details>` : '';


  const resourceInventory = state.inventory?.items && typeof state.inventory.items === 'object' && !Array.isArray(state.inventory.items) ? state.inventory.items : {};
  const researchData = Math.max(0, safeNumber(state.resources?.researchData));
  const credits = Math.max(0, safeNumber(state.resources?.credits ?? state.inventory?.credits));
  const crewExperienceValue = crewId => Math.max(0, Math.min(15, safeNumber(crewExperience[crewId])));
  const crewTrustValue = crewId => Math.max(0, Math.min(100, safeNumber(crewTrust[crewId], 50)));
  const crewProgressValue = crewId => Math.max(0, Math.min(100, Math.round(safeNumber(crewOperationProgress[crewId]) / 1)));

  const planetDeposits = [
    { id: 'kepler-outpost', name: 'KEPLER OUTPOST' },
    { id: 'vesper-9', name: 'VESPER-9' },
    { id: 'nacre', name: 'NACRE' },
    { id: 'orison', name: 'ORISON' }
  ].map(planet => {
    const nodes = getGroundSignalNodes(planet.id);
    const recovered = nodes.filter(node => discovered.has(node.id)).length;
    return { ...planet, nodes, recovered };
  });
  root.innerHTML = `
    <section class="campaign-panel" aria-label="Campaign status">
      <div class="campaign-heading"><span>CAMPAIGN · ${completed.size}/10</span><span>${campaignComplete ? 'ALL CHAPTERS COMPLETE' : `CHAPTER ${chapter.chapter}/6`}</span></div>
      <h2>${campaignComplete ? 'A New Horizon · Campaign Complete' : chapter.title}</h2>
      <p class="campaign-mission">${campaignComplete ? 'NOVA-01 · EPILOGUE' : `MISSION ${mission.id}: ${mission.title}`}</p>
      <p class="campaign-objective">${campaignComplete ? 'All ten missions are complete. The crew has secured the network core and begun the journey home.' : mission.objective}</p>
      ${campaignComplete ? '<p class="campaign-complete-status" role="status">MISSION PROTOCOL COMPLETE · 10 / 10</p>' : `<details class="mission-objective-steps" open>
        <summary>MISSION ${String(mission.id).padStart(2, '0')} · FIELD OBJECTIVES</summary>
        <ol>${mission.beats.map((beat, index) => `<li><span>${String(index + 1).padStart(2, '0')}</span>${beat}</li>`).join('')}</ol>
      </details>`}
      ${liveStageMarkup}
      <div class="campaign-progress"><i style="width:${campaignComplete ? 100 : completed.size * 10}%"></i></div>
      <details class="crew-details"><summary>CREW MANIFEST · 8</summary>
        <ul>${CREW.map(member => `<li><strong>${member.name}</strong><span>${member.role} · LVL ${crewLevel(member.id) + 1} · XP ${crewExperienceValue(member.id)}/15 · TRUST ${crewTrustValue(member.id)}% · FATIGUE ${crewCondition(member.id).fatigue}% · ${crewCondition(member.id).status}</span></li>`).join('')}</ul>
      </details>
      <details class="crew-details crew-operations"><summary>ACTIVE CREW OPERATIONS · ${assignedCrew.length}/6</summary>
        ${assignedCrew.length ? `<ul>${assignedCrew.map(item => `<li><strong>${crewNames[item.crewId] ?? 'UNKNOWN CREW'}</strong><span>${crewTaskLabels[item.taskId] ?? 'UNREGISTERED OPERATION'}${crewSpecializations[item.crewId] === item.taskId ? ' · SPECIALIST BONUS · XP +2' : ''} · LVL ${crewLevel(item.crewId) + 1} · PROGRESS ${Math.min(100, Math.round((Math.max(0, safeNumber(crewOperationProgress[item.crewId])) / operationDuration(item.taskId, item.crewId)) * 100))}% · TRUST ${crewTrustValue(item.crewId)}% · FATIGUE ${crewCondition(item.crewId).fatigue}% · ${crewCondition(item.crewId).status}</span></li>`).join('')}</ul>` : '<p>NO FIELD OPERATIONS ASSIGNED · Use the command console to assign crew duties.</p>'}
      </details>
      <details class="mission-list"><summary>MISSION LOG · 10</summary>
        <ol>${CAMPAIGN.flatMap(item => item.missions).map(item => `<li class="${completed.has(item.id) ? 'is-complete' : item.id === mission.id ? 'is-current' : ''}"><span>${String(item.id).padStart(2, '0')}</span> ${item.title}</li>`).join('')}</ol>
      </details>
      <details class="mission-list xenobiology-log"><summary>XENOBIOLOGY CATALOG · ${scannedLifeforms.length}/${LIFEFORM_CATALOG.length}</summary>
        ${scannedLifeforms.length ? `<ul>${scannedLifeforms.map(item => `<li><strong>${item.name}</strong><span>${item.classification} · ${item.habitat}</span></li>`).join('')}</ul>` : '<p>NO LIFEFORM SCANS STORED · Explore planetary habitats and use INTERACT near a moving organism.</p>'}
      </details>
      <details class="mission-list deposit-log"><summary>RESOURCE RECOVERY LOG · ${planetDeposits.reduce((sum, planet) => sum + planet.recovered, 0)}/${planetDeposits.reduce((sum, planet) => sum + planet.nodes.length, 0)}</summary>
        ${planetDeposits.map(planet => `<li class="deposit-planet"><strong>${planet.name}</strong><span>${planet.recovered}/${planet.nodes.length} RECOVERED</span></li><ul>${planet.nodes.map(node => `<li class="${discovered.has(node.id) ? 'is-complete' : ''}"><span>${node.label}</span><span>${discovered.has(node.id) ? 'RECOVERED' : 'UNSEARCHED'}</span></li>`).join('')}</ul>`).join('')}
      </details>
      <details class="mission-list resource-stockpile"><summary>EXPEDITION STOCKPILE · ${Math.max(0, safeNumber(resourceInventory.alloy)) + Math.max(0, safeNumber(resourceInventory.crystal))} MATERIALS</summary>
        <ul>
          <li><strong>STRUCTURAL ALLOY</strong><span>${Math.max(0, safeNumber(resourceInventory.alloy))} UNITS</span></li>
          <li><strong>ENERGY CRYSTAL</strong><span>${Math.max(0, safeNumber(resourceInventory.crystal))} UNITS</span></li>
          <li><strong>RESEARCH DATA</strong><span>${researchData} UNITS</span></li>
          <li><strong>MISSION CREDITS</strong><span>${credits}</span></li>
        </ul>
      </details>
      <small class="save-status">OFFLINE PROFILE · ${safeLanguage.toUpperCase()} · LOCAL SAVE</small>
    </section>`;
}
