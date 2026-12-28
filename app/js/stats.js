// Statistiques d'une partie, calculées depuis l'état des unités à la fin de chaque manche, et bilan commun de plusieurs joueurs.
import { unitesDe, etatsParManche, avecTours, tempsDe, tempsMesure } from './partie.js';

/** Somme d'une liste de nombres. */
const somme = (l) => l.reduce((a, b) => a + b, 0);

/**
 * Toutes les statistiques d'une partie. Dans etats, une unité vaut [PC et réserve, statut].
 * serie : cohésion totale au début puis à la fin de chaque manche, null si inconnue ; dure, perte : manche la plus dure et PC perdus ;
 * hors : unités hors de combat à la fin ; deroutes, rallies : nombre de passages en déroute et de ralliements ; perdues : éliminées ;
 * intactes : ni PC perdu, ni sortie du combat ; inconnues : manches dont on ne sait rien ; pct : cohésion conservée ;
 * groupes : pertes par corps, ou par division s'il n'y a qu'un corps (corps : false) ; temps, rythme : en millisecondes, au total et par manche.
 */
export function faits(p) {
  const us = unitesDe(p), E = etatsParManche(p), debut = E[0], fin = E.at(-1);
  const serie = E.map((e) => e && somme(Object.values(e).map((x) => x[0])));
  // Manche la plus dure : seulement entre deux manches connues.
  let dure = 0, perte = 0;
  for (let k = 1; k < serie.length; k++) if (serie[k] !== null && serie[k - 1] !== null && serie[k - 1] - serie[k] > perte) { perte = serie[k - 1] - serie[k]; dure = k; }
  // Unités hors de combat à la fin : manche où elles y sont passées ; tard : au plus tard cette manche-là.
  const hors = us.filter((u) => fin[u.id][1] !== 'ok').map((u) => {
    let m = E.length - 1, tard = false;
    for (let k = m - 1; k >= 0; k--) { if (!E[k]) { tard = true; continue; } if (E[k][u.id][1] === 'ok') break; m = k; tard = false; }
    return { id: u.id, st: fin[u.id][1], manche: m, tard, points: u.type.points };
  });
  // Déroutes et ralliements, comparés d'une manche connue à la suivante.
  const connus = E.filter(Boolean); let deroutes = 0, rallies = 0;
  for (const u of us) for (let k = 1; k < connus.length; k++) {
    const a = connus[k - 1][u.id][1], b = connus[k][u.id][1];
    if (b === 'rout' && a !== 'rout') deroutes++;
    if (a === 'rout' && b === 'ok') rallies++;
  }
  const groupes = new Map(), corps = p.corps.length > 1;
  for (const u of us) { const c = corps ? u.corps : u.division, g = groupes.get(c) || { nom: c.nom, avant: 0, perdu: 0 }; g.avant += debut[u.id][0]; g.perdu += debut[u.id][0] - fin[u.id][0]; groupes.set(c, g); }
  const tireurs = us.filter((u) => u.type.munitions !== null), mun0 = somme(tireurs.map((u) => u.type.munitions));
  return {
    manches: p.manche, unites: us.length, serie, dure, perte, hors, deroutes, rallies, corps,
    inconnues: avecTours(p).tours.filter((t) => t.x).length,
    perdues: hors.filter((h) => h.st === 'out').length,
    intactes: us.filter((u) => fin[u.id][0] >= debut[u.id][0] && connus.every((e) => e[u.id][1] === 'ok')).length,
    pct: Math.round(100 * serie.at(-1) / serie[0]),
    groupes: [...groupes.values()].map((g) => ({ ...g, pct: Math.round(100 * g.perdu / g.avant) })).sort((a, b) => b.pct - a.pct),
    points: Math.round(somme(us.map((u) => u.type.points))), pointsPerdus: Math.round(somme(hors.map((h) => h.points))),
    munitions: mun0 - somme(tireurs.map((u) => p.unites[u.id].mun)), munitions0: mun0,
    etats: { debut, fin }, temps: tempsDe(p), rythme: rythme(p),
  };
}
/** Durée de chaque manche, si le chronomètre a servi et que chaque manche est mesurée ; sinon []. */
function rythme(p) {
  const { tours } = avecTours(p), t = tours.map((x) => x.ms);
  if (!tempsMesure(p) || !tours.length || t.some((x) => x === undefined)) return [];
  // ms est le temps total à la fin d'une manche : la durée d'une manche est l'écart avec la précédente.
  return [...t, tempsMesure(p)].map((x, i) => Math.max(0, x - (i ? t[i - 1] : 0)));
}
/** { manche, ms }, ou null si la partie n'a qu'une manche ou qu'aucune n'atteint une minute. */
export const mancheLaPlusLongue = (l) => { const max = Math.max(0, ...l); return max >= 60000 && l.length > 1 ? { manche: l.indexOf(max) + 1, ms: max } : null; };

/** Bilan à échanger : seulement ce que le bilan commun affiche. */
/**
 * Les noms sont courts pour que le code à copier le soit aussi. Tout changement demande une nouvelle version v et un contrôle dans echange.js.
 * v : version ; i : identifiant de la partie ; b, nom : bataille ; n : nation ; j : pseudo ; r : résultat, V, I, D ou vide ;
 * m : manches ; t : temps de jeu en ms ; s : cohésion au début puis à chaque manche ; u : unités ; p, pp : points engagés et perdus ;
 * mu : [munitions tirées, munitions de départ] ; h : { manche : [unités sorties du combat] }.
 */
export function bilanDe(p, joueur) {
  const f = faits(p), h = {};
  for (const x of f.hors) (h[x.manche] ||= []).push(x.id);
  return { v: 1, i: p.id, b: p.bataille.id, nom: p.bataille.nom, n: p.nation, j: joueur.trim().slice(0, 30), r: p.arc?.res || '', m: p.manche, t: f.temps, s: f.serie, u: f.unites, p: f.points, pp: f.pointsPerdus, mu: [f.munitions, f.munitions0], h };
}

/** Réunit les bilans par camp. Le premier est celui du joueur ; son camp vient en tête. */
export function commun(bilans) {
  const manches = Math.max(...bilans.map((b) => b.m)), nations = [...new Set(bilans.map((b) => b.n))];
  const camps = nations.map((n) => {
    const l = bilans.filter((b) => b.n === n), S = (f) => somme(l.map(f));
    const debut = S((b) => b.s[0]) || 1;
    // Un joueur qui s'est arrêté avant les autres garde son dernier état.
    const serie = Array.from({ length: manches + 1 }, (_, k) => { const v = l.map((b) => k < b.s.length ? b.s[k] : b.s.at(-1)); return v.includes(null) ? null : 100 * somme(v) / debut; });
    const hors = Array.from({ length: manches + 1 }, (_, k) => l.flatMap((b) => b.h[k] || []));
    return { nation: n, joueurs: l, serie, hors, pct: Math.round(serie.at(-1)), unites: S((b) => b.u), points: S((b) => b.p), perdus: S((b) => b.pp), nbHors: somme(hors.map((x) => x.length)), premiere: hors.findIndex((x) => x.length), munitions: S((b) => b.mu[0]), munitions0: S((b) => b.mu[1]) };
  });
  // Seul le résultat du joueur compte : les autres peuvent l'avoir laissé vide.
  const [moi] = bilans, gagnant = moi.r === 'V' ? moi.n : moi.r === 'D' ? nations.find((n) => n !== moi.n) : '';
  return { manches, camps, gagnant, egalite: moi.r === 'I', temps: moi.t, joueurs: bilans.length };
}
