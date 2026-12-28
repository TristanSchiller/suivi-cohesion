import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../app/js/partie.js';
import { faits, bilanDe, commun, mancheLaPlusLongue } from '../app/js/stats.js';
import * as X from '../app/js/echange.js';
import { escadronsDe, avecEscadrons, actions, etiquettes, deplacements, malus } from '../app/js/regles.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../app/donnees/${f}.json`, import.meta.url)));
const index = lire('batailles'), teugn = lire('teugn-hist-1809');
// partie : partie d'essai avec les unités que garder accepte ; fois : répète n fois une action ; noms : actions interdites.
const partie = (d = teugn, nat = 'fr', garder = () => true, niveaux) => M.creerPartie({ id: 'p1', nom: 'Essai', bataille: d, nation: nat, corps: d.camps[nat].corps, types: d.types, niveaux, coches: Object.fromEntries(M.parcourir(d.camps[nat].corps).filter(garder).map((u) => [u.id, true])) });
const fois = (p, n, f) => { for (let i = 0; i < n; i++) p = f(p); return p; };
const noms = (l) => l.filter((y) => y.non).map((y) => y.nom);

test('chaque bataille donne une partie complète pour chaque camp', () => {
  assert.equal(index.length, 4);
  for (const b of index) { const d = lire(b.id); for (const nat of Object.keys(b.camps)) {
    const p = partie(d, nat), l = M.unitesDe(p);
    assert.equal(l.length, b.camps[nat].unites);
    assert.ok(Math.abs(l.reduce((n, u) => n + u.type.points, 0) - b.camps[nat].points) < 1e-6);
    assert.ok(JSON.stringify(p).length < 150_000, 'une partie doit tenir dans un document du compte');
  } }
});
test('seules les unités cochées sont gardées, au niveau choisi', () => {
  const u = M.parcourir(teugn.camps.fr.corps).find((x) => x.id === '3L·1'), conscrit = teugn.types[u.type].niveaux.find((n) => n.nom === 'Conscrits').type;
  const p = partie(teugn, 'fr', (x) => x.regiment === u.regiment, { '3L·1': conscrit });
  assert.ok(M.unitesDe(p).every((x) => x.regiment === u.regiment));
  assert.equal(p.unites['3L·1'].pc, 5); assert.equal(p.unites['3L·2'].pc, 6);
});
test('statuts de cohésion et leurs interdictions', () => {
  let p = partie(); const t = M.unitesDe(p).par['3L·1'].type, moins = (x) => M.compter(x, '3L·1', 'cohesion', -1);
  const attendu = [[5, null, []], [4, 'Ébranlé', ['Marche forcée']], [3, 'Déstabilisé', ['Marche forcée']], [2, 'Désorganisé', ['Marche forcée', 'Charge']], [1, 'Effondré', ['Marche forcée', 'Charge']], [0, 'Seuil de déroute', ['Marche forcée', 'Charge']]];
  for (const [pc, nom, non] of attendu) { p = moins(p); const x = p.unites['3L·1']; assert.equal(x.pc, pc); assert.equal(etiquettes(x, t)[0] ?? null, nom); assert.deepEqual(noms(actions(x, t)), non); }
  assert.equal(moins(p), p, 'jamais sous 0');
});
test('fatigue : modificateur, seuils 3, 4 et 5', () => {
  let p = partie(); const l = M.unitesDe(p).par['10Lé·1'].type, plus = (x) => M.compter(x, '10Lé·1', 'fatigue', 1);
  assert.equal(l.fatigue, -1);
  p = fois(p, 3, plus); assert.deepEqual(etiquettes(p.unites['10Lé·1'], l), []);
  p = plus(p); assert.deepEqual(noms(actions(p.unites['10Lé·1'], l)), ['Marche forcée']);
  p = plus(p); assert.deepEqual(etiquettes(p.unites['10Lé·1'], l), ['Ni MF ni charge', 'Moral –1']); assert.equal(malus(p.unites['10Lé·1'], l)[0].nom, 'Moral –1');
  p = plus(p); assert.deepEqual(noms(actions(p.unites['10Lé·1'], l)), ['Tir', 'Marche forcée', 'Charge']); assert.match(deplacements(p.unites['10Lé·1'], l).lignes[0].texte, /impossible/);
  assert.equal(plus(p), p, 'pas au-delà du niveau 5');
});
test('munitions à 0 : plus de tir', () => {
  const p = fois(partie(), 9, (x) => M.compter(x, '3L·1', 'munitions', -1));
  assert.equal(p.unites['3L·1'].mun, 0); assert.ok(noms(actions(p.unites['3L·1'], M.unitesDe(p).par['3L·1'].type)).includes('Tir'));
});
test('cavalerie à 3 escadrons : déroute à 1 PC', () => {
  const d = lire('auerstaedt-1806'), p0 = partie(d), u = M.unitesDe(p0).find((x) => x.type.reserve === -1);
  assert.equal(M.auSeuil(fois(p0, u.type.C - 1, (x) => M.compter(x, u.id, 'cohesion', -1)))[0].id, u.id);
});
test('tir : pertes en attente, réserve d’abord, tout s’annule', () => {
  const p0 = partie(teugn, 'au'), id = M.unitesDe(p0).find((u) => u.type.reserve === 2).id;
  let p = fois(M.commencerTir(p0), 3, (x) => M.compter(x, id, 'cohesion', -1));
  assert.deepEqual([p.unites[id].pc, p.unites[id].res, p.unites[id].pend], [6, 2, 3]);
  p = M.finirTir(p); assert.deepEqual([p.unites[id].pc, p.unites[id].res, p.unites[id].pend, p.tir], [5, 0, 0, false]);
  p = fois(p, 5, M.annuler); assert.deepEqual(p.unites, p0.unites); assert.equal(p.tir, false); assert.equal(p.histo.length, 0);
});
test('déroute pendant le tir : les pertes suivent au retour au combat', () => {
  let p = M.compter(M.commencerTir(partie()), '3L·1', 'cohesion', -1);
  p = M.finirTir(M.changerStatut(p, '3L·1', 'rout')); assert.equal(p.unites['3L·1'].pc, 0);
  p = M.changerStatut(M.changerStatut(p, '3L·1', 'out'), '3L·1', 'ok'); assert.equal(p.unites['3L·1'].pc, 5); assert.equal(p.unites['3L·1'].st, 'ok');
});
test('manche, historique limité, date toujours croissante', () => {
  let p = M.mancheSuivante(partie()); assert.equal(p.manche, 2); const m = p.modifie; p = M.annuler(p); assert.equal(p.manche, 1); assert.ok(p.modifie > m);
  assert.equal(fois(p, 130, M.mancheSuivante).histo.length, 100);
});
test('recherche et noms', () => {
  assert.deepEqual(M.chercher(partie(), '10le1').map((u) => u.id), ['10Lé·1']);
  assert.equal(M.chercher(partie(teugn, 'au'), 'ir7')[0].id, 'IR7·1');
  assert.equal(M.nomLibre('Toto', ['Toto', 'Toto (2)']), 'Toto (3)');
});

test('escadrons : points et Réserve du barème', () => {
  const T = Object.assign({}, ...index.map((b) => lire(b.id).types)), cav = Object.values(T).filter((t) => t.cavalerie);
  assert.ok(cav.length > 20 && cav.every((t) => escadronsDe(t) >= 3)); assert.equal(escadronsDe(Object.values(T).find((t) => !t.cavalerie)), 0);
  const q = (t) => 2 + +t.A + +t.M + (t.C - 6) / 2, compte = [0, 1, 2, 3, 4, 4], res = [0, 0, 0, -1, 0, 1];
  for (const t of cav) for (const n of [3, 4, 5]) { // formule de Bareme_points_unites.md
    const x = avecEscadrons(t, n), attendu = q(t) * compte[n] * 1.5 * (t.C + res[n]) / t.C * (1 - 0.05 * t.fatigue) * 0.9275;
    assert.ok(Math.abs(x.points - attendu) < 1e-3, `${t.nom} ${t.niveau} ${n} : ${x.points} ${attendu}`); assert.equal(x.reserve, res[n]); assert.equal(escadronsDe(x), n);
    assert.equal(/Réserve/.test(x.regles), res[n] !== 0);
  }
  const existants = (a, b) => assert.ok(Math.abs(avecEscadrons(T[a], escadronsDe(T[b])).points - T[b].points) < 1e-3);
  existants('t5', 't131'); existants('t131', 't5'); existants('t49', 't85');
  for (const n of [1, 2, 6]) assert.equal(avecEscadrons(cav[0], n), cav[0], 'de 3 à 5 escadrons seulement');
  const au = M.unitesDe(partie(teugn, 'au')).par; assert.equal(escadronsDe(au['4Hus·a'].type) + escadronsDe(au['4Hus·b'].type), 6);
});
test('une partie garde les escadrons choisis, pion par pion', () => {
  const d = lire('auerstaedt-1806'), coches = { 'Wur·a': true, 'Wur·b': true };
  const p = M.creerPartie({ id: 'p', nom: 'x', bataille: d, nation: 'pr', corps: d.camps.pr.corps, types: d.types, coches, escadrons: { 'Wur·a': 3 } }), l = M.unitesDe(p).par;
  assert.equal(escadronsDe(l['Wur·a'].type), 3); assert.equal(escadronsDe(l['Wur·b'].type), 5);
  assert.equal(p.unites['Wur·a'].res, 0); assert.equal(p.unites['Wur·b'].res, 1);
  assert.equal(etiquettes({ ...p.unites['Wur·a'], pc: 1 }, l['Wur·a'].type)[0], 'Seuil de déroute');
});

// Partie de référence : 3 manches, une déroute ralliée, une déroute, une unité éliminée.
const jouee = () => {
  let p = M.basculerChrono(partie(), 1000); const min = 60000;
  const manche = (q, t) => { const x = M.mancheSuivante(q); x.tours.at(-1).ms = t; return x; };
  p = fois(p, 2, (x) => M.compter(x, '3L·1', 'cohesion', -1)); p = M.changerStatut(p, '10Lé·2', 'rout'); p = manche(p, 10 * min);
  p = M.changerStatut(p, '10Lé·2', 'ok'); p = M.changerStatut(p, '3L·2', 'rout'); p = M.compter(p, '3L·1', 'munitions', -1); p = manche(p, 35 * min);
  p = M.changerStatut(p, '57L·1', 'out');
  return { ...p, chrono: { ms: 50 * min, on: 0 } };
};
test('statistiques : courbe, pertes, déroutes et temps', () => {
  const p = jouee(), f = faits(p), d = M.unitesDe(p).par, c = (id) => d[id].type.C + Math.max(0, d[id].type.reserve), t = f.serie[0];
  assert.deepEqual(f.serie, [t, t - 2 - c('10Lé·2'), t - 2 - c('3L·2'), t - 2 - c('3L·2') - c('57L·1')]);
  assert.deepEqual(f.hors.map((h) => [h.id, h.st, h.manche, h.tard]).sort(), [['3L·2', 'rout', 2, false], ['57L·1', 'out', 3, false]]);
  assert.deepEqual([f.deroutes, f.rallies, f.perdues, f.intactes, f.munitions, f.dure, f.inconnues], [2, 1, 1, 33 - 4, 1, 1, 0]);
  assert.deepEqual(f.rythme.map((x) => x / 60000), [10, 25, 15]); assert.deepEqual(mancheLaPlusLongue(f.rythme), { manche: 2, ms: 25 * 60000 });
  assert.equal(f.groupes.reduce((n, g) => n + g.perdu, 0), t - f.serie.at(-1)); assert.equal(f.pointsPerdus, Math.round(d['3L·2'].type.points + d['57L·1'].type.points));
});
test('partie commencée avant la mise à jour : manches retrouvées, puis complétées', () => {
  const { tours, chrono, ...vieille } = jouee(); assert.deepEqual(faits(vieille).serie, faits(jouee()).serie); assert.deepEqual(faits(vieille).hors, faits(jouee()).hors); assert.equal(faits(vieille).temps, 0);
  const suite = M.mancheSuivante(vieille); assert.equal(suite.tours.length, 3); assert.deepEqual(M.annuler(suite).unites, vieille.unites); assert.equal(M.annuler(suite).tours.length, 2);
  // Historique trop court : les manches oubliées sont dites inconnues, pas inventées.
  const courte = { ...vieille, histo: vieille.histo.slice(-1) }, f = faits(courte); assert.equal(f.inconnues, 2); assert.deepEqual(f.serie.slice(1, 3), [null, null]); assert.ok(f.hors.every((h) => h.manche === 3 && h.tard));
});
test('chronomètre : départ, pause, oubli, correction', () => {
  const p0 = partie(), min = 60000; assert.equal(p0.chrono, undefined, 'rien ne démarre à la création'); assert.equal(M.tempsDe(p0), 0);
  let p = { ...M.basculerChrono(p0, 1000), modifie: 1000 }; assert.equal(M.tempsDe(p, 1000 + 5 * min), 5 * min); assert.equal(M.inactivite(p, 1000 + 59 * min), 59 * min);
  const non = M.trancherOubli(p, false, 1000 + 90 * min); assert.equal(M.tempsDe(non, 1000 + 91 * min), min); assert.equal(M.tempsDe(M.trancherOubli(p, true), 1000 + 90 * min), 90 * min);
  p = M.basculerChrono(p, 1000 + 20 * min); assert.equal(M.tempsDe(p, 1000 + 400 * min), 20 * min); assert.equal(M.inactivite(p, 1000 + 400 * min), 0);
  p = M.corrigerTemps(p, 90 * min); assert.equal(M.tempsDe(p), 90 * min); assert.equal(M.tempsMesure(p), 20 * min);
  const f = M.archiver(M.preparerFin(p, { res: 'V', note: ' ok ' })); assert.deepEqual([f.arc.res, f.arc.note], ['V', 'ok']);
  const r = M.reprendre(f); assert.equal(r.arc, undefined); assert.equal(M.archiver(r).arc.le, f.arc.le); assert.equal(M.archiver(r).arc.note, 'ok');
});
test('échange : fichier, code coupé, contenus refusés', async () => {
  const p = M.archiver(M.preparerFin(jouee(), { res: 'V' })), autre = { ...M.archiver(M.preparerFin(partie(teugn, 'au'), { res: 'D' })), id: 'p2' }, b = bilanDe(autre, 'Camille'), code = await X.coder(b);
  assert.ok((await X.coder(bilanDe(p, 'Moi'))).length < 700); assert.deepEqual(await X.decoder(X.texteFichier(b, code)), b); assert.deepEqual(await X.decoder('Voici\n' + code.replace(/(.{40})/g, '$1\n ')), b);
  assert.equal(X.nomFichier(b), 'Teugn-Hausen Autriche Camille.txt'); assert.equal(X.nomFichier({ ...b, j: '../a<b>' }), 'Teugn-Hausen Autriche ab.txt');
  for (const x of ['', 'bonjour', code.slice(0, 60), 'COH1.AAAA', 'COH0.' + btoa(JSON.stringify({ ...b, n: 'constructor' }))]) assert.equal(await X.decoder(x), null);
  for (const x of [{ s: [1] }, { s: ['<b>', 1] }, { h: { 1: [{}] } }, { m: 1e9 }, { j: 'x'.repeat(31) }, { r: 'Z' }, { t: null }, { n: '__proto__' }]) assert.equal(X.verifier({ ...b, ...x }), null, JSON.stringify(x).slice(0, 40));
  assert.equal(X.refus(p, b), ''); assert.equal(X.refus(p, { ...b, b: 'mir-1812' }), 'bataille'); assert.equal(X.refus(p, bilanDe(p, '')), 'mien'); assert.equal(X.refus(p, null), 'illisible');
  assert.deepEqual(X.verifications(p, b).map((v) => v.ok), [true, false, true]); assert.equal(X.verifications(p, { ...b, r: 'V' })[2].ok, false);
});
test('bilan commun : camps réunis, alliés additionnés', () => {
  const p = M.archiver(M.preparerFin(jouee(), { res: 'D' })), a = bilanDe(p, ''), b = bilanDe({ ...M.archiver(partie(teugn, 'au')), id: 'x' }, 'B'), c = commun([a, b, { ...a, i: 'y', j: 'C' }]);
  assert.deepEqual(c.camps.map((k) => [k.nation, k.joueurs.length]), [['fr', 2], ['au', 1]]); assert.equal(c.gagnant, 'au'); assert.equal(c.camps[0].unites, 66); assert.equal(c.camps[0].pct, faits(p).pct); assert.equal(c.camps[0].nbHors, 4);
  assert.deepEqual(c.camps[1].serie, [100, 100, 100, 100], 'un joueur arrêté plus tôt garde son dernier état');
  assert.equal(M.retirerBilan(M.ajouterBilan(M.ajouterBilan(p, b), b), 'x').autres.length, 0);
});
test('le numéro affiché est celui de package.json', async () => {
  const { VERSION } = await import('../app/js/html.js'); assert.equal(VERSION, JSON.parse(readFileSync(new URL('../package.json', import.meta.url))).version);
});
