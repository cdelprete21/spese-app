import { availableToSave, deleteEntry, deleteGoal, getGoal, listAllEntries, listEntries, listGoals, monthlyNeed, saved, saveEntry } from '../data/goals.js';
import { openEntryForm, openGoalForm } from '../ui/goal-forms.js';
import { icon } from '../ui/icon.js';
import { bindSwipeList, swipeRow } from '../ui/movement-list.js';
import { toast } from '../ui/toast.js';
import { dayLabel, monthLabel, newestDate } from '../utils/dates.js';
import { escapeHtml } from '../utils/html.js';
import { formatMoney, formatNumber } from '../utils/money.js';

const redraw = () => window.dispatchEvent(new Event('datachange'));

function progress(goal, total) {
  const percent = Math.min(100, Math.floor((total * 100) / goal.target));
  const need = monthlyNeed(goal, total);
  let text = total >= goal.target ? 'Obiettivo raggiunto' : `Mancano ${formatMoney(goal.target - total)}`;
  if (need?.late) text += ' · scadenza passata';
  else if (need) text += ` · ${formatMoney(need.amount)} al mese fino a ${monthLabel(goal.deadline.slice(0, 7)).toLowerCase()}`;
  return `
    <div class="goal-head"><b>${escapeHtml(goal.name)}</b><span class="muted">${formatMoney(total)} di ${formatNumber(goal.target)}</span></div>
    <div class="progress" role="progressbar" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100">
      <span style="width:${percent}%;background:${escapeHtml(goal.color)}"></span>
    </div>
    <div class="muted">${text}</div>`;
}

async function renderList(root) {
  const [goals, entries, available] = await Promise.all([listGoals(), listAllEntries(), availableToSave()]);
  root.innerHTML = `
    <header class="header">
      <h1>Obiettivi</h1>
      <button class="plus" type="button" aria-label="Nuovo obiettivo">${icon('plus')}</button>
    </header>
    <div class="muted caption">Disponibile da versare: ${formatMoney(Math.max(0, available))}</div>
    ${goals.length
      ? goals.map((goal) => `<a class="group goal" href="#goals/${encodeURIComponent(goal.id)}">${progress(goal, saved(entries.filter((e) => e.goalId === goal.id)))}</a>`).join('')
      : '<div class="group placeholder muted">Nessun obiettivo. Tocca + per crearne uno.</div>'}`;
  root.querySelector('.plus').onclick = () => openGoalForm();
}

async function renderDetail(root, id) {
  const [goal, entries, available] = await Promise.all([getGoal(id), listEntries(id), availableToSave()]);
  if (!goal) { location.replace('#goals'); return; }
  const total = saved(entries);

  root.innerHTML = `
    <a class="back" href="#goals">‹ Obiettivi</a>
    <h1>${escapeHtml(goal.name)}</h1>
    <div class="group goal">${progress(goal, total)}</div>
    <button type="button" class="group action" data-add>Versa o preleva</button>
    <button type="button" class="group action" data-edit>Modifica obiettivo</button>
    ${entries.length ? `<h2>Versamenti</h2><div class="group swipe-list">${[...entries].sort(newestDate).map((entry) =>
      swipeRow(entry.id, `
        <span class="row-body">
          <span class="row-title">${entry.amount > 0 ? 'Versamento' : 'Prelievo'}<span class="muted">${escapeHtml([dayLabel(entry.date), entry.note].filter(Boolean).join(' · '))}</span></span>
          <span class="${entry.amount > 0 ? 'income' : 'expense'}">${entry.amount > 0 ? '+' : ''}${formatMoney(entry.amount)}</span>
        </span>`)).join('')}</div>` : ''}
    <button type="button" class="group danger" data-delete>Elimina obiettivo</button>`;

  root.querySelector('[data-add]').onclick = () => openEntryForm(goal, total, available);
  root.querySelector('[data-edit]').onclick = () => openGoalForm(goal);
  root.querySelector('[data-delete]').onclick = async () => {
    if (!confirm(`Eliminare "${goal.name}" e tutti i suoi versamenti?`)) return;
    await deleteGoal(goal.id);
    location.hash = 'goals';
  };

  const list = root.querySelector('.swipe-list');
  if (!list) return;
  const remove = async (entryId) => {
    const entry = entries.find((e) => e.id === entryId);
    if (total - entry.amount < 0) { toast('Prima elimina il prelievo: il totale andrebbe sotto zero'); return; }
    await deleteEntry(entryId);
    redraw();
    toast('Versamento eliminato', { action: 'Annulla', onAction: async () => { await saveEntry(entry); redraw(); } });
  };
  // Un versamento non si modifica: toccandolo si spiega come correggerlo
  bindSwipeList(list, () => toast('Per correggerlo, eliminalo e inseriscilo di nuovo'), remove);
  for (const button of list.querySelectorAll('[data-action="edit"]')) button.remove();
  list.classList.add('delete-only');
}

export const render = (root, id) => (id ? renderDetail(root, decodeURIComponent(id)) : renderList(root));
