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
  const availableFuel = Number(fuelAvailable);
  if (!Number.isFinite(availableFuel) || availableFuel < 5) {
    return { ok: false, reason: 'insufficient-fuel', navigation };
  }
  return {
    ok: true,
    fuelCost: 5,
    navigation: { ...navigation, destination: planetId, routeStatus: 'plotted' },
    target
  };
}

export function arriveAtDestination(navigation) {
  const destination = navigation?.destination;
  if (!destination || !getPlanet(destination)) return navigation;
  const visited = Array.isArray(navigation.visited) ? navigation.visited : [];
  return {
    ...navigation,
    currentPlanet: destination,
    destination: null,
    routeStatus: 'arrived',
    visited: [...new Set([...visited, destination])]
  };
}

export function listNavigationDestinations() {
  return PLANETS.map(({ id, name, system, type, visited }) => ({ id, name, system, type, visited }));
}
