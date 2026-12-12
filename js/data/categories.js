import { add, get, getAll, put } from '../db.js';
import { newCategory } from './defaults.js';

export async function listCategories({ includeArchived = false } = {}) {
  const all = await getAll('categories');
  return all
    .filter((category) => includeArchived || !category.archived)
    .sort((a, b) => a.order - b.order);
}

export const getCategory = (id) => get('categories', id);
export const saveCategory = (category) => put('categories', category);

// Crea una categoria in fondo all'elenco e restituisce il suo id.
export async function addCategory(name, kind) {
  const all = await getAll('categories');
  const order = Math.max(0, ...all.map((c) => c.order)) + 1;
  const id = crypto.randomUUID();
  const [color, iconName] = kind === 'income' ? ['#248a3d', 'cash'] : ['#8e8e93', 'category'];
  await add('categories', { id, ...newCategory(order, name, color, iconName, kind) });
  return id;
}
