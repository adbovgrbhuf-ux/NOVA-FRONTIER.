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
    skills: CREW_SKILLS[member.id] ?? [],
    assignedTask: null,
    trust: 50,
    fatigue: 0
  }));
}

export function assignCrewTask(crewState, crewId, taskId) {
  if (!crewState.some(member => member.id === crewId)) throw new Error('Unknown crew member.');
  return crewState.map(member => member.id === crewId ? { ...member, assignedTask: taskId } : member);
}

export function updateCrewCondition(crewState, deltaSeconds, resting = false) {
  const elapsed = Math.max(0, Number(deltaSeconds) || 0);
  return crewState.map(member => {
    const rate = resting ? -0.2 : member.assignedTask ? 0.015 : -0.01;
    return { ...member, fatigue: Math.min(100, Math.max(0, member.fatigue + elapsed * rate)) };
  });
}
