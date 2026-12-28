// Parcours complet dans un vrai navigateur. CHROME=chemin/de/chrome npm run test:ecrans
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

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

async function ouvrir({ w = 390, h = 844, script } = {}) {
  const c = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 700 }), p = await c.newPage(), erreurs = [];
  if (script) await c.addInitScript(script);
  p.on('pageerror', (e) => erreurs.push(e.message)); p.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  p.verifier = async (nom) => { // rien ne dépasse en largeur, aucune erreur
    assert.equal(await p.evaluate(() => [...document.querySelectorAll('#app *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('svg') && !e.closest('.cartouche-titre')).map((e) => e.className || e.tagName).join()), '', nom + ' dépasse');
    assert.deepEqual(erreurs, []); await p.screenshot({ path: `${captures}${nom}.png` });
  };
  await p.goto(base); await p.getByText('Nouvelle partie').waitFor(); return p;
}
const bouton = (p, n, exact = false) => p.getByRole('button', { name: n, exact });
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
  await bouton(p, 'Quitter la partie').click(); await p.getByText('Manche 2 · 32 unités · 1 en déroute').waitFor();
  await bouton(p, /Renommer ou supprimer/).click(); await bouton(p, 'Renommer', true).click(); await p.locator('#nom').fill('<b>Tata</b>'); await p.locator('.dialogue [type=submit]').click(); await v('12-parties');
  await bouton(p, 'Accueil').click(); await bouton(p, 'Reprendre <b>Tata</b>').click(); await p.getByText('Manche 2', { exact: true }).waitFor();
  await p.goto(base + '#parties'); await bouton(p, /Renommer ou supprimer/).click(); await bouton(p, 'Supprimer', true).click(); await bouton(p, 'Supprimer', true).click(); await p.getByText('Aucune partie sauvegardée.').waitFor(); await p.reload(); await p.getByText('Aucune partie sauvegardée.').waitFor();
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
  await p.waitForFunction(() => Object.values(__docs)[0].supprimee); await p.reload(); await p.getByText('Aucune partie sauvegardée.').waitFor();
});
