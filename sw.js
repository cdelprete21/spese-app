// Service worker: tiene una copia di tutti i file per usare l'app senza rete.
// A OGNI modifica pubblicata aumenta VERSION, altrimenti l'iPhone continua a usare la copia vecchia.
const VERSION = 'spese-v2';

const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/base.css',
  'css/components.css',
  'css/views.css',
  'js/app.js',
  'js/data/backup.js',
  'js/data/budget.js',
  'js/data/categories.js',
  'js/data/defaults.js',
  'js/data/fixed.js',
  'js/data/goals.js',
  'js/data/movements.js',
  'js/db.js',
  'js/ui/backup-section.js',
  'js/ui/bars.js',
  'js/ui/category-form.js',
  'js/ui/field.js',
  'js/ui/goal-forms.js',
  'js/ui/icon.js',
  'js/ui/movement-form.js',
  'js/ui/movement-list.js',
  'js/ui/palette.js',
  'js/ui/ring.js',
  'js/ui/sheet.js',
  'js/ui/swipe.js',
  'js/ui/toast.js',
  'js/utils/dates.js',
  'js/utils/html.js',
  'js/utils/money.js',
  'js/views/categories.js',
  'js/views/category-detail.js',
  'js/views/goals.js',
  'js/views/summary.js',
  'js/views/trend.js',
  'icons/sprite.svg',
  'icons/app-180.png',
  'icons/app-192.png',
  'icons/app-512.png',
];

self.addEventListener('install', (event) => {
  // cache: 'reload' salta la cache del browser, così non si salvano file vecchi
  event.waitUntil(caches.open(VERSION).then((cache) =>
    cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))));
});

// La nuova versione subentra quando l'app viene chiusa del tutto: qui si buttano le copie vecchie
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith('spese-') && key !== VERSION).map((key) => caches.delete(key)))));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(caches.open(VERSION).then(async (cache) =>
    (await cache.match(request, { ignoreSearch: true })) ?? fetch(request)));
});
