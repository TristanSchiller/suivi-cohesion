// Écrans : chaque fonction rend le HTML d'un écran. Les gestes sont décrits par data-a (action) et data-p (paramètre).
import { VERSION, esc, nb, pts, pts1, duree, ICO } from './html.js';
import { NATIONS, DRAPEAUX, pion, general } from './pions.js';
import { REGLES, FATIGUE_MAX, niveauFatigue, seuilDeroute, statutCohesion, textesFatigue, etiquettes, actions, malus, deplacements, escadronsDe, avecEscadrons } from './regles.js';
import { unitesDe, parcourir, bornes, bilan, pertesEnAttente, chercher, auSeuil, tempsDe, tempsMesure, chronoMarche } from './partie.js';
import { carteArchive, resumeArchives } from './ecrans-fin.js';

/** Attributs d'un bouton : action (voir gestes dans app.js), paramètre p facultatif, attributs en plus. */
export const a = (action, p, plus = '') => `data-a="${action}"${p === undefined ? '' : ` data-p="${esc(p)}"`} ${plus}`;
/** Bouton fait d'une seule icône ; nom est lu par les lecteurs d'écran. */
const rond = (action, p, icone, nom) => `<button class="ico" ${a(action, p)} aria-label="${esc(nom)}">${icone}</button>`;
/** Identifiant d'un pion, avec ses escadrons pour la cavalerie. */
const titreUnite = (id, type, classe = '') => { const n = escadronsDe(type); return `<b>${esc(id)}${n ? ` <small class="esq ${classe}">${n}\u00a0esc.</small>` : ''}</b>`; };
/** Le chef n'est pas répété quand l'échelon porte déjà son nom. */
const dit = (x) => { const g = x.chefs.map((c) => c.nom).filter((n) => !x.nom.includes(n)); return x.nom + (g.length ? ' ' + g.join(' et ') : ''); };
/** Pions des chefs d'un échelon, côte à côte. */
const generaux = (x, nat, taille, trait) => x.chefs.map((c) => general(c, nat, taille, trait)).join('');

/** En-tête de tous les écrans. carte : partie visible de la carte peinte ; avant et droite : HTML autour du titre ; retour : écran d'avant. */
export const tete = ({ titre, sous, retour, nomRetour = 'Retour', carte = '50% 40%', droite = '', avant = '', classe = '' }) => `<header class="tete ${classe}" style="background-position:${carte}"><div class="cartouche">${rond('retour', retour, ICO.retour, nomRetour)}${avant}<div class="titres"><h1>${esc(titre)}</h1><p>${esc(sous)}</p></div>${droite}${rond('aller', 'accueil', ICO.maison, 'Accueil')}</div></header>`;

/** Où en est une partie : manche, unités, pertes. */
const lignePartie = (p) => {
  const b = bilan(p);
  return `Manche ${p.manche} · ${nb(b.unites, 'unité', 'unités')}${b.deroute ? ` · ${b.deroute} en déroute` : ''}${b.eliminees ? ` · ${nb(b.eliminees, 'éliminée', 'éliminées')}` : ''}`;
};
/** Bataille et nation d'une partie. */
const quoi = (p) => `${p.bataille.nom} · ${NATIONS[p.nation].nom}`;
/** « 2 en cours, 1 archivée ». */
const nParties = (l) => { const n = l.filter((p) => p.arc).length; return l.length ? `${l.length - n} en cours${n ? `, ${nb(n, 'archivée', 'archivées')}` : ''}` : 'Aucune partie sauvegardée'; };
/** Dit au joueur où ses parties sont gardées, et le prévient si l'appareil refuse. Les états viennent de stockage.js. */
const ouEnregistre = ({ local, compte }) => compte === 'relie' ? 'Parties enregistrées sur cet appareil et dans ton compte Claude.'
  : compte === 'connexion' ? 'Connexion à ton compte Claude…'
  : !local ? '<b class="rouge">Cet appareil refuse l’enregistrement : tes parties seront perdues en fermant la page.</b>'
  : compte === 'erreur' ? 'Parties enregistrées sur cet appareil. Le compte Claude ne répond pas.' : 'Parties enregistrées sur cet appareil.';

/** Accueil. derniere : partie proposée par « Reprendre » ; liste : toutes les parties. */
export const accueil = ({ derniere, liste, stockage }) => `<div class="une"><div class="cartouche-titre"><h1>Cohésion</h1><p>Suivi des unités et aide de jeu</p></div></div>
<main class="defile marges">${derniere ? `<button class="reprendre" ${a('ouvrir', derniere.id)}><b>Reprendre ${esc(derniere.nom)}</b><i>${esc(quoi(derniere))}</i><span>${lignePartie(derniere)}</span></button><hr>` : ''}
<button class="entree" ${a('aller', 'batailles')}><span><b>Nouvelle partie</b><i>Choisis une bataille</i></span>${ICO.suite}</button>
<button class="entree" ${a('aller', 'parties')}><span><b>Parties</b><i>${nParties(liste)}</i></span>${ICO.suite}</button>
<hr><button class="entree" ${a('aide', '')}><span><b>Aide de jeu</b><i>Tests, tableaux et règles</i></span>${ICO.suite}</button>
<p class="petit">${ouEnregistre(stockage)}<br>Version ${VERSION}</p></main>`;

/** Liste des parties, en cours ou archivées. gere : { id, sur } partie dont le menu est ouvert, sur = suppression à confirmer. */
export const parties = ({ toutes, archives, gere, stockage }) => {
  const liste = toutes.filter((p) => !!p.arc === archives), onglet = (ici, r, nom) => `<button role="tab" aria-selected="${ici}" ${a('onglet', r)}>${nom}</button>`;
  return `${tete({ titre: 'Parties', sous: nParties(toutes), retour: 'accueil', carte: '78% 54%' })}
<div class="onglets" role="tablist">${onglet(!archives, 'parties', 'En cours')}${onglet(archives, 'archives', 'Archivées')}</div>
<main class="defile marges">${!archives ? `<button class="principal" ${a('aller', 'batailles')}>Nouvelle partie</button>` : liste.length ? `<p>${resumeArchives(liste)}</p>` : ''}
${liste.map((p) => { const c = archives ? carteArchive(p) : { ligne: lignePartie(p) + (tempsDe(p) ? ` · ${duree(tempsDe(p))}` : '') }; return `<div class="carte"><div class="rang"><button class="ouvre" ${a('ouvrir', p.id)}><span class="entre"><b>${esc(p.nom)}</b>${c.resultat ? `<b class="resultat ${c.classe}">${c.resultat}</b>` : ''}</span><i>${esc(quoi(p))}</i><span>${c.ligne}</span></button><button class="ico large" ${a('gerer', p.id)} aria-label="Renommer ou supprimer ${esc(p.nom)}" aria-expanded="${gere?.id === p.id}">${ICO.points}</button></div>${gere?.id !== p.id ? '' : `<div class="gestion">${gere.sur ? `<p><b>Supprimer « ${esc(p.nom)} » ?</b> C’est définitif.</p><div class="deux"><button ${a('gerer', p.id)}>Garder</button><button class="danger" ${a('supprimer', p.id)}>Supprimer</button></div>` : `<div class="deux"><button ${a('renommer', p.id)}>Renommer</button><button class="danger" ${a('confirmer', p.id)}>Supprimer</button></div>`}</div>`}</div>`; }).join('') || `<p><i>${archives ? 'Aucune partie archivée. Termine une partie pour la retrouver ici.' : 'Aucune partie en cours.'}</i></p>`}
<p class="petit">${ouEnregistre(stockage)}</p></main>`;
};

/** Nouvelle partie, étape 1 : la bataille. */
export const batailles = ({ liste }) => `${tete({ titre: 'Quelle bataille ?', sous: 'Nouvelle partie', retour: 'accueil', carte: '97% 20%' })}
<main class="defile marges">${liste.map((b) => `<button class="entree" ${a('aller', 'nation-' + b.id)}><span><b>${esc(b.nom)}</b><i>${esc(b.date)}</i><span>${Object.keys(b.camps).map((k) => NATIONS[k].nom).join(' contre ')} · ordre de bataille ${esc(b.etat.toLowerCase())}</span></span>${ICO.suite}</button>`).join('')}</main>`;

/** Nouvelle partie, étape 2 : le camp, avec ses chefs, ses unités et ses points. */
export const nation = ({ b, detail }) => `${tete({ titre: 'Quelle nation ?', sous: `${b.nom}, ${b.date}`, retour: 'batailles', carte: '58% 30%' })}
<main class="defile marges">${Object.entries(b.camps).map(([k, r]) => { const c = detail?.camps[k], haut = c && (c.armees.length ? c.armees : c.corps); return `<button class="entree nation" ${a('camp', b.id + '-' + k)}>${DRAPEAUX[k]}<span><b>${NATIONS[k].nom}</b><i>${haut ? esc(haut.map(dit).join(', ')) + ', ' : ''}${nb(r.unites, 'unité', 'unités')}, ${pts(r.points)} points</i></span>${ICO.suite}</button>`; }).join('')}</main>`;

/** Case à cocher. etat : 'oui', 'part' (une partie des unités) ou 'non'. */
const caseA = (etat) => `<span class="case ${etat}">${etat === 'oui' ? ICO.coche : etat === 'part' ? ICO.tiret : ''}</span>`;

/** Réglage du nombre d'escadrons d'un pion ; pions : escadrons de chaque pion du même régiment. */
function choixEscadrons(u, t, base, n, pions) {
  // prix : points du pion avec k escadrons ; pas : bouton − ou + ; ecart : ce que coûte ou rend un escadron.
  const prix = (k) => avecEscadrons(t, k).points, R = REGLES.escadrons, propose = escadronsDe(base);
  const effet = t.reserve > 0 ? `Réserve +${t.reserve}` : t.reserve < 0 ? `déroute à ${-t.reserve} PC` : 'pas de Réserve';
  const pas = (k, ico, mot) => `<button class="tour" ${a('escadrons', u.id + '|' + k)} aria-label="${mot}" ${R[k] ? '' : 'disabled'}>${ico}</button>`;
  const ecart = (k, mot) => R[k] ? `${mot} : ${prix(k) > prix(n) ? '+' : '–'}${pts1(Math.abs(prix(k) - prix(n)))}\u00a0pts` : '';
  return `<div class="escadrons"><div><b>Escadrons</b><i>${n === propose ? 'Proposé' : `Proposé : ${propose}`}, ${effet}</i>${pions.length > 1 ? `<i>Régiment : ${pions.reduce((x, y) => x + y)} en ${pions.length} pions</i>` : ''}</div>${pas(n - 1, ICO.moins, 'Retirer un escadron')}<span class="val" role="status">${n}</span>${pas(n + 1, ICO.plus, 'Ajouter un escadron')}<p>${[ecart(n - 1, 'Un de moins'), ecart(n + 1, 'Un de plus')].filter(Boolean).join(' · ')}</p></div>`;
}

/** Nouvelle partie, étape 3 : unités à suivre, niveaux et escadrons. choix : la sélection en cours (ui.choix dans app.js). */
export function selection({ b, detail, nat, choix }) {
  const camp = detail.camps[nat], T = detail.types, N = NATIONS[nat], { coches, niveaux, ouverts, escadrons = {} } = choix, lignes = [];
  // type : celui du pion après les changements du joueur, dont dépendent ses points ; tout : unités du camp, dans l'ordre.
  const type = (u) => avecEscadrons(T[niveaux[u.id] || u.type], escadrons[u.id]), modifiee = (u) => niveaux[u.id] || escadrons[u.id], somme = (l) => l.reduce((n, u) => n + type(u).points, 0), tout = parcourir(camp.corps);
  // Une ligne à cocher : cle désigne ses unités (voir unitesDeCle dans app.js).
  const ligne = (cle, us, { nom, sous = '', dessin = '', classe, pli, style = '' }) => {
    const pris = us.filter((u) => coches[u.id]), etat = !pris.length ? 'non' : pris.length === us.length ? 'oui' : 'part', p = `${pts(somme(pris))}\u00a0pts`;
    lignes.push(`<div class="choix ${classe}" style="${style}"><button class="coche" role="checkbox" aria-checked="${{ oui: 'true', non: 'false', part: 'mixed' }[etat]}" ${a('cocher', cle)}>${caseA(etat)}${dessin}<span class="lib"><b>${esc(nom)}</b>${sous ? `<span>${esc(sous)}</span>` : ''}</span></button>${pli ? `<button class="deplie" ${a('deplier', cle)} aria-expanded="${!!ouverts[cle]}" aria-label="${ouverts[cle] ? 'Replier' : 'Déplier'} ${esc(nom)}"><span><span>${pris.length}/${us.length}</span><small>${p}</small></span>${ICO.pli}</button>` : `<span class="pts">${p}</span>`}</div>`);
  };
  // Avec un seul corps, ni ligne d'ensemble ni pli : ses divisions sont toujours visibles.
  const plusieurs = camp.corps.length > 1, couleur = `background:${N.fond};color:${N.encre}`;
  if (plusieurs) { const x = camp.armees.length === 1 ? camp.armees[0] : null; ligne('tout', tout, { nom: x ? dit(x) : 'Toutes les unités', sous: x ? x.valeurs : camp.armees.map((y) => y.nom).join(' · '), dessin: x ? generaux(x, nat, 44, '#e8b923') : '', classe: 'armee' }); }
  const de = (cle) => tout.filter((u) => u.cle === cle || u.cle.startsWith(cle + '/'));
  camp.corps.forEach((c, ic) => {
    ligne(`${ic}`, de(`${ic}`), { nom: dit(c), sous: c.valeurs, dessin: generaux(c, nat, 40, N.encre), classe: 'corps', style: couleur, pli: plusieurs });
    if (plusieurs && !ouverts[ic]) return;
    c.divisions.forEach((d, id) => {
      ligne(`${ic}/${id}`, de(`${ic}/${id}`), { nom: dit(d), sous: d.valeurs, dessin: generaux(d, nat, 32, '#fbf7ea'), classe: 'division' });
      d.brigades.forEach((br, ib) => {
        const cle = `${ic}/${id}/${ib}`; ligne(cle, de(cle), { nom: br.nom, dessin: generaux(br, nat, 24), classe: 'brigade', pli: true });
        if (ouverts[cle]) br.unites.forEach((u) => {
          const t = type(u), base = T[u.type], ouvert = choix.niveau === u.id, change = modifiee(u), niv = base.niveaux?.find((n) => n.type === (niveaux[u.id] || u.type)), esq = escadronsDe(t);
          lignes.push(`<div class="choix unite"><button class="coche" role="checkbox" aria-checked="${!!coches[u.id]}" ${a('cocher', '=' + u.id)}>${caseA(coches[u.id] ? 'oui' : 'non')}${pion(t, nat, { largeur: 46 })}<span class="lib">${titreUnite(u.id, t, escadrons[u.id] ? 'change' : '')}<span>${esc(u.nom)}</span></span></button>${niv || esq ? `<button class="deplie niv" ${a('niveaux', u.id)} aria-expanded="${ouvert}" aria-label="${esc(u.id)}, ${[niv && `niveau ${niv.nom}`, esq && nb(esq, 'escadron', 'escadrons')].filter(Boolean).join(', ')}, changer"><span><small>${pts1(t.points)}</small>${niv ? `<small class="${niveaux[u.id] ? 'change' : ''}"><i>${niv.nom}</i></small>` : ''}</span>${ICO.pli}</button>` : `<span class="pts">${pts1(t.points)}</span>`}</div>`);
          if (ouvert && (niv || esq)) lignes.push('<div class="niveaux">');
          if (ouvert && niv) {
            // Le bouton « tout le régiment » n'apparaît que si un autre pion du régiment peut prendre ce niveau et ne l'a pas.
            const freres = u.regiment ? tout.filter((y) => y.regiment === u.regiment && T[y.type].niveaux?.some((n) => n.nom === niv.nom)) : [];
            lignes.push(`<div class="seg">${base.niveaux.map((n) => `<button ${a('niveau', u.id + '|' + n.type)} aria-pressed="${n === niv}"><b>${n.nom}</b><span>${pts1(avecEscadrons(T[n.type], escadrons[u.id]).points)}</span><i>${n.type === u.type ? 'proposé' : ''}</i></button>`).join('')}</div>${freres.some((y) => T[y.type].niveaux.find((n) => n.nom === niv.nom).type !== (niveaux[y.id] || y.type)) ? `<button class="bord" ${a('regiment', u.id + '|' + niv.nom)}>Appliquer à tout le régiment</button>` : ''}`);
          }
          if (ouvert && esq) lignes.push(choixEscadrons(u, t, base, esq, u.regiment ? tout.filter((y) => y.regiment === u.regiment).map((y) => escadronsDe(type(y))) : []));
          if (ouvert && (niv || esq)) lignes.push('</div>');
        });
      });
    });
  });
  // Bas de l'écran : total des unités cochées et écart avec l'ordre de bataille, arrondis comme à l'affichage.
  const pris = tout.filter((u) => coches[u.id]), changes = pris.filter(modifiee), ecart = Math.round(somme(pris)) - Math.round(pris.reduce((n, u) => n + T[u.type].points, 0));
  const quand = [...new Set(camp.sources.map((s) => `${s.etatDu}, ${s.ecart}`))];
  return `${tete({ titre: 'Tes unités', sous: `${b.nom}, ${N.nom}`, retour: 'nation-' + b.id, carte: '78% 54%' })}
<div class="source"><button ${a('source')} aria-expanded="${!!choix.source}"><span><b>Ordre de bataille ${esc(b.etat.toLowerCase())}</b><span>${!camp.sources.length ? 'Source non précisée' : quand.length > 1 ? `${camp.sources.length} sources, de dates différentes` : `${camp.sources.length > 1 ? `${camp.sources.length} sources : ` : 'Source : '}état du ${esc(quand[0].replace(' la bataille', ''))}`}</span></span>${ICO.pli}</button>${choix.source ? `<div class="sources">${camp.sources.map((s) => `<div><b>${esc(s.armee)}${s.commune ? ' (source commune aux alliés)' : ''}</b><span>État du ${esc(s.etatDu)}, ${esc(s.ecart)}</span>${/^https:\/\//.test(s.url) ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.titre)}</a>` : `<span>${esc(s.titre)}</span>`}<i>${esc(s.note)}</i></div>`).join('')}</div>` : ''}</div>
<main class="defile">${lignes.join('')}</main>
${changes.length ? `<div class="barre-niv"><b>${changes.length > 1 ? `${changes.length} unités changées` : '1 unité changée'}, ${ecart > 0 ? '+' : ecart < 0 ? '–' : ''}${Math.abs(ecart)} points</b><button class="lien" ${a('retablir')}>Rétablir</button></div>` : ''}
<footer class="pied"><span><b class="gros">${pts(somme(pris))}\u00a0points</b><span>${pris.length} sur ${nb(tout.length, 'unité', 'unités')}</span><span>${Object.entries(b.camps).filter(([k]) => k !== nat).map(([k, r]) => `${NATIONS[k].nom}\u00a0: ${pts(r.points)}`).join(' · ')} points</span></span><button class="principal" ${a('creer')} ${pris.length ? '' : 'disabled'}>Créer le suivi</button></footer>`;
}

/** Petits signes d'un compteur. l : une classe CSS par signe. */
const jetons = (classe, l) => `<span class="jetons ${classe}">${l.map((c) => `<span class="${c}"></span>`).join('')}</span>`;
/** Cohésion : PC pleins, réserve en vert, pertes de tir en attente en rouge clair. */
const jPc = (x, t) => { const reste = x.pc + x.res - x.pend, max = Math.max(0, t.reserve), bas = x.st !== 'ok' || x.pc <= REGLES.rouge;
  return jetons('pc', Array.from({ length: t.C + max }, (_, i) => { const r = i >= t.C, rang = r ? x.pc + i - t.C : i, plein = r ? i - t.C < x.res : i < x.pc; return plein && rang >= reste ? 'attente' : `${plein ? 'plein' : ''} ${r ? 'res' : bas ? 'bas' : ''}`; })); };
/** Munitions restantes ; rien pour une unité qui ne tire pas. */
const jMu = (x, t) => t.munitions === null ? '' : jetons('mu', Array.from({ length: t.munitions }, (_, i) => `${i < x.mun ? 'plein' : ''} ${x.mun ? '' : 'bas'}`));
/** Fatigue, en rouge dès qu'elle a un effet. */
const jFa = (niv) => jetons('fa', Array.from({ length: FATIGUE_MAX }, (_, i) => `${i < niv ? 'plein' : ''} ${textesFatigue(niv).length ? 'bas' : ''}`));

/** Dernière action, avec « Annuler », au bas de la fiche. */
const annulation = (p) => p.histo.length ? `<div class="annule"><span>${esc(majuscule(p.histo.at(-1).texte))}</span><button ${a('annuler')} aria-label="Annuler : ${esc(p.histo.at(-1).texte)}">${ICO.annuler} Annuler</button></div>` : '';
const majuscule = (s) => s[0].toUpperCase() + s.slice(1);
/** Met en minuscule une étiquette placée après une virgule, mais pas les noms propres ni les sigles. */
const minuscule = (s) => s.replace(/^(Ni MF|Ne|Pas|Mouvement|Moral|Seuil)/, (m) => m[0].toLowerCase() + m.slice(1));

/** Bas du suivi : terminer (pas pendant le tir), aide de jeu et annuler la dernière action. */
const pied = (p) => { const h = p.histo.at(-1); return `<footer class="pied-suivi">${p.tir ? '' : `<button class="haut" ${a('aller', 'fin-' + p.id)}>${ICO.drapeau} Terminer</button>`}<button class="haut" ${a('aide', '')}>${ICO.livre} Aide</button><button class="annuler" ${a('annuler')} ${h ? `aria-label="Annuler : ${esc(h.texte)}"` : 'disabled'}><span><b>${h ? 'Annuler' : 'Rien à annuler'}</b>${h ? `<small>${esc(h.texte)}</small>` : ''}</span>${ICO.annuler}</button></footer>`; };

/** Chronomètre : bouton sous le numéro de manche, et bandeau tant que le temps ne court pas. */
function chrono(p) {
  const marche = chronoMarche(p), t = tempsDe(p), neuf = !marche && !tempsMesure(p) && !t, dit = neuf ? 'Démarrer' : duree(t);
  return { bouton: `<button class="chrono ${marche ? '' : neuf ? 'neuf' : 'arret'}" ${a('chrono')} aria-label="${neuf ? 'Démarrer le chronomètre' : marche ? `Temps de jeu ${dit}, mettre en pause` : `En pause à ${dit}, reprendre`}"><b>Manche ${p.manche}${p.tir ? ', tir' : ''}</b><span>${marche ? ICO.pause : ICO.marche}<span ${marche ? 'id="temps"' : ''}>${dit}</span></span></button>`,
    bande: marche || p.tir || (neuf && p.manche > 1) ? '' : `<div class="bande-temps ${neuf ? 'neuf' : ''}" role="status"><span><b>${neuf ? 'Partie prête' : 'En pause'}</b>${neuf ? 'Le temps n’est pas lancé' : `Le temps est arrêté à ${dit}`}</span><button class="principal" ${a('chrono')}>${ICO.marche} ${neuf ? 'Démarrer' : 'Reprendre'}</button></div>` };
}

/** Suivi : toutes les unités et leurs compteurs. plis : bandes repliées par le joueur ; courante : unité dont la fiche est à côté, sur grand écran. */
export function suivi({ p, plis, courante }) {
  const N = NATIONS[p.nation], tout = unitesDe(p), grand = tout.length > 60, lignes = [], plusieurs = p.corps.length > 1;
  // Bande d'un corps ou d'une division ; rend true si elle est ouverte. Au-delà de 60 unités, seule la première l'est au départ.
  const pli = (cle, us, x, classe, dessin, style, premier) => {
    const ouvert = plis[cle] ?? (!grand || premier), hors = us.filter((u) => p.unites[u.id].st !== 'ok').length;
    lignes.push(`<button class="bande ${classe}" style="${style}" ${a('plier', cle + '|' + !ouvert)} aria-expanded="${ouvert}">${dessin}<b>${esc(dit(x))}</b><small>${ouvert && classe === 'division' && x.valeurs ? esc(x.valeurs) : nb(us.length, 'unité', 'unités') + (hors ? `, ${hors} hors combat` : '')}</small>${ICO.pli}</button>`);
    return ouvert;
  };
  p.corps.forEach((c, ic) => {
    if (plusieurs && !pli(`${ic}`, tout.filter((u) => u.corps === c), c, 'corps', generaux(c, p.nation, 36, N.encre), `background:${N.fond};color:${N.encre}`, !ic)) return;
    c.divisions.forEach((d, id) => {
      if (!pli(`${ic}/${id}`, tout.filter((u) => u.division === d), d, 'division', generaux(d, p.nation, 32, '#fbf7ea'), '', !ic && !id)) return;
      d.brigades.forEach((b) => {
        lignes.push(`<div class="bande brigade">${generaux(b, p.nation, 24)}<b>${esc(b.nom)}</b><small>${nb(b.unites.length, 'unité', 'unités')}</small></div>`);
        b.unites.forEach((u) => {
          const x = p.unites[u.id], t = p.types[u.type], hors = x.st !== 'ok', e = etiquettes(x, t), niv = niveauFatigue(x, t);
          lignes.push(`<button class="unite ${hors ? 'hors' : ''} ${x.st === 'out' ? 'barre' : ''}" ${a('fiche', u.id)} ${courante === u.id ? 'aria-current="true"' : ''}>${pion(t, p.nation, { bas: hors })}<span class="lib">${titreUnite(u.id, t)}<i class="${e.length ? 'rouge' : ''}">${esc(e.length ? e.map((y, i) => i ? minuscule(y) : y).join(', ') : u.nom)}</i></span><span class="compteurs">${jPc(x, t)}${jMu(x, t)}${jFa(niv)}</span><span class="pcn ${hors || x.pc <= REGLES.rouge ? 'rouge' : ''}">${x.pc}<sup>${x.pend ? '–' + x.pend : x.res ? '+' + x.res : ''}</sup></span></button>`);
        });
      });
    });
  });
  const pend = pertesEnAttente(p), seuil = auSeuil(p), c = chrono(p);
  return `${tete({ titre: p.bataille.nom, sous: p.nom.includes(N.nom) ? p.nom : `${p.nom} · ${N.nom}`, retour: 'parties', nomRetour: 'Quitter la partie', carte: '97% 20%', droite: rond('aller', 'recherche-' + p.id, ICO.loupe, 'Rechercher une unité') })}
<div class="manche ${p.tir ? 'tir' : ''}">${c.bouton}${p.tir ? `<button class="clair" ${a('finirTir')}>Finir le tir${pend ? ` : –${pend} PC` : ''}</button>` : `<span><button class="vert" ${a('tir')}>Phase de tir</button><button ${a('manche')}>Manche suivante</button></span>`}</div>${c.bande}
${seuil.length && !p.tir ? `<div class="alerte">${nb(seuil.length, 'unité au seuil de déroute', 'unités au seuil de déroute')}\u00a0: ${seuil.slice(0, 4).map((u) => `<button class="lien" ${a('fiche', u.id)}>${esc(u.id)}</button>`).join(' ')}${seuil.length > 4 ? '…' : ''}</div>` : ''}
<div class="legende"><span>Carrés : cohésion</span><span>Ronds : munitions</span><span>Traits : fatigue</span></div>
<main class="defile">${lignes.join('')}</main>${pied(p)}`;
}

/** Fiche d'une unité. cote : affichée à côté du suivi, qui a déjà le bouton « Annuler ». */
export function fiche({ p, id, cote }) {
  const u = unitesDe(p).par[id], t = u.type, x = p.unites[id], ok = x.st === 'ok', lim = seuilDeroute(t), niv = niveauFatigue(x, t), B = bornes(p, id), S = statutCohesion(x.pc), D = deplacements(x, t), esq = escadronsDe(t);
  // Le nom du type passe en minuscule au milieu de la phrase, sauf s'il commence par un sigle.
  const nomType = /^.[A-Z]/.test(t.nom) ? t.nom : t.nom[0].toLowerCase() + t.nom.slice(1);
  // jauge : compteur avec − et + ; sup : petit chiffre à côté (réserve ou pertes en attente) ; marques : les petits signes.
  const jauge = (cle, nom, val, sup, indice, marques, rouge) => `<div class="jauge"><div><b>${nom}</b><i>${indice}</i>${marques}</div><button class="tour" ${a('compter', cle + '|-1')} aria-label="${nom} : retirer 1" ${B[cle].moins ? '' : 'disabled'}>${ICO.moins}</button><span class="val ${rouge ? 'rouge' : ''}">${val}${sup ? `<sup class="${sup[0] === '–' ? 'rouge' : 'vert'}">${sup}</sup>` : ''}</span><button class="tour" ${a('compter', cle + '|1')} aria-label="${nom} : ajouter 1" ${B[cle].plus ? '' : 'disabled'}>${ICO.plus}</button></div>`;
  const ligne = (n, v, c = '') => `<div class="ligne ${c}"><span>${esc(n)}</span><b>${esc(v)}</b></div>`, bloc = (n, v) => `<section><h2>${n}</h2><p>${esc(v)}</p></section>`;
  // Lignes qui ouvrent le test dans l'aide de jeu. Une unité qui ne peut pas charger peut encore être chargée.
  const test = (n, v, vers, c = '') => `<button class="ligne acte va ${c}" ${a('aideUnite', vers)}><span>${n}</span><span>${esc(v)} ${ICO.suite}</span></button>`;
  const action = (y) => ok && y.nom === 'Charge' ? test(y.nom, y.texte, y.non ? 'melee-def' : 'melee', y.non ? 'rouge' : '') : !y.non && y.nom === 'Tir' ? test(y.nom, y.texte, 'tir') : y.nom === 'Ralliement' ? test(y.nom, y.texte, 'moral-ral') : ligne(y.nom, y.texte, y.non ? 'rouge acte' : 'acte');
  return `${tete({ titre: id, sous: `${esq ? nb(esq, 'escadron', 'escadrons') + ', ' : ''}${u.nom}, ${nomType.replace(/, \d+ esc\.$/, '')}${t.niveau ? `, ${t.niveau}` : ''}`, retour: 'suivi-' + p.id, nomRetour: 'Retour au suivi', classe: 'haute', carte: '58% 30%', avant: pion(t, p.nation, { largeur: 62, bas: !ok }), droite: `<div class="pile">${rond('voisine', -1, ICO.haut, 'Unité précédente')}${rond('voisine', 1, ICO.bas, 'Unité suivante')}</div>` })}
<main class="defile fiche"><div class="trois" role="group" aria-label="Statut">${[['ok', 'Au combat'], ['rout', 'Déroute'], ['out', 'Éliminée']].map(([k, n]) => `<button class="${k}" ${a('statut', k)} aria-pressed="${x.st === k}">${n}</button>`).join('')}</div>
${p.tir ? `<div class="note-tir"><b>Phase de tir.</b> L’unité agit avec ses ${x.pc + x.res} PC de début de phase. ${x.pend ? `Perte de ${x.pend} PC à la fin du tir.` : 'Ses pertes attendront la fin du tir.'}</div>` : ''}
${ok && x.pc <= lim ? `<div class="seuil"><b>Seuil de déroute atteint</b><button class="clair" ${a('statut', 'rout')}>Mettre en déroute</button></div>` : ''}
<div class="jauges">${jauge('cohesion', 'Cohésion', x.pc, x.pend ? '–' + x.pend : x.res ? '+' + x.res : '', x.keep ? `Avant : ${x.keep.pc + x.keep.res}` : `${x.pc <= lim ? '' : S.nom + ', '}déroute à&nbsp;${lim}`, jPc(x, t), x.pc <= REGLES.rouge)}
${t.munitions === null ? '' : jauge('munitions', 'Munitions', x.mun, '', `Départ ${t.munitions}`, jMu(x, t), !x.mun)}
${jauge('fatigue', 'Fatigue', x.mf, '', `Niveau ${niv} sur ${FATIGUE_MAX}${t.fatigue ? ` (${t.fatigue > 0 ? '+' : '–'}${Math.abs(t.fatigue)} compris)` : ''}`, jFa(niv), textesFatigue(niv).length)}</div>
<section>${actions(x, t).map(action).join('')}${ok ? test('Test de moral', '', 'moral') : ''}${malus(x, t).map((y) => y.nom === 'Ralliement' ? test(y.nom, y.texte, 'moral-ral', 'rouge') : ligne(y.nom, y.texte, 'rouge acte')).join('')}</section>
<div class="valeurs">${['F', 'A', 'M', 'C'].map((k) => `<span><b>${esc(t[k])}</b> <i>${k}</i></span>`).join('')}</div>
<section><h2>Mouvement (cm)</h2>${D.lignes.map((y) => ligne(y.nom, y.texte)).join('')}${ligne('Charge', D.charge)}</section>
${bloc('Formations', t.formations)}<section><h2>Règles</h2>${/^Aucune/.test(t.regles) ? `<p>${esc(t.regles)}</p>` : `<div class="regles">${t.regles.split(' · ').map((n) => `<button class="lien" ${a('regle', n)}>${esc(n)}</button>`).join('')}</div>`}</section>${bloc('Rattachement', `${dit(u.corps)} · ${dit(u.division)} · ${u.brigade.nom}`)}</main>${cote ? '' : annulation(p)}`;
}

/** Résultats de la recherche, seuls redessinés à chaque lettre. */
export const trouvees = ({ p, q }) => {
  const l = chercher(p, q);
  return `<p class="trouve" role="status">${!l.length ? 'Aucune unité suivie ne porte cet identifiant.' : `${nb(l.length, 'unité', 'unités')}${q ? ` pour « ${esc(q)} »` : l.length > 1 ? ' suivies' : ' suivie'}`}</p><main class="defile">${l.map((u) => { const x = p.unites[u.id]; return `<button class="unite" ${a('fiche', u.id)}>${pion(u.type, p.nation, { largeur: 54, bas: x.st !== 'ok' })}<span class="lib"><span class="entre">${titreUnite(u.id, u.type)}<i class="rouge">${esc(etiquettes(x, u.type)[0] || '')}</i></span><i>${esc(`${u.nom} · ${u.brigade.nom}`)}</i></span></button>`; }).join('')}</main>`;
};
/** Recherche d'un pion par son identifiant. */
export const recherche = ({ p, q }) => `${tete({ titre: 'Rechercher', sous: p.bataille.nom, retour: 'suivi-' + p.id, nomRetour: 'Retour au suivi', carte: '94% 64%' })}
<label class="saisie"><span>Identifiant du pion</span><input id="q" type="text" value="${esc(q)}" placeholder="Ex. ${esc(unitesDe(p)[0].id)}" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div id="trouvees">${trouvees({ p, q })}</div>`;

/** Dialogue de nom. pseudo : absent quand on renomme, texte (même vide) quand on crée une partie. */
export const dialogue = ({ titre, valeur, pseudo, bouton }) => `<div class="voile"><form class="dialogue" role="dialog" aria-modal="true" aria-label="${esc(titre)}" data-f="dialogue"><label><b>${esc(titre)}</b><input id="nom" type="text" maxlength="40" value="${esc(valeur)}" autocomplete="off"></label>${pseudo === undefined ? '' : `<label class="pseudo"><b>Ton pseudo</b><input id="pseudo" type="text" maxlength="30" placeholder="Facultatif" value="${esc(pseudo)}" autocomplete="off"></label>`}<p id="note"></p><div class="deux"><button type="button" ${a('fermer')}>Annuler</button><button class="principal" type="submit">${esc(bouton)}</button></div></form></div>`;
/** Panneau : texte et boutons, plus une zone de texte pour un code. boutons : [texte, action, paramètre]. */
export const feuille = ({ titre, texte, code, saisie, erreur, boutons }) => `<div class="voile"><section class="dialogue" role="dialog" aria-modal="true" aria-label="${esc(titre)}"><h2>${esc(titre)}</h2><p>${esc(texte)}</p>${code || saisie ? `<textarea id="code" rows="5" aria-label="Code" autocomplete="off" autocapitalize="off" spellcheck="false" ${code ? 'readonly' : 'placeholder="COH1…"'}>${esc(code || '')}</textarea>` : ''}${erreur ? `<p class="rouge" role="alert">${esc(erreur)}</p>` : ''}<div class="empiles">${boutons.map(([t, action, p], i) => `<button class="${i ? '' : 'principal'}" ${a(action, p)}>${esc(t)}</button>`).join('')}</div></section></div>`;
/** Écran d'attente ou d'erreur. */
export const message = (t, bouton) => `${tete({ titre: 'Cohésion', sous: 'Suivi des unités', retour: 'accueil' })}<main class="defile marges"><p>${esc(t)}</p>${bouton || ''}</main>`;
