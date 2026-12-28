// Lit textes.js et en fait des pages : { id, ch, t, s, b, txt } ; b : liste de blocs, un par morceau de texte (voir TYPES dans ecrans.js).
import TEXTE from './textes.js';

const MARQUES = { v: 'À valider', t: 'À tester', p: 'Proposition', c: 'Ton choix' };
/** Espaces insécables : « 5 cm » et « 2 PC » ne se coupent pas en fin de ligne, ni un signe moins et son nombre. */
export const lier = (t) => t.replace(/(\d) (cm|PC|PA|%)(?![\wÀ-ÿ])/g, '$1\u00a0$2').replace(/« /g, '«\u00a0').replace(/ ([»:;?!])/g, '\u00a0$1').replace(/–(?=\d)/g, '–\u2060');
/** Un morceau de texte : { x, g, b, choix } ; g : début en gras ; b : mention ; choix : la mention est un choix fait, pas une question. */
function morceau(s) {
  let x = s.trim(); const o = {}, m = /\{(\w+)\}/.exec(x);
  if (m) { o.b = MARQUES[m[1]] || `À trancher, n° ${m[1].slice(1)}`; o.choix = m[1] === 'c'; x = (x.slice(0, m.index).trimEnd() + ' ' + x.slice(m.index + m[0].length).trimStart()).trim().replace(' .', '.'); }
  const g = /^\*\*(.+?)\*\*\s*(.*)$/.exec(x); if (g) { o.g = lier(g[1].trim()); x = g[2]; }
  o.x = lier(x); return o;
}
function lire(texte) {
  const pages = []; let a = null, tab = null;
  for (const l of texte.split('\n')) {
    if (!l.startsWith('|')) tab = null;
    if (!l.trim()) continue;
    if (l.startsWith('## ')) {
      const [ch, id, t, sous] = l.slice(3).split('|'), s = morceau(sous);
      a = { id, ch, t: lier(t), s: s.x, b: [] }; pages.push(a); if (s.b) a.b.push({ p: { x: '', b: s.b, choix: s.choix } });
    } else if (l.startsWith('+ ')) { const [ch, lien, t, s] = l.slice(2).split('|'); pages.push({ id: lien + ch, ch, t, s, lien, b: [] }); }
    else if (l.startsWith('# ')) a.b.push({ h: morceau(l.slice(2)) });
    else if (l.startsWith('= ')) a.b.push({ f: lier(l.slice(2)) });
    else if (l.startsWith('@')) a.b.push({ z: true });
    else if (l.startsWith('> ')) { const [vers, nom] = l.slice(2).split('|'); a.b.push({ go: { vers, nom } }); }
    else if (l.startsWith('- ')) { if (!a.b.at(-1)?.li) a.b.push({ li: [] }); a.b.at(-1).li.push(morceau(l.slice(2))); }
    else if (l.startsWith('|')) { const tete = l.startsWith('|!'); if (!tab) { tab = []; a.b.push({ tab }); } tab.push({ tete, c: l.slice(tete ? 2 : 1).split('|').map(morceau) }); }
    else a.b.push({ p: morceau(l) });
  }
  for (const p of pages) p.txt = p.b.flatMap((b) => [b.h, b.p, ...(b.li || []), ...(b.tab || []).flatMap((r) => r.c)].filter(Boolean).map((m) => `${m.g || ''} ${m.x}`).concat(b.f || [])).join(' ');
  return pages;
}
export const PAGES = lire(TEXTE);
export const page = (id) => PAGES.find((p) => p.id === id && !p.lien);

/** Chapitres : numéro, titre, sous-titre, optionnel. Le glossaire n'a pas de numéro. */
export const CHAPITRES = [['I', 'Préparation de la partie', 'Déploiement, leurres, initiative'], ['II', 'Déroulement de la partie', 'Manche, activation, tir, charge, moral'], ['III', 'Cohésion et fatigue', 'Statuts, niveaux, récupération'], ['IV', 'Terrain et mouvements', 'Terrains, zones, ligne de vue, empilement'], ['V', 'Généraux', 'Ordres, aides de camp, blessures'], ['VI', 'Unités', 'Formations, munitions, génie, règles spéciales'], ['VII', 'Météo, crépuscule et nuit', 'Cartes, effets, fumée', true], ['VIII', 'Victoire', 'Objectifs, destruction, Moral d’armée'], ['X', 'Campagne', 'Fatigue et cohésion entre batailles', true], ['G', 'Glossaire', 'Les termes et les abréviations']];
export const nomChapitre = (ch) => { const c = CHAPITRES.find((x) => x[0] === ch); return ch === 'G' ? c[1] : `${ch}. ${c[1]}`; };

// Tests et aide-mémoire trouvés par la recherche : titre, genre, adresse, mots en plus.
const AIDES = [
  ['Carré à la hâte', 'Test à résoudre', 'moral-car', 'carre carré hate cavalerie charge'], ['Déroulé de la manche', 'Aide-mémoire', 'manche', 'manche phase tour'], ['Cohésion et fatigue', 'Aide-mémoire', 'etats', 'cohesion fatigue statut'], ['Commandement', 'Aide-mémoire', 'commandement', 'pa cout general commandement'],
  ['Tir', 'Test à résoudre', 'tir', 'tir feu fusil portee munitions'], ['Mêlée', 'Test à résoudre', 'melee', 'melee charge assaut'], ['Ralliement', 'Test à résoudre', 'moral-ral', 'ralliement moral deroute'], ['Distances et portées', 'Aide-mémoire', 'distances', 'portee distance mouvement tir charge reconnaissance'], ['Terrains', 'Aide-mémoire', 'terrains', 'foret bois champs terrain ville colline'],
];
const nu = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u2060]/g, '').replace(/\u00a0/g, ' ');
/** Recherche sans accents : titres d'abord, puis intertitres et premières cellules, puis texte. Rend [{ nom, sous, vers }]. */
export function chercher(saisie) {
  const q = nu(saisie.trim()), r = [];
  for (const [nom, sous, vers, mots] of AIDES) { const t = nu(nom).includes(q); if (t || nu(mots).includes(q)) r.push({ nom, sous, vers, n: t ? 0 : 2 }); }
  for (const p of PAGES) {
    if (p.lien) continue;
    const sous = nomChapitre(p.ch), vers = 'regle-' + p.id;
    if (nu(p.t).includes(q)) { r.push({ nom: p.t, sous, vers, n: 0 }); continue; }
    const h = p.b.flatMap((b) => b.h ? [b.h.x] : b.tab ? b.tab.filter((l) => !l.tete).map((l) => l.c[0].x) : b.li ? b.li.filter((i) => i.g).map((i) => i.g.replace(/[\s:,]+$/, '')) : []).find((x) => nu(x).includes(q));
    if (h) r.push({ nom: h, sous: p.ch === 'G' ? sous : `${sous} : ${p.t}`, vers, n: 1 });
    else if (nu(p.s + ' ' + p.txt).includes(q)) r.push({ nom: p.t, sous, vers, n: 3 });
  }
  return r.sort((x, y) => x.n - y.n);
}

// Rappels courts ouverts depuis une fiche d'unité : ceux qui en disent plus que la page « Règles spéciales », ou qui n'y sont pas.
const RAPPELS = [
  [/^Tirailleurs$/, 'Peut prendre la formation en tirailleurs, sans malus en forêt ni dans les champs. Pas de carré à la hâte depuis cette formation. Un bataillon léger détache jusqu’à 3 pions, à 15 cm au plus. Chaque pion prend 1 PC à l’unité et le rend quand il revient.', 'tirailleurs'],
  [/^Flanqueurs$/, 'Peut prendre la formation en flanqueurs, sans malus de mouvement en forêt, champs ou zone urbaine. Le pion détaché avance jusqu’à 20 cm devant son régiment. Il prend 1 PC à l’unité, 2 pour une élite, et le rend quand il revient.', 'flanqueurs'],
  [/^Volée$/, 'En ligne, le Feu gagne 2 au lieu de 1. C’est déjà compté dans les valeurs de l’unité.', 'infanterie'],
  [/^Carré \+4$/, 'En carré, l’Assaut contre la cavalerie gagne 4 au lieu de 5. C’est déjà compté dans les valeurs de l’unité.', 'infanterie'],
  [/^(Kriegsstand|Réserve \+?\d)/, 'Des PC de réserve s’ajoutent à la cohésion et se perdent en premier. Ils ne comptent pas pour la moitié de la cohésion.', 'cohesion'],
  [/^Réserve –/, 'L’unité part en déroute avant 0 : son seuil est indiqué sous sa cohésion.', 'cohesion'],
];
/** Rappel d'une règle spéciale : { titre, texte, vers }, ou null si rien n'est écrit sur elle. */
export function rappel(nom) {
  const r = RAPPELS.find(([re]) => re.test(nom)); if (r) return { titre: nom, texte: r[1], vers: 'regle-' + r[2] };
  const base = (x) => nu(x).replace(/\s*\(.*$/, ''), l = page('speciales')?.b.flatMap((b) => b.tab || []).find((x) => base(x.c[0].x) === base(nom));
  return l ? { titre: nom, texte: l.c[1].x + '.' + (l.c[0].b ? ` (${l.c[0].b}.)` : ''), vers: 'regle-speciales' } : null;
}
