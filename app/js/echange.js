// Échange de bilans entre joueurs, par fichier ou par code. Le contenu reçu vient d'ailleurs : tout est vérifié avant usage.
import { NATIONS } from './pions.js';

// Limite en octets, avant et après décompression : un petit fichier compressé peut en cacher un énorme.
const TAILLE_MAX = 200000;
// base64 sans + / ni =, que les messageries abîment parfois ; versOctets fait l'inverse.
const versTexte = (o) => { let s = ''; for (const x of o) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const versOctets = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** Compresse ou décompresse, selon le flux donné ; s'arrête dès que TAILLE_MAX est dépassée. */
async function passer(octets, flux) {
  const lecteur = new Blob([octets]).stream().pipeThrough(flux).getReader(), l = []; let n = 0;
  for (;;) { const { done, value } = await lecteur.read(); if (done) break; n += value.length; if (n > TAILLE_MAX) { lecteur.cancel().catch(() => {}); throw new Error('trop long'); } l.push(value); }
  return new Uint8Array(await new Blob(l).arrayBuffer());
}

/** COH1 : compressé ; COH0 : non compressé, pour les navigateurs anciens. */
export async function coder(bilan) {
  const octets = new TextEncoder().encode(JSON.stringify(bilan));
  return globalThis.CompressionStream ? 'COH1.' + versTexte(await passer(octets, new CompressionStream('deflate'))) : 'COH0.' + versTexte(octets);
}
/** Contenu du fichier : quelques lignes pour le joueur, puis le code. */
export const texteFichier = (bilan, code) => `Bilan de partie, Suivi Cohésion\n${bilan.nom}, ${NATIONS[bilan.n].nom}${bilan.j ? ', ' + bilan.j : ''}\nPour l’ajouter : ouvre ta partie archivée, « Réunir les bilans », puis « Choisir un fichier ».\n\n${code}\n`;
/** Nom du fichier, sans les caractères refusés par les téléphones et les ordinateurs. */
export const nomFichier = (bilan) => `${bilan.nom} ${NATIONS[bilan.n].nom}${bilan.j ? ' ' + bilan.j : ''}`.replace(/[^\p{L}\p{N} '’-]/gu, '').trim() + '.txt';

// Contrôles de base : nombre entier positif, texte pas trop long.
const entier = (x, max = 1e6) => Number.isInteger(x) && x >= 0 && x <= max;
const texte = (x, max) => typeof x === 'string' && x.length <= max;
/** Rend un bilan propre, ou null si un champ manque ou sort des limites. */
export function verifier(d) {
  if (!d || d.v !== 1 || !texte(d.i, 40) || !d.i || !texte(d.b, 60) || !texte(d.nom, 60) || !Object.hasOwn(NATIONS, d.n) || !texte(d.j, 30) || !['', 'V', 'I', 'D'].includes(d.r)) return null;
  if (!entier(d.m, 200) || !d.m || !Number.isFinite(d.t) || d.t < 0 || d.t > 1e10 || !entier(d.u, 5000) || !entier(d.p) || !entier(d.pp)) return null;
  if (!Array.isArray(d.s) || d.s.length !== d.m + 1 || !d.s.every((x) => x === null || entier(x)) || !d.s[0] || d.s.at(-1) === null) return null;
  if (!Array.isArray(d.mu) || d.mu.length !== 2 || !d.mu.every((x) => entier(x)) || !d.h || typeof d.h !== 'object') return null;
  const h = {};
  for (const [k, l] of Object.entries(d.h)) { if (!/^\d{1,3}$/.test(k) || +k < 1 || +k > d.m || !Array.isArray(l) || l.length > 5000 || !l.every((x) => texte(x, 30))) return null; h[+k] = [...l]; }
  return { v: 1, i: d.i, b: d.b, nom: d.nom, n: d.n, j: d.j, r: d.r, m: d.m, t: d.t, s: [...d.s], u: d.u, p: d.p, pp: d.pp, mu: [...d.mu], h };
}
/** Lit un fichier ou un code collé, même coupé en plusieurs lignes par une messagerie. Rend null si rien n'est lisible. */
export async function decoder(contenu) {
  const brut = String(contenu).slice(0, TAILLE_MAX), i = brut.search(/COH[01]\./); if (i < 0) return null;
  const suite = brut.slice(i);
  // Le code tel quel d'abord, puis sans espaces ni retours à la ligne.
  for (const t of [suite.match(/^COH[01]\.[\w-]+/)?.[0], suite.replace(/\s+/g, '').match(/^COH[01]\.[\w-]+/)?.[0]]) {
    if (!t) continue;
    try {
      const o = versOctets(t.slice(5)), clair = t[3] === '1' ? await passer(o, new DecompressionStream('deflate')) : o;
      const b = verifier(JSON.parse(new TextDecoder().decode(clair))); if (b) return b;
    } catch { /* essai suivant */ }
  }
  return null;
}
/** Pourquoi un bilan ne peut pas rejoindre la partie, ou '' s'il convient. */
export const refus = (p, b) => !b ? 'illisible' : b.b !== p.bataille.id ? 'bataille' : b.i === p.id ? 'mien' : '';
/** Vérifications montrées avant l'ajout : [{ nom, texte, ok }]. */
export function verifications(p, b) {
  const noms = { V: 'victoire', I: 'égalité', D: 'défaite' }, qui = b.j || 'l’autre joueur', moi = p.arc?.res || '', l = [{ nom: 'Même bataille', texte: `${p.bataille.nom}, ${p.bataille.date}`, ok: true }];
  const manches = (n) => `${n} ${n > 1 ? 'manches' : 'manche'}`;
  l.push(b.m === p.manche ? { nom: 'Même durée', texte: `${manches(b.m)} des deux côtés`, ok: true } : { nom: 'Durées différentes', texte: `${manches(p.manche)} pour toi, ${manches(b.m)} pour ${qui}`, ok: false });
  if (moi && b.r) {
    const allies = b.n === p.nation, attendu = allies ? moi : { V: 'D', D: 'V', I: 'I' }[moi], ok = b.r === attendu;
    l.push({ nom: ok ? 'Résultats compatibles' : 'Résultats différents', texte: `${noms[moi][0].toUpperCase() + noms[moi].slice(1)} pour toi, ${noms[b.r]} pour ${qui}`, ok });
  }
  return l;
}
