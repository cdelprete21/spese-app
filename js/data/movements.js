import { getAllByIndex, put, remove } from '../db.js';

export const listByMonth = (month) => getAllByIndex('movements', 'month', month);

// Crea o aggiorna. Il mese si ricava sempre dalla data, così non possono discordare.
export function saveMovement(movement) {
  const complete = {
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    fixedKey: null,
    ...movement,
    month: movement.date.slice(0, 7),
  };
  return put('movements', complete);
}

export const deleteMovement = (id) => remove('movements', id);

// Dal più recente
export const newestFirst = (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt;

// Totali di un elenco di movimenti, tutti in centesimi.
export function totals(movements) {
  let income = 0;
  let expense = 0;
  const byCategory = new Map();
  for (const { type, amount, categoryId } of movements) {
    if (type === 'income') income += amount;
    else expense += amount;
    byCategory.set(categoryId, (byCategory.get(categoryId) ?? 0) + amount);
  }
  return { income, expense, balance: income - expense, byCategory };
}
