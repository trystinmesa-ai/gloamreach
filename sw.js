// Cache-first service worker. Bump VERSION on every release so clients pick up new files.
const VERSION = 'gloam-v0.13.1';
const FONT_CACHE = 'gloam-fonts';
// Artwork is large and rarely changes: it has its own cache, filled on first use. Bump when any file in assets/ changes.
const ART_CACHE = 'gloam-art-3';
const CORE = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'icons/lantern-192.png', 'icons/lantern-512.png', 'icons/lantern-180.png',
  'js/main.js',
  'js/core/rng.js', 'js/core/save.js', 'js/core/meta.js', 'js/core/cloud.js',
  'js/engine/registry.js', 'js/engine/battle.js', 'js/engine/text.js',
  'js/content/index.js', 'js/content/statuses.js', 'js/content/cards/neutral.js',
  'js/content/heroes/hexwife.js', 'js/content/heroes/bellmonk.js', 'js/content/heroes/gravecaller.js', 'js/content/heroes/twiceborn.js', 'js/content/heroes/diviner.js',
  'js/content/items.js', 'js/content/enemies/ai.js', 'js/content/enemies/act1.js', 'js/content/enemies/act2.js', 'js/content/enemies/act3.js',
  'js/content/acts.js', 'js/content/events.js',
  'js/run/map.js', 'js/run/run.js',
  'js/art/px.js', 'js/art/motifs.js', 'js/art/atlas.js', 'js/art/ink.js', 'js/art/backdrop.js',
  'js/ui/dom.js', 'js/ui/cardview.js', 'js/ui/combat.js', 'js/ui/fx.js', 'js/ui/cardanim.js', 'js/ui/juice.js', 'js/ui/overlays.js', 'js/ui/screens.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('gloam-') && k !== VERSION && k !== FONT_CACHE && k !== ART_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Google Fonts: cache on first use so the pixel font works offline afterwards.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONT_CACHE).then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      try { const res = await fetch(e.request); if (res.ok || res.type === 'opaque') c.put(e.request, res.clone()); return res; }
      catch { return hit || Response.error(); }
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  if (url.pathname.includes('/assets/')) {
    e.respondWith(caches.open(ART_CACHE).then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.status === 200) c.put(e.request, res.clone());
      return res;
    }));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match('index.html'))));
});
