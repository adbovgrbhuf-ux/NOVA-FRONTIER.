export const SHIP_LIMITS = Object.freeze({ fuel: 100, power: 100, oxygen: 100 });

const finiteClamp = (value, fallback, min, max) => {
  let numeric;
  try {
    numeric = Number(value);
  } catch {
    return fallback;
  }
  return Number.isFinite(numeric) ? Math.min(max, Math.max(min, numeric)) : fallback;
};

function getShipAlert(state = {}) {
  const fuel = finiteClamp(state.fuel, 100, 0, SHIP_LIMITS.fuel);
  const power = finiteClamp(state.power, 100, 0, SHIP_LIMITS.power);
  const oxygen = finiteClamp(state.oxygen, 100, 0, SHIP_LIMITS.oxygen);
  const hullIntegrity = finiteClamp(state.hullIntegrity, 100, 0, 100);
  const temperature = finiteClamp(state.temperature, 21, -100, 100);
  return fuel < 15 || oxygen < 20 || power < 15 ||
    hullIntegrity < 35 || temperature < 0 || temperature > 45
    ? 'warning'
    : 'nominal';
}

export function createShipState(savedResources = {}) {
  const resources = savedResources && typeof savedResources === 'object' && !Array.isArray(savedResources)
    ? savedResources
    : {};
  const fuel = finiteClamp(resources.fuel, 100, 0, SHIP_LIMITS.fuel);
  const power = finiteClamp(resources.shipPower, 100, 0, SHIP_LIMITS.power);
  const oxygen = finiteClamp(resources.oxygen, 100, 0, SHIP_LIMITS.oxygen);
  return {
    fuel,
    power,
    oxygen,
    hullIntegrity: 100,
    temperature: 21,
    alert: oxygen < 20 || power < 15 || fuel < 15 ? 'warning' : 'nominal'
  };
}

export function simulateSuitAndShip(state, deltaSeconds, options = {}) {
  const safeOptions = options && typeof options === 'object' && !Array.isArray(options)
    ? options
    : {};
  const {
    sealed = true,
    powerLoad = 0.12,
    oxygenUse = 0.08
  } = safeOptions;
  const safeSealed = typeof sealed === 'boolean' ? sealed : true;
  const dt = finiteClamp(deltaSeconds, 0, 0, 2);
  const safePowerLoad = finiteClamp(powerLoad, 0.12, 0, 10);
  const safeOxygenUse = finiteClamp(oxygenUse, 0.08, 0, 10);
  const sourceState = state && typeof state === 'object' && !Array.isArray(state) ? state : {};
  const safeState = {
    ...sourceState,
    fuel: finiteClamp(sourceState.fuel, 100, 0, SHIP_LIMITS.fuel),
    power: finiteClamp(sourceState.power, 100, 0, SHIP_LIMITS.power),
    oxygen: finiteClamp(sourceState.oxygen, 100, 0, SHIP_LIMITS.oxygen),
    hullIntegrity: finiteClamp(sourceState.hullIntegrity, 100, 0, 100),
    temperature: finiteClamp(sourceState.temperature, 21, -100, 100)
  };
  const exposureMultiplier = safeSealed ? 1 : 2.5;
  const next = {
    ...safeState,
    power: finiteClamp(safeState.power - safePowerLoad * dt, 0, 0, SHIP_LIMITS.power),
    oxygen: finiteClamp(safeState.oxygen - safeOxygenUse * exposureMultiplier * dt, 0, 0, SHIP_LIMITS.oxygen)
  };
  next.alert = getShipAlert(next);
  return next;
}

export function refuel(state, amount) {
  const source = state && typeof state === 'object' && !Array.isArray(state) ? state : {};
  const safeAmount = finiteClamp(amount, 0, 0, SHIP_LIMITS.fuel);
  const fuel = finiteClamp(source.fuel, 100, 0, SHIP_LIMITS.fuel);
  const next = { ...source, fuel: Math.min(SHIP_LIMITS.fuel, fuel + safeAmount) };
  next.alert = getShipAlert(next);
  return next;
}

export function recharge(state, amount) {
  const source = state && typeof state === 'object' && !Array.isArray(state) ? state : {};
  const safeAmount = finiteClamp(amount, 0, 0, SHIP_LIMITS.power);
  const power = finiteClamp(source.power, 100, 0, SHIP_LIMITS.power);
  const next = { ...source, power: Math.min(SHIP_LIMITS.power, power + safeAmount) };
  next.alert = getShipAlert(next);
  return next;
}
