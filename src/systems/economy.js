export const TRADE_GOODS = [
  { id: 'alloy', name: 'Structural Alloy', buy: 12, sell: 8, category: 'materials' },
  { id: 'crystal', name: 'Energy Crystal', buy: 28, sell: 19, category: 'energy' },
  { id: 'bio-sample', name: 'Bio Sample', buy: 45, sell: 30, category: 'research' },
  { id: 'data-core', name: 'Research Data Core', buy: 60, sell: 42, category: 'research' }
];

export function createInventory() {
  return { credits: 0, items: { alloy: 0, crystal: 0, 'bio-sample': 0, 'data-core': 0 } };
}

export function trade(inventory, goodId, quantity, direction) {
  const good = TRADE_GOODS.find(item => item.id === goodId);
  const count = Math.floor(Number(quantity));
  if (!good || !Number.isFinite(count) || count < 1 || !['buy', 'sell'].includes(direction)) {
    return { ok: false, reason: 'invalid-order', inventory };
  }
  const unitPrice = good[direction];
  const total = unitPrice * count;
  const owned = inventory.items[goodId] ?? 0;
  if (direction === 'buy' && inventory.credits < total) return { ok: false, reason: 'insufficient-credits', inventory };
  if (direction === 'sell' && owned < count) return { ok: false, reason: 'insufficient-stock', inventory };
  const next = {
    ...inventory,
    credits: inventory.credits + (direction === 'sell' ? total : -total),
    items: { ...inventory.items, [goodId]: owned + (direction === 'buy' ? count : -count) }
  };
  return { ok: true, inventory: next, total };
}
