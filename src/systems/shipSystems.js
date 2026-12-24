export const SHIP_LIMITS = Object.freeze({ fuel: 100, power: 100, oxygen: 100 });

export function createShipState(savedResources = {}) {
  return {
    fuel: clamp(savedResources.fuel ?? 100, 0, SHIP_LIMITS.fuel),
    power: clamp(savedResources.shipPower ?? 100, 0, SHIP_LIMITS.power),
    oxygen: clamp(savedResources.oxygen ?? 100, 0, SHIP_LIMITS.oxygen),
    hullIntegrity: 100,
    temperature: 21,
    alert: 'nominal'
  };
}

export function simulateSuitAndShip(state, deltaSeconds, { sealed = true, powerLoad = 0.12, oxygenUse = 0.08 } = {}) {
  const dt = Math.max(0, Math.min(deltaSeconds, 2));
  const next = {
    ...state,
    power: clamp(state.power - powerLoad * dt, 0, 100),
    oxygen: clamp(state.oxygen - (sealed ? oxygenUse : oxygenUse * 2.5) * dt, 0, 100)
  };
  next.alert = next.oxygen < 20 || next.power < 15 ? 'warning' : 'nominal';
  return next;
}

export function refuel(state, amount) {
  return { ...state, fuel: clamp(state.fuel + Math.max(0, amount), 0, 100) };
}

export function recharge(state, amount) {
  return { ...state, power: clamp(state.power + Math.max(0, amount), 0, 100) };
}

function clamp(value, min, max) { return Math.min(max, Math.max(min, Number(value) || 0)); }
