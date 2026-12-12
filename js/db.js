// Piccolo involucro di IndexedDB basato su Promise.
import { DEFAULT_CATEGORIES } from './data/defaults.js';

const NAME = 'spese';
const VERSION = 1;

let dbPromise = null;

// Eseguita solo quando il database viene creato o cambia versione.
// Tutto avviene in un'unica transazione: o riesce per intero o non resta nulla.
function upgrade(db, tx) {
  const categories = db.createObjectStore('categories', { keyPath: 'id' });

  const movements = db.createObjectStore('movements', { keyPath: 'id' });
  movements.createIndex('month', 'month');
  movements.createIndex('categoryId', 'categoryId');
  // Univoco: una sola spesa fissa per categoria e mese. I valori null non vengono indicizzati.
  movements.createIndex('fixedKey', 'fixedKey', { unique: true });

  db.createObjectStore('goals', { keyPath: 'id' });
  db.createObjectStore('goalEntries', { keyPath: 'id' }).createIndex('goalId', 'goalId');
  db.createObjectStore('settings', { keyPath: 'key' });

  for (const category of DEFAULT_CATEGORIES) {
    categories.add({ id: crypto.randomUUID(), ...category });
  }
  tx.objectStore('settings').add({ key: 'schemaVersion', value: VERSION });
}

export function openDB() {
  dbPromise ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, VERSION);
    request.onupgradeneeded = () => upgrade(request.result, request.transaction);
    request.onsuccess = () => {
      const db = request.result;
      // Se un'altra finestra aggiorna il database, chiudiamo per non bloccarla
      db.onversionchange = () => { db.close(); dbPromise = null; };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

// Esegue una richiesta e risponde solo quando la transazione è davvero conclusa.
async function run(store, mode, operation) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const request = operation(tx.objectStore(store));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error ?? request.error);
  });
}

// Più operazioni su più archivi: o riescono tutte o nessuna
export async function transaction(stores, operations) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error('Transazione annullata'));
    try {
      operations(tx);
    } catch (error) {
      tx.abort();
      reject(error);
    }
  });
}

export const get = (store, key) => run(store, 'readonly', (s) => s.get(key));
export const getAll = (store) => run(store, 'readonly', (s) => s.getAll());
export const getAllByIndex = (store, index, value) =>
  run(store, 'readonly', (s) => s.index(index).getAll(value));
export const add = (store, item) => run(store, 'readwrite', (s) => s.add(item));
export const put = (store, item) => run(store, 'readwrite', (s) => s.put(item));
export const remove = (store, key) => run(store, 'readwrite', (s) => s.delete(key));
