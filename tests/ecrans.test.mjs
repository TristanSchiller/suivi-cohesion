// Parcours complet dans un vrai navigateur. CHROME=chemin/de/chrome npm run test:ecrans
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

// Petit serveur pour app/, un port libre à chaque lancement.
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const racine = new URL('../app/', import.meta.url), captures = new URL('./captures/', import.meta.url).pathname;
let serveur, base, nav;
before(async () => {
  await mkdir(captures, { recursive: true });
  serveur = createServer(async (q, r) => { const f = new URL(q.url, 'http://x').pathname.slice(1) || 'index.html'; try { const d = await readFile(new URL(f, racine)); r.writeHead(200, { 'content-type': TYPES[f.split('.').at(-1)] }); r.end(d); } catch { r.writeHead(404); r.end(); } });
  await new Promise((ok) => serveur.listen(0, ok)); base = `http://localhost:${serveur.address().port}/`;
  nav = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
});
after(async () => { await nav?.close(); serveur?.closeAllConnections(); serveur?.close(); });

/** Nouvelle fenêtre sur l'accueil, à la taille voulue. script : code à exécuter avant la page. */
async function ouvrir({ w = 390, h = 844, script } = {}) {
  const c = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 700 }), p = await c.newPage(), erreurs = []; p.setDefaultTimeout(8000);
  if (script) await c.addInitScript(script);
  p.on('pageerror', (e) => erreurs.push(e.message)); p.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  p.verifier = async (nom) => { // rien ne dépasse en largeur, aucune erreur
    assert.equal(await p.evaluate(() => [...document.querySelectorAll('#app *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('svg') && !e.closest('.cartouche-titre')).map((e) => e.className || e.tagName).join()), '', nom + ' dépasse');
    assert.deepEqual(erreurs, []); await p.screenshot({ path: `${captures}${nom}.png` });
  };
  await p.goto(base); await p.getByText('Nouvelle partie').waitFor(); return p;
}
const bouton = (p, n, exact = false) => p.getByRole('button', { name: n, exact });
/** Crée une partie avec toutes les unités du camp. */
async function creer(p, bataille, nation, nom) {
  await p.goto(base + '#batailles'); await bouton(p, bataille).click(); await p.locator('.nation', { hasText: nation }).click();
  await p.getByRole('checkbox').first().click(); await bouton(p, 'Créer le suivi').click();
  if (nom) await p.locator('#nom').fill(nom); await bouton(p, 'Commencer').click(); await p.getByText('Manche 1', { exact: true }).waitFor();
}

for (const w of [360, 390]) test(`parcours complet sur téléphone, ${w} px`, async () => {
  const p = await ouvrir({ w }), v = (n) => p.verifier(`${w}-${n}`); await v('01-accueil');
  await bouton(p, 'Nouvelle partie').click(); await v('02-batailles');
  await bouton(p, 'Teugn-Hausen').click(); await v('03-nation'); await p.locator('.nation', { hasText: 'France' }).click();
  assert.ok(await bouton(p, 'Créer le suivi').isDisabled());
  await p.getByRole('checkbox', { name: /IIIe corps/ }).click(); await p.getByText('33 sur 33').waitFor(); assert.match(await p.locator('.gros').innerText(), /1\s624/);
  await bouton(p, /Déplier Brigade Lorencez/).click(); await p.getByRole('checkbox', { name: /10Lé·3/ }).click(); await p.getByText('32 sur 33').waitFor();
  await bouton(p, /10Lé·1, niveau/).click(); await bouton(p, /^Vétérans/).click(); await p.getByText('1 unité changée').waitFor(); await v('04-selection');
  await bouton(p, 'Appliquer à tout le régiment').click(); await p.getByText('2 unités changées').waitFor();
  await p.reload(); await p.getByText('2 unités changées').waitFor(); // le choix en cours survit au rechargement
  await bouton(p, 'Rétablir').click(); await bouton(p, 'Créer le suivi').click(); await p.locator('#nom').fill('Toto'); await v('05-nom'); await bouton(p, 'Commencer').click();
  await p.getByText('Manche 1', { exact: true }).waitFor(); await v('06-suivi');
  await bouton(p, 'Rechercher une unité').click(); await p.locator('#q').fill('3l1'); await v('07-recherche'); await p.locator('#trouvees button').first().click();
  for (let i = 0; i < 4; i++) await bouton(p, 'Cohésion : retirer 1').click();
  await bouton(p, 'Fatigue : ajouter 1').click(); await bouton(p, 'Munitions : retirer 1').click(); await p.getByText('Désorganisé', { exact: true }).first().waitFor(); await v('08-fiche');
  await p.reload(); assert.equal(await p.locator('.val').first().innerText(), '2'); // enregistré
  await bouton(p, /^Annuler/).click(); await bouton(p, /^Annuler/).click(); await bouton(p, /^Annuler/).click(); assert.equal(await p.locator('.val').first().innerText(), '3');
  await bouton(p, 'Déroute', true).click(); await bouton(p, 'Retour au suivi').click(); await p.getByText('En déroute').first().waitFor();
  await bouton(p, 'Phase de tir').click(); await p.getByRole('button', { name: /^Pion|57L·1/ }).filter({ hasText: '57L·1' }).click(); await bouton(p, 'Cohésion : retirer 1').click(); await bouton(p, 'Cohésion : retirer 1').click(); await v('09-tir-fiche');
  await p.goBack(); await bouton(p, 'Finir le tir : –2 PC').waitFor(); await v('10-tir'); await bouton(p, /Finir le tir/).click();
  await bouton(p, 'Manche suivante').click(); await p.getByText('Manche 2', { exact: true }).waitFor(); await v('11-suivi');
  await bouton(p, 'Quitter la partie').click(); await p.getByText('Manche 2 · 32 unités · 1 en déroute', { exact: false }).waitFor();
  await bouton(p, /Renommer ou supprimer/).click(); await bouton(p, 'Renommer', true).click(); await p.locator('#nom').fill('<b>Tata</b>'); await p.locator('.dialogue [type=submit]').click(); await v('12-parties');
  await bouton(p, 'Accueil').click(); await bouton(p, 'Reprendre <b>Tata</b>').click(); await p.getByText('Manche 2', { exact: true }).waitFor();
  await p.goto(base + '#parties'); await bouton(p, /Renommer ou supprimer/).click(); await bouton(p, 'Supprimer', true).click(); await bouton(p, 'Supprimer', true).click(); await p.getByText('Aucune partie en cours.').waitFor(); await p.reload(); await p.getByText('Aucune partie en cours.').waitFor();
});

test('ordinateur : liste et fiche côte à côte, grande armée', async () => {
  const p = await ouvrir({ w: 1280, h: 800 }); await p.verifier('pc-accueil'); await creer(p, 'Auerstaedt', 'Prusse');
  await p.verifier('pc-suivi'); assert.equal(await p.locator('.duo > .ecran').count(), 2);
  await p.locator('button.unite').nth(0).click(); await bouton(p, 'Cohésion : retirer 1').click(); assert.match(await p.locator('button.unite[aria-current] .pcn').innerText(), /^5/); await p.verifier('pc-fiche');
});
test('les huit camps s’ouvrent', async () => {
  const p = await ouvrir();
  for (const [b, n] of [['Auerstaedt', 'France'], ['Teugn-Hausen', 'Autriche'], ['Maida', 'France'], ['Maida', 'Grande-Bretagne'], ['Mir', 'France'], ['Mir', 'Russie']]) { await creer(p, b, n); await p.verifier(`camp-${b}-${n}`); await p.locator('button.unite').first().click(); await p.verifier(`camp-${b}-${n}-fiche`); }
});
for (const w of [360, 1280]) test(`escadrons de cavalerie, ${w} px`, async () => {
  const p = await ouvrir({ w, h: 780 }), voir = (t) => p.getByText(t).first().waitFor(); await p.goto(base + '#unites-auerstaedt-1806-pr'); await bouton(p, /Déplier Armée/).first().click().catch(() => {}); await bouton(p, /Déplier Brigade Blücher/).click();
  await p.getByRole('checkbox', { name: /Wur·a/ }).click(); await bouton(p, /^Wur·a, niveau/).click(); await voir('Régiment : 10 en 2 pions');
  assert.ok(await bouton(p, 'Ajouter un escadron').isDisabled()); await p.verifier(`escadrons-${w}-1`);
  await bouton(p, 'Retirer un escadron').click(); await voir(/Proposé : 5, pas de Réserve/); await voir('1 unité changée, –8 points'); await voir('Régiment : 9 en 2 pions');
  await bouton(p, 'Retirer un escadron').click(); await voir(/déroute à 1 PC/); await bouton(p, /^Vétérans/).click(); await p.verifier(`escadrons-${w}-2`);
  await p.reload(); await voir('3\u00a0esc.'); await bouton(p, 'Créer le suivi').click(); await bouton(p, 'Commencer').click(); await p.getByText('Manche 1', { exact: true }).waitFor(); await voir('3\u00a0esc.');
  await p.locator('button.unite').first().click(); await voir(/^3 escadrons, Hussards/); await voir(/déroute à\s1/); await p.verifier(`escadrons-${w}-3`);
});
test('hors connexion après la première ouverture', async () => {
  const p = await ouvrir(); await p.evaluate(() => navigator.serviceWorker.ready); await creer(p, 'Mir', 'Russie');
  await p.context().setOffline(true); await p.reload(); await p.getByText('Manche 1', { exact: true }).waitFor(); await creer(p, 'Maida', 'France', 'Sans réseau'); assert.equal(await p.locator('button.unite').count(), 14);
});


for (const w of [360, 390, 1280]) test(`chronomètre, fin de partie et bilans, ${w} px`, async () => {
  const p = await ouvrir({ w, h: 800 }), v = (n) => p.verifier(`fin-${w}-${n}`), voir = (t, exact) => p.getByText(t, { exact }).first().waitFor(); await creer(p, 'Teugn-Hausen', 'Autriche', 'Camille au camp');
  await voir('Le temps n’est pas lancé'); assert.ok(await bouton(p, 'Rien à annuler').isDisabled()); await v('01-pret');
  await bouton(p, 'Démarrer', true).click(); await voir('1 s', true); assert.equal(await p.getByText('Partie prête').count(), 0); await v('02-marche');
  // Recule l'heure de départ du chronomètre, pour ne pas attendre.
  const vieillir = (min) => p.evaluate((m) => { const k = Object.keys(localStorage).find((x) => x.includes('partie.') && !JSON.parse(localStorage[x]).arc), g = JSON.parse(localStorage[k]); g.chrono.on -= m * 60000; g.modifie -= m * 60000; localStorage[k] = JSON.stringify(g); }, min).then(() => p.reload());
  await vieillir(17); await voir('17 min', true); await vieillir(60); await voir('Tu jouais toujours ?'); await v('03-oubli'); await bouton(p, 'Ne pas compter, rester à').click(); await bouton(p, /^Temps de jeu 0 s|^Temps de jeu 1 s/).waitFor();
  await vieillir(42); await bouton(p, /^Temps de jeu 42/).click(); await voir('Le temps est arrêté à 42\u00a0min'); await v('04-pause'); await bouton(p, 'Reprendre', true).click();
  const statut = async (n, st) => { await p.locator('button.unite').nth(n).click(); await bouton(p, st, true).click(); if (w < 1000) await bouton(p, 'Retour au suivi').click(); };
  await statut(0, 'Déroute'); await statut(1, 'Éliminée'); await bouton(p, 'Manche suivante').click(); await statut(0, 'Au combat'); await statut(3, 'Déroute'); await bouton(p, 'Manche suivante').click(); await v('05-pied');
  await bouton(p, 'Phase de tir').click(); assert.equal(await bouton(p, 'Terminer').count(), 0); await bouton(p, 'Finir le tir').click();
  await bouton(p, 'Terminer').click(); await bouton(p, 'Défaite').click(); await p.locator('#note-partie').fill('Une note <i>simple</i>'); await v('06-terminer');
  await bouton(p, 'Corriger').click(); await bouton(p, 'Heures : ajouter 1').click(); await bouton(p, 'Minutes : retirer 1').click(); await v('07-temps'); await bouton(p, 'Enregistrer').click(); await voir('1\u00a0h\u00a041', true);
  assert.equal(await p.locator('#note-partie').inputValue(), 'Une note <i>simple</i>'); await bouton(p, 'Terminer et archiver').click();
  await voir('Une note <i>simple</i>'); await voir('2, dont 1 ralliée'); await v('08-bilan'); await p.locator('.defile').evaluate((e) => { e.scrollTop = 520; }); await p.screenshot({ path: `${captures}fin-${w}-08b.png` });
  await bouton(p, 'Revoir les unités').click(); await voir('Éliminée, manche 1'); await v('09-unites'); await bouton(p, 'Retour au bilan').click();
  await bouton(p, 'Réunir les bilans').click(); await p.locator('#joueur').fill('Camille'); await v('10-echange');
  if (w < 1000) { // téléphone : le menu de partage reçoit le fichier
    await p.evaluate(() => { navigator.canShare = () => true; navigator.share = async (x) => { globalThis.__part = x.files[0].name + ' ' + (await x.files[0].text()).includes('COH1.'); }; });
    await bouton(p, 'Partager mon bilan').click(); await p.waitForFunction(() => globalThis.__part); assert.equal(await p.evaluate(() => __part), 'Teugn-Hausen Autriche Camille.txt true'); await p.evaluate(() => { navigator.canShare = () => false; });
  }
  const recu = p.waitForEvent('download'); await bouton(p, /^(Enregistrer|Partager) mon bilan/).click(); const f = await recu; assert.equal(f.suggestedFilename(), 'Teugn-Hausen Autriche Camille.txt'); const fichier = `${captures}${w}-bilan.txt`; await f.saveAs(fichier); await voir('Fichier enregistré'); await v('11-fichier'); await bouton(p, 'Compris').click();
  await p.locator('#fichier').setInputFiles(fichier); await voir('C’est ton propre bilan');
  // L'autre camp, dans une autre partie.
  await p.goto(base + '#batailles'); await bouton(p, 'Teugn-Hausen').click(); await p.locator('.nation', { hasText: 'France' }).click(); await p.getByRole('checkbox').first().click(); await bouton(p, 'Créer le suivi').click();
  assert.equal(await p.locator('#pseudo').inputValue(), 'Camille'); await p.locator('#pseudo').fill('Alex'); await p.locator('#nom').fill('Ma partie'); await v('11b-pseudo'); await bouton(p, 'Commencer').click(); await bouton(p, 'Manche suivante').click(); await bouton(p, 'Manche suivante').click(); await bouton(p, 'Terminer').click(); await bouton(p, 'Victoire').click(); await bouton(p, 'Terminer et archiver').click();
  await bouton(p, 'Réunir les bilans').click(); assert.equal(await p.locator('#joueur').inputValue(), 'Alex'); await p.locator('#fichier').setInputFiles(fichier); await voir('Résultats compatibles'); await v('12-recu'); await bouton(p, 'Ajouter à ma partie').click();
  await voir('Victoire française'); await voir('Alex (toi)'); await v('13-commun'); await p.locator('.defile').evaluate((e) => { e.scrollTop = 500; }); await p.screenshot({ path: `${captures}fin-${w}-13b.png` });
  await bouton(p, 'Ajouter un joueur').click(); await bouton(p, 'Coller un code').click(); await p.locator('#code').fill('COH1.abc'); await v('14-code'); await bouton(p, 'Lire le code').click(); await voir('Ce bilan est illisible'); await v('15-refus');
  await p.goto(base + '#archives'); await voir('2 parties : 1 victoire, 1 défaite.'); await v('16-archives');
  await bouton(p, /^Ma partie/).click(); await bouton(p, 'Voir le bilan commun').click(); await bouton(p, 'Retirer Camille').click(); await bouton(p, 'Réunir les bilans').waitFor();
  await bouton(p, 'Reprendre', true).click(); await bouton(p, 'Manche suivante').waitFor(); await bouton(p, 'Terminer').click(); assert.equal(await bouton(p, 'Victoire').getAttribute('aria-pressed'), 'true'); await bouton(p, 'Terminer et archiver').click();
  await bouton(p, 'Supprimer', true).click(); await voir('Supprimer cette partie et son bilan ?'); await bouton(p, 'Supprimer', true).click(); await voir('1 partie : 1 défaite.');
});

// Compte Claude imité : même contrat que la capacité db (documents, instantanés, une écriture à la fois).
const compte = `{
  const D = globalThis.__docs = JSON.parse(localStorage.getItem('faux-compte') || '{}'), ecoutes = [];
  const snap = () => ({ docs: Object.entries(D).map(([id, d]) => ({ id, data: () => d })), metadata: { fromCache: false } });
  globalThis.__pousser = (id, d) => { D[id] = d; ecoutes.forEach((f) => f(snap())); };
  const col = { onSnapshot: (f) => { ecoutes.push(f); setTimeout(() => f(snap()), 50); return () => {}; }, doc: (id) => ({ set: async (d) => { await new Promise((r) => setTimeout(r, 20)); D[id] = d; localStorage.setItem('faux-compte', JSON.stringify(D)); ecoutes.forEach((f) => f(snap())); } }) };
  globalThis.claude = { use: async (n) => n === 'db' ? { collection: () => col } : { id: async () => 'moi' } };
}`;
test('parties gardées dans le compte, reprises sur un autre appareil', async () => {
  const p = await ouvrir({ script: compte }); await creer(p, 'Mir', 'France', 'Compte'); await p.locator('button.unite').first().click(); await bouton(p, 'Cohésion : retirer 1').click();
  await p.waitForFunction(() => Object.values(__docs).some((d) => d.partie && JSON.parse(d.partie).histo.length === 1));
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('cohesion')) localStorage.removeItem(k); }); // autre appareil : rien en local
  await p.goto(base + '#parties'); await p.reload(); await p.getByText('Compte', { exact: true }).waitFor(); await p.getByText('dans ton compte Claude').waitFor(); await bouton(p, /^Compte/).click();
  await p.evaluate(() => { const [id, d] = Object.entries(__docs)[0], x = JSON.parse(d.partie); x.manche = 7; x.modifie += 1000; __pousser(id, { modifie: x.modifie, partie: JSON.stringify(x) }); });
  await p.getByText('Manche 7', { exact: true }).waitFor();
  await p.goto(base + '#parties'); await bouton(p, /Renommer ou supprimer/).click(); await bouton(p, 'Supprimer', true).click(); await bouton(p, 'Supprimer', true).click();
  await p.waitForFunction(() => Object.values(__docs)[0].supprimee); await p.reload(); await p.getByText('Aucune partie en cours.').waitFor();
});
