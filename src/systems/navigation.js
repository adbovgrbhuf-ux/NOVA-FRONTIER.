import { PLANETS, getPlanet } from '../data/planetCatalog.js';

export function createNavigationState(saved = {}) {
  return {
    currentPlanet: saved.currentPlanet ?? 'kepler-outpost',
    destination: saved.destination ?? null,
    routeStatus: saved.routeStatus ?? 'idle',
    visited: Array.isArray(saved.visited) ? [...saved.visited] : ['kepler-outpost']
  };
}

export function plotRoute(navigation, planetId, fuelAvailable) {
  const target = getPlanet(planetId);
  if (!target) return { ok: false, reason: 'unknown-destination', navigation };
  if (planetId === navigation.currentPlanet) return { ok: false, reason: 'already-here', navigation };
  if (fuelAvailable < 5) return { ok: false, reason: 'insufficient-fuel', navigation };
  return {
    ok: true,
    fuelCost: 5,
    navigation: { ...navigation, destination: planetId, routeStatus: 'plotted' },
    target
  };
}

export function arriveAtDestination(navigation) {
  if (!navigation.destination) return navigation;
  return {
    currentPlanet: navigation.destination,
    destination: null,
    routeStatus: 'arrived',
    visited: [...new Set([...navigation.visited, navigation.destination])]
  };
}

export function listNavigationDestinations() {
  return PLANETS.map(({ id, name, system, type, visited }) => ({ id, name, system, type, visited }));
}
