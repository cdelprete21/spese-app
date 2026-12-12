// Spese (ed entrate) fisse: all'apertura si creano i movimenti arrivati a scadenza.
// category.fixed.lastMonth è l'ultimo mese già gestito: per questo un movimento
// cancellato a mano non viene ricreato.
import { addMonths, dateInMonth, dayKey, monthKey } from '../utils/dates.js';
import { listCategories, saveCategory } from './categories.js';
import { saveMovement } from './movements.js';

// Da chiamare quando si attiva la ripetizione o si ripristina una categoria:
// si riparte dal mese corrente, senza recuperare i mesi in cui era spenta.
export function resume(fixed, today = new Date()) {
  const previous = addMonths(monthKey(today), -1);
  if (!fixed.lastMonth || fixed.lastMonth < previous) fixed.lastMonth = previous;
}

async function generate(today) {
  const created = [];
  for (const category of await listCategories()) {
    const { fixed } = category;
    if (!fixed.enabled || !fixed.amount) continue;

    let month = addMonths(fixed.lastMonth ?? addMonths(monthKey(today), -1), 1);
    let changed = false;
    // La data di scadenza è arrivata (o passata)?
    for (; dateInMonth(month, fixed.day) <= dayKey(today); month = addMonths(month, 1)) {
      try {
        await saveMovement({
          type: category.kind,
          amount: fixed.amount,
          categoryId: category.id,
          date: dateInMonth(month, fixed.day),
          note: '',
          fixedKey: `${category.id}:${month}`,
        });
        created.push(category.name);
      } catch (error) {
        // L'indice univoco su fixedKey rifiuta i doppioni: quel mese esiste già
        if (error?.name !== 'ConstraintError') throw error;
      }
      fixed.lastMonth = month;
      changed = true;
    }
    if (changed) await saveCategory(category);
  }
  return created;
}

let running = null;

// Restituisce i nomi delle categorie per cui è stato creato un movimento.
export function applyFixed(today = new Date()) {
  running ??= generate(today).finally(() => { running = null; });
  return running;
}
