import { PLANETS, getPlanet } from '../data/planetCatalog.js';

const DEFAULT_PLANET = 'kepler-outpost';
const ROUTE_STATUSES = new Set(['idle', 'plotted', 'arrived']);

export function createNavigationState(saved = {}) {
  const source = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  const currentPlanet = getPlanet(source.currentPlanet) ? source.currentPlanet : DEFAULT_PLANET;
  const candidateDestination = typeof source.destination === 'string' && getPlanet(source.destination)
    ? source.destination
    : null;
  const destination = candidateDestination === currentPlanet ? null : candidateDestination;
  const visited = Array.isArray(source.visited)
    ? [...new Set(source.visited.filter(id => typeof id === 'string' && getPlanet(id)))]
    : [];
  if (!visited.includes(currentPlanet)) visited.push(currentPlanet);
  // Keep route status consistent with the actual destination state.
  const routeStatus = destination
    ? 'plotted'
    : source.routeStatus === 'arrived' && ROUTE_STATUSES.has(source.routeStatus)
      ? 'arrived'
      : 'idle';
  return { currentPlanet, destination, routeStatus, visited };
}

export function plotRoute(navigation, planetId, fuelAvailable) {
  const current = createNavigationState(navigation);
  const target = getPlanet(planetId);
  if (!target) return { ok: false, reason: 'unknown-destination', navigation: current };
  if (planetId === current.currentPlanet) return { ok: false, reason: 'already-here', navigation: current };
  if (planetId === current.destination) return { ok: false, reason: 'route-already-plotted', navigation: current };
  let availableFuel;
  try {
    availableFuel = Number(fuelAvailable);
  } catch {
    availableFuel = Number.NaN;
  }
  if (!Number.isFinite(availableFuel) || availableFuel < 5) {
    return { ok: false, reason: 'insufficient-fuel', navigation: current };
  }
  return {
    ok: true,
    fuelCost: 5,
    navigation: { ...current, destination: planetId, routeStatus: 'plotted' },
    target
  };
}

export function arriveAtDestination(navigation) {
  const current = createNavigationState(navigation);
  const destination = current.destination;
  if (!destination) return current;
  return {
    ...current,
    currentPlanet: destination,
    destination: null,
    routeStatus: 'arrived',
    visited: [...new Set([...current.visited, destination])]
  };
}

export function listNavigationDestinations() {
  return PLANETS.map(({ id, name, system, type, visited }) => ({ id, name, system, type, visited }));
}
