// Фоновый помощник «Полевого плана»: хранит само приложение в телефоне, чтобы оно открывалось без интернета.
// Куски карты хранит не он, а сама страница (IndexedDB «tk-tiles»).
const SHELL = 'polevoy-shell-v5';
const FILES = ['./', './index.html', './lib/leaflet.min.css', './lib/leaflet.min.js', './lib/proj4.js', './lib/geoid-ru.bin',
  './lib/rc-normal-cyrillic.woff2', './lib/rc-normal-latin.woff2', './lib/rc-italic-cyrillic.woff2', './lib/rc-italic-latin.woff2', './lib/osifont-lgpl3fe.ttf'];
// Не храним: установочный файл (6 МБ на каждую сборку) и проверку обновлений (у каждого запроса свой адрес — хранилище росло бы без конца).
const NO_STORE = /\/apk\/|\/version\.json$/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Своё приложение: сначала сеть (чтобы получать обновления), без сети — из сохранённого. Чужие адреса не трогаем.
// В хранилище идёт только удачный ответ (200): ошибка сервера на секунду после выпуска не должна остаться вместо приложения.
// Запасная страница — только на переход по адресу: на запрос шрифта или библиотеки HTML не отдаём.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(r => { if (r.ok && r.status === 200 && !NO_STORE.test(url.pathname)) { const copy = r.clone(); caches.open(SHELL).then(c => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
