// Dessins : nations, drapeaux, pions d'unités et de généraux (document « Icônes des pions d'unités », repère 52 × 34).
import { esc } from './html.js';

// la : nom avec son article ; fond et encre : couleurs du pion et de son dessin ; trait : couleur de la nation sur le papier (carrés de cohésion, courbes).
export const NATIONS = {
  fr: { nom: 'France', la: 'la France', fond: '#1f3f8f', encre: '#ffffff', trait: '#1f3f8f' },
  gb: { nom: 'Grande-Bretagne', la: 'la Grande-Bretagne', fond: '#b32025', encre: '#ffffff', trait: '#1f2a2c' },
  au: { nom: 'Autriche', la: 'l’Autriche', fond: '#eceae2', encre: '#1a1a1a', trait: '#1f2a2c' },
  pr: { nom: 'Prusse', la: 'la Prusse', fond: '#1a1a1a', encre: '#ffffff', trait: '#1a1a1a' },
  ru: { nom: 'Russie', la: 'la Russie', fond: '#1d874e', encre: '#ffffff', trait: '#1d6b3f' },
  pl: { nom: 'Pologne', la: 'la Pologne', fond: '#7b1e4a', encre: '#ffffff', trait: '#1f2a2c' },
  es: { nom: 'Espagne', la: 'l’Espagne', fond: '#e0b43a', encre: '#1a1a1a', trait: '#1f2a2c' },
};

// Drapeaux du choix de la nation, dessinés en SVG.
export const DRAPEAUX = {
  fr: '<svg role="img" aria-label="Drapeau français" width="84" height="56" viewBox="0 0 84 56" class="drapeau"><rect width="28" height="56" fill="#1f3f8f"/><rect x="28" width="28" height="56" fill="#ffffff"/><rect x="56" width="28" height="56" fill="#b32025"/><rect x="0.75" y="0.75" width="82.5" height="54.5" fill="none" stroke="#33291d" stroke-width="1.5"/></svg>',
  au: '<svg role="img" aria-label="Drapeau impérial autrichien" width="84" height="56" viewBox="0 0 84 56" class="drapeau"><rect width="84" height="56" fill="#f5d02e"/><g transform="translate(42 28)" fill="#1a1a1a"><path d="M0 -8C2.5 -9 2.6 -12.5 3 -15C3.5 -19 6.5 -20.6 9 -19.2C10.4 -18.4 11 -17.6 13.4 -17L10.2 -15.6C8.2 -15 7.2 -13 7.4 -9.6C11 -9.8 13 -13.5 16.6 -17.6L17 -12.6L21.4 -14.8L20.4 -9.6L25 -9.8L21.8 -5L25.6 -3L21 -0.6L23 3L17.8 3L18 7L13.4 4.6L11.6 8.2L8 4.4L5.4 9L10 11.4L13.6 9.8L12.4 12.4L14.6 14L11.2 14L10.6 16.6L8.6 13.6L3.8 11.8L8.6 20.6L5 19.2L3.6 23L0 20Z"/><path d="M0 -8C2.5 -9 2.6 -12.5 3 -15C3.5 -19 6.5 -20.6 9 -19.2C10.4 -18.4 11 -17.6 13.4 -17L10.2 -15.6C8.2 -15 7.2 -13 7.4 -9.6C11 -9.8 13 -13.5 16.6 -17.6L17 -12.6L21.4 -14.8L20.4 -9.6L25 -9.8L21.8 -5L25.6 -3L21 -0.6L23 3L17.8 3L18 7L13.4 4.6L11.6 8.2L8 4.4L5.4 9L10 11.4L13.6 9.8L12.4 12.4L14.6 14L11.2 14L10.6 16.6L8.6 13.6L3.8 11.8L8.6 20.6L5 19.2L3.6 23L0 20Z" transform="scale(-1 1)"/><path d="M-4 -20.6L-5.4 -25.4L-2.4 -23.6L0 -26.6L2.4 -23.6L5.4 -25.4L4 -20.6z"/><path d="M-4.6 -6H4.6V1C4.6 4 2.6 5.6 0 6.8C-2.6 5.6 -4.6 4 -4.6 1z" fill="#b32025"/><path d="M-4.6 -2.2H4.6V1.4H-4.6z" fill="#ffffff"/></g><rect x="0.75" y="0.75" width="82.5" height="54.5" fill="none" stroke="#33291d" stroke-width="1.5"/></svg>',
  gb: '<svg role="img" aria-label="Drapeau britannique" width="84" height="56" viewBox="0 0 84 56" class="drapeau"><rect x="0" y="0" width="84" height="56" fill="#1f3f8f"/><path d="M0 0L84 56M84 0L0 56" stroke="#ffffff" stroke-width="11"/><path d="M0 0L84 56M84 0L0 56" stroke="#b32025" stroke-width="4"/><path d="M42 0V56M0 28H84" stroke="#ffffff" stroke-width="18"/><path d="M42 0V56M0 28H84" stroke="#b32025" stroke-width="10"/><rect x="0.75" y="0.75" width="82.5" height="54.5" fill="none" stroke="#33291d" stroke-width="1.5"/></svg>',
  pr: '<svg role="img" aria-label="Drapeau prussien" width="84" height="56" viewBox="0 0 84 56" class="drapeau"><rect x="0" y="0" width="84" height="56" fill="#ffffff"/><g transform="translate(42 28)" fill="#1a1a1a"><path d="M0 -12C5 -12 6 -8 9 -9C14 -10.5 18 -15 26 -15L23 -11L27 -9.5L22.5 -6.5L25.5 -3.5L20.5 -2L22 2L17 2L17.5 6L13 4.5L11 8.5L7.5 6L6 10L9.5 14.5L6.5 14L5 17L3.5 12.5L6 20.5L2.5 18.5L0 22Z"/><path d="M0 -12C5 -12 6 -8 9 -9C14 -10.5 18 -15 26 -15L23 -11L27 -9.5L22.5 -6.5L25.5 -3.5L20.5 -2L22 2L17 2L17.5 6L13 4.5L11 8.5L7.5 6L6 10L9.5 14.5L6.5 14L5 17L3.5 12.5L6 20.5L2.5 18.5L0 22Z" transform="scale(-1 1)"/><path d="M3.4 -11C5 -14 4.4 -18.5 0 -18.6C-3 -18.6 -4.4 -17 -8 -15.4L-3.6 -14.6L-3.4 -11Z"/><path d="M-4.4 -24.6L-2.2 -22.6L0 -25.4L2.2 -22.6L4.4 -24.6L3.4 -19.8H-3.4Z" fill="#c9a227"/></g><rect x="0.75" y="0.75" width="82.5" height="54.5" fill="none" stroke="#33291d" stroke-width="1.5"/></svg>',
  ru: '<svg role="img" aria-label="Drapeau russe" width="84" height="56" viewBox="0 0 84 56" class="drapeau"><rect x="0" y="0" width="84" height="19" fill="#ffffff"/><rect x="0" y="18.7" width="84" height="18.7" fill="#1f3f8f"/><rect x="0" y="37.3" width="84" height="18.7" fill="#b32025"/><rect x="0.75" y="0.75" width="82.5" height="54.5" fill="none" stroke="#33291d" stroke-width="1.5"/></svg>',
  pl: '<svg role="img" aria-label="Drapeau polonais" width="84" height="56" viewBox="0 0 84 56" class="drapeau"><rect x="0" y="0" width="84" height="28" fill="#ffffff"/><rect x="0" y="28" width="84" height="28" fill="#a51c3f"/><rect x="0.75" y="0.75" width="82.5" height="54.5" fill="none" stroke="#33291d" stroke-width="1.5"/></svg>',
  es: '<svg role="img" aria-label="Drapeau espagnol" width="84" height="56" viewBox="0 0 84 56" class="drapeau"><rect x="0" y="0" width="84" height="56" fill="#f0c02e"/><rect x="0" y="0" width="84" height="14" fill="#b32025"/><rect x="0" y="42" width="84" height="14" fill="#b32025"/><path d="M24 20H36V31C36 34.5 33 36 30 37C27 36 24 34.5 24 31Z" fill="#b32025"/><path d="M30 20H36V28.5H24V28.5H30Z" fill="#ffffff"/><path d="M25 19L24 15L27 17L30 14L33 17L36 15L35 19Z" fill="#8a6414"/><rect x="0.75" y="0.75" width="82.5" height="54.5" fill="none" stroke="#33291d" stroke-width="1.5"/></svg>',
};

// Morceaux partagés par plusieurs icônes ; VIDE ne dessine rien.
const DIAG = 'M2 32L50 2', POINT = 'M31 17A5 5 0 1 1 21 17A5 5 0 1 1 31 17Z', VIDE = 'M0 0';
// Icône selon l'arme (type.icone) : d est tracé, f est rempli, dash met le cadre en pointillés.
const ICONES = {
  croix: { d: 'M2 2L50 32M50 2L2 32', f: VIDE },
  cor: { d: 'M28 20A6.5 6.5 0 1 1 15 20A6.5 6.5 0 1 1 28 20ZM6.5 8C8.5 18 13.5 25 21.5 26.5C28.5 26.5 34.5 22 45.5 23L34.5 8C32.5 13 30.5 16 27.8 18.5', f: VIDE },
  diagonale: { d: DIAG, f: VIDE },
  point: { d: VIDE, f: POINT },
  pointDiagonale: { d: DIAG, f: POINT },
  grenade: { d: 'M26 17C23 13 24 10 26 7C28 10 29 13 26 17', f: 'M31 22A5 5 0 1 1 21 22A5 5 0 1 1 31 22Z' },
  ancre: { d: 'M28 7A2 2 0 1 1 24 7A2 2 0 1 1 28 7M26 9V28M20 13H32M16 21C16.7 25.7 20 28 26 28C32 28 35.3 25.7 36 21', f: VIDE },
  lance: { d: 'M2 32L42 8.2', f: 'M46 5.5L34 4.5L40.5 15.5Z' },
  diagonaleBarre: { d: 'M2 32L50 2M12 17H40', f: VIDE },
  doubleDiagonale: { d: 'M2 32L50 2M2 21L32 2', f: VIDE },
  doubleGrenade: { d: 'M2 32L50 2M2 21L32 2M26 17C23 13 24 10 26 7C28 10 29 13 26 17', f: 'M31 22A5 5 0 1 1 21 22A5 5 0 1 1 31 22Z' },
  mp: { d: 'M2 32L50 2M8 27V8L15.5 19L23 8V27M31 27V8H37A5.2 5.2 0 1 1 37 18.4H31', f: VIDE },
  arc: { d: 'M11 26C19 8 33 8 41 26', f: 'M31 23A5 5 0 1 1 21 23A5 5 0 1 1 31 23Z' },
  arcDiagonale: { d: 'M2 32L50 2M11 26C19 8 33 8 41 26', f: 'M31 23A5 5 0 1 1 21 23A5 5 0 1 1 31 23Z' },
  fusee: { d: 'M20 19.5L41 7M32.5 6.5H42V15.5', f: 'M20.5 22.5A5 5 0 1 1 10.5 22.5A5 5 0 1 1 20.5 22.5Z' },
  genie: { d: 'M12 23V11H38V23M25 11V23', f: VIDE },
  pCor: { d: 'M28 20A6.5 6.5 0 1 1 15 20A6.5 6.5 0 1 1 28 20ZM6.5 8C8.5 18 13.5 25 21.5 26.5C28.5 26.5 34.5 22 45.5 23L34.5 8C32.5 13 30.5 16 27.8 18.5', f: VIDE, dash: '5 3' },
  pDiagonale: { d: 'M2 32L50 2', f: VIDE, dash: '5 3' },
  pCroix: { d: 'M2 2L50 32M50 2L2 32', f: VIDE, dash: '5 3' },
  pLance: { d: 'M2 32L42 8.2', f: 'M46 5.5L34 4.5L40.5 15.5Z', dash: '5 3' }
};

// Insignes des généraux, repère 40 × 40. stars : formes pleines (étoiles, couronne…) ; bat : bâtons, en trait ; tips : parties dorées.
const GRADES = {
  marechal: { nom: 'maréchal', stars: VIDE, bat: 'M9 9L31 31M31 9L9 31', tips: 'M12.4 9A3.4 3.4 0 1 1 5.6 9A3.4 3.4 0 1 1 12.4 9ZM12.4 31A3.4 3.4 0 1 1 5.6 31A3.4 3.4 0 1 1 12.4 31ZM34.4 9A3.4 3.4 0 1 1 27.6 9A3.4 3.4 0 1 1 34.4 9ZM34.4 31A3.4 3.4 0 1 1 27.6 31A3.4 3.4 0 1 1 34.4 31Z' },
  division: { nom: 'général de division', stars: 'M20.0 4.0L22.0 9.7L28.1 9.9L23.2 13.6L25.0 19.4L20.0 15.9L15.0 19.4L16.8 13.6L11.9 9.9L18.0 9.7ZM11.0 19.0L13.0 24.7L19.1 24.9L14.2 28.6L16.0 34.4L11.0 30.9L6.0 34.4L7.8 28.6L2.9 24.9L9.0 24.7ZM29.0 19.0L31.0 24.7L37.1 24.9L32.2 28.6L34.0 34.4L29.0 30.9L24.0 34.4L25.8 28.6L20.9 24.9L27.0 24.7Z', bat: VIDE, tips: VIDE },
  brigade: { nom: 'général de brigade', stars: 'M11.0 11.7L13.1 17.7L19.4 17.8L14.3 21.6L16.2 27.6L11.0 24.0L5.8 27.6L7.7 21.6L2.6 17.8L8.9 17.7ZM29.0 11.7L31.1 17.7L37.4 17.8L32.3 21.6L34.2 27.6L29.0 24.0L23.8 27.6L25.7 21.6L20.6 17.8L26.9 17.7Z', bat: VIDE, tips: VIDE }
};
GRADES.armee = { nom: 'général en chef', stars: 'M12.0 5.1L13.7 10.1L19.0 10.2L14.8 13.4L16.3 18.5L12.0 15.5L7.7 18.5L9.2 13.4L5.0 10.2L10.3 10.1ZM28.0 5.1L29.7 10.1L35.0 10.2L30.8 13.4L32.3 18.5L28.0 15.5L23.7 18.5L25.2 13.4L21.0 10.2L26.3 10.1ZM12.0 21.1L13.7 26.1L19.0 26.2L14.8 29.4L16.3 34.5L12.0 31.5L7.7 34.5L9.2 29.4L5.0 26.2L10.3 26.1ZM28.0 21.1L29.7 26.1L35.0 26.2L30.8 29.4L32.3 34.5L28.0 31.5L23.7 34.5L25.2 29.4L21.0 26.2L26.3 26.1Z', bat: VIDE, tips: VIDE };
GRADES.napoleon = { nom: 'Empereur', stars: 'M3 28C6 9 34 9 37 28C28 22 12 22 3 28Z', bat: VIDE, tips: 'M22.6 17A2.6 2.6 0 1 1 17.4 17A2.6 2.6 0 1 1 22.6 17Z' };
GRADES.souverain = { nom: 'souverain', stars: 'M7 27L4 12L13 19L20 9L27 19L36 12L33 27ZM7 30H33V33.5H7Z', bat: VIDE, tips: 'M6.2 11A2.2 2.2 0 1 1 1.7999999999999998 11A2.2 2.2 0 1 1 6.2 11ZM22.2 8A2.2 2.2 0 1 1 17.8 8A2.2 2.2 0 1 1 22.2 8ZM38.2 11A2.2 2.2 0 1 1 33.8 11A2.2 2.2 0 1 1 38.2 11Z' };
GRADES.colonel = { nom: 'colonel commandant', stars: 'M10 6H32V21H13.5V34H10Z', bat: VIDE, tips: VIDE };
// Lettre ou chiffre du grade dans les données, vers l'insigne.
const RANG = { m: 'marechal', n: 'napoleon', s: 'souverain', 4: 'armee', 3: 'division', 2: 'brigade', c: 'colonel' };
// Étoile de la garde, à gauche du pion.
const GARDE = 'M9.0 12.0L10.2 15.4L13.8 15.5L10.9 17.6L11.9 21.0L9.0 19.0L6.1 21.0L7.1 17.6L4.2 15.5L7.8 15.4Z';

// Brun des contours, le même que --encre dans style.css.
const ENCRE = '#33291d';
/**
 * Pion d'une unité. Le fond dit la nation ; un contingent allié porte un bandeau à sa couleur ; l'étoile dit la garde.
 * largeur : en pixels ; bas : unité hors de combat, pion blanc et rouge.
 */
export function pion(type, nation, { largeur = 50, bas = false } = {}) {
  const N = NATIONS[type.nation || nation], I = ICONES[type.icone] || ICONES.croix, fond = bas ? '#ffffff' : N.fond, encre = bas ? '#a82a23' : N.encre;
  const plein = type.garde ? (I.f === VIDE ? '' : I.f) + GARDE : I.f;
  return `<svg class="pion" role="img" aria-label="${esc(type.nom)}" width="${largeur}" height="${Math.round(largeur * 46 / 60)}" viewBox="0 0 60 46"><rect x=".6" y=".6" width="58.8" height="44.8" fill="${fond}" stroke="${ENCRE}" stroke-width="1.2"/>${type.bandeau && !bas ? `<path d="M1.2 1.2H15L58.8 28.6V38.4H45L1.2 11z" fill="${esc(type.bandeau)}"/>` : ''}<path d="M1.2 38.4H58.8V44.8H1.2z" fill="${esc(type.lisere)}"/><path d="M1 38.4H59" stroke="${ENCRE}"/><g transform="translate(4 2.4)" fill="none" stroke="${encre}" stroke-width="2.6"><path d="M2 2H50V32H2z"${I.dash ? ` stroke-dasharray="${I.dash}"` : ''}/><path d="${I.d}"/><path d="${plein}" fill="${encre}" stroke="none"/></g></svg>`;
}
/**
 * Pion d'un général. La taille dit le commandement exercé, l'icône dit le grade.
 * trait : couleur du contour, choisie selon le fond de la ligne.
 */
export const general = (chef, nation, taille, trait = ENCRE) => {
  const G = GRADES[RANG[chef.grade]], N = NATIONS[nation], t = chef.grade === 'c' ? 24 : taille;
  return `<svg class="pion" role="img" aria-label="${esc(chef.nom + ', ' + G.nom)}" width="${t}" height="${t}" viewBox="0 0 40 40"><rect x="1" y="1" width="38" height="38" fill="${N.fond}" stroke="${trait}" stroke-width="2"/><path d="${G.stars}" fill="${N.encre}"/><path d="${G.bat}" fill="none" stroke="${N.encre}" stroke-width="5"/><path d="${G.tips}" fill="#e8b923"/></svg>`;
};
