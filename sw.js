// sw.js: keeps the app working offline.
// IMPORTANT: every time you change any app file, bump the number below (v2 -> v3 ...)
// so phones pick up the new version.
const CACHE = 'jadon-os-v30';
const FILES = [
  './', 'index.html', 'styles.css', 'tokens.css', 'depth.css', 'life.css', 'fields.js', 'metrics.js', 'analysis.js', 'content.js', 'life.js', 'game.js', 'psych.js', 'become.js', 'vision.js', 'partner.js', 'ground.js', 'stronghold.js', 'newme.js', 'giving.js', 'jarvis.js', 'stats.js', 'steady.js', 'library.js', 'libview.js', 'storage.js', 'missions.js', 'systems.js', 'app.js',
  'manifest.json', 'icon-192.png', 'icon-512.png', 'assets/fonts/cormorant.woff2', 'assets/fonts/cormorant-italic.woff2', 'assets/fonts/inter.woff2', 'assets/fonts/jbmono.woff2',
  'assets/wall/city-night.jpg', 'assets/wall/porsche-rain.jpg', 'assets/wall/cross-clouds.jpg', 'assets/wall/hand-light.jpg',
  'assets/wall/names-of-god.jpg', 'assets/wall/porsche-studio.jpg', 'assets/wall/two-faces.jpg',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Only same-origin GETs are cached. Sheet sync and Notion (POST to Google) always go to the network.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)));
});
