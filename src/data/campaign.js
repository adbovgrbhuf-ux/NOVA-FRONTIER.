export const CREW = [
  { id: 'abdullah', name: 'Abdullah', role: 'Commander', duty: 'Leads the mission and makes critical decisions.' },
  { id: 'adrian', name: 'Adrian', role: 'Pilot', duty: 'Pilots NOVA-01 and expedition vehicles.' },
  { id: 'elena', name: 'Elena', role: 'Scientist', duty: 'Studies planetary environments and anomalies.' },
  { id: 'sarah', name: 'Sarah', role: 'Security', duty: 'Protects the crew during expeditions.' },
  { id: 'marcus', name: 'Marcus', role: 'Chief Engineer', duty: 'Maintains engines, power, and ship systems.' },
  { id: 'kareem', name: 'Kareem', role: 'Researcher', duty: 'Documents ruins, artifacts, and lifeforms.' },
  { id: 'hassan', name: 'Hassan', role: 'Operations', duty: 'Coordinates logistics and mission operations.' },
  { id: 'nova', name: 'NOVA AI', role: 'Ship Intelligence', duty: 'Provides navigation, diagnostics, and mission support.' }
];

export const CAMPAIGN = [
  { chapter: 1, title: 'The First Signal', missions: [
    { id: 1, title: 'Departure', location: 'NOVA-01 · Deep Space', objective: 'Investigate an unidentified signal beyond mapped space.', beats: ['Meet the crew on the bridge.', 'Review the signal with NOVA AI.', 'Set a course for the unknown world.'] },
    { id: 2, title: 'Unknown World', location: 'Kepler Outpost', objective: 'Reach and scan the ancient signal beacon.', beats: ['Complete the first planetary landing.', 'Survey the landing zone.', 'Recover the beacon data.'] }
  ]},
  { chapter: 2, title: 'Echoes of a Civilization', missions: [
    { id: 3, title: 'The Buried City', location: 'Unknown World · Ruins', objective: 'Explore the buried city and translate its markings.', beats: ['Locate the underground entrance.', 'Document the ancient inscriptions.', 'Identify the civilization symbol.'] },
    { id: 4, title: 'The Gate', location: 'Ancient Ruin Complex', objective: 'Restore the gate and reveal the star map.', beats: ['Find the three power nodes.', 'Solve the environmental alignment puzzle.', 'Record the newly revealed coordinates.'] }
  ]},
  { chapter: 3, title: 'The Approaching Danger', missions: [
    { id: 5, title: 'Cosmic Storm', location: 'NOVA-01 · Storm Perimeter', objective: 'Stabilize ship systems and guide NOVA-01 through the storm.', beats: ['Restore auxiliary power.', 'Assist Marcus with the engineering systems.', 'Reach a stable orbit.'] },
    { id: 6, title: 'Forbidden World', location: 'Vesper-9', objective: 'Investigate the ancient sentinel and secure its research core.', beats: ['Locate the hovering sentinel near the abandoned relay.', 'Approach and scan its exposed control core to safely deactivate it.', 'Secure the recovered data for NOVA-01.'] }
  ]},
  { chapter: 4, title: 'The Hidden Truth', missions: [
    { id: 7, title: 'The Old Laboratory', location: 'Vesper-9 · Research Facility', objective: 'Recover all three laboratory records and transmit the evidence to NOVA-01.', beats: ['Land on Vesper-9 and enter the abandoned research relay.', 'Inspect the evacuation, thermal analysis, and Elena field-note terminals.', 'Return the complete archive to NOVA-01.'] },
    { id: 8, title: 'The Commander’s Choice', location: 'NOVA-01 · Command Bridge', objective: 'Review the complete Vesper archive and authorize the expedition to the ancient network core.', beats: ['Bring all three Vesper-9 research records aboard.', 'Enter the command bridge and review the crew assessment.', 'Use REVIEW VESPER ARCHIVE after all three records are recovered to authorize the next expedition.'] }
  ]},
  { chapter: 5, title: 'The Final Confrontation', missions: [
    { id: 9, title: 'Heart of the Network', location: 'Orison · Subsurface Ice Cave', objective: 'Solve the ancient console sequence and recover the network core.', beats: ['Travel to Orison and enter the subsurface ice cave.', 'Activate the console symbols in the sequence 2, 3, 1.', 'Recover the ancient network core and its research data.'] }
  ]},
  { chapter: 6, title: 'A New Horizon', missions: [
    { id: 10, title: 'The Final Protocol', location: 'Network Core · NOVA-01', objective: 'Complete the final protocol and bring the crew home safely.', beats: ['Make the final command decision.', 'Secure the crew and ship.', 'Complete the campaign epilogue.'] }
  ]}
];

const ALL_MISSIONS = CAMPAIGN.flatMap(chapter => chapter.missions);
export const getMission = (missionId) => ALL_MISSIONS.find(mission => mission.id === missionId) ?? ALL_MISSIONS[ALL_MISSIONS.length - 1];
export const getChapterForMission = (missionId) => CAMPAIGN.find(chapter => chapter.missions.some(mission => mission.id === missionId)) ?? CAMPAIGN[CAMPAIGN.length - 1];
