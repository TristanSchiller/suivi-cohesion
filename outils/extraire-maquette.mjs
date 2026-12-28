// Produit app/donnees/ à partir de la maquette validée (fichier Main.dc.html), qui contient
// le dictionnaire d'ordres de bataille déjà mis en forme pour l'affichage.
// Usage : node outils/extraire-maquette.mjs chemin/Main.dc.html
// Le nombre d'escadrons est lu dans le nom du type (« Hussards, 4 esc. »).
// Ajouter une bataille = ajouter son identifiant dans BATAILLES, puis relancer.
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import { avecEscadrons } from '../app/js/regles.js';

const BATAILLES = ['AUERSTAEDT_1806', 'TEUGN_HIST_1809', 'MAIDA_1806', 'MIR_1812'];
// Un pion de cavalerie a 3 escadrons au moins. Les hussards n° 4 de Teugn-Hausen, 4 et 2 escadrons
// dans la maquette, sont donc partagés en 3 et 3 : le régiment garde ses 6 escadrons.
const PARTAGES = { TEUGN_HIST_1809: [['4Hus·a', '4Hus·b']] };
const sortie = new URL('../app/donnees/', import.meta.url);

const page = readFileSync(process.argv[2], 'utf8');
const debut = page.indexOf('\n', page.indexOf('data-dc-script')) + 1;
const script = page.slice(debut, page.indexOf('class Component', debut));
// Le script de la maquette est du contenu externe : il tourne dans un contexte vide, sans accès au disque.
const m = vm.runInNewContext(script + ';({ TYPES, LEVELS, CAMPS, SOURCES, SRC, OOB, oob, flat, sumPts })', Object.create(null), { timeout: 20000 });

// Un tour par bataille : écrit son fichier et ajoute sa ligne à index.
const index = [];
for (const [idCamp, nomCamp, liste] of m.CAMPS) for (const [id, nom, date, , etat, iso] of liste) {
  if (!BATAILLES.includes(id)) continue;
  const fichier = id.toLowerCase().replace(/_/g, '-'), types = {}, camps = {}, resume = {};
  // Ajoute un type d'unité et ses autres niveaux (ils se citent entre eux, donc noté avant d'être complété) ; rend sa clé, « t12 ».
  const typer = (t) => {
    const cle = 't' + t; if (types[cle]) return cle;
    const x = m.TYPES[t], niveaux = m.LEVELS[t];
    types[cle] = {
      nom: x.n, niveau: x.nv, points: x.pts, F: x.v[0], A: x.v[1], M: x.v[2], C: x.C,
      munitions: x.mun, fatigue: x.mod, reserve: x.res,
      mouvements: x.m.map(([n, cm, mf]) => ({ nom: n, cm, ...(mf ? { mf } : {}) })), charge: x.ch,
      formations: x.f, regles: x.r, icone: x.ic, lisere: x.lis,
      ...(x.na ? { nation: x.na } : {}), ...(x.bd ? { bandeau: x.bd } : {}), ...(x.ga ? { garde: true } : {}), ...(x.cav ? { cavalerie: true } : {}),
    };
    if (niveaux) types[cle].niveaux = niveaux.map(([n, y]) => ({ nom: n, type: typer(y) }));
    return cle;
  };
  // Type à 2 escadrons ramené à 3 : on repasse par le type à 4 escadrons, qui vaut le double au barème.
  const aTrois = (t) => avecEscadrons({ ...t, nom: t.nom.replace(/2 esc\.$/, '4 esc.'), points: t.points * 2 }, 3);
  const chefs = (g) => (g || []).map(([n, grade]) => ({ nom: n, grade }));
  // Partie commune à une armée, un corps et une division. chefs : nom et grade, voir RANG dans pions.js.
  const echelon = (x) => ({ nom: x.n, valeurs: x.s || '', chefs: chefs(x.g) });
  for (const nat of Object.keys(m.OOB[id])) {
    const o = m.oob(id, nat);
    camps[nat] = {
      armees: o.armies.map(echelon),
      corps: o.corps.map((c) => ({ ...echelon(c), divisions: c.divs.map((d) => ({ ...echelon(d), brigades: d.b.map((b) => ({ nom: b.n, chefs: chefs(b.g), unites: b.u.map((u) => ({ id: u.id, nom: u.name, ...(u.r ? { regiment: u.r } : {}), type: typer(u.t) })) })) })) })),
      sources: (m.SOURCES[id][nat] || []).map((i) => m.SRC[i]).map(([armee, etatDu, ecart, titre, url, note, commune]) => ({ armee, etatDu, ecart, titre, url, note, ...(commune ? { commune: true } : {}) })),
    };
  }
  // Une fois les camps complets : partages, pions à 2 escadrons, puis contrôle et totaux de chaque camp.
  const unites = (nat) => camps[nat].corps.flatMap((c) => c.divisions.flatMap((d) => d.brigades.flatMap((b) => b.unites)));
  for (const [a, b] of PARTAGES[id] || []) { const l = Object.keys(camps).flatMap(unites), petit = l.find((u) => u.id === b); l.find((u) => u.id === a).type = petit.type; }
  for (const cle of Object.keys(types)) if (/ 2 esc\.$/.test(types[cle].nom)) types[cle] = { ...aTrois(types[cle]), ...(types[cle].niveaux && { niveaux: types[cle].niveaux }) };
  for (const nat of Object.keys(camps)) {
    const us = unites(nat);
    if (new Set(us.map((u) => u.id)).size !== us.length) throw new Error(`${id} ${nat} : identifiant en double`);
    resume[nat] = { unites: us.length, points: us.reduce((n, u) => n + types[u.type].points, 0) };
  }
  writeFileSync(new URL(fichier + '.json', sortie), JSON.stringify({ id: fichier, nom, date, types, camps }, null, 1) + '\n');
  index.push({ id: fichier, nom, date, iso, campagne: nomCamp, etat, camps: resume });
}
// Batailles de la plus ancienne à la plus récente.
index.sort((a, b) => (a.iso < b.iso ? -1 : 1));
writeFileSync(new URL('batailles.json', sortie), JSON.stringify(index, null, 1) + '\n');
for (const b of index) console.log(b.nom, JSON.stringify(b.camps));
