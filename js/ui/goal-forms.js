// Pannelli per creare/modificare un obiettivo e per versare o prelevare.
import { saveEntry, saveGoal } from '../data/goals.js';
import { dayKey } from '../utils/dates.js';
import { escapeHtml } from '../utils/html.js';
import { formatMoney, formatNumber, parseAmount } from '../utils/money.js';
import { field } from './field.js';
import { COLORS } from './palette.js';
import { openSheet } from './sheet.js';
import { toast } from './toast.js';

// Parte comune: intestazione, controllo di validità e salvataggio
function formSheet(title, body, isValid, onSave) {
  const { element, close } = openSheet(`
    <form novalidate>
      <header class="sheet-header">
        <button type="button" data-cancel>Annulla</button>
        <b>${title}</b>
        <button type="submit" class="sheet-save">Salva</button>
      </header>
      ${body}
    </form>`, title);
  const form = element.querySelector('form');
  const save = form.querySelector('.sheet-save');
  const validate = () => { save.disabled = !isValid(form.elements); };
  validate();
  form.addEventListener('input', validate);
  form.addEventListener('change', validate);
  form.querySelector('[data-cancel]').onclick = close;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (save.disabled) return;
    save.disabled = true;
    try {
      await onSave(form.elements);
    } catch (error) {
      console.error(error);
      toast('Salvataggio non riuscito');
      save.disabled = false;
      return;
    }
    close();
    window.dispatchEvent(new Event('datachange'));
  });
  return form;
}

const amountField = (value = '') => `
  <div class="group">${field('#34c759', 'cash', 'Importo', `<input name="amount" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${value}">`)}</div>`;

export function openGoalForm(goal = null) {
  const color = goal?.color ?? '#34c759';
  const form = formSheet(goal ? 'Modifica obiettivo' : 'Nuovo obiettivo', `
    <div class="group"><input class="text-field" name="name" placeholder="Nome (es. Vacanze)" aria-label="Nome" maxlength="30" autocomplete="off" value="${escapeHtml(goal?.name ?? '')}"></div>
    ${amountField(goal ? formatNumber(goal.target) : '')}
    <div class="group">
      ${field('#af52de', 'palette', 'Colore', `<select name="color">${COLORS.map(([value, label]) =>
        `<option value="${value}" ${value === color ? 'selected' : ''}>${label}</option>`).join('')}</select>`)}
      ${field('#ff3b30', 'calendar', 'Scadenza', `<input type="date" name="deadline" value="${goal?.deadline ?? ''}">`)}
    </div>
    <div class="muted caption">La scadenza è facoltativa.</div>`,
  ({ name, amount }) => name.value.trim() && parseAmount(amount.value) > 0,
  ({ name, amount, color: chosen, deadline }) => saveGoal({
    ...goal,
    name: name.value.trim(),
    target: parseAmount(amount.value),
    color: chosen.value,
    deadline: deadline.value || null,
  }));
  if (!goal) form.elements.name.focus();
}

// total: quanto c'è ora nell'obiettivo (non si può prelevare di più)
// available: soldi non ancora messi da parte (non si può versare di più)
export function openEntryForm(goal, total, available) {
  const canDeposit = Math.max(0, available);
  const signed = (elements) => (parseAmount(elements.amount.value) ?? 0) * (elements.sign.value === 'out' ? -1 : 1);
  const form = formSheet(escapeHtml(goal.name), `
    <div class="group segmented">
      <label><input type="radio" name="sign" value="in" checked><span>Versa</span></label>
      <label><input type="radio" name="sign" value="out"><span>Preleva</span></label>
    </div>
    ${amountField()}
    <div class="group">
      ${field('#ff3b30', 'calendar', 'Data', `<input type="date" name="date" value="${dayKey()}">`)}
      ${field('#8e8e93', 'note', 'Nota', '<input type="text" name="note" placeholder="Facoltativa" maxlength="80" autocomplete="off">')}
    </div>
    <div class="muted caption" data-limit aria-live="polite"></div>`,
  (elements) => {
    const amount = signed(elements);
    return amount !== 0 && elements.date.value && amount <= canDeposit && total + amount >= 0;
  },
  (elements) => saveEntry({
    goalId: goal.id,
    amount: signed(elements),
    date: elements.date.value,
    note: elements.note.value.trim(),
  }));

  // Dice quanto si può versare o prelevare, e in rosso perché "Salva" è spento
  const hint = form.querySelector('[data-limit]');
  function explain() {
    const out = form.elements.sign.value === 'out';
    const max = out ? total : canDeposit;
    const tooMuch = Math.abs(signed(form.elements)) > max;
    hint.classList.toggle('expense', tooMuch);
    if (tooMuch) hint.textContent = `Puoi ${out ? 'prelevare' : 'versare'} al massimo ${formatMoney(max)}`;
    else hint.textContent = out ? `Nell'obiettivo: ${formatMoney(total)}` : `Disponibili da versare: ${formatMoney(canDeposit)}`;
  }
  explain();
  form.addEventListener('input', explain);
  form.addEventListener('change', explain);
  form.elements.amount.focus();
}
