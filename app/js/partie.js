// État d'une partie. Fonctions pures : chaque changement rend une nouvelle partie, avec de quoi l'annuler.
import { seuilDeroute, avecEscadrons, FATIGUE_MAX } from './regles.js';

const HISTORIQUE_MAX = 100;

export const etatNeuf = (type) => ({ pc: type.C, res: Math.max(0, type.reserve), mun: type.munitions, mf: 0, st: 'ok', pend: 0 });
export const parcourir = (corps) => corps.flatMap((c, ic) => c.divisions.flatMap((d, id) => d.brigades.flatMap((b, ib) => b.unites.map((u) => ({ ...u, corps: c, division: d, brigade: b, cle: `${ic}/${id}/${ib}` })))));

/** La partie garde sa propre copie des unités : une correction des données ne casse pas une partie en cours. */
export function creerPartie({ id, nom, bataille, nation, corps, types, coches, niveaux = {}, escadrons = {}, date = Date.now() }) {
  const gardes = {}, unites = {};
  const garder = (l, cle, f) => l.map(f).filter((x) => x[cle].length);
  const ordre = garder(corps, 'divisions', (c) => ({ ...c, divisions: garder(c.divisions, 'brigades', (d) => ({ ...d, brigades: garder(d.brigades, 'unites', (b) => ({ ...b, unites: b.unites.filter((u) => coches[u.id]).map((u) => ({ ...u, type: (niveaux[u.id] || u.type) + (escadrons[u.id] ? `-${escadrons[u.id]}esc` : '') })) })) })) }));
  for (const u of parcourir(ordre)) {
    const { niveaux: _, ...type } = avecEscadrons(types[u.type.split('-')[0]], escadrons[u.id]);
    gardes[u.type] = type; unites[u.id] = etatNeuf(type);
  }
  return { v: 1, id, nom, bataille: { id: bataille.id, nom: bataille.nom, date: bataille.date }, nation, corps: ordre, types: gardes, unites, manche: 1, tir: false, histo: [], modifie: date };
}

const INDEX = new WeakMap();
/** Unités dans l'ordre de bataille, avec leur type ; calculé une fois par ordre de bataille. */
export function unitesDe(p) {
  let l = INDEX.get(p.corps);
  if (!l) { l = parcourir(p.corps).map((u) => ({ ...u, type: p.types[u.type] })); l.par = Object.fromEntries(l.map((u) => [u.id, u])); INDEX.set(p.corps, l); }
  return l;
}

const dater = (p) => ({ ...p, modifie: Math.max(Date.now(), p.modifie + 1) });

/** Applique un changement { unites, manche, tir } et garde l'état d'avant dans l'historique. */
export function changer(p, texte, { unites = {}, ...reste }) {
  const avant = { texte };
  if (Object.keys(unites).length) avant.unites = Object.fromEntries(Object.keys(unites).map((i) => [i, p.unites[i]]));
  for (const k of Object.keys(reste)) avant[k] = p[k];
  return dater({ ...p, ...reste, unites: { ...p.unites, ...unites }, histo: [...p.histo, avant].slice(-HISTORIQUE_MAX) });
}

export function annuler(p) {
  if (!p.histo.length) return p;
  const { texte, unites = {}, ...reste } = p.histo.at(-1);
  return dater({ ...p, ...reste, unites: { ...p.unites, ...unites }, histo: p.histo.slice(0, -1) });
}

export const renommer = (p, nom) => dater({ ...p, nom });

const unite = (p, id, texte, etat) => changer(p, `${id}, ${texte}`, { unites: { [id]: { ...p.unites[id], ...etat } } });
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

const encaisser = (x) => { const r = Math.min(x.res, x.pend); return { res: x.res - r, pc: Math.max(0, x.pc - (x.pend - r)), pend: 0 }; };
export const pertesEnAttente = (p) => Object.values(p.unites).reduce((n, x) => n + x.pend, 0);
export const commencerTir = (p) => p.tir ? p : changer(p, 'début de la phase de tir', { tir: true });
/** Toutes les pertes s'appliquent ensemble, réserve d'abord. */
export function finirTir(p) {
  if (!p.tir) return p;
  const unites = {}, n = pertesEnAttente(p);
  for (const [id, x] of Object.entries(p.unites)) {
    if (x.pend) unites[id] = { ...x, ...encaisser(x) };
    else if (x.keep?.pend) unites[id] = { ...x, keep: encaisser(x.keep) };
  }
  return changer(p, `fin du tir${n ? `, –${n} PC` : ''}`, { unites, tir: false });
}
/** Unités au combat arrivées à leur seuil de déroute. */
export const auSeuil = (p) => unitesDe(p).filter((u) => p.unites[u.id].st === 'ok' && p.unites[u.id].pc <= seuilDeroute(u.type));
export const mancheSuivante = (p) => p.tir ? p : changer(p, `manche ${p.manche} → ${p.manche + 1}`, { manche: p.manche + 1 });

export function bilan(p) {
  const l = Object.values(p.unites);
  return { unites: l.length, deroute: l.filter((x) => x.st === 'rout').length, eliminees: l.filter((x) => x.st === 'out').length };
}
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
