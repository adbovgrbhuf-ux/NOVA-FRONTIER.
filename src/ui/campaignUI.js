import { CAMPAIGN, CREW, getChapterForMission, getMission } from '../data/campaign.js';
import { LIFEFORM_CATALOG } from '../data/xenobiologyCatalog.js';

export function renderCampaignPanel(root, saveState, language = 'en') {
  if (!root) return;
  const mission = getMission(saveState.missionId);
  const chapter = getChapterForMission(saveState.missionId);
  const completed = new Set(saveState.completedMissions);
  const discovered = new Set(saveState.discoveredEntries ?? []);
  const scannedLifeforms = LIFEFORM_CATALOG.filter(item => discovered.has(item.id));
  root.innerHTML = `
    <section class="campaign-panel" aria-label="Campaign status">
      <div class="campaign-heading"><span>CAMPAIGN · ${completed.size}/10</span><span>CHAPTER ${chapter.chapter}/6</span></div>
      <h2>${chapter.title}</h2>
      <p class="campaign-mission">MISSION ${mission.id}: ${mission.title}</p>
      <p class="campaign-objective">${mission.objective}</p>
      <div class="campaign-progress"><i style="width:${completed.size * 10}%"></i></div>
      <details class="crew-details"><summary>CREW MANIFEST · 8</summary>
        <ul>${CREW.map(member => `<li><strong>${member.name}</strong><span>${member.role}</span></li>`).join('')}</ul>
      </details>
      <details class="mission-list"><summary>MISSION LOG · 10</summary>
        <ol>${CAMPAIGN.flatMap(item => item.missions).map(item => `<li class="${completed.has(item.id) ? 'is-complete' : item.id === mission.id ? 'is-current' : ''}"><span>${String(item.id).padStart(2, '0')}</span> ${item.title}</li>`).join('')}</ol>
      </details>
      <details class="mission-list xenobiology-log"><summary>XENOBIOLOGY CATALOG · ${scannedLifeforms.length}/${LIFEFORM_CATALOG.length}</summary>
        ${scannedLifeforms.length ? `<ul>${scannedLifeforms.map(item => `<li><strong>${item.name}</strong><span>${item.classification} · ${item.habitat}</span></li>`).join('')}</ul>` : '<p>NO LIFEFORM SCANS STORED · Explore planetary habitats and use INTERACT near a moving organism.</p>'}
      </details>
      <small class="save-status">OFFLINE PROFILE · ${language.toUpperCase()} · LOCAL SAVE</small>
    </section>`;
}
