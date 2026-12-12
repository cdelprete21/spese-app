// Pannello "Nuova categoria": solo nome e tipo, il resto si imposta nel dettaglio.
import { addCategory } from '../data/categories.js';
import { openSheet } from './sheet.js';

export function openCategoryForm() {
  const { element, close } = openSheet(`
    <form novalidate>
      <header class="sheet-header">
        <button type="button" data-cancel>Annulla</button>
        <b>Nuova categoria</b>
        <button type="submit" class="sheet-save" disabled>Salva</button>
      </header>
      <div class="group segmented">
        <label><input type="radio" name="kind" value="expense" checked><span>Uscita</span></label>
        <label><input type="radio" name="kind" value="income"><span>Entrata</span></label>
      </div>
      <div class="group"><input class="text-field" name="name" placeholder="Nome" aria-label="Nome" maxlength="30" autocomplete="off"></div>
    </form>`, 'Nuova categoria');

  const form = element.querySelector('form');
  const save = form.querySelector('.sheet-save');
  const { name } = form.elements;
  name.addEventListener('input', () => { save.disabled = !name.value.trim(); });
  form.querySelector('[data-cancel]').onclick = close;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (save.disabled) return;
    save.disabled = true;
    const id = await addCategory(name.value.trim(), form.elements.kind.value);
    close();
    location.hash = `categories/${id}`;
  });
  name.focus();
}
