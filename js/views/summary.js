import { backupDue } from '../data/backup.js';
import { budgetLevel, budgetMessage } from '../data/budget.js';
import { listCategories } from '../data/categories.js';
import { listByMonth, totals } from '../data/movements.js';
import { icon } from '../ui/icon.js';
import { openMovementForm } from '../ui/movement-form.js';
import { renderMovements } from '../ui/movement-list.js';
import { ring } from '../ui/ring.js';
import { monthKey, monthLabel } from '../utils/dates.js';
import { escapeHtml } from '../utils/html.js';
import { formatMoney, formatNumber } from '../utils/money.js';

function row(category, spent) {
  const limit = category.limit ? ` di ${formatNumber(category.limit)}` : '';
  return `
    <a class="row ${budgetLevel(spent, category.limit) ?? ''}" href="#categories/${encodeURIComponent(category.id)}">
      <span class="badge" style="background:${escapeHtml(category.color)}">${icon(`${category.icon}-filled`)}</span>
      <div class="row-body">
        <span>${escapeHtml(category.name)}</span>
        <span class="muted">${formatMoney(spent)}${limit} ›</span>
      </div>
    </a>`;
}

// Riquadro con le categorie vicine o oltre il limite (vuoto se non ce ne sono)
function alerts(categories, spent) {
  const rows = categories
    .filter((c) => budgetLevel(spent(c), c.limit))
    .map((c) => `
      <div class="row ${budgetLevel(spent(c), c.limit)}">
        <span class="badge alert-badge">${icon('gauge-filled')}</span>
        <span class="row-body">
          <span class="row-title">${escapeHtml(c.name)}<span class="alert-text">${budgetMessage(spent(c), c.limit)}</span></span>
        </span>
      </div>`);
  return rows.length ? `<div class="group" role="status">${rows.join('')}</div>` : '';
}

export async function render(root) {
  const month = monthKey();
  const [all, movements, remind] = await Promise.all([
    listCategories({ includeArchived: true }),
    listByMonth(month),
    backupDue(),
  ]);
  const { income, expense, balance, byCategory } = totals(movements);
  const spent = (category) => byCategory.get(category.id) ?? 0;
  // Le categorie archiviate compaiono solo se in questo mese hanno spese
  const categories = all.filter((c) => c.kind === 'expense' && (!c.archived || spent(c) > 0));

  root.innerHTML = `
    <header class="header">
      <div>
        <div class="muted">${monthLabel(month)}</div>
        <h1>Riepilogo</h1>
      </div>
      <button class="plus" type="button" aria-label="Nuovo movimento">${icon('plus')}</button>
    </header>
    <div class="group overview">
      ${ring(categories.map((c) => ({ value: spent(c), color: c.color })), 'Saldo', formatMoney(balance))}
      <div class="overview-totals">
        <div><div class="muted">Entrate</div><b class="income">${formatMoney(income)}</b></div>
        <div><div class="muted">Uscite</div><b class="expense">${formatMoney(expense)}</b></div>
      </div>
    </div>
    ${alerts(categories, spent)}
    ${remind ? '<a class="group action reminder" href="#categories">Non fai un backup da un po\u2019: esportalo da Categorie ›</a>' : ''}
    <h2>Categorie</h2>
    <div class="group">${categories.map((c) => row(c, spent(c))).join('')}</div>
    <h2>Movimenti</h2>
    <div data-movements></div>`;

  root.querySelector('.plus').onclick = () => openMovementForm(all);

  renderMovements(root.querySelector('[data-movements]'), movements, all,
    'Nessun movimento questo mese. Tocca + per aggiungerne uno.');
}
