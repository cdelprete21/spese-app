import { listCategories } from '../data/categories.js';
import { renderBackupSection } from '../ui/backup-section.js';
import { openCategoryForm } from '../ui/category-form.js';
import { icon } from '../ui/icon.js';
import { escapeHtml } from '../utils/html.js';
import * as detail from './category-detail.js';

const row = (category) => `
  <a class="row" href="#categories/${encodeURIComponent(category.id)}">
    <span class="badge" style="background:${escapeHtml(category.color)}">${icon(`${category.icon}-filled`)}</span>
    <span class="row-body">
      <span class="row-title">${escapeHtml(category.name)}<span class="muted one-line">${escapeHtml(category.note)}</span></span>
      <span class="muted">›</span>
    </span>
  </a>`;

const section = (title, categories) => (categories.length
  ? `<h2>${title}</h2><div class="group">${categories.map(row).join('')}</div>`
  : '');

// Con un id nell'indirizzo (#categories/<id>) mostra il dettaglio
export async function render(root, id) {
  if (id) return detail.render(root, decodeURIComponent(id));

  const all = await listCategories({ includeArchived: true });
  const active = all.filter((c) => !c.archived);

  root.innerHTML = `
    <header class="header">
      <h1>Categorie</h1>
      <button class="plus" type="button" aria-label="Nuova categoria">${icon('plus')}</button>
    </header>
    ${section('Uscite', active.filter((c) => c.kind === 'expense'))}
    ${section('Entrate', active.filter((c) => c.kind === 'income'))}
    ${section('Archiviate', all.filter((c) => c.archived))}
    <div data-backup></div>`;

  root.querySelector('.plus').onclick = openCategoryForm;
  await renderBackupSection(root.querySelector('[data-backup]'));
}
