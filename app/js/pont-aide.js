// Seul lien entre le suivi des parties et l'aide de jeu (dossier aide/).
// Le suivi envoie à l'aide une copie de l'unité (pourAide), et reçoit en retour un résultat à noter, qu'il vérifie lui-même (noterResultat, dans partie.js).
// L'aide n'est chargée qu'à sa première ouverture. Si elle manque ou contient une erreur, le suivi continue sans elle.
import { effetFatigue, niveauFatigue, actions } from './regles.js';
import { unitesDe } from './partie.js';

/** Vrai si l'adresse (sans #) est celle d'un écran de l'aide. Écrit ici aussi pour ne pas avoir à charger l'aide. */
export const estAide = (adresse) => /^aide(-|$)/.test(adresse);

const nombre = (t) => +String(t).replace(/[–−]/, '-') || 0; // « –1 » et « – » (pas de valeur) viennent des tableaux
/** Copie simple d'une unité, au format attendu par l'aide (décrit dans aide/unite.js). */
export function pourAide(p, id) {
  const u = unitesDe(p).par[id], t = u.type, x = p.unites[id], F = nombre(t.F), A = nombre(t.A), regles = t.regles.split(' · ').filter((r) => r !== 'Aucune règle spéciale');
  const arme = t.cavalerie ? 'cav' : t.mouvements[0].nom === 'Attelée' ? 'art' : 'inf', pc = x.pc + x.res, E = effetFatigue(niveauFatigue(x, t));
  // « Carré A 1/6 · Ligne F 3 · 3 tirailleurs » : valeurs des autres formations. f(nom, lettre) rend [valeur, valeur contre la cavalerie], ou undefined.
  const f = (nom, lettre) => { const m = new RegExp(`(?:^| · )${nom} ${lettre} (\\d+)(?:/(\\d+))?`).exec(t.formations); return m && [+m[1], +(m[2] || m[1])]; };
  const ligneF = f('Ligne', 'F'), ligneA = f('Ligne', 'A'), carre = f('Carré', 'A'), masse = f('Masse', 'A'), flanc = /Flanqueurs \((\d) PC\)/.exec(t.formations);
  const forme = (nom, a, cav = a, plus = {}) => ({ nom, A: a, Acav: cav, bonus: 0, ...plus });
  const formes = {
    inf: {
      feu: [{ nom: 'Colonne', F }, ligneF && { nom: 'Ligne', F: ligneF[0] }, carre && { nom: 'Carré', F }, masse && { nom: 'Masse', F }, /tirailleurs/.test(t.formations) && { nom: 'Tiraill.', F }],
      charge: [forme('Colonne', A, A, { bonus: 2 }), ligneF && forme('Ligne', A), masse && forme('Masse', ...masse)],
      defense: [forme(ligneF ? 'Ligne ou colonne' : 'Colonne', A), carre && forme('Carré', ...carre, { carre: true }), masse && forme('Masse', ...masse)],
    },
    cav: { // seuls les flanqueurs tirent, avec les PC pris au régiment
      feu: [flanc && { nom: 'Flanqueurs', F: 0, pc: Math.min(+flanc[1], pc) }],
      charge: [forme('Colonne', A, A, { bonus: 2 }), ligneA && forme('Ligne', ...ligneA, { bonus: 2 })], defense: [forme('Colonne', A), ligneA && forme('Ligne', ...ligneA)],
    },
    art: { feu: [{ nom: 'Déployée', F }], charge: [], defense: [forme('Batterie', A)] },
  }[arme];
  const non = (nom) => { const y = actions(x, t).find((z) => z.nom === nom); return y?.non ? `${nom} : ${y.texte[0].toLowerCase()}${y.texte.slice(1)}.` : ''; };
  return {
    nom: id, detail: u.nom, arme, M: nombre(t.M), C: t.C, pc, munitions: x.mun, statut: x.st, malusMoral: E.moral, regles, acheval: arme === 'art' && t.mouvements[0].cm >= 20, piece: regles.includes('Pièce lourde') ? 12 : 6, tir: !!p.tir,
    ralliement: { permis: x.st === 'rout' ? arme !== 'art' : actions(x, t).some((y) => y.nom === 'Ralliement') }, interdits: { tir: x.mun ? non('Tir') : '', charge: non('Charge') },
    ...Object.fromEntries(Object.entries(formes).map(([k, l]) => [k, l.filter(Boolean)])),
  };
}

/**
 * Affiche l'aide par-dessus le suivi, qui reste en place dessous. contexte, donné par app.js :
 *   app : élément du suivi ; partie(id) : partie en cours, ou undefined ; noter(id de partie, id d'unité, demande) : vrai si c'est noté ;
 *   revenir() : redessine le suivi quand l'aide se ferme, au cas où ses parties ont changé entre-temps ;
 *   panne() : l'aide n'a pas pu s'ouvrir, et le suivi est de nouveau affiché.
 */
export function relierAide({ app, partie, noter, revenir, panne }) {
  let module = null, aide = null, hote = null, enPanne = false;
  const charger = () => module ||= import('../aide/aide.js').catch((e) => { module = null; throw e; });
  const adresse = () => location.hash.slice(1), etapes = () => history.state?.aide || 0;
  // Une unité est désignée par sa partie et son rang : « p123-4 », comme dans l'adresse de sa fiche.
  const trouver = (cle) => { const [id, rang] = String(cle).split('-'), p = partie(id), u = p && unitesDe(p)[+rang]; return u ? { p, id: u.id } : null; };
  const partir = (vers) => location.replace('#' + vers);
  /** Quitte l'aide en remontant n étapes, pour que le bouton Retour du téléphone reste juste ; sans étape, ouvre la fiche ou l'accueil. */
  const sortir = (n, cle) => n ? history.go(-n) : partir(cle && trouver(cle) ? 'fiche-' + cle : 'accueil');
  const contexte = {
    unite: (cle) => { const u = trouver(cle); return u && pourAide(u.p, u.id); },
    noter: (cle, demande) => { const u = trouver(cle); return !!u && noter(u.p.id, u.id, demande); },
    sortir, accueil: () => { location.hash = 'accueil'; },
  };
  const echec = (e) => { console.warn('Aide de jeu :', e); enPanne = true; sortir(etapes()); };
  function cacher() {
    if (!hote || hote.hidden) return;
    hote.hidden = true; app.style.visibility = ''; app.inert = false; revenir();
    try { aide?.cacher(); } catch { /* l'aide est déjà cachée */ }
  }
  async function montrer(neuf) {
    // Élément voisin de #app, pas dedans : le suivi peut se redessiner sans effacer l'aide, et ne reçoit pas ses gestes.
    if (!hote) { hote = document.createElement('div'); hote.id = 'aide'; hote.hidden = true; app.after(hote); }
    try {
      if (!aide) aide = await (await charger()).creerAide(hote, contexte);
      if (!estAide(adresse())) return; // le joueur est reparti pendant le chargement
      hote.hidden = false; app.style.visibility = 'hidden'; app.inert = true; document.title = 'Aide de jeu · Cohésion'; aide.montrer(neuf);
    } catch (e) { hote.remove(); hote = aide = null; app.style.visibility = ''; app.inert = false; if (estAide(adresse())) echec(e); }
  }
  // Bouton Retour du téléphone ou adresse tapée. Cet écouteur passe après celui de app.js, qui a déjà redessiné le suivi.
  addEventListener('hashchange', () => { if (estAide(adresse())) return montrer(false); cacher(); if (enPanne) { enPanne = false; panne(); } });
  return {
    /** Ouvre un écran de l'aide : '' pour son accueil, 'tir', 'regle-zones'… cle : unité concernée. */
    ouvrir(vers = '', cle = '') { history.pushState({ aide: etapes() + 1 }, '', '#aide' + (vers ? '-' + vers : '') + (cle ? '-u-' + cle : '')); return montrer(true); },
    /** Rappel court d'une règle spéciale : { titre, texte, vers } ou null. Échoue si l'aide ne se charge pas. */
    rappel: async (nom) => (await charger()).rappel(nom),
    depart: () => { if (estAide(adresse())) montrer(false); },
  };
}
