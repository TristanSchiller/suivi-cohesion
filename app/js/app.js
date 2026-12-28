// Point d'entrée : adresse (#écran-…), gestes et affichage.
import * as E from './ecrans.js';
import * as M from './partie.js';
import * as F from './ecrans-fin.js';
import * as X from './echange.js';
import { bilanDe } from './stats.js';
import { duree } from './html.js';
import { REGLES, escadronsDe } from './regles.js';
import * as S from './stockage.js';
import { NATIONS } from './pions.js';
import { estAide, relierAide } from './pont-aide.js';

// large : liste et fiche côte à côte ; tactile : téléphone ou tablette, le bilan passe par le menu de partage.
const app = document.getElementById('app'), large = matchMedia('(min-width: 1000px)'), tactile = matchMedia('(pointer: coarse)').matches;
// État de l'affichage, jamais enregistré avec les parties.
// choix : sélection en cours ; plis : bandes repliées, par partie ; gere : { id, sur } partie à renommer ou supprimer, sur = confirmation demandée ;
// dialogue : saisie d'un nom ; feuille : panneau ouvert ; recu : bilan reçu, avant l'ajout ; minutes : temps en cours de correction ;
// sur : confirmation de suppression sur l'écran du bilan ; q : texte de la recherche ; erreur : échec de chargement.
const ui = { choix: S.memo.lire('brouillon', null), plis: {}, gere: null, dialogue: null, feuille: null, recu: null, minutes: 0, sur: false, q: '', erreur: '' };
// index : liste des batailles ; details : ordre de bataille complet, par bataille ; hauteurs : position de défilement, par écran.
let index = null; const details = new Map(), hauteurs = new Map();

// Données ---------------------------------------------------------------
const json = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.json(); };
/** Charge la liste des batailles et, si id est donné, l'ordre de bataille de celle-ci. Rien n'est demandé deux fois. */
async function charger(id) {
  try {
    index ??= await json('donnees/batailles.json');
    if (id && !details.has(id) && index.some((b) => b.id === id)) details.set(id, await json(`donnees/${id}.json`));
    ui.erreur = '';
  } catch { ui.erreur = 'Les ordres de bataille ne se chargent pas. Vérifie la connexion.'; }
  afficher();
}

// Adresse ---------------------------------------------------------------
// L'adresse (#suivi-…) dit quel écran montrer. pile : écrans traversés, le dernier est celui affiché.
const pile = [];
// Pendant que l'aide de jeu est ouverte, l'écran du suivi reste le dernier affiché.
const adresse = () => { const h = location.hash.slice(1); return estAide(h) ? pile.at(-1) || 'accueil' : h || 'accueil'; };
const aller = (r) => { if (r !== adresse()) location.hash = r; };
/** Change d'écran sans ajouter d'étape au bouton Retour du téléphone. */
const remplacer = (r) => { pile[pile.length - 1] = r; location.replace('#' + r); };
let secours = 0;
/** Revient à l'écran r. S'il n'est pas juste avant dans la pile (page rechargée, lien direct), il remplace l'écran actuel. */
function retour(r) {
  if (pile.at(-2) !== r) return remplacer(r);
  history.back(); clearTimeout(secours);
  secours = setTimeout(() => { if (adresse() !== r) remplacer(r); }, 300); // si le navigateur n'est pas revenu en arrière
}
// Tout changement d'écran passe par ici : bouton de l'application, Retour du téléphone ou adresse tapée.
addEventListener('hashchange', () => {
  if (estAide(location.hash.slice(1))) return; // l'aide gère ses écrans elle-même (pont-aide.js)
  const r = adresse(); clearTimeout(secours);
  if (pile.at(-2) === r) pile.pop(); else if (pile.at(-1) !== r) pile.push(r);
  if (r === avantCle) return; // déjà affichée : ne pas fermer un dialogue ouvert entre-temps
  ui.dialogue = ui.feuille = null; ui.sur = false; if (!['parties', 'archives'].includes(r)) ui.gere = null;
  afficher();
});
// Écrans attachés à une partie ; ceux d'une partie en cours (la fiche a sa propre adresse, avec le rang de l'unité). Les autres écrans de partie demandent une partie archivée.
const DE_PARTIE = ['suivi', 'recherche', 'fin', 'temps', 'bilan', 'unitesfin', 'echange', 'recu', 'commun'], EN_COURS = ['suivi', 'fiche', 'recherche', 'fin', 'temps'];
/** Écran à montrer, corrigé selon l'état de la partie : { ecran, partie } ou { ecran, bataille, nat }. */
function lireAdresse() {
  const r = lireEcran(), p = r.partie;
  // Une partie archivée ouvre son bilan, une partie en cours son suivi, quelle que soit l'adresse demandée.
  if (p && p.arc && EN_COURS.includes(r.ecran)) r.ecran = 'bilan';
  if (p && !p.arc && DE_PARTIE.includes(r.ecran) && (!EN_COURS.includes(r.ecran) || (p.tir && ['fin', 'temps'].includes(r.ecran)))) r.ecran = 'suivi';
  return r;
}
/** Découpe l'adresse, sans la corriger. L'identifiant d'une bataille contient lui-même des tirets. */
function lireEcran() {
  const [ecran, ...r] = adresse().split('-'), reste = r.join('-');
  if (ecran === 'unites') return { ecran, bataille: r.slice(0, -1).join('-'), nat: r.at(-1) };
  if (ecran === 'fiche') return { ecran, partie: S.parties.get(r[0]), rang: +r[1] };
  if (DE_PARTIE.includes(ecran)) return { ecran, partie: S.parties.get(reste) };
  return { ecran, bataille: reste };
}

/** Pseudo du joueur : celui de la partie, sinon le dernier saisi sur cet appareil. */
const joueurDe = (p) => p.joueur ?? S.memo.lire('joueur', '');

// Affichage -------------------------------------------------------------
/** Écran d'attente : lance le chargement qui manque, ou montre l'erreur avec « Réessayer ». */
const attente = (id) => { if (!ui.erreur) charger(id); return E.message(ui.erreur || 'Chargement…', ui.erreur && '<button class="principal" data-a="reessayer">Réessayer</button>'); };
/** Toutes les parties, la dernière modifiée d'abord. */
const recentes = () => [...S.parties.values()].sort((x, y) => y.modifie - x.modifie);
/** HTML de l'écran demandé. Une adresse inconnue, ou dont la partie n'existe plus, montre l'accueil (après le switch). */
function vue(r) {
  const stockage = S.etat, p = r.partie;
  switch (r.ecran) {
    case 'parties': case 'archives': return E.parties({ toutes: recentes(), archives: r.ecran === 'archives', gere: ui.gere, stockage });
    case 'batailles': return index ? E.batailles({ liste: index }) : attente();
    case 'nation': case 'unites': {
      const b = index?.find((x) => x.id === r.bataille), detail = details.get(r.bataille);
      if (!index || (b && !detail)) return attente(r.bataille);
      if (!b) break;
      if (r.ecran === 'nation') return E.nation({ b, detail });
      if (!detail.camps[r.nat]) break;
      brouillon(r, detail); return E.selection({ b, detail, nat: r.nat, choix: ui.choix });
    }
    case 'suivi': case 'fiche': {
      if (!p) break;
      const l = M.unitesDe(p), u = l[r.rang], plis = ui.plis[p.id] || {};
      if (r.ecran === 'fiche' && !u) break;
      const id = (u || l[0]).id;
      if (large.matches) return `<div class="duo"><div class="ecran">${E.suivi({ p, plis, courante: id })}</div><div class="ecran">${E.fiche({ p, id, cote: true })}</div></div>`;
      return u ? E.fiche({ p, id }) : E.suivi({ p, plis });
    }
    case 'fin': if (p) return F.terminer({ p }); break;
    case 'temps': if (p) return F.temps({ p, minutes: ui.minutes }); break;
    case 'bilan': if (p) return F.bilan({ p, sur: ui.sur }); break;
    case 'unitesfin': if (p) return F.unitesFin({ p }); break;
    case 'recu': if (p && ui.recu?.pour === p.id) return ui.recu.raison ? F.refuse({ p, ...ui.recu }) : F.recu({ p, ...ui.recu }); // sinon : page rechargée, le bilan reçu est à choisir de nouveau
    case 'echange': if (p) return F.echange({ p, joueur: joueurDe(p), partage: tactile }); break;
    case 'commun': if (p) return F.commun({ p, joueur: joueurDe(p) }); break;
    case 'recherche': if (p) return E.recherche({ p, q: ui.q });
  }
  const enCours = recentes().filter((x) => !x.arc), memo = S.parties.get(S.memo.lire('derniere'));
  return E.accueil({ derniere: memo && !memo.arc ? memo : enCours[0], liste: recentes(), stockage });
}
// Dernier écran dessiné : avant sert à garder la hauteur de défilement, avantCle est son adresse exacte.
let avant = '';
/** Panneau à montrer : celui d'un geste, ou la question posée après une heure sans rien changer. */
const panneau = (r) => {
  if (ui.dialogue) return '';
  if (ui.feuille) return E.feuille(ui.feuille);
  const vide = r.partie && EN_COURS.includes(r.ecran) ? M.inactivite(r.partie) : 0; if (vide < M.OUBLI) return '';
  const t = M.tempsDe(r.partie);
  return E.feuille({ titre: 'Tu jouais toujours ?', texte: `Rien n’a changé dans la partie depuis ${duree(vide)}, et le chronomètre tournait encore.`, boutons: [[`Ne pas compter, rester à ${duree(t - vide)}`, 'oubli', 0], [`Compter, passer à ${duree(t)}`, 'oubli', 1]] });
};
/** Redessine tout l'écran, puis rend ce que le nouveau HTML a effacé : défilement, bouton actif, fiche visible dans la liste. */
function afficher() {
  const r = lireAdresse(), cle = adresse(), duo = large.matches && ['suivi', 'fiche'].includes(r.ecran) && r.partie, ou = duo ? 'duo-' + r.partie.id : cle;
  document.querySelectorAll('.defile').forEach((d, i) => hauteurs.set(avant + '|' + i, d.scrollTop));
  const actif = document.activeElement?.dataset, garde = actif?.a && [actif.a, actif.p];
  app.className = duo ? 'large' : '';
  app.innerHTML = vue(r) + (ui.dialogue ? E.dialogue(ui.dialogue) : panneau(r));
  if (r.partie) { S.memo.ecrire('derniere', r.partie.id); app.style.setProperty('--trait', NATIONS[r.partie.nation].trait); }
  document.title = r.partie ? `${r.partie.nom} · Suivi Cohésion` : 'Suivi Cohésion';
  document.querySelectorAll('.defile').forEach((d, i) => {
    const neuf = cle !== avantCle && (r.ecran === 'fiche' && (!duo || i === 1)); // une autre fiche s'ouvre toujours en haut
    d.scrollTop = neuf ? 0 : hauteurs.get(ou + '|' + i) || 0;
  });
  avant = ou; avantCle = cle;
  // Panneau ouvert : le reste de l'écran ne répond plus, ni au toucher ni au clavier.
  const voile = app.querySelector('.voile'); if (voile) [...app.children].forEach((e) => { e.inert = e !== voile; });
  if (voile && !ui.dialogue) (document.getElementById('code') || voile.querySelector('button')).focus();
  else if (ui.dialogue) { const n = document.getElementById('nom'); n.focus(); n.select(); noter(); }
  else if (garde) [...app.querySelectorAll(`[data-a="${garde[0]}"]`)].find((e) => e.dataset.p === garde[1] && !e.disabled)?.focus({ preventScroll: true });
  if (duo && r.ecran === 'fiche') app.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
}
let avantCle = '';

// Sélection en cours ------------------------------------------------------
/** Garde la sélection en cours si elle concerne ce camp et que ses niveaux et escadrons existent encore ; sinon en commence une vide. */
function brouillon({ bataille, nat }, detail) {
  const c = ui.choix;
  if (c?.bataille === bataille && c.nat === nat && Object.values(c.niveaux).every((t) => detail.types[t]) && Object.values(c.escadrons || {}).every((n) => REGLES.escadrons[n])) return;
  if (c) S.memo.ecrire('brouillon', null);
  ui.choix = { bataille, nat, coches: {}, niveaux: {}, escadrons: {}, ouverts: {}, niveau: '', source: false };
}
/** Change la sélection en cours, la garde sur l'appareil et redessine. */
const choisir = (p) => { ui.choix = { ...ui.choix, ...p }; S.memo.ecrire('brouillon', ui.choix); afficher(); };
/** Toutes les unités du camp choisi, dans l'ordre de bataille. */
const ordre = () => M.parcourir(details.get(ui.choix.bataille).camps[ui.choix.nat].corps);
/** Unités d'une ligne à cocher. cle : 'tout', '=pion', ou une place dans l'ordre de bataille, '0/1/2' pour corps, division, brigade. */
const unitesDeCle = (cle) => ordre().filter((u) => cle === 'tout' || (cle[0] === '=' ? u.id === cle.slice(1) : u.cle === cle || u.cle.startsWith(cle + '/')));
/** l : [[unité, type voulu]]. Seuls les niveaux différents de l'ordre de bataille sont notés. */
function fixerNiveaux(l) {
  const niveaux = { ...ui.choix.niveaux };
  l.forEach(([u, t]) => { if (t === u.type) delete niveaux[u.id]; else niveaux[u.id] = t; });
  choisir({ niveaux });
}

// Dialogue de nom -----------------------------------------------------------
/** Noms déjà pris, sauf celui de la partie qu'on renomme. */
const noms = (sauf) => [...S.parties.values()].filter((p) => p.id !== sauf).map((p) => p.nom);
/** Note sous le champ, à chaque lettre : nom vide ou déjà pris. */
function noter() {
  const v = document.getElementById('nom').value, libre = M.nomLibre(v, noms(ui.dialogue.sauf));
  document.getElementById('note').textContent = !v.trim() ? 'Donne un nom pour continuer.' : libre !== v.trim() ? `Ce nom existe déjà : elle s’appellera « ${libre} ».` : 'Enregistrement automatique à chaque changement.';
  document.querySelector('.dialogue [type=submit]').disabled = !v.trim();
}

// Gestes --------------------------------------------------------------------
/** Partie de l'écran affiché. */
const courante = () => lireAdresse().partie;
/** Applique f à la partie affichée ; n'enregistre et ne redessine que si quelque chose a changé. */
const jouer = (f) => { const p = courante(); if (!p) return; const q = f(p); if (q !== p) { S.enregistrer(q); afficher(); } };
/** Unité de la fiche ouverte. Sur grand écran, c'est la première tant qu'aucune n'est choisie. */
const idFiche = () => { const r = lireAdresse(), l = M.unitesDe(r.partie); return (l[r.rang] || l[0]).id; };
/** D'une fiche à l'autre, l'écran est remplacé : Retour ramène au suivi, pas à la fiche d'avant. */
const ouvrirFiche = (id) => { const p = courante(), r = `fiche-${p.id}-${M.unitesDe(p).findIndex((u) => u.id === id)}`; if (lireAdresse().ecran === 'fiche') remplacer(r); else aller(r); };
/** Montre un écran de bilan ; le retour remonte ensuite vers le bilan ou les archives, pas vers l'écran quitté. */
function versArchive(r) { pile.splice(0, pile.length, ''); remplacer(r); }

// Échange de bilans : fichier d'abord, code à copier sinon.
const monBilan = () => bilanDe(courante(), joueurDe(courante()));
const saisieCode = { titre: 'Code reçu', texte: 'Colle ici le code que l’autre joueur t’a envoyé.', saisie: true, boutons: [['Lire le code', 'lireCode'], ['Annuler', 'fermerFeuille']] };
/** Panneau d'information, avec « Compris » si aucun bouton n'est donné. */
const dire = (f) => { ui.feuille = { boutons: [['Compris', 'fermerFeuille']], ...f }; afficher(); };
/** Copie le code du bilan. Si le navigateur refuse, le code s'affiche pour être copié à la main. */
async function copierCode() {
  const code = await X.coder(monBilan());
  try { await navigator.clipboard.writeText(code); dire({ titre: 'Code copié', texte: 'Colle-le dans un message à l’autre joueur. Il fera « Coller un code à la place ».' }); }
  catch { dire({ titre: 'Code à copier', texte: 'Sélectionne tout le code, copie-le, puis envoie-le à l’autre joueur. Il fera « Coller un code à la place ».', code }); }
}
/** Donne le fichier du bilan par le premier moyen possible : page de Claude, menu de partage du téléphone, téléchargement. */
async function partager() {
  const b = monBilan(), nom = X.nomFichier(b), contenu = X.texteFichier(b, await X.coder(b)), garde = { titre: 'Fichier enregistré', texte: `Envoie « ${nom} » à l’autre joueur, par message ou par courriel. Tu le trouveras dans tes téléchargements.` };
  if (globalThis.claude?.use) {
    const d = await claude.use('downloads').catch(() => null);
    if (!d) return dire({ titre: 'Pas de fichier ici', texte: 'Cette page ne peut pas créer de fichier. Copie plutôt un code.', boutons: [['Copier un code', 'copierCode'], ['Annuler', 'fermerFeuille']] });
    try { await d.save({ filename: nom, data: contenu }); dire(garde); } catch { /* refusé par le joueur */ }
    return;
  }
  const f = new File([contenu], nom, { type: 'text/plain' });
  if (tactile && navigator.canShare?.({ files: [f] })) {
    try { return await navigator.share({ files: [f], title: nom }); } catch (e) { if (e.name === 'AbortError') return; }
  }
  const l = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: nom }); l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 60000);
  dire(garde);
}
/** Lit un bilan reçu et ouvre l'écran d'ajout ou de refus. Un camp absent de la bataille le rend illisible. */
async function recevoir(contenu, source) {
  const p = courante(), b = await X.decoder(contenu); if (!index) await charger();
  const camps = index?.find((x) => x.id === b?.b)?.camps, connu = b && (!camps || camps[b.n]) ? b : null;
  ui.feuille = null; ui.recu = { pour: p.id, b: connu, source, raison: X.refus(p, connu) }; aller('recu-' + p.id);
}

// Une entrée par bouton : data-a donne le nom du geste, data-p son paramètre, toujours du texte.
const gestes = {
  aller, retour,
  // Accueil et liste des parties
  reessayer: () => { ui.erreur = ''; afficher(); },
  ouvrir: (id) => aller('suivi-' + id),
  gerer: (id) => { ui.gere = ui.gere?.id === id && !ui.gere.sur ? null : { id }; afficher(); },
  confirmer: (id) => { ui.gere = { id, sur: true }; afficher(); },
  onglet: (r) => { ui.gere = null; remplacer(r); },
  // Chronomètre et fin de partie
  chrono: () => jouer((p) => M.basculerChrono(p)),
  oubli: (garder) => jouer((p) => M.trancherOubli(p, garder === '1')),
  resultat: (k) => jouer((p) => M.preparerFin(p, { res: p.fin?.res === k ? '' : k })),
  corriger: () => { ui.minutes = Math.floor(M.tempsDe(courante()) / 60000); aller('temps-' + courante().id); },
  minutes: (d) => { ui.minutes = Math.max(0, ui.minutes + +d); afficher(); },
  fixerTemps: () => { const p = courante(), m = ui.minutes; if (m !== Math.floor(M.tempsDe(p) / 60000)) S.enregistrer(M.corrigerTemps(p, m * 60000)); retour('fin-' + p.id); },
  archiver: () => { const p = courante(); S.enregistrer(M.archiver(p)); versArchive('bilan-' + p.id); },
  reprendrePartie: () => { const p = courante(); S.enregistrer(M.reprendre(p)); pile.splice(0, pile.length, ''); remplacer('suivi-' + p.id); },
  surBilan: (x) => { ui.sur = !!x; afficher(); },
  supprimerBilan: () => { S.supprimer(courante().id); ui.sur = false; retour('archives'); },
  // Échange de bilans
  partager, copierCode, collerCode: () => { ui.feuille = saisieCode; afficher(); },
  choisirFichier: () => document.getElementById('fichier').click(),
  fermerFeuille: () => { ui.feuille = null; afficher(); },
  lireCode: () => { const v = document.getElementById('code').value; if (v.trim()) return recevoir(v, 'Code collé'); ui.feuille = { ...saisieCode, erreur: 'Colle d’abord le code dans le cadre.' }; afficher(); },
  ajouterBilan: () => { const p = courante(), b = ui.recu?.b; if (!b) return; S.enregistrer(M.ajouterBilan(p, b)); ui.recu = null; versArchive('commun-' + p.id); },
  retirerBilan: (i) => { const p = courante(); S.enregistrer(M.retirerBilan(p, i)); if (S.parties.get(p.id).autres.length) afficher(); else retour('bilan-' + p.id); },
  // Gestion d'une partie, et fermeture du dialogue de nom
  supprimer: (id) => { ui.gere = null; S.supprimer(id); afficher(); },
  renommer: (id) => { ui.dialogue = { titre: 'Nouveau nom', valeur: S.parties.get(id).nom, bouton: 'Renommer', sauf: id, ok: (nom) => { S.enregistrer(M.renommer(S.parties.get(id), nom)); ui.gere = null; } }; afficher(); },
  fermer: () => { ui.dialogue = null; afficher(); },
  // Choix des unités. camp : « bataille-nation » ; changer de camp oublie la sélection précédente.
  camp: (r) => { const nat = r.split('-').at(-1), bataille = r.slice(0, -nat.length - 1); if (ui.choix?.bataille !== bataille || ui.choix.nat !== nat) ui.choix = null; aller('unites-' + r); },
  cocher: (cle) => { const l = unitesDeCle(cle), coches = { ...ui.choix.coches }, tous = l.every((u) => coches[u.id]); l.forEach((u) => { if (tous) delete coches[u.id]; else coches[u.id] = true; }); choisir({ coches }); },
  deplier: (cle) => choisir({ ouverts: { ...ui.choix.ouverts, [cle]: !ui.choix.ouverts[cle] } }),
  source: () => choisir({ source: !ui.choix.source }),
  // niveaux ouvre les réglages d'un pion ; niveau change celui du pion ; regiment donne ce niveau à tous les pions du régiment.
  niveaux: (id) => choisir({ niveau: ui.choix.niveau === id ? '' : id }) || app.querySelector('.niveaux')?.scrollIntoView({ block: 'nearest' }),
  niveau: (x) => { const [id, t] = x.split('|'); fixerNiveaux(ordre().filter((u) => u.id === id).map((u) => [u, t])); },
  regiment: (x) => {
    const [id, nom] = x.split('|'), T = details.get(ui.choix.bataille).types, l = ordre(), r = l.find((u) => u.id === id).regiment;
    fixerNiveaux(l.filter((u) => u.regiment === r).map((u) => [u, T[u.type].niveaux?.find((n) => n.nom === nom)?.type]).filter((y) => y[1]));
  },
  escadrons: (x) => {
    const [id, n] = x.split('|'), u = ordre().find((y) => y.id === id), escadrons = { ...ui.choix.escadrons };
    if (+n === escadronsDe(details.get(ui.choix.bataille).types[u.type])) delete escadrons[id]; else escadrons[id] = +n;
    choisir({ escadrons });
  },
  // Retour aux niveaux et escadrons de l'ordre de bataille. Les unités cochées le restent.
  retablir: () => choisir({ niveaux: {}, escadrons: {}, niveau: '' }),
  creer: () => {
    const c = ui.choix, b = index.find((x) => x.id === c.bataille), d = details.get(c.bataille);
    ui.dialogue = { titre: 'Nom de la partie', valeur: M.nomLibre(`${b.nom} ${NATIONS[c.nat].nom}`, noms()), pseudo: S.memo.lire('joueur', ''), bouton: 'Commencer', ok: (nom, joueur) => {
      S.memo.ecrire('joueur', joueur);
      const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      S.enregistrer(M.creerPartie({ id, nom, joueur, bataille: b, nation: c.nat, corps: d.camps[c.nat].corps, types: d.types, coches: c.coches, niveaux: c.niveaux, escadrons: c.escadrons }));
      ui.choix = null; S.memo.ecrire('brouillon', null);
      pile.splice(0, pile.length - 1); // le retour quitte vers la liste des parties, pas vers la sélection
      pile[0] = ''; remplacer('suivi-' + id);
    } }; afficher();
  },
  // Aide de jeu. aide : écran de l'aide ; aideUnite : test avec l'unité de la fiche ; regle : rappel d'une règle spéciale.
  aide: (vers) => { ui.feuille = null; afficher(); Aide.ouvrir(vers); },
  aideUnite: (vers) => { const p = courante(), id = idFiche(); Aide.ouvrir(vers, `${p.id}-${M.unitesDe(p).findIndex((u) => u.id === id)}`); },
  regle: async (nom) => {
    const r = await Aide.rappel(nom).catch(() => undefined); if (r === undefined) return panneAide();
    dire({ titre: r?.titre || nom, texte: r?.texte || 'Cette règle n’a pas encore de rappel.', boutons: [['Fermer', 'fermerFeuille'], ['Lire la règle', 'aide', r?.vers || 'regle-speciales']] });
  },
  // Suivi et fiche
  plier: (x) => { const [cle, v] = x.split('|'), id = courante().id; ui.plis[id] = { ...ui.plis[id], [cle]: v === 'true' }; afficher(); },
  tir: () => jouer(M.commencerTir), finirTir: () => jouer(M.finirTir), manche: () => jouer(M.mancheSuivante), annuler: () => jouer(M.annuler),
  fiche: ouvrirFiche,
  voisine: (d) => { const l = M.unitesDe(courante()), i = l.findIndex((u) => u.id === idFiche()); ouvrirFiche(l[(i + +d + l.length) % l.length].id); },
  statut: (st) => jouer((p) => M.changerStatut(p, idFiche(), st)),
  compter: (x) => { const [quoi, d] = x.split('|'); jouer((p) => M.compter(p, idFiche(), quoi, +d)); },
};
const panneAide = () => dire({ titre: 'L’aide ne s’ouvre pas', texte: 'Le suivi de tes parties continue normalement. Recharge la page pour réessayer.' });
const Aide = relierAide({
  app, panne: panneAide, revenir: afficher,
  partie: (id) => { const p = S.parties.get(id); return p && !p.arc ? p : undefined; },
  noter: (id, unite, demande) => { const p = S.parties.get(id), q = p && !p.arc ? M.noterResultat(p, unite, demande) : p; if (!q || q === p) return false; S.enregistrer(q); afficher(); return true; },
});
// Un seul écouteur par type d'événement, posé sur #app : le HTML peut être remplacé sans rien rebrancher.
app.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) gestes[b.dataset.a](b.dataset.p); });
// Champs enregistrés pendant la saisie. L'écran n'est pas redessiné, sinon le clavier se fermerait.
app.addEventListener('input', (e) => {
  if (e.target.id === 'q') { ui.q = e.target.value; document.getElementById('trouvees').innerHTML = E.trouvees({ p: courante(), q: ui.q }); }
  if (e.target.id === 'nom') noter();
  if (e.target.id === 'joueur') { const nom = e.target.value.trim(); S.memo.ecrire('joueur', nom); S.enregistrer(M.nommerJoueur(courante(), nom)); }
  if (e.target.id === 'note-partie') S.enregistrer(M.preparerFin(courante(), { note: e.target.value }));
});
// Fichier choisi. Trop gros ou impossible à lire : traité comme un bilan illisible.
app.addEventListener('change', async (e) => {
  const f = e.target.id === 'fichier' && e.target.files[0]; if (!f) return;
  recevoir(f.size > 200000 ? '' : await f.text().catch(() => ''), f.name);
});
// Le seul formulaire est le dialogue de nom : ok reçoit le nom rendu libre et le pseudo.
app.addEventListener('submit', (e) => {
  e.preventDefault(); const v = document.getElementById('nom').value; if (!v.trim()) return;
  const d = ui.dialogue, joueur = document.getElementById('pseudo')?.value.trim(); ui.dialogue = null; d.ok(M.nomLibre(v, noms(d.sauf)), joueur); afficher();
});
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (ui.dialogue) gestes.fermer(); else if (ui.feuille) gestes.fermerFeuille(); });
// Temps affiché : chaque seconde la première minute, puis à chaque minute. Rien ne tourne quand l'écran est éteint : le temps se calcule depuis l'heure du départ.
function battre() {
  const n = document.getElementById('temps'), r = n && lireAdresse(); if (!r?.partie) return;
  if (M.inactivite(r.partie) >= M.OUBLI && !app.querySelector('.voile')) return afficher();
  const t = duree(M.tempsDe(r.partie)); if (n.textContent !== t) { n.textContent = t; n.closest('button').setAttribute('aria-label', `Temps de jeu ${t}, mettre en pause`); }
}
setInterval(battre, 1000);
addEventListener('visibilitychange', () => { if (!document.hidden) battre(); });
large.addEventListener('change', afficher);

// Départ ---------------------------------------------------------------------
// Les parties de l'appareil s'affichent tout de suite ; celles du compte Claude, s'il y en a un, arrivent ensuite.
S.charger(); pile.push(estAide(location.hash.slice(1)) ? '' : adresse()); afficher(); if (!index) charger(); Aide.depart();
S.relier((id) => {
  if (ui.dialogue || ui.feuille || document.activeElement?.matches('input, textarea')) return; // ne pas couper une saisie
  const r = lireAdresse(); if (id === null ? ['accueil', 'parties', 'archives'].includes(r.ecran) : true) afficher();
});
// Hors connexion : seulement sur un hébergement à soi, pas dans la page de Claude.
if ('serviceWorker' in navigator && window.top === window && !globalThis.claude) navigator.serviceWorker.register('sw.js').catch(() => {});
