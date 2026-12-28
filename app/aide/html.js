// Morceaux de HTML communs aux écrans de l'aide. L'aide a ses propres copies : elle n'utilise rien du dossier js/.
const C = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Texte sûr dans du HTML. */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => C[c]);
const svg = (d, t = 22, e = 2.2) => `<svg aria-hidden="true" width="${t}" height="${t}" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="${e}"><path d="${d}"/></svg>`;
export const ICO = {
  retour: svg('M14 4l-7 7 7 7'), suite: svg('M8 4l7 7-7 7'), bas: svg('M4 8l7 7 7-7', 18), maison: svg('M2 11L11 3l9 8M5 9v10h4v-6h4v6h4V9', 22, 2),
  loupe: svg('M15.5 9.5a6 6 0 1 1-12 0a6 6 0 1 1 12 0M14 14l6 6'), coche: svg('M3.5 11.5l5 5 10-11', 17, 4), moins: svg('M4 11h14'), plus: svg('M4 11h14M11 4v14'),
};
/** Attributs d'un bouton : action (voir gestes dans aide.js) et paramètre. */
export const a = (action, p) => `data-a="${action}"${p === undefined ? '' : ` data-p="${esc(p)}"`}`;
/** Titre un peu plus petit quand il est long, pour tenir sur un téléphone. */
const taille = (t) => t.length > 24 ? ' style="font-size:20px"' : t.length > 21 ? ' style="font-size:22px"' : '';
/** En-tête d'un écran. carte : partie visible de la carte peinte. */
export const tete = (titre, sous, carte) => `<header class="tete" style="background-position:${carte}"><div class="cartouche"><button class="ico" ${a('retour')} aria-label="Retour">${ICO.retour}</button><div class="titres"><h1${taille(titre)}>${esc(titre)}</h1><p>${esc(sous)}</p></div><button class="ico" ${a('sortir')} aria-label="Accueil">${ICO.maison}</button></div></header>`;
/** Ligne d'un sommaire, qui ouvre un autre écran de l'aide. avant et apres : HTML en plus. */
export const lien = (vers, nom, sous, avant = '', apres = '') => `<button ${a('aller', vers)}>${avant}<span><b>${esc(nom)}</b><i>${esc(sous)}</i>${apres}</span>${ICO.suite}</button>`;
