// Écrans de fin de partie : terminer, corriger le temps, bilan, unités à la fin, échange et bilan commun.
import { esc, nb, pts, duree, jour } from './html.js';
import { NATIONS, pion } from './pions.js';
import { statutCohesion } from './regles.js';
import { unitesDe, tempsDe, tempsMesure } from './partie.js';
import { faits, mancheLaPlusLongue, commun as reunir, bilanDe } from './stats.js';
import { verifications } from './echange.js';
import { a, tete } from './ecrans.js';

// Codes de résultat, aussi utilisés dans les bilans échangés.
export const RESULTATS = { V: 'Victoire', I: 'Égalité', D: 'Défaite' };
// Pour le titre du bilan commun : « Victoire française ».
const FEMININ = { fr: 'française', gb: 'britannique', au: 'autrichienne', pr: 'prussienne', ru: 'russe', pl: 'polonaise', es: 'espagnole' };
// Petits morceaux de texte et de HTML communs à ces écrans.
const eme = (n) => n + (n === 1 ? 're' : 'e'), manches = (n) => nb(n, 'manche', 'manches');
/** Les n premiers éléments, puis « et 3 autres ». */
const liste = (l, n) => l.slice(0, n).join(', ') + (l.length > n ? ` et ${nb(l.length - n, 'autre', 'autres')}` : '');
/** Tableau à deux colonnes. l : [[libellé, valeur]]. */
const lignes = (l) => `<dl class="lignes">${l.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
/** Grands chiffres. l : [[valeur, libellé]]. */
const chiffres = (l) => `<div class="chiffres">${l.map(([v, k]) => `<div><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div>`;
const pied = (...b) => `<footer class="actions">${b.join('')}</footer>`;
const bouton = (classe, action, p, texte, plus) => `<button class="${classe}" ${a(action, p, plus)}>${esc(texte)}</button>`;
/** Date d'archivage, à la suite du nom de la bataille. */
const quand = (p) => p.arc ? ' · ' + jour(p.arc.le) : '';

/**
 * Courbe. courbes : [{ v: valeurs par manche ou null, couleur }], la deuxième en pointillés.
 * max : haut de l'échelle ; dure : manche à surligner, 0 pour aucune ; aire : fond coloré sous la courbe ; nom : texte pour les lecteurs d'écran.
 */
function courbe(courbes, { max, dure = 0, aire = false, nom }) {
  // X et Y placent une manche et une valeur dans le dessin de 350 × 158 ; pas : une manche sur combien est numérotée.
  const n = courbes[0].v.length - 1, r = (x) => Math.round(10 * x) / 10, X = (i) => r(34 + 308 * i / n), Y = (v) => r(134 - 126 * v / max), pas = Math.ceil(n / 12);
  // Une manche inconnue (null) coupe le trait, qui reprend à la suivante.
  const trait = (v) => { let leve = true; return v.map((y, i) => { if (y === null) { leve = true; return ''; } const s = (leve ? 'M' : 'L') + X(i) + ' ' + Y(y); leve = false; return s; }).join(''); };
  const [c] = courbes, plein = !c.v.includes(null);
  return `<svg class="courbe" role="img" aria-label="${esc(nom)}" viewBox="0 0 350 158">${dure ? `<path d="M${X(dure - 1)} 8H${X(dure)}V134H${X(dure - 1)}Z" fill="#a82a23" fill-opacity=".18"/>` : ''}<path d="M34 8H342M34 71H342" stroke="#c9b78f"/><path d="M34 134H342" stroke="#7a5a34"/>${aire && plein ? `<path d="${trait(c.v)}L342 134L34 134Z" fill="${c.couleur}" fill-opacity=".14"/>` : ''}${courbes.slice(1).map((x) => `<path d="${trait(x.v)}" fill="none" stroke="${x.couleur}" stroke-width="2.4" stroke-dasharray="6 4"/>`).join('')}<path d="${trait(c.v)}" fill="none" stroke="${c.couleur}" stroke-width="2.6"/>${c.v.map((v, i) => v === null ? '' : `<circle cx="${X(i)}" cy="${Y(v)}" r="3.5" fill="${c.couleur}"/>`).join('')}${[[max, 13], [Math.round(max / 2), 76], [0, 139]].map(([t, y]) => `<text x="28" y="${y}" text-anchor="end">${t}</text>`).join('')}${Array.from({ length: n }, (_, i) => i + 1).filter((i) => i % pas === 0).map((i) => `<text x="${X(i)}" y="154" text-anchor="middle">${i}</text>`).join('')}</svg>`;
}

/** « Terminer la partie » : résultat, temps et note, avant l'archivage. */
export function terminer({ p }) {
  const f = faits(p), t = tempsDe(p), { res = '', note = '' } = p.fin || {};
  return `${tete({ titre: 'Terminer la partie', sous: p.nom, retour: 'suivi-' + p.id, nomRetour: 'Retour au suivi', carte: '58% 30%' })}
<main class="defile marges"><h2 class="nu">Résultat pour ${NATIONS[p.nation].la}</h2><div class="trois" role="group" aria-label="Résultat">${Object.entries(RESULTATS).map(([k, n]) => `<button class="${k === 'D' ? '' : 'ok'}" ${a('resultat', k)} aria-pressed="${res === k}">${n}</button>`).join('')}</div><p><i>Facultatif. Touche encore pour ne rien choisir.</i></p>
${lignes([['Durée', manches(p.manche)], ['Unités engagées', f.unites], ['Hors de combat', f.hors.length], ['Cohésion restante', `${f.serie.at(-1)} PC sur ${f.serie[0]}`]])}
<div class="temps"><span>Temps de jeu</span><b>${t ? duree(t) : 'Non chronométré'}</b><button class="lien" ${a('corriger')}>${t ? 'Corriger' : 'Saisir'}</button></div>
<label class="note"><b>Note</b><textarea id="note-partie" rows="3" maxlength="1000" placeholder="Adversaire, moment décisif…">${esc(note)}</textarea></label>
<p>La partie passe dans tes archives. Rien n’est perdu : tu pourras la relire ou la reprendre.</p></main>
${pied(bouton('principal', 'archiver', undefined, 'Terminer et archiver'), bouton('', 'retour', 'suivi-' + p.id, 'Continuer à jouer'))}`;
}

/** « Corriger le temps ». minutes : valeur en cours de réglage, pas encore enregistrée. */
export function temps({ p, minutes }) {
  const mesure = tempsMesure(p), regle = (nom, v, d) => `<div class="regle"><span>${nom}</span><button class="tour" ${a('minutes', -d)} aria-label="${nom} : retirer 1" ${minutes < d ? 'disabled' : ''}>–</button><b role="status">${v}</b><button class="tour" ${a('minutes', d)} aria-label="${nom} : ajouter 1">+</button></div>`;
  return `${tete({ titre: 'Corriger le temps', sous: p.nom, retour: 'fin-' + p.id, carte: '78% 54%' })}
<main class="defile marges"><div>${regle('Heures', Math.floor(minutes / 60), 60)}${regle('Minutes', String(minutes % 60).padStart(2, '0'), 1)}</div>
<p>${mesure ? `Le chronomètre a mesuré ${duree(mesure)}.` : 'Le chronomètre n’a pas servi pendant cette partie.'}</p><p>Seul le temps total change. Les temps par manche restent ceux du chronomètre.</p></main>
${pied(bouton('principal', 'fixerTemps', undefined, 'Enregistrer'), bouton('', 'retour', 'fin-' + p.id, 'Annuler'))}`;
}

/** Bilan d'une partie archivée. sur : la suppression attend une confirmation. */
export function bilan({ p, sur }) {
  const f = faits(p), t = f.temps, joues = f.rythme.filter((x) => x), long = mancheLaPlusLongue(f.rythme), premiere = Math.min(...f.hors.map((h) => h.manche)), prem = f.hors.filter((h) => h.manche === premiere);
  // Une ligne « À retenir » n'apparaît que si son chiffre existe : munitions et temps peuvent manquer.
  const retenir = [['Première perte', prem.length ? `${liste(prem.map((h) => h.id), 2)}, ${prem.some((h) => h.tard) ? 'au plus tard ' : ''}manche ${premiere}` : 'Aucune'],
    ['Unités en déroute', f.deroutes + (f.rallies ? `, dont ${nb(f.rallies, 'ralliée', 'ralliées')}` : '')], ['Unités perdues', f.perdues], ['Unités intactes', f.intactes], ...(f.munitions0 ? [['Munitions tirées', `${f.munitions} sur ${f.munitions0}`]] : []),
    ...(joues.length ? [['Temps par manche', `${duree(joues.reduce((x, y) => x + y) / joues.length)} en moyenne`]] : []), ...(long ? [['Manche la plus longue', `la ${eme(long.manche)}, ${duree(long.ms)}`]] : [])];
  const autres = p.autres?.length;
  return `${tete({ titre: p.nom, sous: p.bataille.nom + quand(p), retour: 'archives', nomRetour: 'Retour aux archives', carte: '40% 26%' })}
<main class="defile"><div class="verdict"><b>${RESULTATS[p.arc.res] || 'Partie terminée'}</b><span>${p.joueur ? esc(p.joueur) + ', ' : ''}${NATIONS[p.nation].nom}</span><span>${manches(p.manche)}${t ? ` en ${duree(t)}` : ''}, ${nb(f.unites, 'unité', 'unités')}, ${pts(f.points)} points</span></div>
<div class="marges">${chiffres([[f.pct + '\u00a0%', 'de cohésion conservée'], [f.hors.length, 'hors de combat'], [pts(f.pointsPerdus), 'points perdus']])}
<h2>Cohésion, manche par manche</h2>${courbe([{ v: f.serie, couleur: NATIONS[p.nation].trait }], { max: f.serie[0], dure: f.dure, aire: true, nom: `Cohésion : ${f.serie[0]} PC au début, ${f.serie.at(-1)} à la fin` })}
<p>${f.dure ? `Manche la plus dure : la ${eme(f.dure)}, avec ${f.perte} PC perdus.` : f.inconnues ? '' : 'Aucune perte de cohésion.'}${f.inconnues ? ` ${f.inconnues > 1 ? `${f.inconnues} manches manquent` : 'Une manche manque'} : la partie a commencé avant que l’application les garde toutes en mémoire.` : ''}</p>
<h2>Cohésion perdue par ${f.corps ? 'corps' : 'division'}</h2><div class="barres">${f.groupes.map((g) => `<div><p><span>${esc(g.nom)}</span><span>${g.pct}\u00a0% · ${g.perdu} PC sur ${g.avant}</span></p><div><i style="width:${Math.max(0, g.pct)}%"></i></div></div>`).join('')}</div>
<h2>À retenir</h2>${lignes(retenir)}${p.arc.note ? `<h2>Note</h2><p class="texte">${esc(p.arc.note)}</p>` : ''}
${autres ? bouton('principal', 'aller', 'commun-' + p.id, 'Voir le bilan commun') : bouton('principal', 'aller', 'echange-' + p.id, 'Réunir les bilans')}${bouton('', 'aller', 'unitesfin-' + p.id, 'Revoir les unités')}
${sur ? '<p role="alert"><b>Supprimer cette partie et son bilan ?</b> C’est définitif.</p>' : ''}<div class="deux">${sur ? bouton('', 'surBilan', '', 'Garder') : bouton('', 'reprendrePartie', undefined, 'Reprendre')}${bouton('danger', sur ? 'supprimerBilan' : 'surBilan', sur ? undefined : 1, 'Supprimer')}</div></div></main>`;
}

/** Toutes les unités à la fin, de la plus éprouvée à la moins éprouvée. */
export function unitesFin({ p }) {
  const f = faits(p), { debut, fin } = f.etats, hors = Object.fromEntries(f.hors.map((h) => [h.id, h])), perte = (u) => debut[u.id][0] - fin[u.id][0];
  return `${tete({ titre: 'Unités à la fin', sous: p.nom, retour: 'bilan-' + p.id, nomRetour: 'Retour au bilan', carte: '94% 64%' })}
<div class="legende"><span>Les plus éprouvées d’abord</span><span>PC perdus</span></div>
<main class="defile">${[...unitesDe(p)].sort((x, y) => perte(y) - perte(x)).map((u) => {
    const h = hors[u.id], n = perte(u), s = h ? `${h.st === 'out' ? 'Éliminée' : 'En déroute'}, ${h.tard ? 'au plus tard ' : ''}manche ${h.manche}` : n > 0 ? statutCohesion(p.unites[u.id].pc).nom : '';
    return `<div class="unite ${h ? 'hors' : ''} ${h?.st === 'out' ? 'barre' : ''}">${pion(u.type, p.nation, { bas: !!h })}<span class="lib"><b>${esc(u.id)}</b><i class="${h ? 'rouge' : ''}">${esc(s || u.nom)}</i></span><b class="perte ${h ? 'rouge' : ''}">${n > 0 ? '–' + n : n < 0 ? '+' + -n : 0}</b></div>`;
  }).join('')}</main>`;
}

/** Envoyer son bilan et ajouter celui des autres. partage : le téléphone a un menu de partage. */
export const echange = ({ p, joueur, partage }) => `${tete({ titre: 'Réunir les bilans', sous: p.nom, retour: 'bilan-' + p.id, nomRetour: 'Retour au bilan', carte: '97% 20%' })}
<main class="defile marges"><p>Chaque joueur envoie son bilan et ajoute celui des autres. À plusieurs dans un camp, chacun envoie le sien.</p>
<h2>Envoyer le mien</h2><label class="note"><span>Ton pseudo, visible par les autres joueurs</span><input id="joueur" type="text" maxlength="30" autocomplete="off" value="${esc(joueur)}"></label>
${bouton('principal', 'partager', undefined, partage ? 'Partager mon bilan' : 'Enregistrer mon bilan')}<button class="lien gauche" ${a('copierCode')}>Copier un code à la place</button>
<h2>Ajouter celui d’un autre joueur</h2>${bouton('', 'choisirFichier', undefined, 'Choisir un fichier')}<button class="lien gauche" ${a('collerCode')}>Coller un code à la place</button><input id="fichier" type="file" accept=".txt,text/plain" hidden></main>`;

// Lus dans un bilan reçu (champs décrits dans stats.js) : cohésion conservée en %, unités hors de combat.
const pctFin = (b) => Math.round(100 * b.s.at(-1) / b.s[0]), nHors = (b) => Object.values(b.h).reduce((n, l) => n + l.length, 0);
/** Bilan reçu et lisible : ses chiffres et les vérifications, avant de l'ajouter. source : nom du fichier ou « Code collé ». */
export const recu = ({ p, b, source }) => `${tete({ titre: 'Bilan reçu', sous: source, retour: 'echange-' + p.id, carte: '78% 54%' })}
<main class="defile marges"><div><h2 class="nu">${esc(b.j || 'Joueur sans nom')}</h2><p>${NATIONS[b.n].nom}, ${nb(b.u, 'unité', 'unités')}</p></div>${lignes([['Durée', manches(b.m)], ['Hors de combat', nHors(b)], ['Cohésion conservée', pctFin(b) + '\u00a0%'], ['Résultat annoncé', RESULTATS[b.r] || 'Non précisé']])}
<h2>Vérifications</h2>${verifications(p, b).map((v) => `<div class="verif ${v.ok ? 'vert' : 'rouge'}"><b>${v.ok ? '✓' : '!'}</b><p><b>${esc(v.nom)}</b><br>${esc(v.texte)}</p></div>`).join('')}
<p>${(p.autres || []).some((x) => x.i === b.i) ? 'Tu as déjà un bilan de cette partie : celui-ci le remplacera.' : 'Ce bilan s’ajoute à ton archive.'} Tes chiffres ne changent pas, et tu pourras le retirer.</p></main>
${pied(bouton('principal', 'ajouterBilan', undefined, 'Ajouter à ma partie'), bouton('', 'retour', 'echange-' + p.id, 'Annuler'))}`;

// Une entrée par raison donnée par refus() dans echange.js : [titre, explication, quoi faire].
const REFUS = {
  bataille: (p, b) => ['Ce n’est pas la même bataille', `Ce bilan vient d’une partie de ${b.nom}. La tienne est à ${p.bataille.nom}.`, 'Demande à l’autre joueur le bilan de la bonne partie.'],
  mien: () => ['C’est ton propre bilan', 'Ce bilan vient de la partie que tu regardes.', 'Choisis celui que l’autre joueur t’a envoyé.'],
  illisible: () => ['Ce bilan est illisible', 'Il est incomplet, abîmé, ou ne vient pas de l’application.', 'Demande à l’autre joueur de te l’envoyer à nouveau.'],
};
/** Bilan refusé, et pourquoi. */
export function refuse({ p, b, source, raison }) {
  const [titre, texte, suite] = REFUS[raison](p, b);
  return `${tete({ titre: 'Bilan refusé', sous: source, retour: 'echange-' + p.id, carte: '78% 54%' })}
<main class="defile marges"><div class="refus" role="alert"><b>${titre}</b><p>${esc(texte)}</p></div>${raison === 'bataille' ? lignes([['Ta partie', p.bataille.nom], ['Bilan reçu', b.nom]]) : ''}<p>Rien n’a été ajouté à ton archive. ${suite}</p></main>
${pied(bouton('principal', 'retour', 'echange-' + p.id, 'Choisir un autre bilan'), bouton('', 'aller', 'bilan-' + p.id, 'Retour au bilan'))}`;
}

/** Bilan commun : tous les joueurs réunis par camp. Il est recalculé à chaque affichage, jamais enregistré. */
export function commun({ p, joueur }) {
  const c = reunir([bilanDe(p, joueur), ...(p.autres || [])]), G = c.camps, nom = (g) => NATIONS[g.nation].nom, teinte = (i) => i ? 'var(--encre)' : NATIONS[G[0].nation].trait;
  const titre = c.gagnant ? `Victoire ${FEMININ[c.gagnant]}` : c.egalite ? 'Égalité' : 'Partie terminée', colonnes = `style="--n:${G.length}"`;
  // tours : manches où au moins une unité est sortie du combat ; par : lignes du tableau, [libellé, valeur pour un camp].
  const tours = Array.from({ length: c.manches }, (_, i) => i + 1).filter((m) => G.some((g) => g.hors[m].length)), par = [['Points engagés', (g) => pts(g.points)], ['Points perdus', (g) => pts(g.perdus)], ['Hors de combat', (g) => `${g.nbHors} sur ${g.unites}`], ['Première perte', (g) => g.premiere > 0 ? `manche ${g.premiere}` : 'aucune'], ['Munitions tirées', (g) => `${g.munitions} sur ${g.munitions0}`]];
  return `${tete({ titre: p.nom, sous: p.bataille.nom + quand(p), retour: 'bilan-' + p.id, nomRetour: 'Retour à mon bilan', carte: '40% 26%' })}
<main class="defile"><div class="verdict"><b>${titre}</b><span>${manches(c.manches)}${c.temps ? ` en ${duree(c.temps)}` : ''}, ${nb(G.reduce((n, g) => n + g.unites, 0), 'unité', 'unités')}, ${nb(c.joueurs, 'joueur', 'joueurs')}</span></div>
<div class="marges">${lignes(G.map((g) => [nom(g), g.joueurs.map((b) => b.i === p.id ? (b.j ? `${b.j} (toi)` : 'Toi') : b.j || 'Joueur sans nom').join(', ')]))}
<h2>Cohésion conservée, en %</h2>${courbe(G.map((g, i) => ({ v: g.serie, couleur: teinte(i) })), { max: 100, nom: G.map((g) => `${nom(g)} : ${g.pct}\u00a0% à la fin`).join(', ') })}<p class="cles">${G.map((g, i) => `<b style="color:${teinte(i)}">${i ? '╍' : '━'} ${nom(g)}, ${g.pct}\u00a0%</b>`).join('')}</p>
<h2>${G.length > 1 ? 'Camp contre camp' : 'Le camp réuni'}</h2><div class="tableau" ${colonnes}><div class="haut"><span></span>${G.map((g, i) => `<b style="color:${teinte(i)}">${nom(g)}</b>`).join('')}</div>${par.map(([k, v]) => `<div><span>${k}</span>${G.map((g) => `<b>${v(g)}</b>`).join('')}</div>`).join('')}</div>
<h2>Hors de combat, manche par manche</h2>${tours.length ? `<div class="tableau rondes" ${colonnes}><div class="haut"><b></b>${G.map((g, i) => `<b style="color:${teinte(i)}">${nom(g)}</b>`).join('')}</div>${tours.map((m) => `<div><b>${m}</b>${G.map((g) => `<span>${esc(liste(g.hors[m], 6))}</span>`).join('')}</div>`).join('')}</div>` : '<p>Aucune unité hors de combat.</p>'}
${bouton('principal', 'aller', 'bilan-' + p.id, 'Voir mon bilan détaillé')}${bouton('', 'aller', 'echange-' + p.id, 'Ajouter un joueur')}${(p.autres || []).map((b) => bouton('danger', 'retirerBilan', b.i, `Retirer ${b.j || NATIONS[b.n].nom}`)).join('')}</div></main>`;
}

/** Ce que montre une partie archivée dans la liste : résultat, couleur et ligne de résumé. */
export function carteArchive(p) {
  const f = faits(p), r = p.arc.res;
  return { resultat: RESULTATS[r] || '', classe: r === 'V' ? 'vert' : r === 'D' ? 'rouge' : '', ligne: `${jour(p.arc.le)} · ${manches(p.manche)}${f.temps ? `, ${duree(f.temps)}` : ''}, ${f.pct}\u00a0% de cohésion` };
}
/** « 3 parties : 2 victoires, 1 défaite. » */
export function resumeArchives(l) {
  const n = (k) => l.filter((p) => p.arc.res === k).length;
  return `${nb(l.length, 'partie', 'parties')} : ${[[n('V'), 'victoire', 'victoires'], [n('I'), 'égalité', 'égalités'], [n('D'), 'défaite', 'défaites'], [n(''), 'sans résultat', 'sans résultat']].filter((x) => x[0]).map((x) => nb(...x)).join(', ')}.`;
}
