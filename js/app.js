// Avvio e navigazione: la scheda attiva è scritta nell'indirizzo (#trend, #goals...)
import { applyFixed } from './data/fixed.js';
import { openDB } from './db.js';
import { icon, loadIcons } from './ui/icon.js';
import { toast } from './ui/toast.js';
import * as summary from './views/summary.js';
import * as trend from './views/trend.js';
import * as goals from './views/goals.js';
import * as categories from './views/categories.js';

const TABS = [
  { id: 'summary', label: 'Riepilogo', icon: 'calendar', view: summary },
  { id: 'trend', label: 'Andamento', icon: 'chart-bar', view: trend },
  { id: 'goals', label: 'Obiettivi', icon: 'target', view: goals },
  { id: 'categories', label: 'Categorie', icon: 'category', view: categories },
];

const root = document.getElementById('view');
const tabbar = document.getElementById('tabbar');

let latest = 0;

async function show() {
  // #categories/<id>: prima la scheda, poi l'eventuale dettaglio
  const [tabId, param] = location.hash.slice(1).split('/');
  const current = TABS.find((tab) => tab.id === tabId) ?? TABS[0];
  const ticket = ++latest;

  // Icona piena per la scheda attiva, a contorno per le altre (come in iOS)
  tabbar.innerHTML = TABS.map((tab) => {
    const active = tab === current;
    return `<a href="#${tab.id}" ${active ? 'aria-current="page"' : ''}>
      ${icon(active ? `${tab.icon}-filled` : tab.icon)}<span>${tab.label}</span>
    </a>`;
  }).join('');

  // La schermata si prepara fuori dalla pagina e compare quando è pronta (senza sfarfallii).
  // Se nel frattempo ne è stata chiesta un'altra, questa si scarta.
  const container = document.createElement('div');
  await current.view.render(container, param);
  if (ticket === latest) root.replaceChildren(container);
}

// Mentre si modifica una categoria non si genera nulla: l'importo potrebbe essere scritto a metà
async function generateFixed() {
  if (location.hash.startsWith('#categories/')) return;
  try {
    const created = await applyFixed();
    if (created.length) toast(`Aggiunto in automatico: ${[...new Set(created)].join(', ')}`);
  } catch (error) {
    console.error(error);
    toast('Spese fisse non aggiornate');
  }
}

async function start() {
  try {
    await openDB();
  } catch (error) {
    root.innerHTML = '<div class="group placeholder">Impossibile aprire il database. Chiudi e riapri l\u2019app.</div>';
    console.error(error);
    return;
  }
  // Senza icone l'app resta utilizzabile
  await loadIcons().catch(console.error);
  // Chiede al browser di non cancellare i dati quando libera spazio
  navigator.storage?.persist?.().catch(() => {});

  window.addEventListener('hashchange', async () => {
    await generateFixed();
    await show();
    window.scrollTo(0, 0);
  });
  // Dopo un salvataggio si ridisegna restando dove si era
  window.addEventListener('datachange', show);
  // Tornando sull'app il giorno può essere cambiato
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible' || location.hash.startsWith('#categories/')) return;
    await generateFixed();
    await show();
  });
  await generateFixed();
  show();
}

start();

// Il service worker rende l'app disponibile senza rete
navigator.serviceWorker?.register('sw.js').catch(console.error);
