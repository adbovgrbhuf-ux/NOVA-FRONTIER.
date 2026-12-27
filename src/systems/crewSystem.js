import { CREW } from '../data/campaign.js';

export const CREW_SKILLS = {
  abdullah: ['command', 'decision-making', 'field leadership'],
  adrian: ['piloting', 'navigation', 'vehicle handling'],
  elena: ['science', 'planetary analysis', 'anomaly research'],
  sarah: ['security', 'risk assessment', 'expedition safety'],
  marcus: ['engineering', 'power systems', 'repairs'],
  kareem: ['archaeology', 'xenobiology', 'artifact research'],
  hassan: ['operations', 'logistics', 'resource planning'],
  nova: ['ship diagnostics', 'communications', 'mission analysis']
};

export function createCrewState() {
  return CREW.map(member => ({
    ...member,
    skills: [...(CREW_SKILLS[member.id] ?? [])],
    assignedTask: null,
    trust: 50,
    fatigue: 0
  }));
}

export function assignCrewTask(crewState, crewId, taskId) {
  if (!Array.isArray(crewState) || !crewState.some(member => member && member.id === crewId)) {
    throw new Error('Unknown crew member.');
  }
  if (taskId !== null && (typeof taskId !== 'string' || taskId.trim().length === 0)) {
    throw new Error('Invalid crew task.');
  }
  return crewState.map(member => member && member.id === crewId ? { ...member, assignedTask: taskId } : member);
}

export function updateCrewCondition(crewState, deltaSeconds, resting = false) {
  if (!Array.isArray(crewState) || crewState.length === 0) return [];
  let numericDelta;
  try {
    numericDelta = Number(deltaSeconds);
  } catch {
    numericDelta = Number.NaN;
  }
  const elapsed = Number.isFinite(numericDelta) ? Math.min(3600, Math.max(0, numericDelta)) : 0;
  return crewState.map(member => {
    if (!member || typeof member !== 'object' || Array.isArray(member)) return member;
    let currentFatigue;
    try {
      currentFatigue = Number(member.fatigue);
    } catch {
      currentFatigue = Number.NaN;
    }
    const fatigue = Number.isFinite(currentFatigue) ? Math.min(100, Math.max(0, currentFatigue)) : 0;
    const rate = resting === true ? -0.2 : member.assignedTask ? 0.015 : -0.01;
    return { ...member, fatigue: Math.min(100, Math.max(0, fatigue + elapsed * rate)) };
  });
}
