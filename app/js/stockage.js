// Enregistrement des parties : d'abord sur l'appareil, puis, quand la page est ouverte dans Claude,
// dans le compte du joueur (les mêmes parties sur le téléphone et l'ordinateur). La copie la plus récente gagne.
// Début de toutes les clés. Clés : partie.<id>, supprimees, et les mémos (brouillon, joueur, derniere).
const P = 'cohesion.v1.';
const lire = (k, defaut) => { try { return JSON.parse(localStorage.getItem(P + k)) ?? defaut; } catch { return defaut; } };
const ecrire = (k, v) => { try { localStorage.setItem(P + k, JSON.stringify(v)); return true; } catch { return false; } };
const effacer = (k) => { try { localStorage.removeItem(P + k); } catch { /* stockage refusé */ } };

// Toutes les parties connues, par identifiant : c'est ce que les écrans lisent.
export const parties = new Map();
// local : l'appareil accepte d'enregistrer, essayé dès l'ouverture.
export const etat = { local: ecrire('essai', 1), compte: 'absent' }; // compte : absent, connexion, relie, erreur
// supprimees : date de suppression par partie, pour qu'un autre appareil ne la fasse pas revenir ; distantes : date de la copie du compte ;
// dossier : parties du compte, null tant qu'il n'est pas relié ; prevenir : redessine l'écran.
let supprimees = {}, distantes = new Map(), dossier = null, prevenir = () => {};

/** Lit les parties de l'appareil, et demande au navigateur de ne pas les effacer s'il manque de place. */
export function charger() {
  effacer('essai');
  supprimees = lire('supprimees', {});
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(P + 'partie.')) { const p = lire(k.slice(P.length)); if (p?.v === 1) parties.set(p.id, p); }
    navigator.storage?.persist?.().catch(() => {});
  } catch { /* stockage refusé */ }
}
/** Petites valeurs propres à l'appareil, jamais envoyées au compte. */
export const memo = { lire, ecrire };

/** Garde la partie sur l'appareil tout de suite, puis dans le compte. */
export function enregistrer(p) {
  parties.set(p.id, p);
  etat.local = ecrire('partie.' + p.id, p);
  pousser(p.id);
}
/** Supprime la partie partout, en notant la date de suppression. */
export function supprimer(id) {
  const quand = Math.max(Date.now(), (parties.get(id)?.modifie || 0) + 1);
  parties.delete(id); effacer('partie.' + id);
  supprimees[id] = quand; ecrire('supprimees', supprimees);
  pousser(id);
}

// Compte Claude. Une seule écriture à la fois par partie ; les gestes rapprochés sont regroupés.
// file : parties dont l'envoi est en cours ; quandDe : date du dernier changement, suppression comprise.
const file = new Map();
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const quandDe = (id) => parties.get(id)?.modifie || supprimees[id] || 0;
/** Envoie la partie tant que le compte n'a pas la dernière version. Un compte occupé est réessayé, de plus en plus tard, cinq fois au plus. */
async function pousser(id, delai = 700) {
  if (!dossier || file.has(id)) return;
  file.set(id, true);
  try {
    await attendre(delai);
    let essais = 0;
    while (dossier && quandDe(id) > (distantes.get(id) || 0)) {
      const p = parties.get(id), modifie = quandDe(id);
      try {
        await dossier.doc(id).set(p ? { modifie, partie: JSON.stringify(p) } : { modifie, supprimee: true });
        distantes.set(id, Math.max(modifie, distantes.get(id) || 0)); essais = 0;
        if (etat.compte !== 'relie') { etat.compte = 'relie'; prevenir(null); }
      } catch (e) {
        if (++essais > 5 || !['unavailable', 'resource_exhausted'].includes(e?.code)) { etat.compte = 'erreur'; prevenir(null); break; }
        await attendre(2000 * essais);
      }
    }
  } finally { file.delete(id); }
}

/** Relie les parties au compte. surChangement(id) est appelé quand une partie arrive d'un autre appareil. */
export async function relier(surChangement) {
  prevenir = surChangement;
  if (!globalThis.claude?.use) return;
  etat.compte = 'connexion'; prevenir(null);
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const moi = db && user && await user.id();
    if (!moi) { etat.compte = 'absent'; return prevenir(null); }
    const mien = db.collection('data/users/' + moi);
    mien.onSnapshot((snap) => {
      for (const d of snap.docs) recevoir(d.id, d.data());
      if (snap.metadata.fromCache || dossier) return;
      // Première réponse complète : on envoie ce que le compte n'a pas encore.
      dossier = mien; etat.compte = 'relie'; prevenir(null);
      for (const id of new Set([...parties.keys(), ...Object.keys(supprimees)])) pousser(id, 0);
    }, () => { dossier = null; etat.compte = 'erreur'; prevenir(null); });
  } catch { etat.compte = 'erreur'; prevenir(null); }
}
/** Version venue du compte : ignorée si celle de l'appareil est aussi récente, ou si son contenu n'est pas une partie. */
function recevoir(id, d) {
  distantes.set(id, Math.max(d.modifie, distantes.get(id) || 0));
  if (d.modifie <= quandDe(id)) return;
  if (d.supprimee) {
    supprimees[id] = d.modifie; ecrire('supprimees', supprimees);
    parties.delete(id); effacer('partie.' + id);
  } else {
    let p; try { p = JSON.parse(d.partie); } catch { return; }
    if (p?.v !== 1 || p.id !== id) return;
    parties.set(id, p); etat.local = ecrire('partie.' + id, p);
  }
  prevenir(id);
}
