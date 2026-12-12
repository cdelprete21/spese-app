// Soglie del budget: "near" dall'80% del limite, "over" dal 100%.
import { formatMoney } from '../utils/money.js';

const RANK = { near: 1, over: 2 };

export function budgetLevel(spent, limit) {
  if (!limit) return null;
  if (spent >= limit) return 'over';
  return spent * 100 >= limit * 80 ? 'near' : null; // conti tra interi, senza arrotondamenti
}

export function budgetMessage(spent, limit) {
  if (spent > limit) return `limite superato di ${formatMoney(spent - limit)}`;
  if (spent === limit) return 'limite raggiunto';
  return `${Math.floor((spent * 100) / limit)}% del limite, restano ${formatMoney(limit - spent)}`;
}

// Vero se passando da "before" a "after" si è superata una nuova soglia
export const crossed = (before, after, limit) =>
  (RANK[budgetLevel(after, limit)] ?? 0) > (RANK[budgetLevel(before, limit)] ?? 0);
