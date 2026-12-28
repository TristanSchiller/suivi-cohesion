/** Numéro affiché en bas de l'accueil ; le même que dans package.json. */
export const VERSION = '1.2.0';
const C = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Texte sûr dans du HTML. */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => C[c]);
/** Nombre et nom accordé : « 1 unité », « 3 unités ». */
export const nb = (n, un, des) => `${n} ${n > 1 ? des : un}`;
/** Points : valeurs exactes additionnées, arrondies à l'affichage seulement. */
export const pts = (n) => String(Math.round(n)).replace(/(\d)(?=\d{3}$)/, '$1\u00a0');
/** Points d'un seul pion, à un chiffre après la virgule. */
export const pts1 = (n) => n.toFixed(1).replace('.', ',');
/** Durée lisible : « 45 s », « 12 min », « 2 h 05 ». */
export const duree = (ms) => { const m = Math.floor(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)}\u00a0h\u00a0${String(m % 60).padStart(2, '0')}` : m ? `${m}\u00a0min` : `${Math.floor(ms / 1000)}\u00a0s`; };
/** « 3 déc. 2026 » */
export const jour = (t) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
/** Icône au trait. d : tracé dans un repère 22 × 22 ; t : taille en pixels ; e : épaisseur ; l : attributs en plus. */
const svg = (d, t, e, l) => `<svg class="trace" aria-hidden="true" width="${t}" height="${t}" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="${e}"${l || ''}><path d="${d}"/></svg>`;
// Icônes des boutons ; elles prennent la couleur du texte.
export const ICO = {
  retour: svg('M14 4l-7 7 7 7', 22, 2.2), suite: svg('M8 4l7 7-7 7', 22, 2.2), haut: svg('M4 14l7-7 7 7', 22, 2.2), bas: svg('M4 8l7 7 7-7', 22, 2.2),
  maison: svg('M2 11L11 3l9 8M5 9v10h4v-6h4v6h4V9', 22, 2), loupe: svg('M15.5 9.5a6 6 0 1 1-12 0a6 6 0 1 1 12 0M14 14l6 6', 22, 2.2),
  moins: svg('M4 11h14', 22, 2.2), plus: svg('M4 11h14M11 4v14', 22, 2.2), annuler: svg('M8 4L3 9l5 5M3 9h10a5 5 0 0 1 0 10H8', 20, 2.2),
  points: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="currentColor"><circle cx="4" cy="11" r="2"/><circle cx="11" cy="11" r="2"/><circle cx="18" cy="11" r="2"/></svg>',
  coche: svg('M3.5 11.5l5 5 10-11', 17, 4), tiret: svg('M4 11h14', 17, 4),
  marche: '<svg aria-hidden="true" width="13" height="14" viewBox="0 0 13 14"><path d="M1 0l12 7-12 7z" fill="currentColor"/></svg>',
  pause: '<svg aria-hidden="true" width="13" height="14" viewBox="0 0 13 14"><path d="M1 1h4v12H1zM8 1h4v12H8z" fill="currentColor"/></svg>',
  livre: svg('M11 5C8 3 5 3 2 4v14c3-1 6-1 9 1c3-2 6-2 9-1V4c-3-1-6-1-9 1zM11 5v14', 22, 2),
  drapeau: '<svg aria-hidden="true" width="18" height="20" viewBox="0 0 18 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 19V2h12l-3 4.5 3 4.5H3"/></svg>',
  pli: '<svg class="pli" aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 2l5 5-5 5"/></svg>',
};
