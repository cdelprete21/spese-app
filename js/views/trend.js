import { listCategories } from '../data/categories.js';
import { listByMonth, totals } from '../data/movements.js';
import { bars } from '../ui/bars.js';
import { icon } from '../ui/icon.js';
import { renderMovements } from '../ui/movement-list.js';
import { addMonths, monthKey, monthLabel } from '../utils/dates.js';
import { escapeHtml } from '../utils/html.js';
import { formatMoney } from '../utils/money.js';

const MONTHS = 6;
let selected = null; // mese toccato nel grafico (null = quello corrente)

const shortName = (key) => monthLabel(key).slice(0, 3);

// Differenza rispetto al mese prima: in rosso se si è speso di più
function difference(now, before) {
  const delta = now - before;
  if (!delta) return '<span class="muted">invariato</span>';
  const percent = before ? ` (${delta > 0 ? '+' : '−'}${Math.round((Math.abs(delta) / before) * 100)}%)` : '';
  return `<span class="${delta > 0 ? 'expense' : 'income'} delta">${delta > 0 ? '+' : ''}${formatMoney(delta)}${percent}</span>`;
}

export async function render(root) {
  const current = monthKey();
  const keys = Array.from({ length: MONTHS }, (_, i) => addMonths(current, i - MONTHS + 1));
  const month = keys.includes(selected) ? selected : current;
  const previous = addMonths(month, -1);

  // Un mese in più, per confrontare anche la prima barra
  const wanted = [addMonths(keys[0], -1), ...keys];
  const [categories, ...lists] = await Promise.all([
    listCategories({ includeArchived: true }),
    ...wanted.map(listByMonth),
  ]);
  const movements = new Map(wanted.map((key, i) => [key, lists[i]]));
  const now = totals(movements.get(month));
  const before = totals(movements.get(previous));

  const rows = categories
    .filter((c) => c.kind === 'expense')
    .map((c) => ({ c, now: now.byCategory.get(c.id) ?? 0, before: before.byCategory.get(c.id) ?? 0 }))
    .filter((r) => r.now || r.before)
    .map((r) => `
      <div class="row">
        <span class="badge" style="background:${escapeHtml(r.c.color)}">${icon(`${r.c.icon}-filled`)}</span>
        <span class="row-body">
          <span class="row-title">${escapeHtml(r.c.name)}<span class="muted">${formatMoney(r.before)} → ${formatMoney(r.now)}</span></span>
          ${difference(r.now, r.before)}
        </span>
      </div>`);

  root.innerHTML = `
    <h1>Andamento</h1>
    <div class="group chart">
      <div class="muted">Uscite ultimi ${MONTHS} mesi · tocca un mese</div>
      ${bars(keys.map((key) => ({ key, label: shortName(key), value: totals(movements.get(key)).expense })), month)}
    </div>
    <h2>${monthLabel(month)}</h2>
    <div class="group compare">
      <div class="muted">Uscite rispetto a ${monthLabel(previous).toLowerCase()}</div>
      <div class="compare-total"><b>${formatMoney(now.expense)}</b>${difference(now.expense, before.expense)}</div>
      <div class="muted">Entrate ${formatMoney(now.income)} · Saldo ${formatMoney(now.balance)}${month === current ? ' · mese in corso' : ''}</div>
    </div>
    ${rows.length ? `<div class="group">${rows.join('')}</div>` : ''}
    <h2>Movimenti</h2>
    <div data-movements></div>`;

  renderMovements(root.querySelector('[data-movements]'), movements.get(month), categories, 'Nessun movimento in questo mese.');

  for (const bar of root.querySelectorAll('.bar')) {
    bar.onclick = () => {
      selected = bar.dataset.month;
      window.dispatchEvent(new Event('datachange'));
    };
  }
}
