// Point d'entrée : adresse (#écran-…), gestes et affichage.
import * as E from './ecrans.js';
import * as M from './partie.js';
import { escadronsDe } from './regles.js';
import * as S from './stockage.js';
import { NATIONS } from './pions.js';

const app = document.getElementById('app'), large = matchMedia('(min-width: 1000px)');
const ui = { choix: S.memo.lire('brouillon', null), plis: {}, gere: null, dialogue: null, q: '', erreur: '' };
let index = null; const details = new Map(), hauteurs = new Map();

// Données ---------------------------------------------------------------
const json = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.json(); };
async function charger(id) {
  try {
    index ??= await json('donnees/batailles.json');
    if (id && !details.has(id) && index.some((b) => b.id === id)) details.set(id, await json(`donnees/${id}.json`));
    ui.erreur = '';
  } catch { ui.erreur = 'Les ordres de bataille ne se chargent pas. Vérifie la connexion.'; }
  afficher();
}

// Adresse ---------------------------------------------------------------
const pile = [];
const adresse = () => location.hash.slice(1) || 'accueil';
const aller = (r) => { if (r !== adresse()) location.hash = r; };
const remplacer = (r) => { pile[pile.length - 1] = r; location.replace('#' + r); };
function retour(r) {
  if (pile.at(-2) !== r) return remplacer(r);
  history.back();
  setTimeout(() => { if (adresse() !== r) remplacer(r); }, 300);
}
addEventListener('hashchange', () => {
  const r = adresse();
  if (pile.at(-2) === r) pile.pop(); else if (pile.at(-1) !== r) pile.push(r);
  if (r === avantCle) return; // déjà affichée : ne pas fermer un dialogue ouvert entre-temps
  ui.dialogue = null; if (r !== 'parties') ui.gere = null;
  afficher();
});
function lireAdresse() {
  const [ecran, ...r] = adresse().split('-'), reste = r.join('-');
  if (ecran === 'unites') return { ecran, bataille: r.slice(0, -1).join('-'), nat: r.at(-1) };
  if (ecran === 'fiche') return { ecran, partie: S.parties.get(r[0]), rang: +r[1] };
  if (ecran === 'suivi' || ecran === 'recherche') return { ecran, partie: S.parties.get(reste) };
  return { ecran, bataille: reste };
}

// Affichage -------------------------------------------------------------
const attente = (id) => { if (!ui.erreur) charger(id); return E.message(ui.erreur || 'Chargement…', ui.erreur && '<button class="principal" data-a="reessayer">Réessayer</button>'); };
const recentes = () => [...S.parties.values()].sort((x, y) => y.modifie - x.modifie);
function vue(r) {
  const stockage = S.etat, p = r.partie;
  switch (r.ecran) {
    case 'parties': return E.parties({ liste: recentes(), gere: ui.gere, stockage });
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
    case 'recherche': if (p) return E.recherche({ p, q: ui.q });
  }
  const derniere = S.parties.get(S.memo.lire('derniere')) || recentes()[0];
  return E.accueil({ derniere, n: S.parties.size, stockage });
}
let avant = '';
function afficher() {
  const r = lireAdresse(), cle = adresse(), duo = large.matches && ['suivi', 'fiche'].includes(r.ecran) && r.partie, ou = duo ? 'duo-' + r.partie.id : cle;
  document.querySelectorAll('.defile').forEach((d, i) => hauteurs.set(avant + '|' + i, d.scrollTop));
  const actif = document.activeElement?.dataset, garde = actif?.a && [actif.a, actif.p];
  app.className = duo ? 'large' : '';
  app.innerHTML = vue(r) + (ui.dialogue ? E.dialogue(ui.dialogue) : '');
  if (r.partie) { S.memo.ecrire('derniere', r.partie.id); app.style.setProperty('--trait', NATIONS[r.partie.nation].trait); }
  document.title = r.partie ? `${r.partie.nom} · Suivi Cohésion` : 'Suivi Cohésion';
  document.querySelectorAll('.defile').forEach((d, i) => {
    const neuf = cle !== avantCle && (r.ecran === 'fiche' && (!duo || i === 1)); // une autre fiche s'ouvre toujours en haut
    d.scrollTop = neuf ? 0 : hauteurs.get(ou + '|' + i) || 0;
  });
  avant = ou; avantCle = cle;
  if (ui.dialogue) { [...app.children].forEach((e) => { e.inert = !e.matches('.voile'); }); const n = document.getElementById('nom'); n.focus(); n.select(); noter(); }
  else if (garde) [...app.querySelectorAll(`[data-a="${garde[0]}"]`)].find((e) => e.dataset.p === garde[1] && !e.disabled)?.focus({ preventScroll: true });
  if (duo && r.ecran === 'fiche') app.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
}
let avantCle = '';

// Sélection en cours ------------------------------------------------------
function brouillon({ bataille, nat }, detail) {
  const c = ui.choix;
  if (c?.bataille === bataille && c.nat === nat && Object.values(c.niveaux).every((t) => detail.types[t])) return;
  ui.choix = { bataille, nat, coches: {}, niveaux: {}, escadrons: {}, ouverts: {}, niveau: '', source: false };
}
const choisir = (p) => { ui.choix = { ...ui.choix, ...p }; S.memo.ecrire('brouillon', ui.choix); afficher(); };
const ordre = () => M.parcourir(details.get(ui.choix.bataille).camps[ui.choix.nat].corps);
const unitesDeCle = (cle) => ordre().filter((u) => cle === 'tout' || (cle[0] === '=' ? u.id === cle.slice(1) : u.cle === cle || u.cle.startsWith(cle + '/')));
function fixerNiveaux(l) {
  const niveaux = { ...ui.choix.niveaux };
  l.forEach(([u, t]) => { if (t === u.type) delete niveaux[u.id]; else niveaux[u.id] = t; });
  choisir({ niveaux });
}

// Dialogue de nom -----------------------------------------------------------
const noms = (sauf) => [...S.parties.values()].filter((p) => p.id !== sauf).map((p) => p.nom);
function noter() {
  const v = document.getElementById('nom').value, libre = M.nomLibre(v, noms(ui.dialogue.sauf));
  document.getElementById('note').textContent = !v.trim() ? 'Donne un nom pour continuer.' : libre !== v.trim() ? `Ce nom existe déjà : elle s’appellera « ${libre} ».` : 'Enregistrement automatique à chaque changement.';
  document.querySelector('.dialogue [type=submit]').disabled = !v.trim();
}

// Gestes --------------------------------------------------------------------
const courante = () => lireAdresse().partie;
const jouer = (f) => { const p = courante(); if (!p) return; const q = f(p); if (q !== p) { S.enregistrer(q); afficher(); } };
const idFiche = () => { const r = lireAdresse(), l = M.unitesDe(r.partie); return (l[r.rang] || l[0]).id; };
const ouvrirFiche = (id) => { const p = courante(), r = `fiche-${p.id}-${M.unitesDe(p).findIndex((u) => u.id === id)}`; if (lireAdresse().ecran === 'fiche') remplacer(r); else aller(r); };
const gestes = {
  aller, retour,
  reessayer: () => { ui.erreur = ''; afficher(); },
  ouvrir: (id) => aller('suivi-' + id),
  gerer: (id) => { ui.gere = ui.gere?.id === id && !ui.gere.sur ? null : { id }; afficher(); },
  confirmer: (id) => { ui.gere = { id, sur: true }; afficher(); },
  supprimer: (id) => { ui.gere = null; S.supprimer(id); afficher(); },
  renommer: (id) => { ui.dialogue = { titre: 'Nouveau nom', valeur: S.parties.get(id).nom, bouton: 'Renommer', sauf: id, ok: (nom) => { S.enregistrer(M.renommer(S.parties.get(id), nom)); ui.gere = null; } }; afficher(); },
  fermer: () => { ui.dialogue = null; afficher(); },
  camp: (r) => { const nat = r.split('-').at(-1), bataille = r.slice(0, -nat.length - 1); if (ui.choix?.bataille !== bataille || ui.choix.nat !== nat) ui.choix = null; aller('unites-' + r); },
  cocher: (cle) => { const l = unitesDeCle(cle), coches = { ...ui.choix.coches }, tous = l.every((u) => coches[u.id]); l.forEach((u) => { if (tous) delete coches[u.id]; else coches[u.id] = true; }); choisir({ coches }); },
  deplier: (cle) => choisir({ ouverts: { ...ui.choix.ouverts, [cle]: !ui.choix.ouverts[cle] } }),
  source: () => choisir({ source: !ui.choix.source }),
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
  retablir: () => choisir({ niveaux: {}, escadrons: {}, niveau: '' }),
  creer: () => {
    const c = ui.choix, b = index.find((x) => x.id === c.bataille), d = details.get(c.bataille);
    ui.dialogue = { titre: 'Nom de la partie', valeur: M.nomLibre(`${b.nom} ${NATIONS[c.nat].nom}`, noms()), bouton: 'Commencer', ok: (nom) => {
      const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      S.enregistrer(M.creerPartie({ id, nom, bataille: b, nation: c.nat, corps: d.camps[c.nat].corps, types: d.types, coches: c.coches, niveaux: c.niveaux, escadrons: c.escadrons }));
      ui.choix = null; S.memo.ecrire('brouillon', null);
      pile.splice(0, pile.length - 1); // le retour quitte vers la liste des parties, pas vers la sélection
      pile[0] = ''; remplacer('suivi-' + id);
    } }; afficher();
  },
  plier: (x) => { const [cle, v] = x.split('|'), id = courante().id; ui.plis[id] = { ...ui.plis[id], [cle]: v === 'true' }; afficher(); },
  tir: () => jouer(M.commencerTir), finirTir: () => jouer(M.finirTir), manche: () => jouer(M.mancheSuivante), annuler: () => jouer(M.annuler),
  fiche: ouvrirFiche,
  voisine: (d) => { const l = M.unitesDe(courante()), i = l.findIndex((u) => u.id === idFiche()); ouvrirFiche(l[(i + +d + l.length) % l.length].id); },
  statut: (st) => jouer((p) => M.changerStatut(p, idFiche(), st)),
  compter: (x) => { const [quoi, d] = x.split('|'); jouer((p) => M.compter(p, idFiche(), quoi, +d)); },
};
app.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) gestes[b.dataset.a](b.dataset.p); });
app.addEventListener('input', (e) => {
  if (e.target.id === 'q') { ui.q = e.target.value; document.getElementById('trouvees').innerHTML = E.trouvees({ p: courante(), q: ui.q }); }
  if (e.target.id === 'nom') noter();
});
app.addEventListener('submit', (e) => {
  e.preventDefault(); const v = document.getElementById('nom').value; if (!v.trim()) return;
  const d = ui.dialogue; ui.dialogue = null; d.ok(M.nomLibre(v, noms(d.sauf))); afficher();
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && ui.dialogue) gestes.fermer(); });
large.addEventListener('change', afficher);

// Départ ---------------------------------------------------------------------
S.charger(); pile.push(adresse()); afficher(); if (!index) charger();
S.relier((id) => {
  if (ui.dialogue || document.activeElement?.id === 'q') return; // ne pas couper une saisie
  const r = lireAdresse(); if (id === null ? ['accueil', 'parties'].includes(r.ecran) : true) afficher();
});
// Hors connexion : seulement sur un hébergement à soi, pas dans la page de Claude.
if ('serviceWorker' in navigator && window.top === window && !globalThis.claude) navigator.serviceWorker.register('sw.js').catch(() => {});
