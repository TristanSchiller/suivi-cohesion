// Ce que l'aide accepte de savoir sur une unité. C'est le seul format partagé avec le reste de l'application.
// L'application donne une copie ; l'aide la relit ici champ par champ. Un champ absent ou abîmé prend une valeur neutre,
// et une unité illisible donne null : le test s'ouvre alors « Sans unité choisie ».
//   nom, detail                  textes : « 10Lé·2 », « 10e léger »
//   arme                         'inf', 'cav' ou 'art'
//   M, C, pc                     Moral, cohésion de départ, cohésion actuelle (réserve comprise)
//   munitions                    nombre, ou null si l'unité ne tire jamais
//   statut                       'ok', 'rout' (en déroute) ou 'out' (éliminée)
//   malusMoral                   effet de la fatigue sur le Moral, 0 ou négatif
//   regles                       noms des règles spéciales
//   acheval                      artillerie à cheval
//   piece                        12 pour une grosse pièce, 6 sinon : canon proposé au départ
//   tir                          vrai pendant la phase de tir
//   ralliement                   { permis } : l'unité peut tenter un ralliement
//   interdits                    { tir, charge } : pourquoi l'unité ne peut pas, ou ''
//   feu                          formations qui tirent : [{ nom, F, pc }] ; pc : seulement si le pion détaché tire avec ses propres PC
//   charge, defense              formations en mêlée : [{ nom, A, Acav, bonus, carre }] ; Acav : Assaut contre la cavalerie ; bonus : bonus de charge ; carre : annule celui de la cavalerie
const nombre = (x, sinon) => Number.isFinite(x) ? x : sinon, texte = (x) => typeof x === 'string' ? x : '', liste = (x) => Array.isArray(x) ? x : [], objet = (x) => x && typeof x === 'object' ? x : {};
export function lireUnite(brut) {
  const u = objet(brut); if (!texte(u.nom) || !['inf', 'cav', 'art'].includes(u.arme) || !Number.isFinite(u.pc)) return null;
  const melee = (l) => { const r = liste(l).map(objet).map((f) => ({ nom: texte(f.nom) || 'Unité', A: nombre(f.A, 0), Acav: nombre(f.Acav, nombre(f.A, 0)), bonus: nombre(f.bonus, 0), carre: !!f.carre })); return r.length ? r : [{ nom: 'Unité', A: 0, Acav: 0, bonus: 0, carre: false }]; };
  const feu = liste(u.feu).map(objet).map((f) => ({ nom: texte(f.nom) || 'Unité', F: nombre(f.F, 0), ...(Number.isFinite(f.pc) ? { pc: f.pc } : {}) }));
  return {
    nom: u.nom, detail: texte(u.detail), arme: u.arme, M: nombre(u.M, 0), C: nombre(u.C, u.pc), pc: Math.max(0, u.pc), munitions: feu.length ? nombre(u.munitions, null) : null,
    statut: ['ok', 'rout', 'out'].includes(u.statut) ? u.statut : 'ok', malusMoral: nombre(u.malusMoral, 0), regles: liste(u.regles).filter((x) => typeof x === 'string'),
    acheval: !!u.acheval, piece: u.piece === 12 ? 12 : 6, tir: !!u.tir, ralliement: { permis: !!objet(u.ralliement).permis }, interdits: { tir: texte(objet(u.interdits).tir), charge: texte(objet(u.interdits).charge) },
    feu: feu.length ? feu : [{ nom: 'Unité', F: 0 }], charge: melee(u.charge), defense: melee(u.defense),
  };
}
