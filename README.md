# Suivi Cohésion

Application web pour le jeu Cohésion, en deux parties : le suivi des unités (bataille, nation, unités, puis cohésion, munitions, fatigue et déroutes) et l'aide de jeu (tests à résoudre, aide-mémoire, texte des règles). Pensée pour le téléphone, utilisable aussi sur ordinateur. Aucune dépendance et aucune étape de compilation : le dossier `app/` se dépose tel quel sur n'importe quel hébergeur de pages statiques.

## Lancer

    npm start          # puis http://localhost:8080

Ouvrir `index.html` directement depuis le disque ne marche pas : le navigateur refuse les modules et les données.

## Où changer quoi

| Pour changer | Fichier |
| --- | --- |
| Les effets de la fatigue, les statuts de cohésion, le ralliement, les escadrons (points et Réserve) | `REGLES`, en haut de `app/js/regles.js` |
| Le déroulement d'une partie (tir, manche, déroute, annulation, chronomètre, archives) | `app/js/partie.js` |
| Les écrans | `app/js/ecrans.js`, `app/js/ecrans-fin.js` (fin de partie et bilans) et `app/style.css` |
| Les statistiques et le bilan commun | `app/js/stats.js` |
| Le fichier et le code d'échange de bilans | `app/js/echange.js` |
| Les gestes et la navigation | `app/js/app.js` |
| L'enregistrement | `app/js/stockage.js` |
| Les pions, drapeaux et insignes | `app/js/pions.js` |
| Les batailles | `app/donnees/` |
| Le texte des règles | `app/aide/textes.js` (la mise en forme est expliquée en haut du fichier) |
| Les aide-mémoire et le déroulé de la manche | `app/aide/memos.js` |
| Les bonus, malus et résultats des tests (tir, mêlée, moral) | `app/aide/calculs.js` ; les versions du tir immobile sont dans `AVANT_TIR` |
| Les écrans de l'aide | `app/aide/ecrans.js` et `app/aide/style.css` |
| Ce que le suivi envoie à l'aide, et les entrées de l'aide | `app/js/pont-aide.js` |

Une partie garde une copie des unités choisies : corriger une bataille ne touche pas les parties en cours. Les effets de `REGLES`, eux, s'appliquent aussi aux parties en cours.

## Suivi et aide : deux parties séparées

Le suivi (`app/js/`, `app/style.css`) et l'aide (`app/aide/`) ne partagent ni code, ni styles, ni données de règles. Seuls la police et l'image de la carte sont communes.

- L'aide n'importe aucun fichier de `app/js/`. Elle s'affiche aussi toute seule, à l'adresse `aide/`.
- Le suivi ne connaît l'aide que par `app/js/pont-aide.js`. L'aide est chargée à sa première ouverture. Si elle manque ou contient une erreur, un message le dit et la partie continue.
- L'aide reçoit une copie de l'unité, au format décrit dans `app/aide/unite.js`. Elle ne modifie jamais une partie : elle demande un changement, que `noterResultat` (dans `partie.js`) vérifie et rend annulable en une fois.
- Une règle présente des deux côtés, par exemple les effets de la fatigue, est donc à changer à deux endroits : `REGLES` pour le suivi, `memos.js` et `textes.js` pour l'aide.

`tests/aide.test.mjs` et `tests/ecrans-aide.test.mjs` vérifient cette séparation.

## Batailles

Auerstaedt, Teugn-Hausen (ordre de bataille historique), Maida et Mir. Elles sont tirées de la maquette validée :

    node outils/extraire-maquette.mjs chemin/Main.dc.html

Un pion de cavalerie a 3 escadrons au moins. Les hussards n° 4 de Teugn-Hausen, 4 et 2 escadrons dans la maquette, sont partagés en 3 et 3 par ce script.

Pour en ajouter une : créer son fichier dans `app/donnees/` sur le modèle des autres, l'inscrire dans `batailles.json`, puis ajouter le fichier à la liste de `app/sw.js` pour qu'il soit disponible hors connexion.

## Enregistrement

Chaque changement est enregistré aussitôt dans le navigateur (`localStorage`). Quand la page est ouverte dans Claude, les parties sont aussi gardées dans le compte du joueur et suivent d'un appareil à l'autre. Sur un autre hébergeur, elles restent sur l'appareil. L'historique d'annulation garde les 100 derniers changements.

## Mise en ligne

Chaque envoi sur la branche `main` lance les tests de règles et de séparation, puis met le dossier `app/` en ligne avec GitHub Pages (`.github/workflows/pages.yml`).

Une partie garde aussi ce qui a changé à chaque manche : la courbe et les statistiques en viennent. Pour une partie commencée avant la version 1.1, les manches sont retrouvées dans les changements annulables.

## Échange de bilans

Chaque joueur envoie un petit fichier texte, ou un code, qui contient son bilan sans la partie entière. Rien ne passe par un serveur. Un bilan reçu est vérifié champ par champ avant d'être montré.

## Installation et hors connexion

`manifest.webmanifest` et `sw.js` servent à l'ajout à l'écran d'accueil et au jeu sans réseau. Ils ne fonctionnent que sur un hébergement en HTTPS (ou `localhost`), pas dans la page Claude. À chaque mise en ligne, changer le nom du cache en haut de `sw.js`, puis le numéro de version dans `package.json` et `app/js/html.js`, et poser l'étiquette git du même numéro (`v1.2.0`).

## APK Android

`android/` contient une petite application qui affiche `app/` sans accès au réseau, avec le partage de fichiers et la touche Retour. Android 7 au moins, avec un composant web (Android System WebView ou Chrome) à jour.

    CLE=/chemin/cle.jks MOT_DE_PASSE=/chemin/fichier android/construire.sh Cohesion.apk

La clé de signature n'est pas dans ce dépôt et ne doit jamais y être. Sans elle, une nouvelle version ne s'installe pas par-dessus l'ancienne. Le numéro vient de `package.json`. Ne pas changer l'adresse interne (`HOTE` dans `Principale.java`) : les parties enregistrées y sont attachées. `.github/workflows/android.yml` essaie l'APK sur Android 10 et 15 émulés.

## Tests

    npm test                                      # règles, déroulement, aide et séparation
    npm install
    CHROME=/chemin/de/chrome npm run test:ecrans  # parcours complets dans un navigateur

## Licences

Police Cabin : SIL Open Font License, voir `app/polices/LICENCE-Cabin.txt`.
