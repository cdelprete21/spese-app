// Dettaglio di una categoria. Non c'è "Salva": ogni modifica si salva subito.
import { listCategories, saveCategory } from '../data/categories.js';
import { resume } from '../data/fixed.js';
import { COLORS, ICONS } from '../ui/palette.js';
import { field as row } from '../ui/field.js';
import { icon } from '../ui/icon.js';
import { toast } from '../ui/toast.js';
import { escapeHtml } from '../utils/html.js';
import { formatNumber, parseAmount } from '../utils/money.js';

const options = (list, selected) => {
  const all = list.some(([value]) => value === selected) ? list : [...list, [selected, 'Personalizzato']];
  return all.map(([value, label]) =>
    `<option value="${escapeHtml(value)}" ${value === selected ? 'selected' : ''}>${label}</option>`).join('');
};

const moneyInput = (name, cents, placeholder) =>
  `<input name="${name}" inputmode="decimal" autocomplete="off" placeholder="${placeholder}" value="${cents ? formatNumber(cents) : ''}">`;

export async function render(root, id) {
  const all = await listCategories({ includeArchived: true });
  const category = all.find((c) => c.id === id);
  if (!category) { location.replace('#categories'); return; }
  const isExpense = category.kind === 'expense';
  const { color, fixed } = category;

  root.innerHTML = `
    <a class="back" href="#categories">‹ Categorie</a>
    <h1>${escapeHtml(category.name)}</h1>
    <form novalidate>
      <div class="muted caption">Cosa indica questa ${isExpense ? 'spesa' : 'entrata'}</div>
      <div class="group"><textarea class="text-field" name="note" rows="3" maxlength="300" placeholder="La scrivi tu" aria-label="Nota">${escapeHtml(category.note)}</textarea></div>
      <div class="group">
        ${row('#8e8e93', 'note', 'Nome', `<input name="name" maxlength="30" autocomplete="off" value="${escapeHtml(category.name)}">`)}
        ${row(color, 'palette', 'Colore', `<select name="color">${options(COLORS, color)}</select>`, 'data-color')}
        ${row(color, category.icon, 'Icona', `<select name="icon">${options(ICONS, category.icon)}</select>`, 'data-icon')}
        ${isExpense ? row('#ff9500', 'gauge', 'Limite mensile', moneyInput('limit', category.limit, 'Nessuno')) : ''}
        ${row('#34c759', 'repeat', 'Fissa ogni mese', `<input type="checkbox" class="switch" name="enabled" role="switch" ${fixed.enabled ? 'checked' : ''}>`)}
      </div>
      <div class="group" data-fixed ${fixed.enabled ? '' : 'hidden'}>
        ${row('#007aff', 'cash', 'Importo', moneyInput('amount', fixed.amount, '0,00'))}
        ${row('#ff3b30', 'calendar', 'Giorno del mese', `<input name="day" inputmode="numeric" maxlength="2" value="${fixed.day}">`)}
      </div>
    </form>
    <button type="button" class="group danger" data-archive>${category.archived ? 'Ripristina categoria' : 'Archivia categoria'}</button>`;

  const form = root.querySelector('form');
  const persist = () => saveCategory(category).catch((error) => {
    console.error(error);
    toast('Salvataggio non riuscito');
  });

  // Legge un campo nella categoria. Restituisce false se il valore non è valido.
  function read(field) {
    const value = field.value.trim();
    switch (field.name) {
      case 'name':
        if (!value) return false;
        category.name = value;
        root.querySelector('h1').textContent = value;
        return true;
      case 'note': category.note = field.value; return true;
      case 'color':
      case 'icon':
        category[field.name] = value;
        for (const badge of root.querySelectorAll('[data-color] .badge, [data-icon] .badge')) badge.style.background = category.color;
        root.querySelector('[data-icon] .badge').innerHTML = icon(`${category.icon}-filled`);
        return true;
      case 'limit':
      case 'amount': {
        const cents = value ? parseAmount(value) : 0;
        if (cents === null) return false;
        if (field.name === 'limit') category.limit = cents || null;
        else category.fixed.amount = cents;
        return true;
      }
      case 'day': {
        const day = Number(value);
        if (!Number.isInteger(day) || day < 1 || day > 31) return false;
        category.fixed.day = day;
        return true;
      }
      case 'enabled':
        if (field.checked && !category.fixed.enabled) resume(category.fixed);
        category.fixed.enabled = field.checked;
        root.querySelector('[data-fixed]').hidden = !field.checked;
        return true;
      default: return false;
    }
  }

  // Si salva mentre si scrive: chiudendo l'app non si perde nulla
  form.addEventListener('input', (event) => { if (read(event.target)) persist(); });

  // Uscendo dal campo si avvisa se il valore non è valido e si rimette quello salvato
  form.addEventListener('change', (event) => {
    const field = event.target;
    if (read(field)) { persist(); return; }
    const saved = {
      name: category.name,
      limit: category.limit ? formatNumber(category.limit) : '',
      amount: category.fixed.amount ? formatNumber(category.fixed.amount) : '',
      day: category.fixed.day,
    };
    field.value = saved[field.name];
    toast(field.name === 'day' ? 'Il giorno va da 1 a 31' : 'Valore non valido');
  });
  form.addEventListener('submit', (event) => event.preventDefault());

  root.querySelector('[data-archive]').onclick = async () => {
    const others = all.filter((c) => c.kind === category.kind && !c.archived && c.id !== category.id);
    if (!category.archived && !others.length) {
      toast(`Serve almeno una categoria di ${isExpense ? 'uscita' : 'entrata'}`);
      return;
    }
    category.archived = !category.archived;
    if (!category.archived) resume(category.fixed);
    await persist();
    toast(category.archived ? 'Categoria archiviata' : 'Categoria ripristinata');
    location.hash = 'categories';
  };
}
