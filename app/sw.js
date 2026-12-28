// Fonctionnement hors connexion : tout est mis en réserve à l'installation.
// Le réseau est essayé d'abord, donc une mise à jour arrive dès la prochaine ouverture en ligne.
const RESERVE = 'cohesion-3';
const FICHIERS = ['./', 'index.html', 'style.css', 'manifest.webmanifest',
  ...['app', 'echange', 'ecrans', 'ecrans-fin', 'html', 'partie', 'pions', 'regles', 'stats', 'stockage'].map((f) => `js/${f}.js`),
  ...['batailles', 'auerstaedt-1806', 'teugn-hist-1809', 'maida-1806', 'mir-1812'].map((f) => `donnees/${f}.json`),
  'img/carte.webp', 'img/icone-192.png', 'img/icone-512.png', 'polices/cabin.woff2', 'polices/cabin-ext.woff2', 'polices/cabin-italique.woff2'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(RESERVE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('cohesion-') && k !== RESERVE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(RESERVE), garde = await c.match(e.request, { ignoreSearch: true });
    const reseau = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!garde) return reseau;
    // Réseau lent ou absent : la réserve répond au bout de 2 secondes.
    return Promise.race([reseau.catch(() => garde), new Promise((ok) => setTimeout(() => ok(garde), 2000))]);
  })());
});
