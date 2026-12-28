// Essai de l'APK sur un Android branché ou émulé : node android/essai.mjs fichier.apk dossier-captures
// Il pilote la page par les outils de développement de WebView, ouverts seulement sur les images d'essai d'Android.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const [apk, captures] = process.argv.slice(2), ID = 'io.github.tristanschiller.suivicohesion'; mkdirSync(captures, { recursive: true });
// Outils : adb et sh commandent le téléphone, jusqua répète un essai jusqu'à ce qu'il réussisse, photo garde une capture,
// dit écrit dans le journal de GitHub, devant dit quelle application est affichée, ecran lit ce que montre Android.
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 5e7, timeout: 60000 }), sh = (c) => adb('shell', c).toString().trim();
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const jusqua = async (nom, f, s = 40) => { for (let i = 0; i < s * 2; i++) { try { const x = await f(); if (x) return x; } catch { /* pas encore */ } await pause(500); } photo('echec'); throw new Error('attendu : ' + nom); };
const photo = (n) => writeFileSync(`${captures}/${n}.png`, adb('exec-out', 'screencap', '-p')), dit = (t) => console.log('::notice::' + t);
const devant = () => sh('dumpsys activity activities | grep -E "ResumedActivity" | head -1'), revenu = () => jusqua('retour à l’application', () => devant().includes(ID));
const ecran = () => { sh('uiautomator dump /sdcard/e.xml'); return sh('cat /sdcard/e.xml'); };

// Liaison avec la page : dans exécute du code dedans, voir attend un texte, toucher appuie sur un bouton.
let ws, n = 0;
async function relier() {
  const cible = await jusqua('la page', async () => { adb('forward', 'tcp:9222', `localabstract:webview_devtools_remote_${sh('pidof ' + ID)}`); return (await (await fetch('http://127.0.0.1:9222/json')).json()).find((x) => x.type === 'page'); }, 90);
  ws = new WebSocket(cible.webSocketDebuggerUrl); await new Promise((ok, non) => { ws.onopen = ok; ws.onerror = non; });
}
const dans = (code) => new Promise((ok, non) => { const id = ++n, f = (m) => { const r = JSON.parse(m.data); if (r.id !== id) return; ws.removeEventListener('message', f); if (r.error || r.result.exceptionDetails) non(new Error(JSON.stringify(r.error || r.result.exceptionDetails).slice(0, 400))); else ok(r.result.result.value); }; ws.addEventListener('message', f); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: code, awaitPromise: true, returnByValue: true, userGesture: true } })); });
const voir = (t) => jusqua(t, () => dans(`document.body.innerText.replace(/\\u00a0/g, ' ').includes(${JSON.stringify(t)})`));
const toucher = (t, sel = 'button') => jusqua('bouton ' + t, () => dans(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => !e.disabled && !e.closest('[inert]') && (e.getAttribute('aria-label') || e.innerText).includes(${JSON.stringify(t)})); if (b) b.click(); return !!b; })()`));
const lancer = async () => { sh(`am start -n ${ID}/.Principale`); await relier(); };

// Première ouverture et création d'une partie.
sh('settings put secure show_ime_with_hard_keyboard 1'); adb('install', '-r', apk); await lancer(); await voir('Nouvelle partie'); await voir('Version'); await pause(1500); photo('1-accueil');
dit(`Android ${sh('getprop ro.build.version.release')}, WebView ${(await dans('navigator.userAgent')).match(/Chrome\/(\d+)/)[1]}, ${await dans("location.origin + ' ' + innerWidth + 'x' + innerHeight + ' tactile ' + matchMedia('(pointer: coarse)').matches")}`);
await toucher('Nouvelle partie'); await toucher('Mir'); await toucher('France', '.nation'); await toucher('', '[role=checkbox]'); await toucher('Créer le suivi'); await voir('Nom de la partie');
// Clavier : la page se resserre pour rester visible, puis reprend toute la hauteur.
const cadre = () => dans("[innerHeight, Math.round(document.getElementById('app').getBoundingClientRect().height), Math.round(document.querySelector('.dialogue')?.getBoundingClientRect().bottom || 0)].join(' ')".replace('?.', '.').replace("document.querySelector('.dialogue').getBoundingClientRect().bottom || 0", "(document.querySelector('.dialogue') || document.body).getBoundingClientRect().bottom")), sans = await cadre();
const champ = JSON.parse(await dans("(() => { const c = document.getElementById('pseudo').getBoundingClientRect(); return JSON.stringify([(c.left + 60) * devicePixelRatio, (c.top + c.height / 2) * devicePixelRatio]); })()")), haut = +(sh('dumpsys window | grep -oE "statusBars.*frame=\\[0,0\\]\\[[0-9]+,[0-9]+" | head -1').match(/(\d+)$/) || [0, 0])[1];
sh(`input tap ${Math.round(champ[0])} ${Math.round(champ[1] + (haut || 130))}`); await pause(3000); photo('2-clavier'); const avec = await cadre(); await toucher('Commencer'); await voir('Partie prête');
await toucher('Démarrer'); await pause(3000); photo('3-suivi'); const apres = await cadre(); dit(`Hauteurs (fenêtre, page, bas) : ${sans} ; avec clavier : ${avec} ; après : ${apres}`); assert.equal(apres.split(' ')[0], sans.split(' ')[0]); assert.equal(apres.split(' ')[0], apres.split(' ')[1]);
// Aide de jeu, dans son propre élément : ouverte depuis une fiche, elle note un tir, puis la touche Retour ramène au suivi.
const aide = (t) => jusqua('aide : ' + t, () => dans(`document.getElementById('aide').shadowRoot.querySelector('.aide').innerText.replace(/\\u00a0/g, ' ').includes(${JSON.stringify(t)})`)), toucherAide = (t) => jusqua('bouton de l’aide ' + t, () => dans(`(() => { const b = [...document.getElementById('aide').shadowRoot.querySelectorAll('button')].find((e) => (e.getAttribute('aria-label') || e.innerText).includes(${JSON.stringify(t)})); if (b) b.click(); return !!b; })()`)), adresse = (d) => jusqua('adresse ' + d, () => dans(`location.hash.startsWith('${d}')`));
await toucher('', 'button.unite'); await adresse('#fiche'); await toucher('Tir', '.va'); await aide('Ce tour, il'); await pause(1000); photo('3b-aide-tir'); await toucherAide('Noter le tir'); await adresse('#fiche'); await voir('munitions');
await toucher('Test de moral', '.va'); await aide('Pourquoi'); sh('input keyevent 4'); await adresse('#fiche'); sh('input keyevent 4'); await adresse('#suivi'); await toucher('Annuler'); await toucher('Aide'); await aide('Résoudre un test'); await pause(1000); photo('3c-aide'); sh('input keyevent 4'); await adresse('#suivi'); dit('L’aide de jeu s’ouvre, note un tir, et la touche Retour ramène au suivi');
// Les parties survivent à l'arrêt de l'application et à une nouvelle installation.
sh('am force-stop ' + ID); await lancer(); await voir('Reprendre Mir France'); dit('La partie est toujours là après un arrêt complet');
adb('install', '-r', apk); await pause(3000); await lancer(); await voir('Reprendre Mir France'); dit('La partie est toujours là après une réinstallation par-dessus');
// Fin de partie, puis échange : partager, copier un code, choisir un fichier.
await toucher('Reprendre Mir'); await toucher('Manche suivante'); await toucher('Terminer'); await toucher('Victoire'); await toucher('Terminer et archiver'); await voir('À retenir'); dit('Image suivante dessinée en ' + await dans('new Promise((ok) => { const t = performance.now(); requestAnimationFrame(() => requestAnimationFrame(() => ok(Math.round(performance.now() - t) + " ms"))); })')); await pause(3000); photo('4-bilan');
await toucher('Réunir les bilans'); await toucher('Partager mon bilan'); await jusqua('menu de partage', () => /chooser|resolver/i.test(devant())); await pause(2000); photo('5-partage');
const menu = ecran(); assert.ok(menu.includes('Mir France.txt'), 'le nom du fichier est dans le menu'); dit('Le menu de partage s’ouvre avec « Mir France.txt »'); sh('input keyevent 4'); await revenu();
// Faux bilan d'un autre joueur, fabriqué avec le code de l'application et posé dans les téléchargements.
const fichier = await dans(`(async () => { const X = await import('/js/echange.js'), S = await import('/js/stats.js'), P = await import('/js/stockage.js'), b = S.bilanDe([...P.parties.values()][0], 'Camille'); return X.texteFichier(b, await X.coder({ ...b, i: 'autre', n: 'ru', r: 'D' })); })()`);
writeFileSync(`${captures}/essai-bilan.txt`, fichier); adb('push', `${captures}/essai-bilan.txt`, '/sdcard/Download/essai-bilan.txt');
await toucher('Copier un code'); await voir('Code copié'); await toucher('Compris'); dit('Le code est copié');
await toucher('Choisir un fichier'); await jusqua('sélecteur de fichiers', () => /documentsui/i.test(devant())); await pause(2500); photo('6-choisir');
await jusqua('le fichier dans le sélecteur', async () => {
  const x = ecran(), menu = /text="(?:Open from|Ouvrir à partir de)"/.test(x) && x.match(/text="Downloads"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
  if (menu) { sh(`input tap ${(+menu[1] + +menu[3]) / 2} ${(+menu[2] + +menu[4]) / 2}`); await pause(2500); return false; } // le menu latéral cache la liste
  const m = x.match(/text="essai-bilan\.txt"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/); if (!m) { const r = x.match(/content-desc="(?:Show roots|Afficher les racines)"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/), d = x.match(/text="Downloads"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/), c = d || r; if (c) sh(`input tap ${(+c[1] + +c[3]) / 2} ${(+c[2] + +c[4]) / 2}`); await pause(1500); return false; }
  sh(`input tap ${(+m[1] + +m[3]) / 2} ${(+m[2] + +m[4]) / 2}`); return true;
});
await revenu(); await pause(2000); await voir('Résultats compatibles'); photo('7-recu'); await toucher('Ajouter à ma partie'); await voir('Victoire française'); await pause(800); photo('8-commun'); dit('Un bilan choisi dans les fichiers est lu et ajouté');
// Touche Retour, archives et sortie de l'application.
sh('input keyevent 4'); await pause(1500); assert.ok(devant().includes(ID) && !(await dans('location.hash')).startsWith('#commun'), 'la touche Retour revient à l’écran précédent'); dit('La touche Retour marche : ' + await dans('location.hash'));
sh('am force-stop ' + ID); await lancer(); await voir('1 archivée'); sh('input keyevent 4'); await jusqua('sortie par la touche Retour', () => !devant().includes(ID)); photo('9-sortie');
const erreurs = sh(`logcat -d | grep -E "FATAL EXCEPTION|chromium.*(Uncaught|Error)" | tail -5 || true`); dit('Erreurs dans le journal : ' + (erreurs || 'aucune')); dit('Essai réussi'); ws.close(); process.exit(0);
