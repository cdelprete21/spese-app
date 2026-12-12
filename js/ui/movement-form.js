// Pannello "Nuovo movimento" / "Modifica movimento".
import { budgetMessage, crossed } from '../data/budget.js';
import { deleteMovement, listByMonth, saveMovement, totals } from '../data/movements.js';
import { dayKey, monthKey, monthLabel } from '../utils/dates.js';
import { escapeHtml } from '../utils/html.js';
import { formatNumber, parseAmount } from '../utils/money.js';
import { field } from './field.js';
import { icon } from './icon.js';
import { openSheet } from './sheet.js';
import { toast } from './toast.js';

export const dataChanged = () => window.dispatchEvent(new Event('datachange'));

export async function removeWithUndo(movement) {
  await deleteMovement(movement.id);
  dataChanged();
  toast('Movimento eliminato', {
    action: 'Annulla',
    onAction: async () => { await saveMovement(movement); dataChanged(); },
  });
}

// Quanto si è speso in una categoria in un mese
const spentIn = async (month, id) => totals(await listByMonth(month)).byCategory.get(id) ?? 0;

// Le categorie arrivano già caricate: il pannello si apre subito, nello stesso tocco,
// ed è la condizione perché iPhone mostri la tastiera.
export function openMovementForm(categories, movement = null) {
  const title = movement ? 'Modifica movimento' : 'Nuovo movimento';
  const type = movement?.type ?? 'expense';

  const { element, close } = openSheet(`
    <form novalidate>
      <header class="sheet-header">
        <button type="button" data-cancel>Annulla</button>
        <b>${title}</b>
        <button type="submit" class="sheet-save">Salva</button>
      </header>
      <div class="group segmented">
        ${[['expense', 'Uscita'], ['income', 'Entrata']].map(([value, label]) => `
          <label><input type="radio" name="type" value="${value}" ${value === type ? 'checked' : ''}><span>${label}</span></label>`).join('')}
      </div>
      <div class="amount">
        <span>€</span>
        <input name="amount" inputmode="decimal" autocomplete="off" placeholder="0,00" aria-label="Importo"
          value="${movement ? formatNumber(movement.amount) : ''}">
      </div>
      <div class="group">
        ${field('#af52de', 'category', 'Categoria', '<select name="categoryId"></select>')}
        ${field('#ff3b30', 'calendar', 'Data', `<input type="date" name="date" required value="${movement?.date ?? dayKey()}">`)}
        ${field('#8e8e93', 'note', 'Nota', `<input type="text" name="note" placeholder="Facoltativa" autocomplete="off" maxlength="80" value="${escapeHtml(movement?.note ?? '')}">`)}
      </div>
      ${movement ? '<button type="button" class="group danger" data-delete>Elimina movimento</button>' : ''}
    </form>`, title);

  const form = element.querySelector('form');
  const { amount, categoryId, date, note } = form.elements;
  const save = form.querySelector('.sheet-save');
  const badge = categoryId.closest('.row').querySelector('.badge');

  // La riga Categoria prende colore e icona della categoria scelta
  function paintBadge() {
    const category = categories.find((c) => c.id === categoryId.value);
    if (!category) return;
    badge.style.background = category.color;
    badge.innerHTML = icon(`${category.icon}-filled`);
  }

  function fillCategories() {
    const kind = form.elements.type.value;
    const options = categories.filter((c) => c.kind === kind && (!c.archived || c.id === movement?.categoryId));
    categoryId.innerHTML = options
      .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('');
    if (options.some((c) => c.id === movement?.categoryId)) categoryId.value = movement.categoryId;
    paintBadge();
  }

  function validate() {
    save.disabled = !(parseAmount(amount.value) > 0 && categoryId.value && date.value);
    // Campo largo quanto il testo, così "€ importo" resta centrato
    amount.style.width = `${(amount.value || amount.placeholder).length}ch`;
  }

  fillCategories();
  validate();
  form.addEventListener('input', validate);
  form.addEventListener('change', (event) => {
    if (event.target.name === 'type') fillCategories();
    if (event.target === categoryId) paintBadge();
    validate();
  });

  form.querySelector('[data-cancel]').onclick = close;
  form.querySelector('[data-delete]')?.addEventListener('click', async () => {
    close();
    await removeWithUndo(movement);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (save.disabled) return;
    save.disabled = true; // evita il doppio salvataggio
    const month = date.value.slice(0, 7);
    const category = categories.find((c) => c.id === categoryId.value);
    let warning = null; // testo dell'avviso se questo salvataggio supera una soglia
    try {
      const before = await spentIn(month, category.id);
      await saveMovement({
        ...movement,
        type: form.elements.type.value,
        amount: parseAmount(amount.value),
        categoryId: categoryId.value,
        date: date.value,
        note: note.value.trim(),
      });
      if (category.kind === 'expense') {
        const after = await spentIn(month, category.id);
        if (crossed(before, after, category.limit)) warning = `${category.name}: ${budgetMessage(after, category.limit)}`;
      }
    } catch (error) {
      console.error(error);
      toast('Salvataggio non riuscito');
      save.disabled = false;
      return;
    }
    close();
    dataChanged();
    const saved = month === monthKey() ? 'Salvato' : `Salvato in ${monthLabel(month)}`;
    toast(warning ? `${saved}. ${warning}` : saved, { duration: warning ? 5000 : 3000 });
  });

  if (!movement) amount.focus();
}
