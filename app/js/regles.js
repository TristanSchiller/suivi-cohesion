// RÈGLES DU JEU (v1.1, encore en relecture).
// Pour changer un effet, il suffit de changer sa valeur dans REGLES : tous les écrans suivent.
export const REGLES = {
  // Une ligne par niveau de fatigue, de 0 à 5.
  // mvt : mouvement en % (-25 pour un quart en moins) ; mf : marche forcée permise ; ch : charge permise ;
  // moral : malus ; agir : l'unité peut agir.
  fatigue: [
    { mvt: 0, mf: true, ch: true, moral: 0, agir: true },
    { mvt: 0, mf: true, ch: true, moral: 0, agir: true },
    { mvt: 0, mf: true, ch: true, moral: 0, agir: true },
    { mvt: 0, mf: false, ch: true, moral: 0, agir: true },
    { mvt: 0, mf: false, ch: false, moral: -1, agir: true },
    { mvt: 0, mf: false, ch: false, moral: -1, agir: false },
  ],
  // Statut selon les PC restants, du plus haut au plus bas.
  // forme : changement de formation permis ; avance : peut approcher à moins de 20 cm d'un adversaire.
  cohesion: [
    { min: 5, nom: 'Bon ordre', mf: true, ch: true, forme: true, avance: true },
    { min: 4, nom: 'Ébranlé', mf: false, ch: true, forme: true, avance: true },
    { min: 3, nom: 'Déstabilisé', mf: false, ch: true, forme: true, avance: true },
    { min: 2, nom: 'Désorganisé', mf: false, ch: false, forme: false, avance: true },
    { min: 0, nom: 'Effondré', mf: false, ch: false, forme: false, avance: false },
  ],
  rouge: 3, // PC à partir desquels la cohésion s'affiche en rouge
  ralliement: 0.5, // une unité sous cette part de sa cohésion peut tenter un ralliement
  // Cavalerie, selon le nombre d'escadrons du pion. compte : escadrons payés au barème ;
  // reserve : PC de réserve (+) ou seuil de déroute avancé (-).
  // Seuls les nombres listés ici existent : un pion a 3 escadrons au moins, 5 au plus.
  escadrons: {
    3: { compte: 3, reserve: -1 },
    4: { compte: 4, reserve: 0 },
    5: { compte: 4, reserve: 1 },
  },
};

export const FATIGUE_MAX = REGLES.fatigue.length - 1;
/** Premier niveau de fatigue qui interdit la marche forcée. */
export const FATIGUE_SANS_MF = REGLES.fatigue.findIndex((f) => !f.mf);
/** Nombre avec un vrai signe moins. */
const moins = (n) => String(n).replace('-', '–');

/** Ligne de REGLES.fatigue pour ce niveau. */
export const effetFatigue = (niveau) => REGLES.fatigue[Math.min(niveau, FATIGUE_MAX)];
/** Ligne de REGLES.cohesion pour ce nombre de PC. */
export const statutCohesion = (pc) => REGLES.cohesion.find((c) => pc >= c.min) || REGLES.cohesion.at(-1);
/** Niveau de fatigue : marqueurs plus modificateur de l'unité, jamais sous 0. */
export const niveauFatigue = (etat, type) => Math.max(0, etat.mf + type.fatigue);
/** PC à partir desquels l'unité est en déroute (1 pour la cavalerie à 3 escadrons, qui a une réserve de –1). */
export const seuilDeroute = (type) => Math.max(0, -type.reserve);

/** Nombre d'escadrons d'un pion de cavalerie, 0 pour les autres armes. Lu dans le nom du type (« Hussards, 4 esc. »). */
export const escadronsDe = (type) => (type.cavalerie && +/, (\d+) esc\.$/.exec(type.nom)?.[1]) || 0;
/** Le même type avec un autre nombre d'escadrons : points et Réserve suivent le barème. */
export function avecEscadrons(type, n) {
  const avant = escadronsDe(type), E = REGLES.escadrons;
  if (!avant || n === avant || !E[n]) return type;
  // Au barème, les points suivent les escadrons payés et la cohésion, réserve comprise.
  const poids = (e, reserve) => e.compte * (type.C + reserve), reserve = E[n].reserve;
  const regles = type.regles.split(' · ').filter((x) => !/^Réserve|^Aucune/.test(x));
  if (reserve) regles.push(`Réserve ${moins(reserve)}`);
  return { ...type, nom: type.nom.replace(/\d+ esc\.$/, `${n} esc.`), points: type.points * poids(E[n], reserve) / poids(E[avant], type.reserve), reserve, regles: regles.join(' · ') || 'Aucune règle spéciale' };
}

/** Effets d'un niveau de fatigue, en mots ; liste vide s'il n'y en a pas. */
export function textesFatigue(niveau) {
  const f = effetFatigue(niveau);
  if (!f.agir) return ['Ne peut plus agir'];
  return [
    f.mvt ? `Mouvement ${moins(f.mvt)} %` : '',
    !f.mf && !f.ch ? 'Ni MF ni charge' : !f.mf ? 'Pas de MF' : !f.ch ? 'Pas de charge' : '',
    f.moral ? `Moral ${moins(f.moral)}` : '',
  ].filter(Boolean);
}

/** Interdictions propres au statut de cohésion ; la marche forcée et la charge sont dites par actions(). */
export const textesCohesion = (statut) => [
  statut.forme ? '' : 'Pas de changement de formation',
  statut.avance ? '' : 'N’avance pas à moins de 20 cm d’un adversaire',
].filter(Boolean).join('. ');

/** Étiquettes courtes d'une unité, pour la liste du suivi et la recherche. */
export function etiquettes(etat, type) {
  if (etat.st === 'rout') return ['En déroute'];
  if (etat.st === 'out') return ['Éliminée'];
  const l = [], s = statutCohesion(etat.pc);
  if (etat.pc <= seuilDeroute(type)) l.push('Seuil de déroute');
  else if (s !== REGLES.cohesion[0]) l.push(s.nom);
  if (etat.mun === 0) l.push('Ne tire plus');
  return l.concat(textesFatigue(niveauFatigue(etat, type)));
}

/** Ce que l'unité peut faire : [{ nom, texte, non }], non = interdit. */
export function actions(etat, type) {
  const niv = niveauFatigue(etat, type), F = effetFatigue(niv), S = statutCohesion(etat.pc);
  const bas = etat.st === 'rout' ? 'En déroute' : etat.st === 'out' ? 'Éliminée' : '';
  const l = (nom, non, oui) => ({ nom, texte: non || oui, non: !!non });
  const r = [
    l('Tir', bas || (!F.agir ? `Impossible, fatigue ${niv}` : type.munitions === null ? 'Jamais' : etat.mun === 0 ? 'Impossible, plus de munitions' : ''), type.cavalerie ? 'Flanqueurs seuls' : 'Possible'),
    l('Marche forcée', bas || (!F.mf ? `Impossible, fatigue ${niv}` : !S.mf ? `Impossible, ${S.nom.toLowerCase()}` : ''), `Encore ${FATIGUE_SANS_MF - type.fatigue - etat.mf}`),
    l('Charge', bas || (!type.charge ? 'Jamais' : !F.ch ? `Impossible, fatigue ${niv}` : !S.ch ? `Impossible, ${S.nom.toLowerCase()}` : ''), 'Possible'),
  ];
  if (etat.st === 'ok' && etat.pc < type.C * REGLES.ralliement) r.push(l('Ralliement', '', `Possible, jusqu’à ${Math.ceil(type.C * REGLES.ralliement)} PC`));
  return r;
}

/** Autres conséquences de l'état : [{ nom, texte }]. */
export function malus(etat, type) {
  const niv = niveauFatigue(etat, type), S = statutCohesion(etat.pc), r = [];
  if (etat.st === 'ok') {
    textesFatigue(niv).filter((t) => !/MF|charge/.test(t)).forEach((nom) => r.push({ nom, texte: `Fatigue de niveau ${niv}` }));
    if (etat.pc > seuilDeroute(type) && textesCohesion(S)) r.push({ nom: S.nom, texte: textesCohesion(S) });
  }
  if (etat.st === 'rout') r.push(type.mouvements[0].nom === 'Attelée' ? { nom: 'Artillerie en déroute', texte: 'Retirée du jeu' } : { nom: 'Ralliement', texte: 'Si le test réussit, l’unité revient à 1 PC et perd 1 fatigue' });
  return r;
}

/** Mouvements et charge, corrigés par la fatigue et la cohésion. */
export function deplacements(etat, type) {
  const F = effetFatigue(niveauFatigue(etat, type)), S = statutCohesion(etat.pc);
  const nb = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
  return {
    lignes: type.mouvements.map(({ nom, cm, mf }) => ({ nom, texte: (!F.agir ? 'impossible' : F.mvt && cm > 0 ? `${nb(cm * (1 + F.mvt / 100))} au lieu de ${nb(cm)}` : nb(cm)) + (mf && F.mf && S.mf ? ` (+${mf} MF)` : '') })),
    charge: !type.charge ? 'aucune' : F.ch && S.ch ? type.charge : 'impossible',
  };
}
