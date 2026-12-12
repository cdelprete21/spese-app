// Elenco dei movimenti con scorrimento, usato dal Riepilogo e dall'Andamento.
import { newestFirst } from '../data/movements.js';
import { dayLabel } from '../utils/dates.js';
import { escapeHtml } from '../utils/html.js';
import { formatMoney } from '../utils/money.js';
import { icon } from './icon.js';
import { openMovementForm, removeWithUndo } from './movement-form.js';
import { enableSwipe } from './swipe.js';

export function swipeRow(id, content) {
  return `
    <div class="swipe" data-id="${escapeHtml(id)}">
      <div class="swipe-actions">
        <button type="button" data-action="edit">${icon('pencil')}Modifica</button>
        <button type="button" data-action="delete">${icon('trash')}Elimina</button>
      </div>
      <button type="button" class="swipe-content row">${content}</button>
    </div>`;
}

export function bindSwipeList(list, onEdit, onDelete) {
  enableSwipe(list, onEdit);
  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const { id } = button.closest('.swipe').dataset;
    if (button.dataset.action === 'edit') onEdit(id);
    else onDelete(id);
  });
}

function movementRow(movement, category) {
  const isIncome = movement.type === 'income';
  const details = [dayLabel(movement.date), movement.fixedKey && 'fissa', movement.note].filter(Boolean).join(' · ');
  return swipeRow(movement.id, `
    <span class="badge" style="background:${escapeHtml(category?.color ?? '#8e8e93')}">${icon(`${category?.icon ?? 'category'}-filled`)}</span>
    <span class="row-body">
      <span class="row-title">${escapeHtml(category?.name ?? 'Senza categoria')}<span class="muted">${escapeHtml(details)}</span></span>
      <span class="${isIncome ? 'income' : ''}">${isIncome ? '+' : ''}${formatMoney(movement.amount)}</span>
    </span>`);
}

export function renderMovements(container, movements, categories, emptyText) {
  if (!movements.length) {
    container.innerHTML = `<div class="group placeholder muted">${emptyText}</div>`;
    return;
  }
  container.innerHTML = `<div class="group swipe-list">${[...movements].sort(newestFirst)
    .map((m) => movementRow(m, categories.find((c) => c.id === m.categoryId))).join('')}</div>`;

  const find = (id) => movements.find((m) => m.id === id);
  bindSwipeList(container.firstElementChild,
    (id) => openMovementForm(categories, find(id)),
    (id) => removeWithUndo(find(id)));
}
