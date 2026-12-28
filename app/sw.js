// Fonctionnement hors connexion : tout est mis en réserve à l'installation.
// Le réseau est essayé d'abord, donc une mise à jour arrive dès la prochaine ouverture en ligne.
// Numéro à augmenter à chaque version, avec celui de package.json et de js/html.js : l'ancienne réserve est alors effacée.
const RESERVE = 'cohesion-5';
// Tout ce que l'application utilise. Un fichier ajouté à app/ doit l'être ici aussi, sinon il manquera hors connexion.
const FICHIERS = ['./', 'index.html', 'style.css', 'manifest.webmanifest',
  ...['app', 'echange', 'ecrans', 'ecrans-fin', 'html', 'partie', 'pions', 'pont-aide', 'regles', 'stats', 'stockage'].map((f) => `js/${f}.js`),
  'aide/index.html', 'aide/style.css', ...['aide', 'calculs', 'ecrans', 'html', 'memos', 'regles', 'textes', 'unite'].map((f) => `aide/${f}.js`),
  ...['batailles', 'auerstaedt-1806', 'teugn-hist-1809', 'maida-1806', 'mir-1812'].map((f) => `donnees/${f}.json`),
  'img/carte.webp', 'img/icone-192.png', 'img/icone-512.png', 'polices/cabin.woff2', 'polices/cabin-ext.woff2', 'polices/cabin-italique.woff2'];

// Installation : remplit la réserve, sans passer par le cache du navigateur.
self.addEventListener('install', (e) => e.waitUntil(caches.open(RESERVE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
// Activation : efface les réserves des versions précédentes.
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('cohesion-') && k !== RESERVE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// Chaque fichier demandé : réponse du réseau, et copie dans la réserve au passage.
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
