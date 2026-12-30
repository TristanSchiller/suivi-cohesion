// Aide de jeu : calculs, règles, et séparation d'avec le suivi des parties.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as M from '../app/js/partie.js';
import { pourAide } from '../app/js/pont-aide.js';
import { tir, melee, moral, lignes, NEUF, RAISONS, TESTS, AVANT_TIR } from '../app/aide/calculs.js';
import { PAGES, CHAPITRES, page, chercher, rappel } from '../app/aide/regles.js';
import { lireUnite } from '../app/aide/unite.js';
import * as E from '../app/aide/ecrans.js';
import { memo, manche } from '../app/aide/memos.js';

const app = new URL('../app/', import.meta.url), texte = (f) => readFileSync(new URL(f, app), 'utf8'), lire = (f) => JSON.parse(texte(`donnees/${f}.json`));
const partie = (b, nat) => { const d = lire(b); return M.creerPartie({ id: 'p1', nom: 'Essai', bataille: d, nation: nat, corps: d.camps[nat].corps, types: d.types, coches: Object.fromEntries(M.parcourir(d.camps[nat].corps).map((u) => [u.id, true])) }); };
const camps = lire('batailles').flatMap((b) => Object.keys(b.camps).map((n) => partie(b.id, n)));
const neuf = (o = {}) => ({ ...NEUF, on: {}, ...o });
const teugn = camps.find((p) => p.unites['10Lé·2']), avec = (p, id, etat) => ({ ...p, unites: { ...p.unites, [id]: { ...p.unites[id], ...etat } } });
const u10 = (etat = {}) => lireUnite(pourAide(avec(teugn, '10Lé·2', etat), '10Lé·2'));

// Séparation ----------------------------------------------------------------
/** Fichiers importés par un module, imports paresseux compris. */
const imports = (f) => [...texte(f).matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map((m) => new URL(m[1], new URL(f, app)).href.slice(app.href.length));
const modules = (d) => readdirSync(new URL(d, app)).filter((f) => f.endsWith('.js')).map((f) => d + f);
test('l’aide n’importe rien du suivi, et le suivi n’importe l’aide que par le pont, au moment de l’ouvrir', () => {
  for (const f of modules('aide/')) assert.ok(imports(f).every((i) => i.startsWith('aide/')), f);
  for (const f of modules('js/')) if (f !== 'js/pont-aide.js') assert.ok(imports(f).every((i) => i.startsWith('js/')), f);
  assert.deepEqual(imports('js/pont-aide.js').filter((i) => i.startsWith('aide/')), ['aide/aide.js']);
  assert.ok(!/from\s*'\.\.\/aide/.test(texte('js/pont-aide.js')), 'import paresseux seulement');
  assert.ok(!/localStorage/.test(modules('aide/').map(texte).join()), 'l’aide ne touche pas aux parties enregistrées');
});
test('tous les fichiers de l’application sont gardés pour le jeu hors connexion', () => {
  const sw = texte('sw.js'), liste = new Function(sw.slice(sw.indexOf('const FICHIERS'), sw.indexOf('// Installation')) + 'return FICHIERS')();
  for (const f of [...modules('js/'), ...modules('aide/'), 'aide/index.html', 'aide/style.css']) assert.ok(liste.includes(f), f);
  for (const f of liste.slice(1)) assert.ok(readFileSync(new URL(f, app)).length, f);
});
test('une unité illisible ou incomplète ne casse aucun test', () => {
  for (const x of [null, undefined, 3, 'x', {}, { nom: 'A' }, { nom: 'A', arme: 'char', pc: 3 }]) assert.equal(lireUnite(x), null);
  for (const arme of ['inf', 'cav', 'art']) { const u = lireUnite({ nom: 'A', arme, pc: 3, feu: 'x', charge: [null], regles: 4, interdits: null }); for (const t of Object.values(TESTS)) for (const role of ['att', 'def']) assert.ok(!/undefined|NaN/.test(JSON.stringify(t(neuf({ role, ca: 5, cd: 3 }), u)))); }
});

// Calculs ---------------------------------------------------------------------
test('chaque pion de chaque bataille donne des tests complets, dans tous ses états', () => {
  let n = 0;
  for (const p of camps) for (const v of M.unitesDe(p)) for (const etat of [{}, { pc: 1 }, { pc: 0, st: 'rout' }, { st: 'out', pc: 0 }, { mf: 4 }]) {
    const u = lireUnite(pourAide(avec(p, v.id, etat), v.id)); assert.ok(u, v.id); n++;
    const tests = [...['inf', 'mit'].flatMap((arme) => u.feu.map((_, form) => tir(neuf({ arme, form }), u))), ...['att', 'def'].flatMap((role) => [0, 1, 2].flatMap((mform) => [0, 1].map((at) => melee(neuf({ role, mform, at, dt: at, ca: 7, cd: 7 }), u)))), ...RAISONS.map((r) => moral(neuf({ raison: r.k }), u))];
    for (const t of tests) { const s = JSON.stringify(t); assert.ok(!/undefined|NaN/.test(s), v.id + s); assert.ok(!/undefined|NaN/.test(E.test({ t, s: neuf(), saisie: true })), v.id); if (etat.st) assert.ok(t.refus || (etat.st === 'rout' && u.arme !== 'art' && t.titre === 'Ralliement'), v.id); }
  }
  assert.ok(n > 500);
});
test('valeurs envoyées à l’aide : infanterie, cavalerie, artillerie', () => {
  const u = u10(); assert.deepEqual(u.feu.map((f) => [f.nom, f.F]), [['Colonne', 2], ['Ligne', 3], ['Carré', 2], ['Tiraill.', 2]]);
  assert.deepEqual(u.defense.map((f) => [f.nom, f.A, f.Acav]), [['Ligne ou colonne', 1, 1], ['Carré', 1, 6]]);
  const tous = camps.flatMap((p) => M.unitesDe(p).map((v) => pourAide(p, v.id)));
  for (const x of tous.filter((y) => y.arme === 'cav')) { assert.equal(x.munitions === null, !x.feu.length); assert.ok(x.charge.every((f) => f.bonus === 2)); assert.equal(x.charge.length, 2); }
  for (const x of tous.filter((y) => y.arme === 'art')) { assert.ok(x.interdits.charge); assert.equal(x.feu.length, 1); assert.ok(x.munitions > 0); }
  const masse = tous.find((x) => x.regles.includes('Masse')); assert.deepEqual(masse.defense.map((f) => f.nom), ['Ligne ou colonne', 'Carré', 'Masse']); assert.ok(masse.pc > masse.C, 'réserve comptée');
});
test('tir : carte + Feu + moitié des PC, munitions et trois choix avant le tir', () => {
  const r = tir(neuf(), u10()); assert.equal(r.total, 'Carte + 6'); assert.deepEqual(r.res.map((x) => x.effet), ['–1 PC', '–2 PC', '–3 PC']); assert.deepEqual(r.note.d, { mun: -1 });
  assert.equal(AVANT_TIR.length, 3); const t2 = tir(neuf({ bouge: 2 }), u10()); assert.equal(t2.total, 'Carte + 7'); assert.deepEqual(t2.note.d, { mun: -2 });
  assert.match(tir(neuf({ bouge: 2 }), u10({ mun: 1 })).refus, /Il reste 1 munition/); assert.equal(tir(neuf(), u10({ mun: 0 })).refus, 'Plus de munitions.');
  assert.match(tir(neuf(), u10({ mf: 6 })).refus, /fatigue 5/);
  const lourde = camps.flatMap((p) => M.unitesDe(p).map((v) => pourAide(p, v.id))).find((x) => x.regles.includes('Pièce lourde')); assert.match(tir(neuf({ bouge: 1 }), lireUnite(lourde)).refus, /Pièce lourde/);
});
test('chaque carte de 1 à 13 donne un seul effet', () => {
  for (let m = -12; m < 25; m++) for (const cran of [0, 1, 2]) { const l = lignes(m, [[-99, 'Aucun effet'], [6, 'a'], [12, 'b']], cran); assert.ok(l.length >= 1 && l.length <= 3); assert.match(l[0].carte, /^(Carte 1|Toutes)/); assert.match(l.at(-1).carte, /(et plus|Toutes les cartes|13)$/); }
});
test('mêlée : cartes à révéler, puis résultat à noter ; le carré annule la charge de cavalerie', () => {
  assert.equal(melee(neuf(), u10()).total, 'Avant les cartes'); assert.equal(melee(neuf(), u10()).note, null);
  assert.deepEqual(melee(neuf({ ca: 1, cd: 13 }), u10()).note.d, { pc: -2, mf: 1 });
  const v = (mform) => melee(neuf({ role: 'def', at: 1, mform }), u10()).res.map((x) => x.effet); assert.deepEqual(v(0), ['Carte + 6', 'Carte + 4']); assert.deepEqual(v(1), ['Carte + 4', 'Carte + 9']);
  assert.match(melee(neuf(), u10({ pc: 2 })).refus, /Charge : impossible/); assert.equal(melee(neuf({ role: 'def' }), u10({ pc: 2 })).refus, '');
});
test('moral et ralliement', () => {
  assert.equal(moral(neuf(), u10()).total, 'Carte + 8'); assert.match(moral(neuf({ raison: 'ral' }), u10()).refus, /6 PC sur 6/);
  assert.deepEqual(moral(neuf({ raison: 'ral' }), u10({ pc: 2 })).note.d, { pc: 1, mf: -1, st: 'ok' }); assert.match(moral(neuf({ raison: 'ral' }), u10({ pc: 0, st: 'rout' })).note.txt, /revient à 1 PC/);
});

// Noter -----------------------------------------------------------------------
test('un résultat se note en une seule action, dans les limites, et s’annule en une fois', () => {
  const id = '10Lé·2', f = (p, d) => M.noterResultat(p, id, d), x = (p) => p.unites[id];
  let q = f(teugn, { pc: -2, mf: 1 }); assert.deepEqual([x(q).pc, x(q).mf, q.histo.length], [4, 1, 1]); assert.equal(q.histo[0].texte, '10Lé·2, cohésion 6 → 4, fatigue 0 → 1'); assert.deepEqual(M.annuler(q).unites, teugn.unites);
  for (const d of [null, {}, { pc: 'x' }, { pc: NaN, mun: Infinity }, { pc: 3 }, { mf: -4 }, { st: 'ok' }, { st: 'roi' }]) assert.equal(f(teugn, d), teugn, JSON.stringify(d));
  assert.equal(M.noterResultat(teugn, 'inconnue', { pc: -1 }), teugn); assert.equal(f({ ...teugn, arc: {} }, { pc: -1 }).unites, teugn.unites);
  q = f(teugn, { pc: -50, mun: -50, mf: 50 }); assert.deepEqual([x(q).pc, x(q).mun, x(q).mf], [0, 0, 6]);
  q = f(M.commencerTir(teugn), { pc: -2 }); assert.deepEqual([x(q).pc, x(q).pend], [6, 2]); assert.equal(x(M.finirTir(q)).pc, 4);
  q = f(teugn, { st: 'rout' }); assert.equal(x(q).st, 'rout'); assert.equal(x(M.changerStatut(q, id, 'ok')).pc, 6);
  q = f(q, { pc: 1, mf: -1, st: 'ok' }); assert.deepEqual([x(q).st, x(q).pc, x(q).keep], ['ok', 1, null]);
  const aut = camps.find((p) => M.unitesDe(p).some((u) => u.type.reserve === 2)), r = M.unitesDe(aut).find((u) => u.type.reserve === 2); q = M.noterResultat(aut, r.id, { pc: -1 }); assert.deepEqual([q.unites[r.id].pc, q.unites[r.id].res], [r.type.C, 1]);
});

// Règles ------------------------------------------------------------------------
test('toutes les pages, tous les liens et tous les chapitres s’ouvrent', () => {
  assert.equal(PAGES.filter((p) => !p.lien).length, 72); assert.equal(new Set(PAGES.map((p) => p.id)).size, PAGES.length);
  const ouvre = (v) => { const [q, ...r] = v.split('-'); return q === 'regle' ? page(r.join('-')) : q in TESTS || q === 'manche' || memo(q); };
  for (const p of PAGES) { assert.ok(CHAPITRES.some((c) => c[0] === p.ch), p.id); if (p.lien) assert.ok(ouvre(E.versDe(p.lien)), p.lien); else assert.ok(!/undefined|\{\w+\}|\*\*/.test(E.article(p.id)), p.id); for (const b of p.b) if (b.go) assert.ok(ouvre(E.versDe(b.go.vers)), `${p.id} : ${b.go.vers}`); }
  for (const c of CHAPITRES) assert.ok(E.chapitre(c[0])); assert.equal(E.article('rien'), undefined); assert.equal(E.chapitre('rien'), undefined); assert.equal(memo('constructor'), undefined);
  for (let n = 0; n < 8; n++) assert.ok(manche(n)); assert.equal(manche(0).split('class="phase"').length - 1, 7);
});
test('recherche, et rappel de chaque règle spéciale des pions', () => {
  assert.equal(chercher('foret')[0].nom.toLowerCase().includes('forêt') || chercher('foret').length > 3, true); assert.equal(chercher('CARRÉ')[0].n, 0); assert.equal(chercher('zzzz').length, 0); assert.ok(chercher('').length > 70);
  const noms = new Set(camps.flatMap((p) => M.unitesDe(p).flatMap((u) => pourAide(p, u.id).regles))); assert.ok(noms.size > 10);
  for (const n of noms) { const r = rappel(n); assert.ok(r, n); assert.ok(page(r.vers.replace('regle-', '')), n); }
  assert.equal(rappel('Rien de tel'), null);
});
