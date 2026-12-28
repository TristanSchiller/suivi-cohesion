// Tests à résoudre : tir, mêlée et moral. Fonctions pures, sans affichage.
// Chacune reçoit s (les choix du joueur, voir NEUF) et u (l'unité, ou null sans unité choisie ; format décrit dans aide.js).
// Elle rend { titre, sous, blocs, total, res, pied, cartes, note, refus, avis } :
//   blocs : ce que le joueur règle, dans l'ordre. { titre, seg, cle, cols, remet } un choix ; { titre, opts } des cases ; { titre, pas } des compteurs ; { info, essai } un texte ;
//   res : [{ carte, effet, rouge }] ; note : { txt, d } changement à noter sur l'unité ; refus : pourquoi on ne peut pas le noter ; avis : rappel sans blocage.

/** Choix au départ d'un test. Les clés sont celles que les blocs modifient. */
export const NEUF = {
  arme: 'inf', f: 2, tpc: 6, form: 1, dist: 0, piece: 6, cible: 0, bouge: 0, on: {},
  role: 'att', at: 0, dt: 0, aa: 1, apc: 6, da: 1, dpc: 6, mform: 0, angle: 0, feuD: 0, feuA: 0, fort: 0, ca: 0, cd: 0,
  raison: 'vois', m: 2, mpc: 6, gen: 0,
};

/** Nombre avec son signe : « +2 », « –1 », « 0 ». */
export const sg = (n) => n > 0 ? '+' + n : n < 0 ? '–\u2060' + -n : '0';
const moitie = (pc) => Math.ceil(pc / 2);
const suite = (n) => n < 0 ? '– ' + -n : '+ ' + n;

// Tableau de tir : total à atteindre, effet.
const TIR = [[-99, 'Aucun effet'], [6, '–1 PC'], [12, '–2 PC'], [17, '–3 PC'], [21, 'Déroute'], [24, 'Unité détruite']];
// Distances du canon, en cm, puis malus sur l'infanterie et sur la cavalerie pour chaque distance.
const BANDES = { 6: ['0 à 30', '30 à 40', '40 à 50', '50 à 60'], 12: ['0 à 40', '40 à 50', '50 à 60', '60 à 75'] }, MALUS = { inf: [0, 0, -1, -2], cav: [0, -1, -2, -3] };
// Ce que l'unité a fait avant de tirer : effet sur le Feu et munitions dépensées.
// Deux versions de « n'a pas bougé » sont à l'essai : une fois la règle choisie, retirer la ligne de l'autre.
export const AVANT_TIR = [
  { id: 0, nom: 'n’a pas bougé', feu: 0, mun: 1 },
  { id: 2, nom: 'n’a pas bougé, à\u00a0tester', feu: 1, mun: 2 },
  { id: 1, nom: 'a bougé', feu: -1, mun: 1 },
];
// Raisons d'un test de moral. ok et ko : effet ; n : ce qu'on note, et quand ; opts : cases ; fixe : malus ; sansGen : le général ne compte pas.
export const RAISONS = [
  { k: 'vois', nom: 'Voisine en déroute', aide: 'Une unité à moins de 10 cm part en déroute ou est anéantie.', ok: 'Rien ne change', ko: '–1 PC', n: { txt: 'Raté : noter –1 PC', d: { pc: -1 } }, opts: [['garde', 'C’est une unité de la Garde', -1]] },
  { k: 'ral', nom: 'Ralliement', aide: 'À plus de 20 cm de l’ennemi, sous la moitié de sa cohésion ou en déroute.', ok: '+1 PC, –1 fatigue, plus d’action ce tour', ko: 'Rien ne change', n: { txt: 'Réussi : noter +1 PC, –1 fatigue', d: { pc: 1, mf: -1, st: 'ok' } }, opts: [['gend', 'Gendarmes à moins de 10 cm', 1], ['ordre', 'Alliée en bon ordre à moins de 5 cm', 1], ['ecran', 'Alliée entre l’unité et l’ennemi', 1], ['cav', 'Unité de cavalerie', 1]] },
  { k: 'mit', nom: 'Mitraille reçue', aide: 'Après chaque tir de mitraille, même sans perte.', ok: 'Rien ne change', ko: 'Recule de 10 cm', opts: [] },
  { k: 'car', nom: 'Carré à la hâte', aide: 'Contre une charge de cavalerie, pour 1 PA. Impossible depuis la formation en tirailleurs.', n: { txt: 'Noter +1 fatigue', d: { mf: 1 } }, opts: [['ligne', 'L’unité est en ligne', -1], ['tire', 'Elle a tiré cette manche', -2]] },
  { k: 'ctl', nom: 'Contrôle', aide: 'L’unité vient de mettre un ennemi en déroute en chargeant.', ok: 'Tient sa position : consolidation', ko: 'Poursuit, +1 fatigue', n: { txt: 'Raté : noter +1 fatigue', d: { mf: 1 } }, opts: [['imp', 'Règle Impétueux', -2]] },
  { k: 'feu', nom: 'Charge sous le feu', aide: 'L’unité a annoncé une charge et subit des pertes au tir.', ok: 'Rien ne change : elle charge', ko: 'Charge annulée', opts: [], essai: true },
  { k: 'ray', nom: 'Loin du brigadier', aide: 'L’unité tire ou charge à plus de 25 cm de son général de brigade.', ok: 'Rien ne change : elle agit', ko: 'Elle agit, mais –1 PC', n: { txt: 'Raté : noter –1 PC', d: { pc: -1 } }, opts: [] },
  { k: 'ble', nom: 'Général blessé', aide: 'L’unité est dans le rayon du général blessé.', ok: 'Rien ne change', ko: '–1 PC', n: { txt: 'Raté : noter –1 PC', d: { pc: -1 } }, opts: [], sansGen: true },
  { k: 'tue', nom: 'Général tué', aide: 'L’unité est dans le rayon du général tué.', ok: 'Rien ne change', ko: 'En déroute', n: { txt: 'Raté : noter la déroute', d: { st: 'rout' } }, opts: [], fixe: -2, sansGen: true },
];

/** Cartes (1 à 13) qui donnent chaque effet. mod : total sans la carte ; cran : lignes du tableau à remonter. */
export function lignes(mod, table, cran = 0) {
  const r = [];
  for (let c = 1; c <= 13; c++) {
    let i = 0; table.forEach((t, k) => { if (c + mod >= t[0]) i = k; });
    i = Math.max(0, i - cran);
    if (r.at(-1)?.i === i) r.at(-1).b = c; else r.push({ i, a: c, b: c });
  }
  return r.map(({ i, a, b }) => ({ carte: a === 1 && b === 13 ? 'Toutes les cartes' : 'Carte ' + (a === b ? a : a === 1 ? `1 à ${b}` : b === 13 ? `${a} et plus` : `${a} à ${b}`), effet: table[i][1], rouge: !/Aucun|parfait|Réussi/.test(table[i][1]) }));
}

// Morceaux de blocs. seg : [[valeur, nom, sous-titre]] ; cle : choix modifié dans s ; remet : autres choix remis à zéro.
const seg = (titre, items, cle, plus = {}) => ({ titre, cle, seg: items.map((x, i) => Array.isArray(x) ? x : [i, x]), ...plus });
const opts = (titre, l) => ({ titre, opts: l.map(([cle, nom, val, note]) => ({ cle, nom, val: typeof val === 'number' ? sg(val) : val, note })) });
const pas = (titre, l) => ({ titre, pas: l.map(([nom, cle, min, max]) => ({ nom, cle, min, max })) });
const SANS = 'Sans unité choisie', qui = (u) => u.detail ? `${u.nom}, ${u.detail}` : u.nom;
/** Raison pour laquelle l'unité ne fait rien d'autre que se rallier. */
const horsCombat = (u) => u?.statut === 'rout' ? 'Unité en déroute : elle ne peut que tenter un ralliement.' : u?.statut === 'out' ? 'Unité éliminée.' : '';

export function tir(s, u) {
  const o = (k, n) => s.on[k] ? n : 0, art = u?.arme === 'art', arme = !u ? s.arme : !art ? 'inf' : s.arme === 'mit' ? 'mit' : 'can', inf = arme === 'inf', mit = arme === 'mit', blocs = [];
  const avant = AVANT_TIR.find((a) => a.id === s.bouge) || AVANT_TIR[0], regle = (r) => !!u?.regles.includes(r);
  let F = s.f, pc = s.tpc, mod = avant.feu, cran = 0, avis = '';
  if (!u) blocs.push(seg('', [['inf', 'Infanterie'], ['can', 'Canon'], ['mit', 'Mitraille']], 'arme', { remet: { dist: 0, cible: 0, on: {} } }), pas('Le tireur', [['Feu', 'f', 0, 6], ['PC', 'tpc', 1, 9]]));
  else {
    const forme = u.feu[s.form] || u.feu[0]; F = forme.F; pc = forme.pc ?? u.pc;
    if (art) blocs.push(seg('', [['can', 'Canon'], ['mit', 'Mitraille']], 'arme', { vaut: arme, remet: { dist: 0, cible: 0, on: {} } }));
    else if (u.feu.length > 1) blocs.push(seg('Formation de l’unité', u.feu.map((x, i) => [i, x.nom, `F ${x.F}`]), 'form'));
    else blocs.push({ titre: '', info: `${forme.nom} seuls : Feu ${F}, avec ${pc} PC.` });
  }
  blocs.push(seg('Ce tour, il…', AVANT_TIR.map((a) => [a.id, a.nom, `${a.feu ? sg(a.feu) + '\u00a0Feu, ' : ''}–\u2060${a.mun}\u00a0munition${a.mun > 1 ? 's' : ''}`]), 'bouge'));
  if (inf) {
    const car = regle('Carabine rayée') || s.on.car;
    blocs.push(seg('Distance', [[0, car ? '0 à 12 cm' : '0 à 6 cm', '0'], [1, car ? '12 à 20 cm' : '6 à 12 cm', '–6']], 'dist'));
    blocs.push(seg('La cible', [[0, 'Infanterie', '0'], [1, 'Cavalerie en ligne', '+1'], [2, 'En tirailleurs', '1 cran de moins']], 'cible'));
    blocs.push(opts('', [['couv', 'Cible dans un village ou une forêt', -2], ['cuir', 'Cible avec la règle Cuirasse', -1], ['bois', 'L’unité tire depuis un bois', -1], ...(s.cible === 2 ? [['tt', 'Tirailleurs contre tirailleurs', -1]] : []), ['deux', 'Deux cibles à la fois', '1 cran de moins'], ...(u ? [] : [['car', 'Carabine rayée', '12 et 20 cm']])]));
    mod += (s.dist === 1 ? -6 : 0) + (s.cible === 1 ? 1 : 0) + o('couv', -2) + o('cuir', -1) + o('bois', -1) + (s.cible === 2 ? o('tt', -1) : 0); cran = (s.cible === 2 ? 1 : 0) + o('deux', 1);
  } else {
    const v = MALUS[s.cible === 4 ? 'cav' : 'inf'], piece = s.piece === 12 ? 12 : 6, courbe = regle('Tir courbe');
    if (!mit) { blocs.push(seg('Pièce', [[6, 'Canon de 6'], [12, 'Canon de 12']], 'piece'), seg('Distance en cm', BANDES[piece].map((b, i) => [i, b, sg(v[i])]), 'dist')); mod += v[s.dist] || 0; }
    else { F += 2; blocs.push({ titre: 'Distance', info: '15 cm au plus, en ligne de vue franche. Feu +2, déjà compté.' }); }
    blocs.push(seg('La cible', [[0, 'Colonne', '0'], [1, 'Ligne', '–1'], [2, 'Carré', '+1'], [3, 'Tiraill.', mit ? '–1' : '–1 cran'], [4, 'Cavalerie', '0']], 'cible'));
    blocs.push(opts('', [['flanc', 'Tir de flanc, sauf sur un carré', 1], ['couv', courbe ? 'Cible dans un village' : 'Cible dans un village ou une forêt', -2, courbe ? 'Tir courbe : pas de malus dans un bois' : ''], ...(mit ? [] : [['cb', 'Contre une batterie', -6]]), ...(regle('Shrapnel') ? [['shr', 'Shrapnel, à portée réduite', 1]] : []), ['deux', 'Deux cibles à la fois', '1 cran de moins']]));
    mod += ([0, -1, 1, mit ? -1 : 0, 0][s.cible] || 0) + (s.cible === 2 ? 0 : o('flanc', 1)) + o('couv', -2) + (mit ? 0 : o('cb', -6)) + (regle('Shrapnel') ? o('shr', 1) : 0); cran = (s.cible === 3 && !mit ? 1 : 0) + o('deux', 1);
    if (u && s.bouge === 1 && !regle('Pièce lourde') && !u.acheval) avis = 'Une batterie à pied ne tire pas après un déplacement, sauf de 2,5 cm à la prolonge.';
  }
  const T = F + moitie(pc) + mod;
  let refus = horsCombat(u), note = null;
  if (u && !refus) {
    if (u.interdits.tir) refus = u.interdits.tir;
    else if (u.munitions === null) refus = 'Cette unité ne tire pas.';
    else if (regle('Pièce lourde') && s.bouge === 1) refus = 'Pièce lourde : pas de tir le tour où elle a bougé.';
    else if (u.munitions < avant.mun) refus = u.munitions ? `Il reste ${u.munitions} munition : pas de tir à ${avant.mun} munitions.` : 'Plus de munitions.';
    else note = { txt: `Noter le tir : –${avant.mun} munition${avant.mun > 1 ? 's' : ''}`, d: { mun: -avant.mun } };
  }
  return { titre: 'Tir', sous: u ? `${qui(u)} tire` : SANS, blocs, total: `Carte ${suite(T)}`, res: lignes(T, TIR, cran), pied: `Feu ${F}, cohésion ${moitie(pc)} (${pc} PC ÷ 2), situation ${sg(mod)}${mit ? '. La cible teste ensuite son moral.' : ''}`, note, refus, avis };
}

export function melee(s, u) {
  const o = (k, n) => s.on[k] ? n : 0, blocs = [], att = !!u && u.arme !== 'art' && s.role === 'att', def = !!u && !att;
  // Formation de l'unité dans son rôle : { nom, A, Acav, bonus, carre } ; Acav : Assaut contre la cavalerie ; bonus : bonus de charge.
  const formes = u ? (att ? u.charge : u.defense) : [], forme = formes[s.mform] || formes[0];
  // Genre de chaque camp : 0 infanterie, 1 cavalerie, 2 artillerie.
  const GENRE = { inf: 0, cav: 1, art: 2 }, gA = att ? GENRE[u.arme] : s.at, gD = def ? GENRE[u.arme] : s.dt, cav = gA === 1, art = gD === 2;
  let A = s.aa, Ap = s.apc, D = s.da, Dp = s.dpc;
  const ennemi = (cles) => pas('Ses valeurs', [['Assaut', cles[0], -1, 9], ['PC', cles[1], 1, 9]]), choixForme = (t) => { if (formes.length > 1) blocs.push(seg(t, formes.map((f, i) => [i, f.nom, att ? `charge ${sg(f.bonus)}` : `A ${cav ? f.Acav : f.A}`]), 'mform')); };
  if (u && u.arme !== 'art') blocs.push(seg('', [['att', `${u.nom} charge`], ['def', `${u.nom} est chargée`]], 'role', { remet: { mform: 0, on: {}, ca: 0, cd: 0 } }));
  if (att) { choixForme('Sa formation'); blocs.push(seg('L’ennemi chargé', ['Infanterie', 'Cavalerie', 'Artillerie'], 'dt'), ennemi(['da', 'dpc'])); A = gD === 1 ? forme.Acav : forme.A; Ap = u.pc; }
  else if (def) { blocs.push(seg('L’ennemi qui charge', ['Infanterie en colonne', 'Cavalerie'], 'at'), ennemi(['aa', 'apc'])); choixForme(`Formation de ${u.nom}`); D = cav ? forme.Acav : forme.A; Dp = u.pc; }
  else blocs.push(seg('L’attaquant', ['Infanterie en colonne', 'Cavalerie'], 'at'), pas('', [['Assaut', 'aa', 0, 9], ['PC', 'apc', 1, 9]]), seg('Le défenseur', ['Infanterie', 'Cavalerie', 'Artillerie'], 'dt'), pas('', [['Assaut', 'da', -1, 9], ['PC', 'dpc', 1, 9]]));
  const defCav = gD === 1, bonus = s.on.sans || (def && forme.carre && cav) ? 0 : att ? forme.bonus : 2;
  blocs.push(seg('La charge arrive', [[0, 'De face', '0'], [1, 'De flanc', '+1'], [2, 'De dos', '+2']], 'angle'));
  blocs.push(opts('Pour l’attaquant', [['sans', 'Pas de bonus de charge', 'sans +2', 'Forêt, village, marais, gué, pont ou contre-charge' + (cav && !def ? ', ou carré' : '')], ['coord', 'Charge de brigade coordonnée', 1], ...(cav && gD === 0 ? [['lance', 'Lance, contre une infanterie en ligne', 1]] : [])]));
  const tirs = [[0, 'Non', '0'], [1, 'Infanterie', '+1'], [2, 'Artillerie', '+2']];
  blocs.push(seg('Le défenseur a subi un tir', tirs, 'feuD'), seg('L’attaquant a subi un tir', tirs, 'feuA'));
  blocs.push(opts('Pour le défenseur', [['haut', 'Sur un terrain élevé', 1], ...(defCav && cav ? [['arret', 'Cavalerie arrêtée', -2]] : [])]));
  blocs.push(seg('Sa fortification', [[0, 'Aucune', '0'], [1, 'Abattis', '+1'], [2, 'Redoute', '+2'], [3, 'Fort', '+3']], 'fort'));
  const a = A + moitie(Ap) + bonus + s.angle + s.feuD + o('coord', 1) + (cav && gD === 0 ? o('lance', 1) : 0) + (cav && art ? 3 : 0), d = D + moitie(Dp) + s.feuA + o('haut', 1) + (defCav && cav ? o('arret', -2) : 0) + s.fort;
  const nA = att ? u.nom : u ? 'L’ennemi' : 'L’attaquant', nD = def ? u.nom : u ? 'L’ennemi' : 'Le défenseur', refus = horsCombat(u) || (att && u.interdits.charge) || '';
  const r = { titre: 'Mêlée', sous: u ? qui(u) : SANS, blocs, refus, note: null, avis: '', cartes: { pretes: !!(s.ca && s.cd), noms: [att ? `Carte de ${u.nom}, qui charge` : u ? 'Carte de l’ennemi, qui charge' : 'Carte de l’attaquant', def ? `Carte de ${u.nom}, qui est chargée` : u ? 'Carte de l’ennemi, qui est chargé' : 'Carte du défenseur'] } };
  if (!r.cartes.pretes) return { ...r, total: 'Avant les cartes', res: [{ carte: nA + (u ? ', attaquant' : ''), effet: `Carte ${suite(a)}` }, { carte: nD + (u ? ', défenseur' : ''), effet: `Carte ${suite(d)}` }], pied: 'Révélez chacun une carte de votre main, puis entre les deux valeurs.' };
  // Écart, puis pertes : p à l'attaquant, q au défenseur. L'artillerie perd plus.
  const x = s.ca + a - s.cd - d, moyen = art ? -3 : -1, fort = art ? -6 : -2; let t = 'Attaque repoussée', p = 0, q = 0;
  if (x < 0) p = x === -1 ? -1 : -2; else if (x === 0) t = 'Égalité : départage au Moral'; else if (x > 2) { q = x <= 4 ? (cav ? -1 : 0) : x <= 6 ? moyen : fort; if (!cav) t = 'Défenseur poussé'; else if (x > 4) t = 'Attaque traversante'; }
  const place = x === 0 ? 'Le meilleur Moral l’emporte : ligne « 1 à 2 » pour l’attaquant, ou –1 PC à l’attaquant. À Moral égal, repoussée sans perte.' : /repouss/.test(t) ? 'L’attaquant s’arrête à 5 cm de sa cible.' : /poussé/.test(t) ? 'L’attaquant prend la place du défenseur, qui recule à 5 cm.' : 'L’attaquant traverse et s’arrête à 1 cm derrière.';
  if (u && !refus) { const perte = att ? p : q, l = [perte ? `${sg(perte)} PC` : '', att ? '+1 fatigue' : ''].filter(Boolean); if (l.length) r.note = { txt: `Noter sur ${u.nom} : ${l.join(', ')}`, d: { pc: perte, mf: att ? 1 : 0 } }; }
  return { ...r, total: `Écart ${sg(x)}`, res: [{ carte: t, effet: p ? `${sg(p)} PC attaquant` : q ? `${sg(q)} PC défenseur` : x === 0 ? '' : 'Sans perte', rouge: !!(p || q) }], pied: `${place} ${nA} : carte ${s.ca} ${suite(a)} = ${s.ca + a}. ${nD} : carte ${s.cd} ${suite(d)} = ${s.cd + d}.` };
}

export function moral(s, u) {
  const R = RAISONS.find((r) => r.k === s.raison) || RAISONS[0], pc = u ? u.pc : s.mpc, M = u ? u.M : s.m, blocs = [];
  blocs.push(seg('Pourquoi ?', RAISONS.map((r) => [r.k, r.nom]), 'raison', { cols: 3, remet: { on: {}, gen: 0 } }), { titre: '', info: R.aide, essai: R.essai });
  if (!u) blocs.push(pas('L’unité', [['Moral', 'm', 0, 6], ['PC', 'mpc', 0, 9]]));
  let mod = (R.fixe || 0) + (u?.malusMoral || 0);
  if (R.k === 'ral') { blocs.push(seg('Général qui rallie, à moins de 5 cm', [[0, 'Aucun', '0'], [1, 'Brigade', '+1'], [2, 'Division', '+2'], [3, 'Corps', '+3'], [4, 'En chef', '+4']], 'gen')); mod += s.gen; if (u?.arme === 'cav') mod += 1; }
  else if (!R.sansGen) { blocs.push(seg('Général', [[0, 'Aucun', '0'], [1, 'À moins de 5 cm', '+1'], [2, 'Attaché', '+2']], 'gen')); mod += Math.min(2, s.gen); }
  const l = [...R.opts.filter((y) => !(u && y[0] === 'cav')), ['coh', 'Brigade cohérente', 1]]; blocs.push(opts('Situation', l)); l.forEach(([k, , v]) => { if (s.on[k]) mod += v; });
  const T = M + pc + mod, car = R.k === 'car', bas = (t) => t[0].toLowerCase() + t.slice(1);
  const table = car ? [[-99, 'Désorganisée : en ligne'], [8, 'Imparfait : en colonne'], [12, 'Carré parfait']] : [[-99, `Raté : ${bas(R.ko)}`], [12, `Réussi : ${bas(R.ok)}`]];
  let refus = '', avis = '', note = u && R.n ? R.n : null;
  if (u && R.k === 'ral') {
    if (u.statut === 'out' || (u.statut === 'rout' && u.arme === 'art')) refus = u.statut === 'out' ? 'Unité éliminée.' : 'Une artillerie en déroute est retirée du jeu.';
    else if (!u.ralliement.permis) refus = `${pc} PC sur ${u.C} : le ralliement s’ouvre sous la moitié de la cohésion, ou en déroute.`;
    else if (u.tir) refus = 'Termine d’abord la phase de tir.';
    else if (u.statut === 'rout') note = { txt: 'Réussi : revient à 1 PC, –1 fatigue', d: R.n.d };
  } else refus = horsCombat(u) || (u && car && u.arme !== 'inf' ? 'Seule une infanterie forme le carré.' : u && car && u.regles.includes('Irréguliers') ? 'Une unité irrégulière ne forme pas le carré.' : '');
  if (u && !refus && R.k === 'vois' && u.regles.some((r) => /Garde$/.test(r))) avis = 'Une unité de la Garde ne teste pas quand une unité ordinaire voisine part en déroute.';
  return { titre: car ? 'Carré à la hâte' : R.k === 'ral' ? 'Ralliement' : 'Test de moral', sous: u ? qui(u) : SANS, blocs, total: `Carte ${suite(T)}`, res: lignes(T, table), pied: `Moral ${M}, cohésion ${pc} PC, situation ${sg(mod)}${car ? '' : '. Il faut 12 au total.'}`, note: refus ? null : note, refus, avis };
}
export const TESTS = { tir, melee, moral };
