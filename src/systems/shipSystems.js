export const SHIP_LIMITS = Object.freeze({ fuel: 100, power: 100, oxygen: 100 });

const finiteClamp = (value, fallback, min, max) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.min(max, Math.max(min, numeric)) : fallback;
};

export function createShipState(savedResources = {}) {
  const fuel = finiteClamp(savedResources.fuel, 100, 0, SHIP_LIMITS.fuel);
  const power = finiteClamp(savedResources.shipPower, 100, 0, SHIP_LIMITS.power);
  const oxygen = finiteClamp(savedResources.oxygen, 100, 0, SHIP_LIMITS.oxygen);
  return {
    fuel,
    power,
    oxygen,
    hullIntegrity: 100,
    temperature: 21,
    alert: oxygen < 20 || power < 15 ? 'warning' : 'nominal'
  };
}

export function simulateSuitAndShip(state, deltaSeconds, {
  sealed = true,
  powerLoad = 0.12,
  oxygenUse = 0.08
} = {}) {
  const dt = finiteClamp(deltaSeconds, 0, 0, 2);
  const safePowerLoad = finiteClamp(powerLoad, 0.12, 0, 10);
  const safeOxygenUse = finiteClamp(oxygenUse, 0.08, 0, 10);
  const safeState = {
    ...state,
    fuel: finiteClamp(state.fuel, 100, 0, SHIP_LIMITS.fuel),
    power: finiteClamp(state.power, 100, 0, SHIP_LIMITS.power),
    oxygen: finiteClamp(state.oxygen, 100, 0, SHIP_LIMITS.oxygen),
    hullIntegrity: finiteClamp(state.hullIntegrity, 100, 0, 100),
    temperature: finiteClamp(state.temperature, 21, -100, 100)
  };
  const exposureMultiplier = sealed ? 1 : 2.5;
  const next = {
    ...safeState,
    power: finiteClamp(safeState.power - safePowerLoad * dt, 0, 0, SHIP_LIMITS.power),
    oxygen: finiteClamp(safeState.oxygen - safeOxygenUse * exposureMultiplier * dt, 0, 0, SHIP_LIMITS.oxygen)
  };
  next.alert = next.oxygen < 20 || next.power < 15 || next.hullIntegrity < 35
    ? 'warning'
    : 'nominal';
  return next;
}

export function refuel(state, amount) {
  const safeAmount = finiteClamp(amount, 0, 0, SHIP_LIMITS.fuel);
  return { ...state, fuel: finiteClamp(state.fuel, 100, 0, SHIP_LIMITS.fuel) + safeAmount > SHIP_LIMITS.fuel
    ? SHIP_LIMITS.fuel
    : finiteClamp(state.fuel, 100, 0, SHIP_LIMITS.fuel) + safeAmount };
}

export function recharge(state, amount) {
  const safeAmount = finiteClamp(amount, 0, 0, SHIP_LIMITS.power);
  return { ...state, power: Math.min(SHIP_LIMITS.power, finiteClamp(state.power, 100, 0, SHIP_LIMITS.power) + safeAmount) };
}
