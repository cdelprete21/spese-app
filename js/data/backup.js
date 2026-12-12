// Esportazione e importazione di tutti i dati in un file JSON.
import { get, getAll, put, transaction } from '../db.js';

const STORES = ['categories', 'movements', 'goals', 'goalEntries', 'settings'];
const VERSION = 1;

export async function exportData() {
  const contents = await Promise.all(STORES.map(getAll));
  return {
    app: 'spese',
    version: VERSION,
    exportedAt: new Date().toISOString(),
    data: Object.fromEntries(STORES.map((store, i) => [store, contents[i]])),
  };
}

// Controlli sui campi: un file rovinato o di un'altra app non deve entrare nel database
const text = (v) => typeof v === 'string';
const id = (v) => text(v) && v.length > 0;
const cents = (v) => Number.isSafeInteger(v);
const date = (v) => text(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);
const color = (v) => text(v) && /^#[0-9a-f]{6}$/i.test(v);
const iconName = (v) => text(v) && /^[a-z0-9-]+$/.test(v);

const CHECKS = {
  categories: (c) => id(c.id) && text(c.name) && ['expense', 'income'].includes(c.kind) && color(c.color)
    && iconName(c.icon) && text(c.note) && (c.limit === null || (cents(c.limit) && c.limit > 0)) && Number.isFinite(c.order)
    && typeof c.fixed?.enabled === 'boolean' && cents(c.fixed.amount) && c.fixed.amount >= 0 && Number.isInteger(c.fixed.day)
    && c.fixed.day >= 1 && c.fixed.day <= 31 && (c.fixed.lastMonth === undefined || /^\d{4}-\d{2}$/.test(c.fixed.lastMonth)),
  movements: (m) => id(m.id) && ['expense', 'income'].includes(m.type) && cents(m.amount) && m.amount > 0
    && id(m.categoryId) && date(m.date) && m.month === m.date.slice(0, 7) && text(m.note),
  goals: (g) => id(g.id) && text(g.name) && cents(g.target) && g.target > 0 && color(g.color)
    && (g.deadline === null || date(g.deadline)),
  goalEntries: (e) => id(e.id) && id(e.goalId) && cents(e.amount) && date(e.date) && text(e.note),
  settings: (s) => id(s.key),
};

// Legge il testo di un file e restituisce il backup, oppure lancia un errore spiegato
export function parseBackup(content) {
  let backup;
  try {
    backup = JSON.parse(content);
  } catch {
    throw new Error('Il file non è un backup leggibile');
  }
  if (backup?.app !== 'spese') throw new Error('Il file non è un backup di questa app');
  if (backup.version !== VERSION) throw new Error('Versione del backup non supportata');
  for (const store of STORES) {
    const items = backup.data?.[store];
    if (!Array.isArray(items) || !items.every((item) => item && CHECKS[store](item))) {
      throw new Error('Il backup è incompleto o rovinato');
    }
  }
  if (!backup.data.categories.length) throw new Error('Il backup non contiene categorie');
  return backup;
}

// Sostituisce tutto in un'unica transazione: se qualcosa va storto restano i dati di prima
export const importData = ({ data }) => transaction(STORES, (tx) => {
  for (const name of STORES) {
    const store = tx.objectStore(name);
    store.clear();
    for (const item of data[name]) store.add(item);
  }
});

export const markBackup = () => put('settings', { key: 'lastBackupAt', value: Date.now() });
export const lastBackupAt = async () => (await get('settings', 'lastBackupAt'))?.value ?? null;

// Promemoria dopo 30 giorni senza backup (contati dal primo movimento, se non ce n'è mai stato uno)
export async function backupDue(now = Date.now()) {
  let since = await lastBackupAt();
  if (!since) since = Math.min(...(await getAll('movements')).map((m) => m.createdAt));
  return now - since > 30 * 24 * 60 * 60 * 1000;
}
