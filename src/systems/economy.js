export const TRADE_GOODS = [
  { id: 'alloy', name: 'Structural Alloy', buy: 12, sell: 8, category: 'materials' },
  { id: 'crystal', name: 'Energy Crystal', buy: 28, sell: 19, category: 'energy' },
  { id: 'bio-sample', name: 'Bio Sample', buy: 45, sell: 30, category: 'research' },
  { id: 'data-core', name: 'Research Data Core', buy: 60, sell: 42, category: 'research' }
];

function safeNumber(value) {
  try {
    return Number(value);
  } catch {
    return Number.NaN;
  }
}

export function createInventory() {
  return { credits: 0, items: { alloy: 0, crystal: 0, 'bio-sample': 0, 'data-core': 0 } };
}

export function trade(inventory, goodId, quantity, direction) {
  const good = TRADE_GOODS.find(item => item.id === goodId);
  const count = Math.floor(safeNumber(quantity));
  if (!good || !Number.isSafeInteger(count) || count < 1 || !['buy', 'sell'].includes(direction)
    || !inventory || typeof inventory !== 'object' || Array.isArray(inventory)
    || !inventory.items || typeof inventory.items !== 'object' || Array.isArray(inventory.items)) {
    return { ok: false, reason: 'invalid-order', inventory };
  }
  const unitPrice = good[direction];
  const total = unitPrice * count;
  const credits = safeNumber(inventory.credits);
  const rawOwned = safeNumber(inventory.items[goodId] ?? 0);
  if (!Number.isSafeInteger(total) || !Number.isFinite(credits) || credits < 0
    || !Number.isSafeInteger(rawOwned) || rawOwned < 0) {
    return { ok: false, reason: 'invalid-inventory', inventory };
  }
  const owned = rawOwned;
  // Report ordinary affordability/stock failures before checking arithmetic bounds.
  if (direction === 'buy' && credits < total) return { ok: false, reason: 'insufficient-credits', inventory };
  if (direction === 'sell' && owned < count) return { ok: false, reason: 'insufficient-stock', inventory };
  const nextCredits = credits + (direction === 'sell' ? total : -total);
  const nextOwned = owned + (direction === 'buy' ? count : -count);
  if (!Number.isSafeInteger(nextCredits) || !Number.isSafeInteger(nextOwned) || nextOwned < 0) {
    return { ok: false, reason: 'transaction-overflow', inventory };
  }
  const next = {
    ...inventory,
    credits: nextCredits,
    items: { ...inventory.items, [goodId]: nextOwned }
  };
  return { ok: true, inventory: next, total };
}
