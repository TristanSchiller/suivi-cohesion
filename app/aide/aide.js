// Aide de jeu : point d'entrée. Ce dossier ne connaît rien du suivi des parties et n'importe aucun de ses fichiers.
// Celui qui l'affiche donne un élément vide et un contexte ; tout ce que l'aide peut demander à l'extérieur est dans ce contexte :
//   unite(cle)             une copie de l'unité désignée par cle (format dans unite.js), ou null
//   noter(cle, demande)    applique { pc, mun, mf, st } à l'unité ; rend true si c'est fait
//   sortir(etapes, cle)    quitte l'aide ; etapes : écrans de l'aide à remonter dans l'historique du navigateur
//   accueil()              ouvre l'accueil de l'application
// Adresses : #aide, #aide-tir, #aide-moral-ral, #aide-regle-zones… ; #aide-tir-u-<cle> pour une unité.
import * as E from './ecrans.js';
import { TESTS, NEUF, RAISONS } from './calculs.js';
import { memo, manche } from './memos.js';
import { lireUnite } from './unite.js';
export { rappel } from './regles.js';

const fichier = (f) => new URL(f, import.meta.url).href;
/** Vrai si cette adresse (sans #) est celle d'un écran de l'aide. */
export const estAide = (adresse) => /^aide(-|$)/.test(adresse);
const adresse = () => location.hash.slice(1);
/** Nombre d'écrans de l'aide ouverts à la suite, gardé par le navigateur avec chaque étape de l'historique. */
const etapes = () => history.state?.aide || 0;
/** Ouvre une adresse de l'aide comme une nouvelle étape. L'appelant affiche ensuite l'écran. */
export const avancer = (vers) => history.pushState({ aide: etapes() + 1 }, '', '#aide' + (vers ? '-' + vers : ''));

export async function creerAide(hote, contexte) {
  // Le rendu se fait à part de la page : ni les styles ni les gestes du suivi n'y entrent, et ceux de l'aide n'en sortent pas.
  const ombre = hote.shadowRoot || hote.attachShadow({ mode: 'open' }), racine = document.createElement('div'), style = document.createElement('link');
  racine.className = 'aide'; style.rel = 'stylesheet'; style.href = fichier('style.css');
  const pret = new Promise((ok, non) => { style.onload = ok; style.onerror = () => non(new Error('style.css')); });
  ombre.innerHTML = ''; ombre.append(style, racine); await pret;
  // Une police déclarée dans un style à part n'est pas chargée par le navigateur : elle l'est ici. Sans elle, l'aide reste lisible.
  if (document.fonts?.add && globalThis.FontFace) for (const [f, d] of [['cabin', {}], ['cabin-italique', { style: 'italic' }]]) document.fonts.add(new FontFace('Cabin Aide', `url(${fichier(`../polices/${f}.woff2`)})`, { weight: '400 700', display: 'swap', ...d }));

  // vue : écran affiché { quoi, reste, cle } ; essai : choix du test en cours ; q : recherche ; phase : phase dépliée ; hauteurs : défilement, par étape.
  let vue = null, essai = null, q = '', phase = 0, ou = ''; const hauteurs = new Map();
  const unite = () => { try { return vue.cle ? lireUnite(contexte.unite(vue.cle)) : null; } catch { return null; } };

  /** Découpe l'adresse. Ce qui suit « -u- » désigne l'unité ; l'aide ne cherche pas à le comprendre. */
  function lire() {
    const [ecran, ...c] = adresse().replace(/^aide-?/, '').split('-u-'), [quoi, ...r] = ecran.split('-');
    return { quoi, reste: r.join('-'), cle: c.join('-u-') };
  }
  /** Nouveau test : rien n'est gardé du précédent. */
  function commencer({ quoi, reste }) {
    const u = unite(); essai = { s: { ...NEUF, on: {} }, saisie: false, message: '' };
    if (u) essai.s.piece = u.piece;
    if (quoi === 'melee' && reste === 'def') essai.s.role = 'def';
    if (quoi === 'moral' && RAISONS.some((x) => x.k === reste)) essai.s.raison = reste;
  }
  function html() {
    const { quoi, reste } = vue;
    if (Object.hasOwn(TESTS, quoi)) return E.test({ ...essai, t: TESTS[quoi](essai.s, unite()) });
    switch (quoi) {
      case '': return E.accueil();
      case 'manche': return manche(phase);
      case 'regles': return E.regles();
      case 'chapitre': return E.chapitre(reste);
      case 'regle': return E.article(reste);
      case 'recherche': return E.recherche(q);
      default: return memo(quoi);
    }
  }
  /** Redessine l'écran, puis rend le défilement et le bouton actif. haut : défilement voulu, sinon celui d'avant. */
  function dessiner(haut) {
    const y = haut ?? racine.querySelector('.defile')?.scrollTop ?? 0, actif = ombre.activeElement?.dataset, garde = actif?.a && [actif.a, actif.p], avant = !!racine.querySelector('.voile');
    let h; try { h = html(); } catch (e) { console.warn('Aide de jeu :', e); }
    racine.innerHTML = h || E.panne();
    const d = racine.querySelector('.defile'), voile = racine.querySelector('.voile'); if (d) d.scrollTop = y;
    if (voile) [...racine.children].forEach((e) => { e.inert = e !== voile; });
    const meme = garde && [...racine.querySelectorAll(`[data-a="${garde[0]}"]`)].find((e) => e.dataset.p === garde[1] && !e.disabled && (!voile || voile.contains(e)));
    if (meme) meme.focus({ preventScroll: true }); else if (voile && !avant) voile.querySelector('button').focus(); else if (avant && !voile) racine.querySelector('[data-a=saisir]')?.focus({ preventScroll: true });
  }
  /** Affiche l'écran de l'adresse actuelle. neuf : ouvert par un bouton, donc en haut de page ; sinon retrouvé avec Retour. */
  function montrer(neuf = false) {
    noterHauteur(); vue = lire(); ou = etapes() + adresse(); commencer(vue); if (neuf) { phase = 0; if (vue.quoi === 'recherche') q = ''; }
    dessiner(neuf ? 0 : hauteurs.get(ou) || 0);
    if (vue.quoi === 'recherche' && neuf) racine.querySelector('input').focus();
  }
  const noterHauteur = () => { const d = racine.querySelector('.defile'); if (d && ou) hauteurs.set(ou, d.scrollTop); };
  const aller = (vers) => { noterHauteur(); avancer(vers); montrer(true); };
  /** Même étape, autre écran. */
  const remplacer = (vers) => { history.replaceState(history.state, '', '#aide' + (vers ? '-' + vers : '')); montrer(true); };
  /** Écran au-dessus de celui-ci, quand l'aide a été ouverte directement à cette adresse. */
  const parent = ({ quoi, reste }) => quoi === 'chapitre' ? 'regles' : quoi === 'regle' && E.chapitreDe(reste) !== 'G' ? 'chapitre-' + E.chapitreDe(reste) : quoi === 'regle' ? 'regles' : '';

  // Une entrée par bouton : data-a donne le nom du geste, data-p son paramètre, toujours du texte.
  const changer = (o) => { essai.s = { ...essai.s, ...o }; essai.message = ''; dessiner(); };
  const gestes = {
    aller, suite: remplacer, debut: () => remplacer(''), sortir: () => contexte.accueil(),
    retour: () => { if (etapes()) history.back(); else if (vue.cle || !vue.quoi) contexte.sortir(0, vue.cle); else remplacer(parent(vue)); },
    phase: (n) => { phase = phase === +n ? 0 : +n; dessiner(); },
    choisir: (x) => {
      const [cle, v] = x.split('|'), k = TESTS[vue.quoi](essai.s, unite()).blocs.find((b) => b.cle === cle), choix = k.seg.find((i) => String(i[0]) === v)[0];
      if (choix !== (k.vaut ?? essai.s[cle])) changer({ ...k.remet, [cle]: choix });
    },
    compter: (x) => { const [cle, d] = x.split('|'); changer({ [cle]: essai.s[cle] + +d }); },
    cocher: (cle) => changer({ on: { ...essai.s.on, [cle]: !essai.s.on[cle] } }),
    carte: (x) => { const [cle, n] = x.split('|'); changer({ [cle]: +n }); },
    saisir: (x) => { essai.saisie = !!x; dessiner(); },
    noter: () => {
      const { note, refus } = TESTS[vue.quoi](essai.s, unite()); let fait = false;
      if (note && !refus) try { fait = contexte.noter(vue.cle, { ...note.d }) === true; } catch (e) { console.warn('Aide de jeu :', e); }
      if (fait) return contexte.sortir(etapes(), vue.cle);
      essai.message = 'L’unité n’a pas pu être changée. Note le résultat sur sa fiche.'; dessiner();
    },
  };
  racine.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) gestes[b.dataset.a](b.dataset.p); });
  racine.addEventListener('input', (e) => { q = e.target.value; racine.querySelector('.trouvees').innerHTML = E.trouvees(q); });
  racine.addEventListener('keydown', (e) => { if (e.key === 'Escape' && essai?.saisie) gestes.saisir(''); });
  return { montrer, cacher: () => { noterHauteur(); racine.innerHTML = ''; vue = essai = null; ou = ''; } };
}
