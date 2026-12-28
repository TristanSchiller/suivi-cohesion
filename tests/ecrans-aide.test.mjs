// Aide de jeu dans un vrai navigateur, et indépendance des deux parties : chacune est essayée avec l'autre en panne.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { PAGES, CHAPITRES } from '../app/aide/regles.js';

const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const racine = new URL('../app/', import.meta.url), captures = new URL('./captures/', import.meta.url).pathname;
let serveur, base, nav;
before(async () => {
  await mkdir(captures, { recursive: true });
  serveur = createServer(async (q, r) => { let f = new URL(q.url, 'http://x').pathname.slice(1); if (!f || f.endsWith('/')) f += 'index.html'; try { const d = await readFile(new URL(f, racine)); r.writeHead(200, { 'content-type': TYPES[f.split('.').at(-1)] }); r.end(d); } catch { r.writeHead(404); r.end(); } });
  await new Promise((ok) => serveur.listen(0, ok)); base = `http://localhost:${serveur.address().port}/`;
  nav = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
});
after(async () => { await nav?.close(); serveur?.closeAllConnections(); serveur?.close(); });

/** Nouvelle fenêtre. pannes : { début d'adresse : 404 ou code qui remplace le fichier } ; ces essais bloquent le service worker, sinon il cacherait les pannes. */
async function ouvrir({ w = 390, h = 844, pannes = {}, vers = '', sw = 'block' } = {}) {
  const c = await nav.newContext({ viewport: { width: w, height: h }, hasTouch: w < 700, serviceWorkers: sw }), p = await c.newPage(); p.erreurs = []; p.setDefaultTimeout(8000);
  for (const [f, r] of Object.entries(pannes)) await p.route((u) => u.href.startsWith(base + f), async (x) => r === 404 ? x.fulfill({ status: 404 }) : x.fulfill({ contentType: TYPES[f.split('.').at(-1)], body: typeof r === 'function' ? r(await readFile(new URL(f, racine), 'utf8')) : r }));
  p.on('pageerror', (e) => p.erreurs.push(e.message)); p.on('console', (m) => m.type() === 'error' && p.erreurs.push(m.text()));
  p.verifier = async (nom, image = true) => { // rien ne dépasse en largeur, dans le suivi comme dans l'aide, et aucune erreur
    assert.equal(await p.evaluate(() => { const o = document.getElementById('aide'), e = o && !o.hidden && o.shadowRoot ? o.shadowRoot.querySelectorAll('.aide *') : document.querySelectorAll('#app *'); return [...e].filter((x) => (x.getBoundingClientRect().right > innerWidth + 1 || (x.scrollWidth > x.clientWidth + 1 && x.clientWidth && getComputedStyle(x).overflowX === 'auto')) && !x.closest('svg') && !x.closest('.cartouche-titre')).map((x) => x.className || x.tagName).join(); }), '', nom + ' dépasse');
    assert.deepEqual(p.erreurs, [], nom); if (image) await p.screenshot({ path: `${captures}aide-${nom}.png` });
  };
  await p.goto(base + vers); return p;
}
const bouton = (p, n, exact = false) => p.getByRole('button', { name: n, exact }), voir = (p, t, exact = false) => p.getByText(t, { exact }).first().waitFor(), ici = (p) => p.evaluate(() => location.hash);
/** Partie de Teugn-Hausen, camp français ; rend l'identifiant de la partie. */
async function creer(p) {
  await p.goto(base + '#batailles'); await bouton(p, 'Teugn-Hausen').click(); await p.locator('.nation', { hasText: 'France' }).click(); await p.getByRole('checkbox').first().click(); await bouton(p, 'Créer le suivi').click(); await bouton(p, 'Commencer').click(); await voir(p, 'Manche 1', true);
  return (await ici(p)).replace('#suivi-', '');
}
const fiche = async (p, n = '10Lé·2') => { await p.locator('button.unite', { hasText: n }).click(); await p.locator('.fiche').waitFor(); }, valeurs = (p) => p.locator('.fiche .val').allInnerTexts();

for (const w of [360, 390, 1280]) test(`tous les écrans de l’aide, ${w} px`, async () => {
  const p = await ouvrir({ w, h: w === 360 ? 640 : 844 }); await voir(p, 'Tests, tableaux et règles'); await p.verifier(`${w}-00-accueil`); await bouton(p, 'Aide de jeu').click(); await voir(p, 'Résoudre un test'); await p.verifier(`${w}-01-aide`);
  const l = ['tir', 'melee', 'moral', 'moral-car', 'moral-ral', 'manche', 'distances', 'etats', 'commandement', 'terrains', 'regles', 'recherche', ...CHAPITRES.map((c) => 'chapitre-' + c[0]), ...PAGES.filter((x) => !x.lien).map((x) => 'regle-' + x.id)];
  for (const v of l) { await p.goto(`${base}#aide-${v}`); assert.equal(await p.getByText('Cette page de l’aide ne s’ouvre pas').count(), 0, v); await p.verifier(`${w}-${v}`, !v.startsWith('regle-') || ['zones', 'speciales', 'munitions', 'glossaire'].some((x) => v.endsWith(x))); }
});
for (const w of [360, 390, 1280]) test(`de la fiche au test, puis noter et annuler, ${w} px`, async () => {
  const p = await ouvrir({ w }), duo = w > 1000; await creer(p); await fiche(p);
  await bouton(p, /^Tir /).click(); await voir(p, 'Carte + 6'); await p.verifier(`${w}-tir-unite`); await bouton(p, /à.tester/).click(); await voir(p, 'Carte + 7'); await bouton(p, 'Noter le tir : –2').click();
  await p.locator('.fiche').waitFor(); assert.deepEqual(await valeurs(p), ['6', '4', '0']); assert.match(await ici(p), /^#fiche/);
  await bouton(p, /^Charge/).click(); await voir(p, 'Avant les cartes'); await p.verifier(`${w}-melee`); await bouton(p, 'Entrer les deux cartes').click(); await bouton(p, 'Carte de 10Lé·2, qui charge : 1', true).click(); await bouton(p, 'Carte de l’ennemi, qui est chargé : 13', true).click(); await p.verifier(`${w}-cartes`); await bouton(p, 'Voir le résultat').click(); await voir(p, /^–.2 PC attaquant/); await p.verifier(`${w}-melee-fin`);
  await bouton(p, /Noter sur 10Lé·2 : –.2 PC, .1 fatigue/).click(); await p.locator('.fiche').waitFor(); assert.deepEqual(await valeurs(p), ['4', '4', '1']);
  await bouton(p, /^Annuler/).last().click(); assert.deepEqual(await valeurs(p), ['6', '4', '0']); // une seule action à annuler
  await bouton(p, 'Test de moral').click(); await voir(p, 'Carte + 8'); await p.verifier(`${w}-moral`); await bouton(p, 'Retour', true).click(); await p.locator('.fiche').waitFor();
  await p.locator('.fiche').getByRole('button', { name: 'Tirailleurs' }).click(); await voir(p, 'sans malus en forêt'); await p.verifier(`${w}-rappel`); await bouton(p, 'Lire la règle').click(); await voir(p, 'Bataillon léger'); await p.goBack(); await p.locator('.fiche').waitFor(); assert.equal(await p.locator('.voile').count(), 0);
  if (!duo) { await bouton(p, 'Retour au suivi').click(); await voir(p, 'Manche 1', true); await p.goBack(); assert.match(await ici(p), /^#(parties|unites|nation|batailles|accueil|$)|^$/); }
  await p.verifier(`${w}-fin`);
});
test('retour du téléphone, défilement, rechargement et adresses directes', async () => {
  const p = await ouvrir(), id = await creer(p); await p.locator('#app .defile').evaluate((e) => { e.scrollTop = 700; });
  await bouton(p, 'Aide', true).click(); await bouton(p, 'Toutes les règles').click(); await bouton(p, /Terrain et mouvements/).click(); await p.locator('.sommaire button').last().click(); await p.locator('.lecture').waitFor();
  await p.goBack(); await p.goBack(); await voir(p, 'Version 1.1, en relecture'); await bouton(p, 'Retour', true).click(); await voir(p, 'Résoudre un test'); await bouton(p, 'Retour', true).click(); await voir(p, 'Manche 1', true);
  assert.equal(await ici(p), '#suivi-' + id); assert.equal(await p.locator('#app .defile').evaluate((e) => e.scrollTop), 700);
  await fiche(p, '57L·1'); await bouton(p, /^Tir /).click(); await p.reload(); await voir(p, /57L·1, .* tire/); await bouton(p, /^Noter le tir/).click(); await p.locator('.fiche').waitFor(); assert.equal((await valeurs(p))[1], '4'); await bouton(p, 'Retour au suivi').click(); await voir(p, 'Manche 1', true);
  // Accueil depuis l'aide, puis retour en arrière jusqu'au suivi.
  await bouton(p, 'Aide', true).click(); await bouton(p, 'Accueil', true).click(); await voir(p, 'Nouvelle partie'); await p.goBack(); await voir(p, 'Résoudre un test'); await p.goBack(); await voir(p, 'Manche 1', true);
  // Adresses ouvertes directement, dans une fenêtre sans historique.
  const q = await p.context().newPage(); await q.goto(`${base}#aide-tir-u-${id}-0`); await bouton(q, /^Noter le tir/).click(); await q.locator('.fiche').waitFor(); await q.close();
  const r = await p.context().newPage(); await r.goto(`${base}#aide-regle-zones`); await bouton(r, 'Retour', true).click(); await voir(r, 'Chapitre IV'); await bouton(r, 'Retour', true).click(); await bouton(r, 'Retour', true).click(); await voir(r, 'Résoudre un test'); await bouton(r, 'Retour', true).click(); await voir(r, 'Nouvelle partie'); await r.close();
  const s = await p.context().newPage(); await s.goto(`${base}#aide-nimporte-quoi`); await voir(s, 'Cette page de l’aide ne s’ouvre pas'); await bouton(s, 'Début de l’aide').click(); await voir(s, 'Résoudre un test'); await s.close(); await p.verifier('retour', false);
});
test('phase de tir, déroute, ralliement, partie supprimée ou archivée', async () => {
  const p = await ouvrir(), id = await creer(p); await bouton(p, 'Phase de tir').click(); await bouton(p, 'Aide', true).click(); await voir(p, 'Résoudre un test'); await p.goBack(); await fiche(p);
  await bouton(p, /^Test de moral/).click(); await voir(p, 'Carte + 8'); await bouton(p, 'Raté : noter –1 PC').click(); await voir(p, 'Perte de 1 PC à la fin du tir'); await p.goBack(); await bouton(p, 'Finir le tir : –1 PC').click(); await fiche(p); assert.equal((await valeurs(p))[0], '5');
  await bouton(p, 'Déroute', true).click(); await bouton(p, /^Ralliement/).click(); await p.verifier('ralliement'); await bouton(p, /revient à 1 PC/).click(); await p.locator('.fiche').waitFor(); assert.equal((await valeurs(p))[0], '1'); await p.verifier('effondre');
  await bouton(p, /^Charge/).click(); await voir(p, 'Avant les cartes'); assert.equal(await bouton(p, '10Lé·2 est chargée').getAttribute('aria-pressed'), 'true'); await p.goBack();
  // L'aide est ouverte sur une unité dont la partie disparaît : rien n'est noté, et le dire.
  await bouton(p, /^Test de moral/).click(); await voir(p, 'Carte +'); await p.evaluate(async (i) => (await import('/js/stockage.js')).supprimer(i), id); await p.getByRole('button', { name: /^Raté/ }).click(); await voir(p, 'L’unité n’a pas pu être changée'); await bouton(p, 'Retour', true).click(); await voir(p, 'Nouvelle partie'); assert.deepEqual(p.erreurs, []);
});

// Indépendance ----------------------------------------------------------------
const PANNES = { 'aide absente': { 'aide/': 404 }, 'faute dans le texte des règles': { 'aide/textes.js': 'export default `' }, 'fichier de l’aide vide': { 'aide/aide.js': '' }, 'styles de l’aide absents': { 'aide/style.css': 404 }, 'erreur au démarrage de l’aide': { 'aide/memos.js': 'throw new Error("essai")' } };
for (const [nom, pannes] of Object.entries(PANNES)) test(`le suivi marche avec l’aide en panne : ${nom}`, async () => {
  const p = await ouvrir({ pannes }), id = await creer(p); await fiche(p); await bouton(p, 'Cohésion : retirer 1').click();
  await bouton(p, /^Tir /).click(); await voir(p, 'L’aide ne s’ouvre pas'); assert.match(await ici(p), /^#fiche/); await bouton(p, 'Compris').click(); assert.deepEqual(await valeurs(p), ['5', '6', '0']);
  await bouton(p, 'Munitions : retirer 1').click(); assert.deepEqual(await valeurs(p), ['5', '5', '0']); await bouton(p, 'Retour au suivi').click(); await bouton(p, 'Phase de tir').click(); await bouton(p, 'Finir le tir').click(); await bouton(p, 'Manche suivante').click(); await voir(p, 'Manche 2', true);
  await bouton(p, 'Aide', true).click(); await voir(p, 'L’aide ne s’ouvre pas'); await bouton(p, 'Compris').click(); assert.equal(await ici(p), '#suivi-' + id);
  await p.goto('about:blank'); await p.goto(`${base}#aide-tir`); await voir(p, 'L’aide ne s’ouvre pas'); await bouton(p, 'Compris').click(); await bouton(p, /^Reprendre/).click(); await voir(p, 'Manche 2', true);
  assert.deepEqual(p.erreurs.filter((e) => !/404/.test(e)), []);
});
test('le suivi marche quand un écran de l’aide contient une erreur', async () => {
  const p = await ouvrir({ pannes: { 'aide/calculs.js': (s) => s.replace('export function tir(s, u) {', 'export function tir(s, u) { rate();') } }); await creer(p); await fiche(p);
  await bouton(p, /^Tir /).click(); await voir(p, 'Cette page de l’aide ne s’ouvre pas'); await bouton(p, 'Retour', true).click(); await bouton(p, 'Cohésion : retirer 1').click(); assert.equal((await valeurs(p))[0], '5');
  await bouton(p, /^Charge/).click(); await voir(p, 'Avant les cartes'); assert.deepEqual(p.erreurs, []);
});
test('l’aide marche toute seule, sans aucun fichier du suivi', async () => {
  const p = await ouvrir({ pannes: { 'js/': 404, 'style.css': 404, 'donnees/': 404 }, vers: 'aide/' }); await voir(p, 'Résoudre un test'); await bouton(p, /^Tir/).click(); await voir(p, 'Carte + 5'); await bouton(p, 'Canon', true).click(); await bouton(p, 'Canon de 12').click(); await p.goBack();
  await bouton(p, 'Chercher une règle').click(); await p.locator('input').fill('foret'); await p.locator('.trouvees .sommaire button').first().click(); await p.goBack(); assert.equal(await p.locator('input').inputValue(), 'foret'); await p.verifier('seule', false);
});
test('l’aide marche quand le suivi lui donne n’importe quoi', async () => {
  const p = await ouvrir({ pannes: { 'js/pont-aide.js': (s) => s.replace('export function pourAide(p, id) {', 'export function pourAide(p, id) { rate();') } }); await creer(p); await fiche(p); await bouton(p, /^Tir /).click(); await voir(p, 'Sans unité choisie'); await voir(p, 'Carte + 5'); assert.deepEqual(p.erreurs, []);
});
test('les styles de l’un ne changent pas l’autre', async () => {
  const mesure = (p, dans) => p.evaluate((d) => { const r = d ? document.getElementById('aide').shadowRoot : document; return JSON.stringify([...r.querySelectorAll(d ? '.aide *' : '#app *')].map((e) => { const b = e.getBoundingClientRect(), c = getComputedStyle(e); return [e.tagName, b.x, b.y, b.width, b.height, c.color, c.backgroundColor, c.font]; })); }, dans);
  const passer = async (pannes) => { const p = await ouvrir({ pannes }); await voir(p, 'Nouvelle partie'); await p.waitForTimeout(300); const suivi = await mesure(p, false); await bouton(p, 'Aide de jeu').click(); await voir(p, 'Résoudre un test'); await p.waitForTimeout(300); const aide = await mesure(p, true); await p.goBack(); await voir(p, 'Nouvelle partie'); assert.equal(await p.title(), 'Suivi Cohésion'); await p.locator('#app .defile').evaluate((e) => { e.scrollTop = 0; }); assert.equal(await mesure(p, false), suivi); await p.context().close(); return { suivi, aide }; };
  const fou = '\nbutton, h1, h2, b, i, p, .tete, .defile, .principal { font: 40px serif !important; color: lime !important; padding: 33px !important; background: black !important; }';
  const normal = await passer({}), a = await passer({ 'style.css': (s) => s + fou }), b = await passer({ 'aide/style.css': (s) => s + fou });
  assert.equal(a.aide, normal.aide); assert.notEqual(a.suivi, normal.suivi); assert.equal(b.suivi, normal.suivi); assert.notEqual(b.aide, normal.aide);
});
test('l’aide s’ouvre hors connexion, même jamais ouverte avant', async () => {
  const p = await ouvrir({ sw: 'allow' }); await voir(p, 'Nouvelle partie'); await p.evaluate(() => navigator.serviceWorker.ready); await p.context().setOffline(true); await p.reload(); await voir(p, 'Nouvelle partie'); await bouton(p, 'Aide de jeu').click(); await bouton(p, /^Mêlée/).click(); await voir(p, 'Avant les cartes');
});
