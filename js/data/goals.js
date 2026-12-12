// Obiettivi di risparmio e relativi versamenti (negativi = prelievi).
// I versamenti non contano come uscite nel saldo del mese.
import { get, getAll, getAllByIndex, put, remove, transaction } from '../db.js';
import { addMonths, monthKey } from '../utils/dates.js';
import { totals } from './movements.js';

export const listGoals = async () => (await getAll('goals')).sort((a, b) => a.createdAt - b.createdAt);
export const getGoal = (id) => get('goals', id);
export const listAllEntries = () => getAll('goalEntries');
export const listEntries = (goalId) => getAllByIndex('goalEntries', 'goalId', goalId);

export function saveGoal(goal) {
  const complete = { id: crypto.randomUUID(), createdAt: Date.now(), icon: 'target', ...goal };
  return put('goals', complete);
}

export const saveEntry = (entry) => put('goalEntries', { id: crypto.randomUUID(), ...entry });
export const deleteEntry = (id) => remove('goalEntries', id);

// Obiettivo e versamenti si cancellano insieme, in un'unica transazione
export async function deleteGoal(id) {
  const entries = await listEntries(id);
  await transaction(['goals', 'goalEntries'], (tx) => {
    tx.objectStore('goals').delete(id);
    for (const entry of entries) tx.objectStore('goalEntries').delete(entry.id);
  });
}

export const saved = (entries) => entries.reduce((sum, entry) => sum + entry.amount, 0);

// Soldi che si possono ancora versare: entrate meno uscite di tutti i mesi fino a questo,
// meno quanto è già in tutti gli obiettivi. Può essere negativo se poi si è speso di più.
export async function availableToSave(today = new Date()) {
  const [movements, entries] = await Promise.all([getAll('movements'), listAllEntries()]);
  const current = monthKey(today);
  return totals(movements.filter((m) => m.month <= current)).balance - saved(entries);
}

// Quanto mettere da parte al mese per arrivare in tempo (contando il mese corrente)
export function monthlyNeed(goal, total, today = new Date()) {
  const missing = goal.target - total;
  if (!goal.deadline || missing <= 0) return null;
  const last = goal.deadline.slice(0, 7);
  let month = monthKey(today);
  if (last < month) return { late: true };
  let months = 1;
  while (month < last) { month = addMonths(month, 1); months += 1; }
  return { amount: Math.ceil(missing / months), months };
}
