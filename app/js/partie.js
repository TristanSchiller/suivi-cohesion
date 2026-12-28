// État d'une partie. Fonctions pures : chaque changement rend une nouvelle partie, avec de quoi l'annuler.
import { seuilDeroute, avecEscadrons, FATIGUE_MAX } from './regles.js';

// Nombre d'actions que le joueur peut annuler.
const HISTORIQUE_MAX = 100;

/**
 * Unité en début de partie. pc : cohésion ; res : PC de réserve ; mun : munitions, null si elle ne tire pas ; mf : marqueurs de fatigue ;
 * st : 'ok', 'rout' (déroute) ou 'out' (éliminée) ; pend : PC perdus au tir, appliqués à la fin de la phase.
 * keep s'ajoute quand l'unité quitte le combat : sa cohésion d'avant, pour l'y ramener.
 */
export const etatNeuf = (type) => ({ pc: type.C, res: Math.max(0, type.reserve), mun: type.munitions, mf: 0, st: 'ok', pend: 0 });
/** Toutes les unités à la suite, chacune avec son corps, sa division, sa brigade et sa place : cle '0/1/2'. */
export const parcourir = (corps) => corps.flatMap((c, ic) => c.divisions.flatMap((d, id) => d.brigades.flatMap((b, ib) => b.unites.map((u) => ({ ...u, corps: c, division: d, brigade: b, cle: `${ic}/${id}/${ib}` })))));

/** La partie garde sa propre copie des unités : une correction des données ne casse pas une partie en cours. */
export function creerPartie({ id, nom, joueur = '', bataille, nation, corps, types, coches, niveaux = {}, escadrons = {}, date = Date.now() }) {
  const gardes = {}, unites = {};
  // garder retire les échelons vides ; un pion au nombre d'escadrons changé reçoit son propre type, « t12-4esc » par exemple.
  const garder = (l, cle, f) => l.map(f).filter((x) => x[cle].length);
  const ordre = garder(corps, 'divisions', (c) => ({ ...c, divisions: garder(c.divisions, 'brigades', (d) => ({ ...d, brigades: garder(d.brigades, 'unites', (b) => ({ ...b, unites: b.unites.filter((u) => coches[u.id]).map((u) => ({ ...u, type: (niveaux[u.id] || u.type) + (escadrons[u.id] ? `-${escadrons[u.id]}esc` : '') })) })) })) }));
  for (const u of parcourir(ordre)) {
    const { niveaux: _, ...type } = avecEscadrons(types[u.type.split('-')[0]], escadrons[u.id]);
    gardes[u.type] = type; unites[u.id] = etatNeuf(type);
  }
  return { v: 1, id, nom, joueur, bataille: { id: bataille.id, nom: bataille.nom, date: bataille.date }, nation, corps: ordre, types: gardes, unites, manche: 1, tir: false, histo: [], tours: [], modifie: date };
}

// Clé : l'ordre de bataille lui-même, que les changements ne copient pas. La liste est oubliée avec lui.
const INDEX = new WeakMap();
/** Unités dans l'ordre de bataille, avec leur type ; calculé une fois par ordre de bataille. */
export function unitesDe(p) {
  let l = INDEX.get(p.corps);
  if (!l) { l = parcourir(p.corps).map((u) => ({ ...u, type: p.types[u.type] })); l.par = Object.fromEntries(l.map((u) => [u.id, u])); INDEX.set(p.corps, l); }
  return l;
}

/** Date du changement, toujours plus récente que la précédente : la plus grande date gagne entre deux appareils. */
const dater = (p) => ({ ...p, modifie: Math.max(Date.now(), p.modifie + 1) });

/** Applique un changement { unites, manche, tir } et garde l'état d'avant dans l'historique. */
export function changer(p, texte, { unites = {}, ...reste }) {
  p = avecTours(p);
  const avant = { texte };
  if (Object.keys(unites).length) avant.unites = Object.fromEntries(Object.keys(unites).map((i) => [i, p.unites[i]]));
  for (const k of Object.keys(reste)) avant[k] = p[k];
  return dater({ ...p, ...reste, unites: { ...p.unites, ...unites }, histo: [...p.histo, avant].slice(-HISTORIQUE_MAX) });
}

/** Défait la dernière action. Une manche annulée sort aussi de la mémoire des manches. */
export function annuler(p) {
  if (!p.histo.length) return p;
  const { texte, unites = {}, ...reste } = p.histo.at(-1);
  const q = avecTours(p);
  return dater({ ...q, ...reste, tours: 'manche' in reste ? q.tours.slice(0, reste.manche - 1) : q.tours, unites: { ...p.unites, ...unites }, histo: p.histo.slice(0, -1) });
}

export const renommer = (p, nom) => dater({ ...p, nom });
export const nommerJoueur = (p, joueur) => dater({ ...p, joueur });

/** Change l'état d'une seule unité ; texte décrit l'action dans « Annuler ». */
const unite = (p, id, texte, etat) => changer(p, `${id}, ${texte}`, { unites: { [id]: { ...p.unites[id], ...etat } } });
/** Cohésion totale, réserve comprise. */
const total = (x) => x.pc + x.res;

/** Ce que les boutons − et + peuvent faire. */
export function bornes(p, id) {
  const x = p.unites[id], t = unitesDe(p).par[id].type, ok = x.st === 'ok', max = t.C + Math.max(0, t.reserve);
  return {
    cohesion: { moins: ok && total(x) - x.pend > 0, plus: ok && (p.tir ? x.pend > 0 : total(x) < max) },
    munitions: { moins: t.munitions !== null && x.mun > 0, plus: t.munitions !== null && x.mun < t.munitions },
    fatigue: { moins: x.mf > 0, plus: x.mf + t.fatigue < FATIGUE_MAX },
  };
}

/** Bouton − ou + d'un compteur. Pendant le tir, la cohésion perdue attend la fin de la phase. */
export function compter(p, id, quoi, d) {
  if (!bornes(p, id)[quoi][d < 0 ? 'moins' : 'plus']) return p;
  const x = p.unites[id], t = unitesDe(p).par[id].type;
  if (quoi === 'munitions') return unite(p, id, `munitions ${x.mun} → ${x.mun + d}`, { mun: x.mun + d });
  if (quoi === 'fatigue') return unite(p, id, `fatigue ${x.mf} → ${x.mf + d}`, { mf: x.mf + d });
  if (p.tir) return unite(p, id, d < 0 ? 'tir : 1 PC perdu en attente' : 'tir : 1 PC en attente retiré', { pend: x.pend - d });
  const n = total(x) + d; // la réserve se perd en premier et revient en dernier
  return unite(p, id, `cohésion ${total(x)} → ${n}`, { pc: Math.min(t.C, n), res: Math.max(0, n - t.C) });
}

const NOMS = { ok: 'retour au combat', rout: 'déroute', out: 'éliminée' };
/** Déroute et éliminée font tomber la cohésion à 0 ; le retour au combat rend les PC d'avant. */
export function changerStatut(p, id, st) {
  const x = p.unites[id]; if (x.st === st) return p;
  const garde = { pc: x.pc, res: x.res, pend: x.pend };
  return unite(p, id, NOMS[st], st === 'ok' ? { ...(x.keep || {}), st, keep: null } : { st, pc: 0, res: 0, pend: 0, keep: x.keep || garde });
}

/**
 * Note le résultat d'un test sur une unité, en une seule action annulable. pc, mun, mf : changements ; st : nouveau statut.
 * Rien n'est cru sur parole : les valeurs inconnues sont ignorées et chaque compteur garde ses limites. Rend p si rien ne change.
 */
export function noterResultat(p, id, demande) {
  const x = p.unites[id], t = unitesDe(p).par[id]?.type; if (!x || !t || p.arc || x.st === 'out') return p;
  const entier = (n) => Number.isInteger(n) ? n : 0, borner = (n, min, max) => Math.min(Math.max(n, min), Math.max(min, max)), { st } = demande || {};
  const pc = entier(demande?.pc), y = { ...x }, dit = [];
  if (t.munitions !== null && x.mun !== null) y.mun = borner(x.mun + entier(demande?.mun), 0, Math.max(t.munitions, x.mun));
  y.mf = borner(x.mf + entier(demande?.mf), 0, Math.max(FATIGUE_MAX - t.fatigue, x.mf));
  if (x.st === 'rout') { if (st === 'ok' && pc > 0) { Object.assign(y, { st: 'ok', pc: Math.min(pc, t.C), res: 0, pend: 0, keep: null }); dit.push(`ralliée à ${y.pc} PC`); } }
  else if (st === 'rout') { Object.assign(y, { st, pc: 0, res: 0, pend: 0, keep: { pc: x.pc, res: x.res, pend: x.pend } }); dit.push(NOMS.rout); }
  else if (pc < 0 && p.tir) { y.pend = Math.min(total(x), x.pend - pc); if (y.pend !== x.pend) dit.push(`${y.pend - x.pend} PC perdu${y.pend - x.pend > 1 ? 's' : ''} en attente`); }
  else if (pc && !p.tir) { const n = borner(total(x) + pc, 0, t.C + Math.max(0, t.reserve)); y.pc = Math.min(t.C, n); y.res = Math.max(0, n - t.C); if (n !== total(x)) dit.push(`cohésion ${total(x)} → ${n}`); }
  if (y.mun !== x.mun) dit.push(`munitions ${x.mun} → ${y.mun}`);
  if (y.mf !== x.mf) dit.push(`fatigue ${x.mf} → ${y.mf}`);
  return dit.length ? unite(p, id, dit.join(', '), y) : p;
}

/** Applique les pertes en attente, sur la réserve puis sur les PC. */
const encaisser = (x) => { const r = Math.min(x.res, x.pend); return { res: x.res - r, pc: Math.max(0, x.pc - (x.pend - r)), pend: 0 }; };
/** Total des PC perdus depuis le début de la phase de tir. */
export const pertesEnAttente = (p) => Object.values(p.unites).reduce((n, x) => n + x.pend, 0);
export const commencerTir = (p) => p.tir ? p : changer(p, 'début de la phase de tir', { tir: true });
/** Toutes les pertes s'appliquent ensemble, réserve d'abord. */
export function finirTir(p) {
  if (!p.tir) return p;
  const unites = {}, n = pertesEnAttente(p);
  for (const [id, x] of Object.entries(p.unites)) {
    if (x.pend) unites[id] = { ...x, ...encaisser(x) };
    // Sortie du combat pendant le tir : les pertes touchent la cohésion gardée pour son retour.
    else if (x.keep?.pend) unites[id] = { ...x, keep: encaisser(x.keep) };
  }
  return changer(p, `fin du tir${n ? `, –${n} PC` : ''}`, { unites, tir: false });
}
/** Unités au combat arrivées à leur seuil de déroute. */
export const auSeuil = (p) => unitesDe(p).filter((u) => p.unites[u.id].st === 'ok' && p.unites[u.id].pc <= seuilDeroute(u.type));
/** Passe à la manche suivante et note ce qui a changé pendant celle qui finit. Sans effet pendant le tir. */
export function mancheSuivante(p) {
  if (p.tir) return p;
  const q = changer(p, `manche ${p.manche} → ${p.manche + 1}`, { manche: p.manche + 1 });
  return { ...q, tours: [...q.tours, { ...ecart(q.tours, debutDe(q), q.unites), ms: tempsMesure(q) }] };
}

// Mémoire des manches ---------------------------------------------------------
// tours[k] : ce qui a changé pendant la manche k + 1, { u: { unité: [PC et réserve, statut] }, ms: temps mesuré à la fin de la manche }.
// { x: 1 } : manche dont on ne sait rien, dans une partie commencée avant que l'application garde cette mémoire.
/** État de départ de chaque unité, au format des tours : [PC et réserve, statut]. */
export const debutDe = (p) => Object.fromEntries(unitesDe(p).map((u) => [u.id, [u.type.C + Math.max(0, u.type.reserve), 'ok']]));
/** État des unités après ces manches. */
const rejouer = (tours, debut) => tours.reduce((e, t) => ({ ...e, ...(t.u || {}) }), debut);
/** Ce qui a changé depuis la dernière manche notée, seulement pour les unités concernées. */
function ecart(tours, debut, unites) {
  const e = rejouer(tours, debut), u = {};
  for (const [i, x] of Object.entries(unites)) if (e[i][0] !== total(x) || e[i][1] !== x.st) u[i] = [total(x), x.st];
  return { u };
}
/** Retrouve, à partir des actions annulables, les manches d'une partie commencée avant cette mémoire. */
export function avecTours(p) {
  if (p.tours) return p;
  const fins = {}; let u = p.unites;
  for (const h of [...p.histo].reverse()) { if ('manche' in h) fins[h.manche] = u; if (h.unites) u = { ...u, ...h.unites }; }
  const debut = debutDe(p), tours = [];
  for (let m = 1; m < p.manche; m++) tours.push(fins[m] ? ecart(tours, debut, fins[m]) : { x: 1 });
  return { ...p, tours };
}
/** État de chaque unité au début (0) puis à la fin de chaque manche ; null quand la manche est inconnue. */
export function etatsParManche(p) {
  const { tours } = avecTours(p), l = [debutDe(p)]; let e = l[0];
  for (const t of tours) { e = { ...e, ...(t.u || {}) }; l.push(t.x ? null : e); }
  l.push(Object.fromEntries(Object.entries(p.unites).map(([i, x]) => [i, [total(x), x.st]])));
  return l;
}

// Chronomètre -------------------------------------------------------------------
// chrono : { ms : temps déjà compté, on : heure du dernier départ, 0 en pause }. correction : temps ajouté ou retiré par le joueur.
// Une heure sans aucune action : l'application demande si la partie continuait.
export const OUBLI = 60 * 60000;
/** Temps compté par le chronomètre, en millisecondes ; t : heure actuelle. */
export const tempsMesure = (p, t = Date.now()) => p.chrono ? p.chrono.ms + (p.chrono.on ? Math.max(0, t - p.chrono.on) : 0) : 0;
/** Temps de jeu affiché : mesure et correction du joueur. */
export const tempsDe = (p, t) => Math.max(0, tempsMesure(p, t) + (p.correction || 0));
export const chronoMarche = (p) => !!p.chrono?.on;
/** Démarre ou met en pause. Pas dans l'historique : « Annuler » ne touche jamais au temps. */
export function basculerChrono(p, t = Date.now()) { return dater({ ...p, chrono: { ms: tempsMesure(p, t), on: chronoMarche(p) ? 0 : t } }); }
/** Temps écoulé sans aucune action, chronomètre en marche. */
export const inactivite = (p, t = Date.now()) => chronoMarche(p) ? Math.max(0, t - Math.max(p.modifie, p.chrono.on)) : 0;
/** Retour après un oubli : garde ou retire le temps sans action. */
export function trancherOubli(p, garder, t = Date.now()) {
  return dater(garder ? p : { ...p, chrono: { ms: Math.max(0, tempsMesure(p, t) - inactivite(p, t)), on: t } });
}
/** Fixe le temps de jeu total à ms. La mesure ne change pas, donc les temps par manche non plus. */
export const corrigerTemps = (p, ms) => dater({ ...p, correction: ms - tempsMesure(p) });

// Fin de partie -------------------------------------------------------------------
/** fin : résultat et note en préparation ; arc : la partie archivée { res, note, le }. */
export const preparerFin = (p, champ) => dater({ ...p, fin: { res: '', note: '', ...p.fin, ...champ } });
/** Archive la partie et arrête le chronomètre. Une partie reprise puis archivée de nouveau garde sa première date. */
export function archiver(p, t = Date.now()) {
  const q = avecTours(p), { res = '', note = '' } = p.fin || {};
  return dater({ ...q, chrono: p.chrono && { ms: tempsMesure(p, t), on: 0 }, arc: { res, note: note.trim(), le: p.fin?.le || t } });
}
/** Remet une partie archivée en cours ; son résultat et sa note restent préparés. */
export function reprendre(p) { const { arc, ...q } = p; return arc ? dater({ ...q, fin: arc }) : p; }
/** Ajoute le bilan d'un autre joueur ; un bilan plus récent de la même partie remplace l'ancien. */
export const ajouterBilan = (p, b) => dater({ ...p, autres: [...(p.autres || []).filter((x) => x.i !== b.i), b] });
/** Retire le bilan de la partie i. */
export const retirerBilan = (p, i) => dater({ ...p, autres: (p.autres || []).filter((x) => x.i !== i) });


/** Compte des unités, pour les listes de parties. Les statistiques complètes sont dans stats.js. */
export function bilan(p) {
  const l = Object.values(p.unites);
  return { unites: l.length, deroute: l.filter((x) => x.st === 'rout').length, eliminees: l.filter((x) => x.st === 'out').length };
}
/** « 10Lé·3 » devient « 10le3 ». */
export const normaliser = (s) => s.normalize('NFD').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
/** Recherche par identifiant, sans accents ni ponctuation ; ceux qui commencent par la saisie d'abord. */
export function chercher(p, saisie) {
  const q = normaliser(saisie), debut = (u) => (normaliser(u.id).startsWith(q) ? 0 : 1);
  return unitesDe(p).filter((u) => normaliser(u.id).includes(q)).sort((a, b) => debut(a) - debut(b));
}
/** Nom libre : « Toto » devient « Toto (2) » s'il est déjà pris. */
export function nomLibre(nom, pris) {
  const n = nom.trim(); if (!pris.includes(n)) return n;
  let k = 2; while (pris.includes(`${n} (${k})`)) k++;
  return `${n} (${k})`;
}
