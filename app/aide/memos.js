// Aide-mémoire : une page par sujet, avec ses tableaux. Les valeurs sont à changer ici, et le texte complet des règles dans textes.js.
import { tete, ICO, a } from './html.js';
import { lier } from './regles.js';

/** Tableau. heads : titres des colonnes ; widths : largeurs en % ; num : colonnes de chiffres, alignées à droite. */
const table = (heads, widths, rows, num = []) => {
  const c = (i) => num.includes(i) ? ' class="n"' : '';
  return `<table class="t"><thead><tr>${heads.map((h, i) => `<th scope="col"${c(i)} style="width:${widths[i]}%">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x, i) => i ? `<td${c(i)}>${lier(x)}</td>` : `<th scope="row">${lier(x)}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
};
const p = (t) => `<p>${lier(t)}</p>`, ESSAI = '<span class="valider">À tester</span>';

const distances = () => `<h2>Mouvement et charge</h2>${table(['', 'Mouv.', 'Marche forcée', 'Charge'], [43, 17, 22, 18], [['Infanterie, colonne', '10', '+10', '5'], ['Infanterie, ligne', '5', '–', '2,5'], ['Infanterie, carré', '2', '–', '–'], ['Tirailleurs', '10', '–', '–'], ['Cavalerie, colonne', '20', '+40', '20'], ['Cavalerie, ligne', '20', '–', '20'], ['Artillerie à pied', '10', '+10', '–'], ['Artillerie à cheval', '20', '+20', '–'], ['Général', '40', 'libre', '–'], ['Aide de camp', '60', '–', '–']], [1, 2, 3])}
<h2>Tir</h2>${table(['', 'Efficace', 'Maximum'], [50, 25, 25], [['Fusil', '6', '12'], ['Carabine rayée', '12', '20'], ['Canon de 6', '30', '60'], ['Canon de 12', '40', '75'], ['Mitraille', '–', '15']], [1, 2])}
<h2>Reconnaissance</h2>${table(['', 'Portée'], [72, 28], [['Infanterie', '10'], ['Tirailleurs, cavalerie lourde', '15'], ['Dragons, artillerie', '20'], ['Général de brigade, aide de camp', '20'], ['Cavalerie légère', '30'], ['Général de division ou de corps', '30'], ['Règle Éclaireurs', '+5'], ['Derrière une unité en écran', '–5']], [1])}${p('Deux unités en écran bloquent la reconnaissance.')}`;

const etats = () => `<h2>Cohésion</h2>${table(['PC', 'Statut', 'Interdit'], [17, 32, 51], [['5 et +', 'Bon ordre', '–'], ['4', 'Ébranlé', 'Marche forcée'], ['3', 'Déstabilisé', 'Marche forcée'], ['2', 'Désorganisé', 'Marche forcée, charge, changement de formation'], ['1', 'Effondré', 'Comme à 2 PC, et approcher à moins de 20 cm d’un ennemi'], ['0', 'En déroute', 'Tout : l’unité recule à chaque phase de mouvement']])}${p('Une artillerie en déroute est retirée du jeu.')}
<h2>Fatigue</h2>${table(['Niveau', 'Effet'], [24, 76], [['0 à 2', 'Aucun'], ['3', 'Pas de marche forcée'], ['4', 'Ni marche forcée ni charge, Moral –1'], ['5', 'Ne peut plus agir']])}
<h2>Ce qui fatigue</h2>${table(['', 'Fatigue'], [74, 26], [['Marche forcée, charge', '+1'], ['Poursuite, carré à la hâte', '+1'], ['Une manche de travaux', '+1'], ['Ralliement réussi', '–1'], ['Manche sans activation, à plus de 20 cm de l’ennemi', '–1']], [1])}${p('Le niveau est la somme des marqueurs et du modificateur de l’unité, par exemple –1 pour l’infanterie légère.')}`;

const commandement = () => `<p class="debut">Chaque général, sauf de brigade, reçoit <b>2\u00a0PA par point de Commandement</b> à chaque manche.</p>
<h2>Ce que coûte une action</h2>${table(['', 'PA'], [76, 24], [['Activer un état-major de brigade', '2'], ['Activer une unité seule', '1'], ['Contre-charge', '1'], ['Carré à la hâte', '1'], [`Tirer au lieu d’avancer ${ESSAI}`, '1'], ['Coordonner deux brigades du même corps', '+1'], ['De corps différents', '+2'], ['D’armées différentes', '+3'], ['Ravitailler une batterie', '1'], ['Aide de camp hors du rayon', '1'], ['Révéler une unité', '0']], [1])}
<h2>Généraux</h2>${table(['Grade', 'Rayon', 'Ralliement'], [46, 26, 28], [['Brigade', '25 cm', '+1'], ['Division', '50 cm', '+2'], ['Corps', '75 cm', '+3'], ['En chef', '–', '+4']], [1, 2])}${p('À moins de 5 cm d’un général : Moral +1. Général attaché à l’unité : Moral +2.')}
<h2>Général touché</h2>${table(['Carte', 'Résultat'], [24, 76], [['1 à 4', 'Tué. Moral à –2 pour les unités de son rayon, en déroute si raté'], ['5, 6', 'Blessé grave, absent cette manche et la suivante'], ['7 à 9', 'Blessé léger, –1 PA à la manche suivante'], ['10 et +', 'Indemne']])}${p('Général blessé : les unités de son rayon testent leur Moral, –1 PC si raté.')}`;

const terrain = (nom, l) => `<section class="terrain"><b>${nom}</b><div>${l.map(([k, v]) => `<i>${k}</i><span>${lier(v)}</span>`).join('')}</div></section>`;
const terrains = () => [
  ['Forêt et champs cultivés', [['Entrer', 'L’unité s’arrête'], ['Sortir', 'Mouvement –25 %'], ['Tir', '–2 sur la cible, –1 depuis le couvert'], ['Charge', 'Pas de bonus de charge'], ['Vue', 'Bloquée']]],
  ['Zone urbaine', [['Entrer', 'Mouvement divisé par 2'], ['Sortir', 'Mouvement –25 %'], ['Tir', '–2 sur la cible'], ['Charge', 'Pas de bonus, interdite à la cavalerie'], ['Vue', 'Bloquée']]],
  ['Colline', [['Monter', 'Mouvement et charge –25 %'], ['Mêlée', '+1 au défenseur en hauteur'], ['Vue', 'Bloquée. D’en haut, reconnaissance +25 %']]],
  ['Route', [['Avancer', '+25 % en colonne ou attelé']]],
  ['Pont', [['Passage', '2 unités par manche'], ['Tir', 'Impossible depuis le pont'], ['Charge', 'Pas de bonus de charge']]],
  ['Gué', [['Passage', '1 unité par manche, mouvement divisé par 2'], ['Tir', 'Impossible depuis le gué'], ['Charge', 'Pas de bonus de charge']]],
  ['Marais', [['Avancer', 'Mouvement divisé par 2, interdit à l’artillerie'], ['Charge', 'Pas de bonus de charge']]],
  ['Rivière', [['Passage', 'Seulement par un pont ou un gué']]],
  ['Montagne', [['Passage', 'Infranchissable'], ['Vue', 'Bloquée']]],
].map((t) => terrain(...t)).join('') + `<h2>Fortifications</h2>${table(['', 'Tir reçu', 'Mêlée', 'Points'], [37, 21, 21, 21], [['Abattis', '–1', '+1', '1'], ['Redoute', '–2', '+2', '3'], ['Fort', '–3', '+3', '5']], [1, 2, 3])}${p('Tirailleurs : aucun malus en forêt ni dans les champs. Un canon retire 1 point à 18 et plus, une pièce de siège à 15 et plus ; seule la pièce de siège entame un fort.')}`;

/** Pages : adresse : [titre, sous-titre, partie de la carte peinte, contenu]. */
const PAGES = {
  distances: ['Distances', 'En centimètres', '78% 54%', distances], etats: ['Cohésion et fatigue', 'Ce que l’unité peut encore faire', '58% 30%', etats],
  commandement: ['Commandement', 'Points d’activation et généraux', '97% 20%', commandement], terrains: ['Terrains', 'Mouvement, tir et charge', '78% 54%', terrains],
};
/** Aide-mémoire demandé, ou undefined s'il n'existe pas. */
export const memo = (quoi) => { const m = Object.hasOwn(PAGES, quoi) && PAGES[quoi]; return m ? `${tete(m[0], m[1], m[2])}<main class="defile memo">${m[3]()}</main>` : undefined; };

// Phases d'une manche. l : ce qu'on y fait ; va : tests à résoudre, [nom, adresse].
const PHASES = [
  { nom: 'Météo', opt: 'optionnel', l: ['Le joueur qui a l’initiative tire une carte météo et applique son effet.'] },
  { nom: 'Commandement', l: ['Chaque général, sauf de brigade, reçoit 2 PA par point de Commandement.', 'Le chef de corps prépare ses ordres principaux, secrets.', 'Le divisionnaire donne ses ordres secondaires, visibles.'] },
  { nom: 'Ralliement', l: ['Pour les unités en déroute ou sous la moitié de leur cohésion, à plus de 20 cm de l’ennemi.', 'Une unité ralliée ne fait rien d’autre ce tour.'], va: [['Test de ralliement', 'moral-ral']] },
  { nom: 'Mouvements', l: ['Brigade par brigade, chacun son tour : 2 PA pour activer un état-major de brigade.', 'a. Mouvement, ou tir sans bouger', 'b. Reconnaissance'], va: [['Tir', 'tir'], ['Distances', 'distances']] },
  { nom: 'Tirs et charges', l: ['Après tous les mouvements, brigade par brigade. Une brigade déjà activée ne repaie pas de PA. Pour une brigade non activée, la règle est encore en cours de conception.', 'Une seule action par unité : marche forcée, tir ou charge.', 'a. Annonces : un marqueur visible sur chaque unité qui va charger. L’adversaire ne réagit pas, mais il peut annoncer ses propres charges.', 'b. Tirs', 'c. Charges. L’adversaire peut contre-charger avec une unité qui a annoncé une charge.', 'd. Consolidation ou poursuite'], va: [['Tir', 'tir'], ['Mêlée', 'melee'], ['Test de moral', 'moral'], ['Lire « Charge »', 'regle-charge']] },
  { nom: 'Activations minimales', l: ['Une brigade non activée applique gratuitement son ordre secondaire, en mode réduit.'] },
  { nom: 'Fin de tour', l: ['–1 fatigue pour chaque unité non activée à plus de 20 cm de l’ennemi.', 'Compte les objectifs. Les PA restants sont perdus.'] },
];
/** Déroulé de la manche. ouverte : numéro de la phase dépliée, 0 si toutes sont repliées. */
export const manche = (ouverte) => `${tete('La manche', 'Sept phases, dans l’ordre', '97% 20%')}<main class="defile"><p class="initiative">Aux manches impaires, le joueur désigné par l’initiative commence. Aux manches paires, c’est l’autre joueur.</p>${PHASES.map((x, i) => { const n = i + 1, o = ouverte === n; return `<section class="phase"><button ${a('phase', n)} aria-expanded="${o}"><span class="num">${n}</span><b>${x.nom}</b><i>${x.opt || ''}</i>${ICO.bas}</button>${o ? `<div>${x.l.map(p).join('')}${x.va ? `<div class="liens">${x.va.map(([nom, vers]) => `<button ${a('aller', vers)}>${nom}</button>`).join('')}</div>` : ''}</div>` : ''}</section>`; }).join('')}</main>`;
