# Suivi Cohésion

Application web de suivi des unités pour le jeu Cohésion : choix de la bataille, de la nation et des unités, puis suivi de la cohésion, des munitions, de la fatigue et des déroutes. Pensée pour le téléphone, utilisable aussi sur ordinateur. Aucune dépendance et aucune étape de compilation : le dossier `app/` se dépose tel quel sur n'importe quel hébergeur de pages statiques.

## Lancer

    npm start          # puis http://localhost:8080

Ouvrir `index.html` directement depuis le disque ne marche pas : le navigateur refuse les modules et les données.

## Où changer quoi

| Pour changer | Fichier |
| --- | --- |
| Les effets de la fatigue, les statuts de cohésion, le ralliement, les escadrons (points et Réserve) | `REGLES`, en haut de `app/js/regles.js` |
| Le déroulement d'une partie (tir, manche, déroute, annulation) | `app/js/partie.js` |
| Les écrans | `app/js/ecrans.js` et `app/style.css` |
| Les gestes et la navigation | `app/js/app.js` |
| L'enregistrement | `app/js/stockage.js` |
| Les pions, drapeaux et insignes | `app/js/pions.js` |
| Les batailles | `app/donnees/` |

Une partie garde une copie des unités choisies : corriger une bataille ne touche pas les parties en cours. Les effets de `REGLES`, eux, s'appliquent aussi aux parties en cours.

## Batailles

Auerstaedt, Teugn-Hausen (ordre de bataille historique), Maida et Mir. Elles sont tirées de la maquette validée :

    node outils/extraire-maquette.mjs chemin/Main.dc.html

Pour en ajouter une : créer son fichier dans `app/donnees/` sur le modèle des autres, l'inscrire dans `batailles.json`, puis ajouter le fichier à la liste de `app/sw.js` pour qu'il soit disponible hors connexion.

## Enregistrement

Chaque changement est enregistré aussitôt dans le navigateur (`localStorage`). Quand la page est ouverte dans Claude, les parties sont aussi gardées dans le compte du joueur et suivent d'un appareil à l'autre. Sur un autre hébergeur, elles restent sur l'appareil. L'historique d'annulation garde les 100 derniers changements.

## Mise en ligne

Chaque envoi sur la branche `main` lance les tests de règles, puis met le dossier `app/` en ligne avec GitHub Pages (`.github/workflows/pages.yml`).

## Installation et hors connexion

`manifest.webmanifest` et `sw.js` servent à l'ajout à l'écran d'accueil et au jeu sans réseau. Ils ne fonctionnent que sur un hébergement en HTTPS (ou `localhost`), pas dans la page Claude. À chaque mise en ligne, changer le nom du cache en haut de `sw.js`.

## Tests

    npm test                                      # règles et déroulement
    npm install
    CHROME=/chemin/de/chrome npm run test:ecrans  # parcours complets dans un navigateur

## Licences

Police Cabin : SIL Open Font License, voir `app/polices/LICENCE-Cabin.txt`.
