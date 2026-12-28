// Ajouté à la page dans l'APK seulement : donne à WebView le partage de fichier et la copie, que la page utilise comme dans un navigateur.
(() => {
  const definir = (nom, valeur) => Object.defineProperty(navigator, nom, { value: valeur, configurable: true });
  definir('canShare', () => true);
  definir('share', async ({ files: [f] }) => { if (!AndroidPont.partager(f.name, await f.text())) throw new Error('partage impossible'); });
  definir('clipboard', { writeText: async (t) => { AndroidPont.copier(t); } });
})();
