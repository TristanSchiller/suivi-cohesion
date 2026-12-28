import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../app/js/partie.js';
import { escadronsDe, avecEscadrons, actions, etiquettes, deplacements, malus } from '../app/js/regles.js';

const lire = (f) => JSON.parse(readFileSync(new URL(`../app/donnees/${f}.json`, import.meta.url)));
const index = lire('batailles'), teugn = lire('teugn-hist-1809');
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
  assert.ok(cav.length > 20 && cav.every((t) => escadronsDe(t) >= 2)); assert.equal(escadronsDe(Object.values(T).find((t) => !t.cavalerie)), 0);
  const q = (t) => 2 + +t.A + +t.M + (t.C - 6) / 2, compte = [0, 1, 2, 3, 4, 4], res = [0, 0, 0, -1, 0, 1];
  for (const t of cav) for (const n of [1, 2, 3, 4, 5]) { // formule de Bareme_points_unites.md
    const x = avecEscadrons(t, n), attendu = q(t) * compte[n] * 1.5 * (t.C + res[n]) / t.C * (1 - 0.05 * t.fatigue) * 0.9275;
    assert.ok(Math.abs(x.points - attendu) < 1e-3, `${t.nom} ${t.niveau} ${n} : ${x.points} ${attendu}`); assert.equal(x.reserve, res[n]); assert.equal(escadronsDe(x), n);
    assert.equal(/Réserve/.test(x.regles), res[n] !== 0);
  }
  const existants = (a, b) => assert.ok(Math.abs(avecEscadrons(T[a], escadronsDe(T[b])).points - T[b].points) < 1e-3);
  existants('t5', 't131'); existants('t131', 't5'); existants('t49', 't85');
  assert.equal(avecEscadrons(cav[0], 6), cav[0]);
});
test('une partie garde les escadrons choisis, pion par pion', () => {
  const d = lire('auerstaedt-1806'), coches = { 'Wur·a': true, 'Wur·b': true };
  const p = M.creerPartie({ id: 'p', nom: 'x', bataille: d, nation: 'pr', corps: d.camps.pr.corps, types: d.types, coches, escadrons: { 'Wur·a': 3 } }), l = M.unitesDe(p).par;
  assert.equal(escadronsDe(l['Wur·a'].type), 3); assert.equal(escadronsDe(l['Wur·b'].type), 5);
  assert.equal(p.unites['Wur·a'].res, 0); assert.equal(p.unites['Wur·b'].res, 1);
  assert.equal(etiquettes({ ...p.unites['Wur·a'], pc: 1 }, l['Wur·a'].type)[0], 'Seuil de déroute');
});
