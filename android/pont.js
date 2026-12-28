// Ajouté à la page dans l'APK seulement : donne à WebView le partage de fichier et la copie, que la page utilise comme dans un navigateur.
(() => {
  // AndroidPont est l'objet Pont de Principale.java. Ces fonctions du navigateur sont absentes ou refusées dans WebView.
  const definir = (nom, valeur) => Object.defineProperty(navigator, nom, { value: valeur, configurable: true });
  definir('canShare', () => true);
  definir('share', async ({ files: [f] }) => { if (!AndroidPont.partager(f.name, await f.text())) throw new Error('partage impossible'); });
  // Toujours le menu de partage : WebView n'enregistre pas de fichier, et certains téléphones n'annoncent pas leur écran tactile.
  const media = window.matchMedia.bind(window); window.matchMedia = (q) => q === '(pointer: coarse)' ? { matches: true } : media(q);
  definir('clipboard', { writeText: async (t) => { AndroidPont.copier(t); } });
})();

// Composant web du téléphone trop ancien pour l'application : le dire, plutôt que rester sur « Chargement… ».
if (!Array.prototype.at || !Object.hasOwn || !('inert' in HTMLElement.prototype)) {
  addEventListener('load', () => { document.getElementById('app').innerHTML = '<p class="demarrage" style="padding:24px;text-align:center">Le composant web de ton téléphone est trop ancien. Mets à jour « Android System WebView » et « Chrome » dans le Play Store, puis rouvre l’application.</p>'; });
}
