// Écrans de l'aide : chaque fonction rend le HTML d'un écran. Les gestes sont décrits par data-a (action) et data-p (paramètre).
import { esc, a, tete, lien, ICO } from './html.js';
import { PAGES, CHAPITRES, page, nomChapitre, chercher } from './regles.js';
import { sg } from './calculs.js';

// Boutons écrits « > vTir|… » dans textes.js : écran ouvert. Les autres cibles sont des pages de règles.
const VERS = { vTir: 'tir', vMel: 'melee', vMor: 'moral', vCar: 'moral-car', vRal: 'moral-ral', vManche: 'manche', vDist: 'distances', vEtats: 'etats', vCom: 'commandement', vTer: 'terrains' };
export const versDe = (cible) => VERS[cible] || 'regle-' + cible;
/** Chapitre d'une page de règles, ou undefined. */
export const chapitreDe = (id) => page(id)?.ch;
const CHERCHE = `<button class="cherche" ${a('aller', 'recherche')}>${ICO.loupe} Chercher une règle</button>`;

export const accueil = () => {
  const tuile = (vers, nom, sous) => `<button ${a('aller', vers)}><b>${nom}</b>${sous}</button>`;
  return `${tete('Aide de jeu', 'Règles v1.1, en relecture', '78% 54%')}<main class="defile marges">${CHERCHE}
<h2>Résoudre un test</h2><div class="tuiles">${tuile('tir', 'Tir', 'Carte + Feu + PC/2')}${tuile('melee', 'Mêlée', 'Carte + Assaut + PC/2')}${tuile('moral', 'Moral', 'Carte + Moral + PC')}${tuile('moral-car', 'Carré à la hâte', 'Test de moral')}</div>
<h2>Aide-mémoire</h2><div class="sommaire">${lien('manche', 'Déroulé de la manche', 'Sept phases, dans l’ordre')}${lien('distances', 'Distances et portées', 'Mouvement, charge, tir, reconnaissance')}${lien('etats', 'Cohésion et fatigue', 'Statuts, niveaux et effets')}${lien('commandement', 'Commandement', 'Points d’activation, généraux')}${lien('terrains', 'Terrains', 'Mouvement, tir et charge')}</div>
<h2>Lire les règles</h2><div class="sommaire">${lien('regles', 'Toutes les règles', 'Par chapitre, avec le glossaire')}</div></main>`;
};

// Tests à résoudre --------------------------------------------------------
/** Un bloc de réglages (voir calculs.js). s : les choix du joueur. */
function bloc(k, s) {
  const b = (t) => esc(t); let r = k.titre ? `<h2>${b(k.titre)}</h2>` : '';
  if (k.info) r += `<p>${b(k.info)}${k.essai ? ' <span class="valider">À tester</span>' : ''}</p>`;
  if (k.seg) { const n = k.cols || k.seg.length; r += `<div class="${k.cols ? 'grille' : 'seg'}" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${k.seg.map(([v, nom, sous]) => `<button ${a('choisir', `${k.cle}|${v}`)} aria-pressed="${(k.vaut ?? s[k.cle]) === v}"><b>${b(nom)}</b>${sous ? `<i>${b(sous)}</i>` : ''}</button>`).join('')}</div>`; }
  if (k.pas) r += `<div class="pas">${k.pas.map(({ nom, cle, min, max }) => `<div><p>${b(nom)}</p><div><button class="tour" ${a('compter', cle + '|-1')} aria-label="Retirer 1 : ${b(nom)}" ${s[cle] > min ? '' : 'disabled'}>${ICO.moins}</button><span class="val" role="status">${sg(s[cle]).replace('+', '')}</span><button class="tour" ${a('compter', cle + '|1')} aria-label="Ajouter 1 : ${b(nom)}" ${s[cle] < max ? '' : 'disabled'}>${ICO.plus}</button></div></div>`).join('')}</div>`;
  if (k.opts) r += `<div>${k.opts.map((o) => `<button class="opt" ${a('cocher', o.cle)} aria-pressed="${!!s.on[o.cle]}"><span class="case ${s.on[o.cle] ? 'oui' : ''}">${s.on[o.cle] ? ICO.coche : ''}</span><span>${b(o.nom)}${o.note ? `<i>${b(o.note)}</i>` : ''}</span><b>${b(o.val)}</b></button>`).join('')}</div>`;
  return `<section class="bloc">${r}</section>`;
}
/** Panneau des deux cartes d'une mêlée. */
const cartes = (t, s) => `<div class="voile"><section class="dialogue" role="dialog" aria-modal="true" aria-label="Les deux cartes jouées"><h2>Les deux cartes jouées</h2><p>Touche la valeur de chaque carte révélée.</p>${['ca', 'cd'].map((cle, i) => `<div class="main"><h3>${esc(t.cartes.noms[i])}</h3><div>${Array.from({ length: 13 }, (_, n) => `<button ${a('carte', `${cle}|${n + 1}`)} aria-pressed="${s[cle] === n + 1}" aria-label="${esc(t.cartes.noms[i])} : ${n + 1}">${n + 1}</button>`).join('')}</div></div>`).join('')}${t.cartes.pretes ? `<button class="principal" ${a('saisir', '')}>Voir le résultat</button>` : `<div class="attend"><i>Choisis une valeur pour chaque camp.</i><button ${a('saisir', '')}>Fermer</button></div>`}</section></div>`;
/** Écran d'un test. t : ce que rend calculs.js ; s : choix ; saisie : panneau des cartes ouvert ; message : note refusée par l'application. */
export const test = ({ t, s, saisie, message }) => `${tete(t.titre, t.sous, '58% 30%')}<main class="defile marges test">${t.blocs.map((k) => bloc(k, s)).join('')}</main>
<section class="res"><div aria-live="polite"><h2>${esc(t.total)}</h2>${t.res.map((r) => `<div class="issue"><b>${esc(r.carte)}</b><span class="${r.rouge ? 'rouge' : ''}">${esc(r.effet)}</span></div>`).join('')}<p>${esc(t.pied)}</p>${t.avis ? `<p><b>${esc(t.avis)}</b></p>` : ''}${t.refus || message ? `<p class="rouge"><b>${esc(message || t.refus)}</b></p>` : ''}</div>
${t.cartes ? `<button class="${t.cartes.pretes ? 'changer' : 'principal'}" ${a('saisir', '1')}>${t.cartes.pretes ? 'Changer les cartes' : 'Entrer les deux cartes'}</button>` : ''}${t.note && !t.refus && !message ? `<button class="principal" ${a('noter')}>${esc(t.note.txt)}</button>` : ''}</section>${saisie && t.cartes ? cartes(t, s) : ''}`;

// Règles --------------------------------------------------------------------
export const regles = () => `${tete('Toutes les règles', 'Version 1.1, en relecture', '58% 30%')}<main class="defile marges">${CHERCHE}<div class="sommaire">${CHAPITRES.map(([n, nom, d, opt]) => lien(n === 'G' ? 'regle-glossaire' : 'chapitre-' + n, nom, d, `<span class="num">${n === 'G' ? '' : n}</span>`, opt ? '<span class="module">Optionnel</span>' : '')).join('')}</div></main>`;
export const chapitre = (ch) => {
  const c = CHAPITRES.find((x) => x[0] === ch); if (!c) return undefined;
  return `${tete(c[1], ch === 'G' ? '' : `Chapitre ${ch}${c[3] ? ', optionnel' : ''}`, '58% 30%')}<main class="defile marges"><div class="sommaire">${PAGES.filter((p) => p.ch === ch).map((p) => lien(p.lien ? versDe(p.lien) : 'regle-' + p.id, p.t, p.s)).join('')}</div></main>`;
};
const ZONES = '<svg class="zones" role="img" aria-label="Zones d’une unité : arc avant, deux flancs, arc arrière" viewBox="0 0 350 236"><g stroke="#33291d" stroke-width="1.2"><path d="M46 78A134 112 0 0 1 304 78L228 100H122Z" fill="#c9d8ba"/><path d="M46 78A134 112 0 0 0 46 156L122 134V100Z" fill="#f0dcae"/><path d="M304 78A134 112 0 0 1 304 156L228 134V100Z" fill="#f0dcae"/><path d="M46 156A134 112 0 0 0 304 156L228 134H122Z" fill="#e3b3a8"/><rect x="122" y="100" width="106" height="34" fill="#1f3f8f"/></g><path d="M175 92V66M167 74l8-9 8 9" fill="none" stroke="#33291d" stroke-width="2.4"/><g fill="#33291d" font-size="17" font-weight="600" text-anchor="middle"><text x="175" y="50">Avant</text><text x="82" y="114">Flanc</text><text x="82" y="133">+1</text><text x="268" y="114">Flanc</text><text x="268" y="133">+1</text><text x="175" y="174">Arrière</text><text x="175" y="194">+2</text></g></svg>';
/** Morceau de texte d'une règle, avec son début en gras et sa mention. */
const morceau = (m) => `${m.g ? `<b>${esc(m.g)}</b> ` : ''}${esc(m.x)}${m.b ? ` <span class="${m.choix ? 'module' : 'valider'}">${esc(m.b)}</span>` : ''}`;
function tableau(rangs) {
  const n = Math.max(...rangs.map((r) => r.c.length)), droite = (i) => i > 0 && rangs.every((r) => (r.c[i]?.x.length ?? 0) <= 14 && !r.c[i]?.b) ? ' class="d"' : '';
  const rang = (r) => `<tr${r.tete ? ' class="entete"' : ''}>${Array.from({ length: n }, (_, i) => { const t = r.tete || !i ? 'th' : 'td'; return `<${t}${r.tete ? ' scope="col"' : i ? '' : ' scope="row"'}${droite(i)}>${r.c[i] ? morceau(r.c[i]) : ''}</${t}>`; }).join('')}</tr>`;
  return `<table class="tab">${rangs.map(rang).join('')}</table>`;
}
export const article = (id) => {
  const p = page(id); if (!p) return undefined;
  const soeurs = PAGES.filter((x) => x.ch === p.ch && !x.lien), suite = soeurs[soeurs.indexOf(p) + 1];
  return `${tete(p.t, p.ch === 'G' ? p.s : nomChapitre(p.ch), '97% 20%')}<main class="defile lecture">${p.b.map((b) => b.h ? `<h2>${morceau(b.h)}</h2>` : b.p ? `<p>${morceau(b.p)}</p>` : b.f ? `<p class="formule">${esc(b.f)}</p>` : b.li ? `<ul>${b.li.map((i) => `<li>${morceau(i)}</li>`).join('')}</ul>` : b.tab ? tableau(b.tab) : b.z ? ZONES : b.go ? `<button class="${/^Résoudre/.test(b.go.nom) ? 'principal' : ''}" ${a('aller', versDe(b.go.vers))}>${esc(b.go.nom)}</button>` : '').join('')}${suite ? `<button class="suite" ${a('suite', 'regle-' + suite.id)}><span><i>Règle suivante</i><b>${esc(suite.t)}</b></span>${ICO.suite}</button>` : ''}</main>`;
};

/** Résultats de la recherche, seuls redessinés à chaque lettre. */
export const trouvees = (q) => { const l = chercher(q); return `<p class="trouve" role="status">${l.length} résultat${l.length > 1 ? 's' : ''}</p><main class="defile marges"><div class="sommaire">${l.map((x) => lien(x.vers, x.nom, x.sous)).join('')}</div></main>`; };
export const recherche = (q) => `${tete('Chercher', 'Dans les règles et les aides', '78% 54%')}<label class="saisie"><span>Un mot, avec ou sans accents</span><input type="text" value="${esc(q)}" placeholder="Ex. carré" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div class="trouvees">${trouvees(q)}</div>`;

/** Écran affiché si une page de l'aide n'existe pas ou contient une erreur. */
export const panne = () => `${tete('Aide de jeu', 'Page indisponible', '78% 54%')}<main class="defile marges"><p>Cette page de l’aide ne s’ouvre pas. Le suivi de tes parties n’est pas touché.</p><button class="principal" ${a('debut')}>Début de l’aide</button></main>`;
