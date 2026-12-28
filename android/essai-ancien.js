// Essai sur l'Android 10 émulé seulement : fonctions absentes de son composant web de 2019.
// Ajouté à l'APK d'essai par .github/workflows/android.yml, jamais à l'APK distribué.
const at = function (i) { return this[i < 0 ? this.length + i : i]; };
Array.prototype.at = Array.prototype.at || at;
Object.hasOwn = Object.hasOwn || ((o, k) => Object.prototype.hasOwnProperty.call(o, k));
if (!('inert' in HTMLElement.prototype)) Object.defineProperty(HTMLElement.prototype, 'inert', { value: false, writable: true });
Blob.prototype.text = Blob.prototype.text || function () { return new Response(this).text(); };
Element.prototype.replaceChildren = Element.prototype.replaceChildren || function (...l) { this.innerHTML = ''; this.append(...l); };
