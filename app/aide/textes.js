// Texte des règles affiché dans « Toutes les règles ». C'est le seul endroit à changer pour corriger une règle écrite ; textes.js n'est lu que par regles.js.
//   ## chapitre|identifiant|titre|sous-titre      une page (G : glossaire)
//   + chapitre|écran|titre|sous-titre             une ligne du chapitre qui ouvre un aide-mémoire
//   # intertitre    - puce    = formule    **gras :** au début d'une ligne    @zones : le dessin des zones
//   |! a | b        en-tête de tableau, puis   | a | b   pour chaque rangée
//   > cible|libellé bouton vers une page, ou vers un écran (vTir, vMel, vMor, vCar, vRal, vDist, vEtats, vCom, vTer, vManche)
//   {v} À valider   {t} À tester   {p} Proposition   {c} Ton choix   {n5} À trancher, n° 5
export default `
## I|cadre|Cadre du jeu|Échelle, pions et caractéristiques
Des bataillons d’infanterie, des régiments de cavalerie et des batteries d’artillerie s’affrontent. 1 cm sur la table vaut 20 m, et une manche vaut une dizaine de minutes.
# Un pion par formation
Chaque unité a plusieurs pions, un par formation, mais un seul sur la table. Les pions de tirailleurs et de flanqueurs font exception : ils accompagnent le pion principal.
# Valeurs imprimées
Elles peuvent changer avec la formation. Une règle spéciale n’ajoute qu’un effet de situation.
| F | Feu, pour le tir
| A | Assaut, pour la mêlée
| M | Moral
| C | Cohésion maximale
| T | Travail, à la place du Feu pour le génie
## I|preparation|Valeur de préparation|Qui se déploie en premier
= Première carte du deck + Initiative du chef de corps + bonus et malus
- Le résultat le plus bas pose son commandant au début de la piste de déploiement.
- L’adversaire pose le sien sur la case égale à la différence, 6 au plus.
- Le plus bas commence à se déployer. Il avance son commandant de 1 case par unité placée.
- Quand il rejoint le pion adverse, les joueurs alternent, en commençant par celui qui ne s’est pas encore déployé.
- Quand un joueur a tout déployé, l’autre termine seul.
## I|deploiement|Déploiement des unités|Pions d’approche, brigades et divisions
Chaque brigade arrive sous la forme d’un pion d’approche, qui représente son bataillon de tête. Les généraux et les réserves sont posés aussi.
# Déploiement volontaire
Au lieu de déplacer le pion d’approche, le joueur déploie la brigade, leurres compris, dans la formation de son choix et à 15 cm au plus du pion. Aucune unité ne se place plus en avant que lui. La brigade ne fait rien d’autre ce tour.
# Déploiement forcé
Un pion d’approche à 35 cm d’une autre unité doit se déployer, même pendant le tour adverse. Une unité prend sa place, les autres suivent en colonne ou attelées, à 1 cm d’intervalle. Elles y restent jusqu’à leur prochaine activation, sauf pour former le carré face à une charge de cavalerie.
# Rester groupés
- Les bataillons d’un régiment restent ensemble.
- Aucune unité d’une autre brigade ne sépare une brigade, ni d’une autre division une division.
# Cavalerie
- Dans une brigade mixte, elle peut se déployer hors du pion de brigade.
- La cavalerie d’une division se déploie en un seul marqueur, ou unité par unité pour aller reconnaître.
# Brouillard de guerre
S’il est activé, les pions sont posés face cachée et des leurres s’y mêlent. Sinon tout est visible, et les leurres ne servent que de pions d’approche. Une unité cachée ne peut pas déployer ses tirailleurs.
## I|leurres|Leurres et unités cachées|Nombre de leurres, ce qu’un pion caché peut faire
# Nombre de leurres
| Brigade d’infanterie | 1
| Brigade de cavalerie légère ou moyenne | 1
| Général de division | 1
| Brigade avec la règle Embuscade | +1
# Un pion caché
- Il avance au plus comme une infanterie en colonne : 10 cm par phase de mouvement, terrain compris.
- Il ne peut ni tirer ni charger.
- Marche forcée ou changement de formation : il est révélé dès l’annonce.
- Les aides de camp restent toujours visibles. Un général est révélé quand il donne un ordre.
## I|revelation|Révélation|Quand une unité cachée se dévoile
- **Reconnaissance :** elle est à portée d’une unité adverse, une fois tous les bonus et malus comptés.
- **Tir :** elle est prise pour cible. Le tireur dépense sa munition et les dégâts s’appliquent.
- **Action :** elle change de formation ou fait une marche forcée.
Un leurre révélé quitte la table. On peut donc tirer exprès sur un pion caché pour le forcer à se montrer.
# Se cacher de nouveau {t}
En fin de manche, une unité peut être retournée si elle n’a fait ni marche forcée ni changement de formation, et si elle est hors de portée de reconnaissance ennemie depuis deux manches de suite.
> reconnaissance|Voir la reconnaissance
## I|initiative|Initiative|Qui commence la première manche
= Une carte + Initiative du général en chef
Le plus haut résultat décide qui commence. Ensuite, les joueurs alternent d’une manche à l’autre. En cas d’égalité, on tire une nouvelle carte.
+ II|vManche|Déroulé de la manche|Les sept phases, dans l’ordre
## II|activation|Activation|Points d’activation, brigades et unités isolées
Chaque général, sauf de brigade, reçoit 2 PA par point de Commandement. Les joueurs dépensent leurs PA à tour de rôle pour activer leurs états-majors de brigade.
- Seules les unités dans le rayon du général de brigade activé peuvent agir.
- Une unité hors du rayon s’active seule, pour 1 PA, et doit réussir un test de moral pour agir normalement.
- Les généraux agissent sans être activés.
- Une unité cachée activée ne peut que bouger.
- Une brigade activée pendant les mouvements tire et charge ensuite sans repayer de PA. Pour une brigade non activée, la règle est encore en cours de conception.
- Les PA qui restent après les activations sont mis en commun pour les autres phases. Ils sont perdus en fin de manche.
# Activation minimale
Une brigade non activée applique gratuitement son ordre secondaire, en mode réduit.
> vCom|Voir les coûts en PA
> ordres2|Voir les ordres secondaires
## II|coherence|Brigade cohérente|Le bonus de +1 au moral {n9}
Les unités de la brigade restent proches les unes des autres, sans unité d’une autre brigade entre elles. Le document donne deux distances différentes :
|! | Côte à côte | En profondeur
| Chapitre II | 1 cm | 10 cm
| Glossaire | 5 cm | 15 cm
- Rien ne sépare les unités d’un même régiment, sauf un général, une batterie ou un caisson.
- Une brigade réduite à un seul régiment n’est plus une brigade : l’unité est isolée et perd ces bonus.
## II|coordination|Coordination|Activer deux brigades en même temps
Un général active deux unités ou deux brigades sans que l’adversaire puisse s’activer entre elles. Le joueur l’annonce avant toute activation et paie tout de suite.
| Même corps d’armée | +1 PA
| Corps différents | +2 PA
| Armées différentes | +3 PA
# Conditions
- Les deux brigades sont dans le rayon d’un même général de corps ou en chef.
- Aucune n’est en déroute ni déjà activée cette manche.
- Leur nombre ne dépasse pas la Coordination du général. {v}
L’adversaire peut quand même contre-charger.
## II|mouvement|Mouvement|Rotation, recul, formation, tir sans bouger
Une unité avance au plus de sa distance de mouvement. Elle peut traverser une unité amie, sans finir dessus.
- **Rotation :** le coin qui bouge le plus ne dépasse pas la distance de mouvement.
- **Demi-tour et recul :** possibles sans appliquer la règle de rotation.
- **Général :** un déplacement par manche, sans activation.
# Changer de formation {n6}
On remplace le pion en gardant le milieu de la ligne de front. Le chapitre II dit que cela coûte tout le mouvement, le chapitre VI la moitié.
# Ne pas bouger {t}
Deux versions à l’essai, au choix sur l’écran du tir :
- **Simple :** sans bonus, 1 munition.
- **Variante :** +1 Feu, 2 munitions.
# Tirer puis charger {v}
Le document propose qu’une infanterie en bon ordre et immobile tire une salve puis charge, pour 1 PA de plus. Mais une unité marquée pour charger ne tire pas.
> vDist|Voir les distances
## II|reconnaissance|Reconnaissance|Portées, écrans et décors
Une unité révèle toute unité adverse cachée à sa portée.
| Infanterie | 10 cm
| Tirailleurs, cavalerie lourde | 15 cm
| Dragons, artillerie | 20 cm
| Général de brigade, aide de camp | 20 cm
| Cavalerie légère | 30 cm
| Général de division ou de corps | 30 cm
| Règle Éclaireurs | +5 cm
# Écran
Une unité entre l’observateur et sa cible, amie ou ennemie, ajoute 5 cm à la distance. Deux unités bloquent tout. Les généraux ne comptent pas.
Exemple : des hussards (30 cm) ont des dragons devant eux. Ils révèlent une infanterie à 20 cm (20 + 5 = 25), pas une autre à 30 cm (30 + 5 = 35).
# Décors
Bâtiments, forêts et collines bloquent la vue au même niveau.
# Hauteur {n11}
La portée augmente de 25 % (ou 50 %). Les décors ne cachent plus que les 10 cm derrière eux.
## II|marcheforcee|Marche forcée|Un second mouvement contre de la fatigue
Une unité en colonne fait un second mouvement et prend +1 fatigue. C’est sa seule action de la manche.
- **Cavalerie :** le double de sa distance de marche.
- **Règle Lent :** la moitié de sa distance.
- **Généraux :** marche forcée libre, sans fatigue.
- Une unité cachée doit d’abord se révéler.
Impossible à 4 PC ou moins, ou à partir de 3 de fatigue.
> vEtats|Voir cohésion et fatigue
## II|tir|Tir|Cible, résultats et tir sur deux unités
= Carte du deck + Feu + PC ÷ 2 (arrondi au-dessus) + bonus et malus
Une unité tire une fois par manche, dans son arc avant, à portée et en ligne de vue. Chaque tir coûte une munition, réussi ou non. Les tirs d’une même phase sont simultanés.
|! Total | Effet
| 5 et moins | Aucun effet
| 6 à 11 | –1 PC
| 12 à 16 | –2 PC
| 17 à 20 | –3 PC
| 21 à 23 | Déroute
| 24 et plus | Unité détruite {n5}
# Choisir sa cible
Plus de la moitié du pion visé doit être dans l’arc avant. S’il y a deux cibles possibles, le tireur peut n’en viser qu’une, si elle est entièrement dans l’arc et que l’autre ne la cache pas.
# Deux cibles
Sinon, il tire une carte pour chacune et prend l’effet de la ligne au-dessus dans le tableau.
> vTir|Résoudre un tir
> modtir|Voir les bonus et malus
## II|modtir|Bonus et malus du tir|Infanterie, artillerie et distances
# Infanterie
|! Situation | Feu
| L’unité a bougé | –1
| Au-delà de la portée efficace | –6
| Cavalerie en ligne | +1
| Cible en tirailleurs | 1 cran de moins
| Tirailleurs contre tirailleurs | –1
| Cible en village ou forêt | –2
| Cible avec Cuirasse | –1
| Tir depuis un bois | –1
# Artillerie
|! Situation | Feu
| Artillerie à cheval qui a bougé | –1
| Cible en carré | +1
| Cible en ligne | –1
| Cible en tirailleurs {n1} | 1 cran de moins
| Mitraille sur tirailleurs | –1
| Tir de flanc, sauf sur un carré | +1
| Cible en village ou forêt | –2
| Contre une batterie | –6
# Distance du canon {n3}
|! Canon de 6 / de 12 | Infanterie | Cavalerie
| 0 à 30 / 0 à 40 cm | 0 | 0
| 30 à 40 / 40 à 50 cm | 0 | –1
| 40 à 50 / 50 à 60 cm | –1 | –2
| 50 à 60 / 60 à 75 cm | –2 | –3
> vTir|Résoudre un tir
## II|charge|Charge|Qui peut charger, et comment
Une unité charge une cible située dans son arc avant. Après tous les mouvements, brigade par brigade, viennent trois étapes :
- **Annonces :** un marqueur visible des deux joueurs est posé sur chaque unité qui va charger. Elle ne peut plus ni tirer ni faire de marche forcée.
- **Tirs :** l’adversaire voit les marqueurs et peut tirer sur ces unités pour affaiblir la charge.
- **Charges :** elles partent après tous les tirs.
# Ce que fait l’adversaire
Il ne réagit pas à l’annonce, mais il peut annoncer des charges avec ses propres unités. Quand une charge est lancée, il peut contre-charger avec une unité qui a elle-même annoncé une charge.
> zones|Voir la contre-charge
# Distance de charge
| Infanterie en colonne | 5 cm
| Infanterie en ligne | 2,5 cm
| Cavalerie | 20 cm
| Carré, tirailleurs, artillerie | Jamais
L’unité est placée au contact de sa cible. Après la charge, elle prend +1 fatigue.
# Traverser des amis
Possible si les deux unités sont de la même brigade, ou si une cavalerie traverse une unité en ligne. L’unité traversée perd 1 PC.
# Dérobade {v}
Face à une charge d’infanterie, la cible qui réussit un test de moral peut reculer de 5 cm, avec +1 fatigue. L’attaquant peut la rattraper si sa distance de charge le permet.
# Contre une unité en déroute
Elle est anéantie. L’attaquant peut tenter une percée. {n17}
> melee|Voir la mêlée
> carre|Voir le carré à la hâte
## II|melee|Mêlée|Le calcul des deux camps
= Carte de la main + Assaut + PC ÷ 2 (arrondi au-dessus) + bonus et malus
On soustrait le total du défenseur à celui de l’attaquant.
# Pour l’attaquant
| Bonus de charge : colonne d’infanterie ou cavalerie, sauf flanqueurs | +2
| Sur le flanc | +1
| Par l’arrière | +2
| La cible a subi un tir d’infanterie | +1
| La cible a subi un tir d’artillerie | +2
| Cavalerie contre artillerie | +3
| Charge de brigade coordonnée | +1
Pas de bonus de charge en forêt, en zone urbaine, en contre-charge, ni pour une cavalerie contre un carré.
# Pour le défenseur
| Terrain élevé | +1
| L’attaquant a subi un tir d’infanterie | +1
| L’attaquant a subi un tir d’artillerie | +2
| Cavalerie qui reçoit une cavalerie sans contre-charger {t} | –2
Si une unité a subi les deux sortes de tir, seul le plus haut bonus compte.
# Charge de brigade coordonnée
Au moins deux unités d’une même brigade cohérente chargent ensemble des cibles voisines.
> vMel|Résoudre une mêlée
> resmelee|Voir les résultats
## II|resmelee|Résultats de la mêlée|Écart, recul et égalité
|! Écart | Infanterie qui charge | Cavalerie qui charge
| –2 et moins | Repoussée, –2 PC à l’attaquant | Repoussée, –2 PC à l’attaquant
| –1 | Repoussée, –1 PC à l’attaquant | Repoussée, –1 PC à l’attaquant
| 0 | Départage au Moral | Départage au Moral
| 1 à 2 | Repoussée | Repoussée
| 3 à 4 | Défenseur poussé | Repoussée, –1 PC au défenseur
| 5 à 6 | Poussé, –1 PC | Traversante, –1 PC
| 7 et plus | Poussé, –2 PC | Traversante, –2 PC
Contre une artillerie, un écart de 5 à 6 coûte 3 PC, et 7 ou plus coûte 6 PC.
# Égalité
Le meilleur Moral l’emporte. L’attaquant applique la ligne « 1 à 2 », ou perd 1 PC si le défenseur gagne. À Moral égal, l’attaque est repoussée sans perte.
# Où placer les unités
- **Repoussée :** l’attaquant est placé à 5 cm de sa cible.
- **Poussé :** l’attaquant prend la place du défenseur, qui recule à 5 cm.
- **Traversante :** l’attaquant est placé à 1 cm derrière sa cible.
Chacun garde son orientation.
# Place occupée
L’unité déplacée continue jusqu’à une place libre : +1 fatigue par tranche de 5 cm et –1 PC par unité amie traversée. Si elle finirait à moins de 1 cm d’un ennemi, elle s’écarte et perd 1 PC.
> vMel|Résoudre une mêlée
> poursuite|Voir la poursuite
## II|carre|Carré à la hâte|Réagir à une charge de cavalerie
Une infanterie chargée par de la cavalerie peut former le carré pour 1 PA, avec un test de moral.
|! Total | Effet
| 7 et moins | Désorganisée : elle finit en ligne
| 8 à 11 | Imparfait : elle finit en colonne
| 12 et plus | Parfait : elle est en carré
Dans tous les cas, l’unité prend +1 fatigue.
- L’unité est en ligne : –1.
- Elle a tiré cette manche : –2.
- Impossible depuis la formation en tirailleurs.
> vCar|Résoudre un carré à la hâte
## II|poursuite|Consolidation et poursuite|Après avoir mis un ennemi en déroute
Une unité qui met un ennemi en déroute en chargeant fait un test de contrôle : c’est un test de moral, à –2 avec la règle Impétueux.
# Réussi : consolidation
L’unité prend la place du vaincu. Elle peut pivoter ou changer de formation gratuitement.
# Raté : poursuite
- **Fuite :** l’unité en déroute fuit de sa distance de charge. Elle peut traverser une unité amie.
- **Poursuite :** le vainqueur avance tout droit de sa distance de charge. Il s’arrête au contact de la première unité, ou à 1 cm d’une unité amie.
- **S’il rattrape le vaincu,** celui-ci est anéanti.
- **S’il touche un autre ennemi,** une nouvelle mêlée a lieu, sans bonus de charge et à –2 en Assaut. {v}
- Le poursuivant prend +1 fatigue.
Une déroute causée par un tir ne donne pas de poursuite.
> vMor|Résoudre un test de moral
## II|moral|Tests de moral|Quand tester, et ce qu’on risque
= Carte du deck + Moral + PC + bonus et malus : il faut 12
|! Quand | Si le test rate
| Ralliement | Rien ne change
| Voisine à moins de 10 cm en déroute ou anéantie | –1 PC
| Tir de mitraille reçu, même sans perte | Recule de 10 cm
| Général blessé, dans son rayon | –1 PC
| Général tué, dans son rayon, à –2 | Déroute
| Charge annoncée, pertes au tir {t} | Charge annulée
| Ennemi mis en déroute en chargeant | Poursuite
| Tir ou charge hors du rayon du brigadier | L’unité agit, –1 PC
# Bonus
| Brigade cohérente {n9} | +1
| Général à moins de 5 cm | +1
| Général attaché à l’unité | +2
# La Garde {n21}
Une unité de Garde ne teste pas quand une unité ordinaire voisine part en déroute. Quand c’est la Garde qui cède, les voisines testent à –1.
Une unité déjà en déroute ne teste jamais, sauf pour se rallier.
> vMor|Résoudre un test de moral
## II|ralliement|Ralliement|Remonter la cohésion d’une unité
Une unité en déroute ou sous la moitié de sa cohésion peut tenter de se rallier, si elle est révélée et à plus de 20 cm de l’ennemi.
Test de moral réussi : +1 PC et –1 fatigue. Une unité en déroute revient à 1 PC. Elle ne fait rien d’autre ce tour.
|! Bonus |
| Général de brigade, division, corps, en chef {n12} | +1, +2, +3, +4
| Gendarmes à moins de 10 cm {n10} | +1
| Alliée en bon ordre à moins de 5 cm | +1
| Alliée entre l’unité et l’ennemi | +1
| Unité de cavalerie | +1
Chaque général ne rallie qu’une unité par manche, à moins de 5 cm ou à laquelle il est attaché.
# Plafond
|! Cohésion de base | Au plus
| 7 ou 8 | 4 PC
| 5 ou 6 | 3 PC
| 3 ou 4 | 2 PC
> vRal|Résoudre un ralliement
## III|cohesion|Cohésion|Perdre et regagner des PC
Les PC mesurent les troupes en état de combattre et leur discipline. Une unité en perd au tir, en mêlée et parfois après un test de moral. Elle en regagne 1 par ralliement réussi.
|! PC | Statut | Interdit
| 5 et + | Bon ordre | –
| 4 | Ébranlé | Marche forcée
| 3 | Déstabilisé | Marche forcée
| 2 | Désorganisé | Marche forcée, charge, changement de formation
| 1 | Effondré | Comme à 2 PC, et approcher à moins de 20 cm d’un ennemi
| 0 | En déroute | Tout : elle recule
# En déroute
- À chaque phase de mouvement, l’unité recule de sa distance normale, à l’opposé de l’ennemi le plus proche.
- Rattrapée par une poursuite, elle est anéantie.
- Une artillerie en déroute perd ses pièces et quitte le jeu.
> ralliement|Voir le ralliement
## III|fatigue|Fatigue|Marqueurs, niveaux et récupération
Une marche forcée, une charge, une poursuite ou un carré à la hâte ajoute 1 marqueur. Le niveau est la somme des marqueurs et du modificateur de l’unité.
Exemple : une infanterie légère (–1) avec 2 marqueurs est au niveau 1.
|! Niveau | Effet
| 0 à 1 | Aucun
| 2 | Aucun, ou mouvement –25 % {n15}
| 3 | Pas de marche forcée
| 4 | Ni marche forcée ni charge, Moral –1
| 5 | Ne peut plus agir
# Récupérer
En fin de manche, une unité perd 1 marqueur si elle n’a pas été activée et si elle est à plus de 20 cm de tout ennemi. Un ralliement réussi en retire 1 aussi.
+ IV|vTer|Terrains en un coup d’œil|L’aide-mémoire
## IV|foret|Forêt et champs cultivés|Couvert, tir et mouvement
- **Entrer :** l’unité s’arrête.
- **Sortir :** mouvement –25 %.
- **Cible à couvert :** –2 au tir ennemi.
- **Tirer depuis le couvert :** –1.
- **Charger une unité à couvert :** pas de bonus de charge.
- **Vue :** bloquée.
Les tirailleurs ignorent ces malus.
## IV|ville|Zone urbaine|Villages, fermes et garnisons
- **Entrer :** mouvement divisé par 2.
- **Sortir :** mouvement –25 %.
- **Cible dans la zone :** –2 au tir ennemi.
- **Charger :** pas de bonus de charge. Interdit à la cavalerie.
- **Vue :** bloquée.
- **Activation :** unité par unité, plus par brigade.
# Occuper un bâtiment
Une infanterie peut tenir une ferme, un manoir, une redoute ou une forteresse. Elle prend son pion de garnison et ne craint plus les attaques de flanc ou d’arrière.
## IV|relief|Colline et montagne|Hauteurs et terrain infranchissable
# Colline
- Se déplacer ou charger sur une colline : –25 %.
- Défenseur sur la hauteur : +1 en mêlée.
- Reconnaissance depuis la hauteur : +25 % (ou 50 %). {n11}
- Elle bloque la vue.
# Montagne
Infranchissable. Elle bloque la vue.
> vue|Voir la ligne de vue
## IV|eau|Rivière, pont, gué et marais|Où passer, et à quel prix
|! | Passage | Mouvement
| Rivière | Pont ou gué | –
| Pont {n8} | 2 unités par manche | Normal
| Gué | 1 unité par manche | Divisé par 2
| Marais | Libre, sauf artillerie | Divisé par 2
- Pas de tir depuis un pont ou un gué.
- Pas de bonus de charge depuis ou contre un pont, à travers un gué, ni dans un marais.
- La règle Débarquement annule les malus de mouvement du gué et du marais.
## IV|route|Plaine et routes|Terrain dégagé et bonus de route
La plaine n’a aucun effet.
Sur une route, une unité en colonne ou une artillerie attelée ajoute 25 % à son mouvement, pendant la phase de mouvement.
## IV|fortifs|Fortifications|Abattis, redoute et fort
|! | Tir reçu | Mêlée | Points
| Abattis | –1 | +1 | 1
| Redoute | –2 | +2 | 3
| Fort | –3 | +3 | 5
# Les abîmer
- Un canon retire 1 point sur 18 et plus, une pièce de siège sur 15 et plus. Seule la pièce de siège entame un fort.
- À 0 point, le fort devient une redoute, la redoute un abattis, et l’abattis disparaît.
# Règles communes
- L’unité prend son pion d’occupation et peut tirer. En sortir coûte 25 % du mouvement.
- L’attaquant n’a pas de bonus de flanc ou d’arrière.
- La cavalerie ne charge une redoute que par l’arrière, et jamais un fort.
- Dans un fort, les unités s’activent une par une.
# Fortification contournée
Un ennemi est à 5 cm ou moins de l’arrière. Un fort ne peut pas être contourné.
- Pas de malus pour qui attaque par l’arrière.
- Les bonus de défense baissent de 1.
- L’occupant ne sort qu’en chargeant. Il teste son moral à chaque début de manche : –1 PC si raté.
## IV|zones|Contre-charge et zones|Arcs, zone de contrôle et réactions
@zones
Une unité tire et charge dans son arc avant. L’attaquer de flanc donne +1 en mêlée, par l’arrière +2.
# Zone de contrôle {n7}
L’avant et les flancs, jusqu’à la distance de charge de l’unité. Pour l’artillerie, l’avant seul, sur 15 cm. Un général n’en a pas.
# Contre-charge
L’annonce d’une charge ne déclenche aucune réaction. Quand la charge est lancée et traverse la zone d’une unité qui a elle-même annoncé une charge, celle-ci peut contre-charger pour 1 PA. Le contact se fait au point d’entrée dans la zone, et personne n’a de bonus de charge.
Une artillerie qui n’a pas tiré peut tirer à mitraille à la place.
# Réactions {v}
Une seule par unité et par manche, payée avec un PA non dépensé.
> vMel|Résoudre une mêlée
> vCom|Voir les coûts en PA
## IV|vue|Ligne de vue|Obstacles, hauteurs et artillerie
Elle se trace du milieu du front du tireur jusqu’à la cible. Pour tirer, rien ne doit la couper.
- **Terrain :** forêt, zone urbaine, colline et montagne la bloquent.
- **Unités :** toute unité, amie ou ennemie, la bloque pour le tir. Pour la reconnaissance, elle fait seulement écran.
# Depuis une hauteur
Les décors et les unités ne cachent plus que les 10 cm derrière eux. Montagnes et collines bloquent toujours.
# Artillerie
Elle tire tendu, jamais par-dessus une unité. Avec la règle Tir courbe, elle passe par-dessus et n’a pas de malus contre une cible dans un bois.
## IV|empilement|Empilement|1 cm entre les unités
Deux unités ne se superposent jamais et restent à 1 cm au moins l’une de l’autre. Seuls les marqueurs se posent sur une unité.
Si un déplacement forcé l’empêche, par exemple après une charge, l’unité est replacée et peut perdre de la cohésion ou prendre de la fatigue.
> resmelee|Voir les résultats de la mêlée
+ V|vCom|Coûts et rayons en un coup d’œil|L’aide-mémoire
## V|grades|Grades et profil|Du général de brigade au général en chef
|! Grade | Commande | Aides de camp
| En chef | Toute l’armée | 4 à 5
| Corps | 2 à 4 divisions | 2 à 3
| Division | 2 à 3 brigades | 1
| Brigade | 2 à 4 régiments | Aucun
# Profil
- **Commandement, de 1 à 5 :** il donne 2 PA par point.
- **Coordination :** nombre de brigades activables ensemble.
- **Rayon :** 25 cm pour la brigade, 50 cm pour la division, 75 cm pour le corps.
# Se déplacer
Le quartier général avance de 40 cm par tour, sans activation. Un général, sauf de brigade, peut quitter son quartier général et rejoindre une unité, à 40 cm au plus. Un intérimaire tient alors le quartier général, avec Commandement –1.
# Général engagé
Posé sur une unité en mêlée, il permet de jouer 2 cartes face cachée. Le joueur choisit après avoir vu celle de l’adversaire, puis reprend l’autre.
## V|rayon|Rayon et moral|Ce qu’un général apporte aux unités
| À moins de 5 cm d’un général | Moral +1
| Général attaché à l’unité | Moral +2
| Tir ou charge hors du rayon du brigadier | Test de moral : –1 PC si raté
Une unité peut être dans le rayon de plusieurs généraux. Leurs effets se cumulent.
# Général perdu
- **Tué :** les unités de son rayon testent à –2. Raté : déroute.
- **Blessé :** elles testent sans malus. Raté : –1 PC.
> blessure|Voir général blessé ou tué
## V|deck|Cartes et main|Les 40 cartes de chaque joueur
Chaque joueur a 40 cartes, utilisées pour tous les tests. Quand le deck est vide, on mélange la défausse.
|! Valeur | Nombre
| 1, 2, 12, 13 | 1 de chaque
| 3, 11 | 2 de chaque
| 4, 10 | 3 de chaque
| 5, 9 | 4 de chaque
| 6, 8 | 5 de chaque
| 7 | 8
# Main
Commandement du plus haut général + 2 cartes, 6 au plus.
## V|ordres1|Ordres principaux|Du chef de corps vers une division
L’ordre est un marqueur face cachée près du divisionnaire. Le scénario fixe ce qu’il rapporte.
|! Ordre | La division doit
| Attaquer X | Avancer vers X ou engager l’ennemi qui le tient, avec au moins une brigade en Avancer
| Tenir X {v} | Garder toutes ses brigades à 20 cm de X
| Soutenir Y {v} | Rester à 30 cm d’une unité de Y
| Réserve | Garder toutes ses brigades en Réserve
| Démonstration | Menacer sans s’engager à fond
| Retraite vers P | Décrocher vers P, sans brigade en Avancer
# Ordre rempli {p}
|! Ordre | Condition
| Attaquer X | X contrôlé en fin de tour
| Tenir X | X contrôlé au tour prévu, ou en fin de partie
| Soutenir Y | Y remplit son ordre avec une brigade de soutien à portée
| Réserve | Ne rapporte rien
| Démonstration | Autant de brigades ennemies que la division en compte, à 30 cm, 2 tours de suite
| Retraite vers P | La moitié des unités à 10 cm de P, aucune en déroute
# Dévoiler
Un ordre rempli est dévoilé au plus tard à la fin du tour suivant. Il rapporte ses points et la division passe en Réserve.
# Changer d’ordre
- Le nouvel ordre part avec un aide de camp et remplace l’ancien, qui ne rapporte rien s’il n’est pas rempli.
- Initiative 1 : le chef de corps délibère un tour avant tout nouvel ordre.
- Initiative 3 ou 4 : il peut remplacer un ordre encore en route.
> aides|Voir les aides de camp
> coherenceordres|Voir la cohérence des ordres
## V|ordres2|Ordres secondaires|Du divisionnaire vers une brigade
Une roue visible est posée près du général de brigade. Une brigade a toujours un ordre secondaire.
|! Ordre | Activée (2 PA) | Non activée
| Avancer | Toutes actions, vers l’objectif | Demi-mouvement, sans charge
| Tenir | Toutes actions, dans la zone | Reste en place, peut tirer
| Reculer | Recul et tir | Recul normal
| Réserve | Mouvement, formation, tir | Reste en place, peut tirer
# Précisions {p}
- **Tenir :** la zone fait 10 cm autour de la brigade au moment de l’ordre.
- **Charger :** seulement en Avancer, ou en Tenir sans sortir de la zone.
- **Reculer :** jamais plus près de l’ennemi qu’au début.
Les réactions sont toujours permises.
# Changer d’ordre
Dans le rayon du divisionnaire (50 cm), c’est immédiat et gratuit. Au-delà, il faut un aide de camp. Un seul changement par brigade et par tour. {p}
## V|coherenceordres|Cohérence des ordres|Quels ordres secondaires sont permis {p}
|! Ordre principal | Ordres secondaires permis
| Attaquer | Avancer (au moins une brigade), Tenir, Réserve. Reculer si une unité est en déroute
| Tenir | Tenir, Réserve. Avancer et Reculer dans les 20 cm autour de X
| Soutenir | Tous, sans sortir de la portée de Y
| Réserve | Réserve
| Démonstration | Avancer (une brigade au plus), Tenir, Réserve, Reculer. Pas de charge
| Retraite | Reculer, Réserve. Tenir pour une seule brigade
| Aucun, ou leurre | Ceux de l’ordre local
# Incohérence
Constatée quand l’ordre principal est dévoilé : il ne rapporte rien et l’adversaire marque 1 PV.
Si le chef de corps intervient lui-même auprès d’une brigade, la règle est suspendue un tour pour la division.
## V|leurresordres|Leurres et ordres locaux|Tromper l’adversaire, agir sans ordre
On compte environ un leurre pour deux ordres réels. Ils sont transportés et posés comme des ordres, et ne rapportent rien.
- **Aucun ordre :** la division suit un ordre local.
- **Confirmation :** elle garde son ordre, l’adversaire croit qu’un nouveau est parti.
# Ordre local
Il dépend de l’Initiative du divisionnaire et se pose face visible. {p}
| 1 | Réserve
| 2 | Tenir ou Soutenir
| 3 et 4 | Tenir, Soutenir ou Attaquer, sans points
# Cas particuliers
- **Unités rattachées au corps :** leurs ordres viennent du chef de corps, dans ses 75 cm ou par aide de camp.
- **Intérim :** l’ordre principal est gelé, les brigades gardent leur ordre secondaire.
- **Débutants :** ni ordres principaux, ni leurres, ni aides de camp. Chacun fixe librement les ordres secondaires.
## V|aides|Aides de camp|Porter un ordre hors du rayon
- Il avance de 60 cm par manche, sans activation. Seules la montagne et la rivière l’arrêtent.
- Il ne traverse pas une unité ennemie.
- Il révèle les unités à 20 cm de sa position finale.
- Il porte un seul ordre, face cachée, puis doit revenir près de son général.
# Coût
Gratuit si le destinataire est dans le rayon de l’expéditeur, sinon 1 PA.
# Effet de l’ordre {n13}
L’ordre livré s’applique à la manche suivante.
# Aide capturé
Il est remplacé au début de la 4e manche qui suit.
> interception|Voir l’interception
## V|interception|Interception|Arrêter un aide de camp ennemi
Une cavalerie peut intercepter un aide de camp qui entre dans sa zone de contrôle, ou à sa portée pendant la phase de charge. Elle doit se révéler. Un seul essai par manche.
= Cavalerie : carte + bonus, contre aide de camp : carte + 3
| Hussards, lanciers, uhlans, cosaques | +3
| Chasseurs à cheval, éclaireurs de la Garde, guérilleros, chevau-légers | +2
| Dragons | +1
| Cuirassiers, carabiniers, Life Guards, landwehr | 0
# La cavalerie gagne
L’aide de camp est retiré, l’ordre revient à son général sans être lu. Le joueur de la cavalerie gagne 1 PV. Elle prend la place de l’aide et ne fait plus rien cette manche.
# Égalité ou échec
L’aide passe. La cavalerie est placée à 2 cm de lui. Elle peut encore agir, avec +1 fatigue.
## V|blessure|Général blessé ou tué|Le test et ses suites
On teste quand une unité perd des PC au tir ou en mêlée, si un général lui est attaché ou se trouve à moins de 5 cm.
|! Carte | Résultat
| 1 à 4 | Tué
| 5 et 6 | Blessé grave : absent cette manche et la suivante, ses PA sont perdus
| 7 à 9 | Blessé léger : –1 PA à la manche suivante
| 10 et + | Indemne
Blessé ou tué, les unités de son rayon testent leur moral.
Le document ajoute +1 à la Fatigue du commandement, un compteur dont la règle manque. {n18}
# Points pour l’adversaire
| Général de brigade | 1 PV
| Général de division | 2 PV
| Général de corps | 3 PV
| Général en chef | 5 PV
# Intérim
Le plus ancien subordonné reprend le commandement un tour plus tard, avec Commandement –1. Il ne quitte pas le quartier général. Pour une brigade, c’est un colonel.
> vMor|Résoudre un test de moral
## VI|infanterie|Formations d’infanterie|Colonne, ligne, carré et tirailleurs
Toutes les unités commencent en colonne.
|! Formation | Intérêt | Limite
| Colonne | Marche forcée, bonus de charge | Feu plus faible
| Ligne | Meilleur feu | Lente, craint la cavalerie
| Carré | Résiste à la cavalerie | Presque immobile, interdit en zone urbaine
| Tirailleurs | Aucun malus en forêt ou dans les champs | Ni charge ni carré
La formation en tirailleurs demande la règle Tirailleurs.
> tirailleurs|Voir les pions de tirailleurs
> mouvement|Changer de formation
## VI|tirailleurs|Pions de tirailleurs|Écran détaché devant le bataillon
| Bataillon léger | 3 pions
| Bataillon ordinaire | 1 pion
- Chaque pion prend 1 PC à son unité, 2 au plus pour une unité d’élite. Il le rend quand il revient.
- Il reste à 15 cm au plus de son bataillon, en colonne ou en ligne.
- Il fait écran pour la reconnaissance.
- Il bloque la vue : son bataillon ne peut ni tirer ni être visé à travers lui.
# S’il est chargé
Il se replie de 5 cm vers son bataillon. Si une cavalerie peut le rattraper avec toute sa charge, il est perdu avec ses PC, pour toute la partie.
## VI|cavalerie|Formations de cavalerie|Colonne, ligne, flanqueurs, à pied
Toutes les unités commencent en colonne.
| Colonne | Marche forcée possible
| Ligne | Choc plus fort, pas de marche forcée
| Flanqueurs | Aucun malus de mouvement en forêt, champs ou zone urbaine
| À pied (dragons français) | Tire comme l’infanterie, en colonne ou en ligne, pas de carré
La formation en flanqueurs demande la règle Flanqueurs. Les chevaux des dragons à pied restent 5 à 15 cm en arrière.
> flanqueurs|Voir les pions de flanqueurs
## VI|flanqueurs|Pions de flanqueurs|Écran détaché de la cavalerie
| Régiment de cavalerie légère | 1 pion
| Régiment de cosaques | 3 pions
- Chaque pion prend 1 PC à son unité, 2 au plus pour une unité d’élite. Il le rend quand il revient.
- Il avance jusqu’à 20 cm devant son régiment, en colonne ou en ligne.
- Il fait écran et protège son régiment des tirs venus de devant.
# S’il est chargé
Il se replie de 10 cm vers son régiment. Si une cavalerie peut le rattraper avec toute sa charge, il est perdu avec ses PC, pour toute la partie.
## VI|artillerie|Batteries d’artillerie|Mise en batterie, prolonge, grande batterie
Une batterie commence attelée. Se mettre en batterie coûte tout son mouvement. L’artillerie ne charge jamais.
| En position | Ne tire pas la manche où elle se déploie
| Position renforcée, +1 PA | Feu +1, peut tirer deux fois (–2 munitions), mais pas la manche où elle se déploie
| En déplacement | Ne tire pas la même manche
| À cheval | Peut bouger et tirer, à –1
| Prolonge, canon de 6 ou de 8 | Bouge de 2,5 cm et tire
| Pièce lourde | Jamais de tir après un déplacement
# Rotation
Comme les autres unités. Si le coin le plus éloigné a bougé de plus de 2,5 cm, la batterie ne tire pas ce tour.
# Grande batterie, +1 PA
2 à 4 pièces voisines tirent ensemble sur une seule cible. Feu de la pièce la plus forte, +1 par pièce en plus. Le test de moral est commun. Chaque pièce dépense 1 munition. Pas de tir la manche où elle se forme.
> modtir|Voir les bonus et malus du tir
## VI|munitions|Munitions et caissons|Dotation, ravitaillement et explosion
|! Type | Au départ | Ravitaillement
| Infanterie de ligne | 5 | –
| Infanterie légère | 6 | –
| Artillerie à pied | 6 | +2
| Artillerie à cheval | 5 | +2
| Artillerie lourde | 6 | +3
| Fusées | 3 | +1
# Se ravitailler
La pièce touche un caisson ami et dépense 1 PA.
# Caisson
3 PC, mouvement de 10 cm sans PA, placé à moins de 10 cm de sa batterie. Un ennemi qui l’atteint en charge le détruit sans explosion.
# Explosion
Un caisson réduit à 0 PC par un tir explose. Les unités à moins de 5 cm subissent un tir de Feu 3, sans bonus de cohésion, puis testent leur moral. Raté : recul de 10 cm.
# Variante : parc d’artillerie
Un caisson vide qui reste 2 manches au parc retrouve 6 munitions. Un parc détruit (3 PC) ne recharge plus rien.
## VI|mitraille|Mitraille, siège et fusées|Les tirs particuliers de l’artillerie
# Mitraille
15 cm au plus, en ligne de vue franche. Feu +2. La cible teste son moral, même sans perte. Raté : elle recule de 10 cm.
# Pièce de siège
Portée d’au moins 40 / 75 cm, fixée par le scénario. Un canon de 24 a un Feu de 4. Pas de tir si elle a bougé. Elle retire 1 point de fortification sur 15 et plus.
# Fusées
Sur une carte de 1 ou 2, le tir est raté. Une cavalerie touchée teste son moral. Jamais dans une grande batterie.
> vTir|Résoudre un tir
## VI|gendarmes|Gendarmerie|Rallier et garder un point clé
Un pion se place au début de la bataille : pont, gué, défilé, ambulance, ou lieu de rassemblement à 20 cm au moins derrière les troupes.
- **Bonus {n10} :** +1 aux tests de moral et de ralliement des unités à 5 cm ou moins. Le chapitre II dit 10 cm pour le ralliement.
- Il est retiré si un ennemi arrive à 2 cm ou moins.
- Il ne gêne pas les mouvements : une unité amie peut finir sur sa place.
## VI|genie|Génie|Travaux, ponts et ouvrages {n14}
Chaque unité du génie produit son Travail à chaque manche. L’ouvrage est fini quand le total atteint son coût.
| Sapeurs | Tous les travaux de campagne
| Pionniers | Travaux simples
| Pontonniers | Construire et détruire des ponts
| Mineurs | Sièges
Une infanterie donne 1 point par manche si elle travaille avec une unité du génie, sous un officier du génie. Elle ne fait rien d’autre. Chaque manche de travaux donne +1 fatigue. Un officier du génie ajoute +1 Travail aux unités du génie dans son rayon.
|! Ouvrage | Travail
| Détruire un abattis | 4
| Construire un abattis | 15
| Détruire un pont en bois | 10
| Réparer un pont, infanterie seule | 12
| Réparer un pont | 45
| Pont de bateaux | 15, un équipage et des pontonniers
| Miner un pont en pierre | 48, puis 1 tour pour la mise à feu
| Défense sommaire d’un bâtiment | 10
| Défense complète d’une ferme ou d’un village | 72, des sapeurs ou pionniers et un général du génie
## VI|marins|Marins|Travaux et passage en barque
Ils travaillent comme le génie.
| Tous travaux | 1 Travail
| Ponts | 2 Travail
# Barques
Un équipage du génie près du passage est remplacé par un pion barques. Un bataillon traverse par manche. L’équipage peut être remis à tout moment.
## VI|speciales|Règles spéciales|Toutes, par ordre alphabétique
| Adaptation au climat | Pas de fatigue due à la chaleur ou au froid. +1 aux tests de moral dus au temps
| Arc {t} | Tir à cheval, portée 5 cm
| Carabine rayée | Portée 12 et 20 cm
| Cuirasse | –1 au tir reçu. –1 à l’Assaut d’une cavalerie adverse
| Débarquement | Pas de malus en gué ou marais. Travaux sur l’eau
| Dissolution | Anéantie, l’unité ne rapporte pas de points
| Éclaireurs | Reconnaissance +5 cm
| Embuscade | +1 pion leurre
| Garde | Ne teste pas quand une voisine part en déroute
| Harcèlement {t} | Cavalerie irrégulière : approche sans contact, carte + A + PC ÷ 2 au tableau de tir, puis recul de 10 cm. Un carré annule l’effet
| Impétueux | Test de contrôle à –2
| Infiltration (X) {t} | Se redéploie à X cm au plus après le déploiement
| Irréguliers | Ni carré ni ligne
| Jeune Garde | Étoile sans règle spéciale
| Lance | +1 en charge contre une infanterie en ligne
| Lent | Marche forcée de moitié
| Masse | +3 en Assaut contre la cavalerie
| Patriotique | +1 Moral en territoire national
| Pièce lourde | Pas de tir le tour où elle a bougé
| Prévôté | Règles des gendarmes
| Shrapnel | +1 Feu à portée réduite
| Ténacité russe | +1 Moral en défense pour une unité qui n’a pas bougé
| Terrain couvert | Aucun malus en bois, village ou terrain accidenté
| Tirailleurs | Peut prendre la formation en tirailleurs. Un bataillon léger a 3 pions
| Tir courbe | Tire par-dessus unités et décors, sans malus dans un bois
| Travaux de campagne {n14} | Pour 1 PA, abattis ou pont en 2 manches
| Vengeur (nation) | +1 Assaut contre cette nation
| Vieille Garde | Comme Garde. Sa déroute fait tester ses voisines à –1
## VII|meteo|Tirage et niveaux|Une carte par manche, jusqu’à 4 niveaux
Au début de la manche, le joueur qui a l’initiative tire une carte et applique son effet. Les cartes d’un même mauvais temps s’empilent : leur nombre donne le niveau, 4 au plus. Chaque niveau garde les effets des précédents, et plusieurs temps s’additionnent.
| Temps clair, ciel couvert, pas de vent | Aucun effet
| Éclaircies | Retire 1 niveau au choix, pour de bon
| Accalmie | Suspend tout pendant 1 manche
| Vent tournant | Change le vent et chasse la fumée
| Gel | +1 niveau de froid, ou module Hiver
## VII|pluie|Pluie et orage|Sol boueux, tir gêné, foudre
# Pluie
|! Niveau | Effet
| 1 | Sol boueux
| 2 | Mouvement –1
| 3 | Feu –1, ou –2 à portée maximale
| 4 | Avant chaque tir, un dé : sur 1, il échoue
# Orage {n19}
|! Niveau | Effet
| 1 | Sol boueux, reconnaissance –5 cm
| 2 | Mouvement –1, Feu –1
| 3 | Reconnaissance –10 cm, pas de tir d’artillerie au-delà de 40 cm
| 4 | Foudre : en fin de manche, sur 1, l’unité la plus haute subit un tir de Feu 2 et teste son moral
En début de manche, l’orage perd 1 niveau sur 5 ou 6 au dé.
# Sol boueux
Mouvement –1 pour tous, tant qu’une carte Pluie est en jeu, puis 1 manche de plus.
## VII|brouillard|Brouillard et vent|Vue réduite, tir de loin gêné
# Brouillard
|! Niveau | Effet
| 1 | Reconnaissance –5 cm
| 2 | –10 cm, pas de tir d’artillerie au-delà de 40 cm
| 3 | –15 cm, coordination +1 PA
| 4 | –20 cm, pas de tir d’artillerie au-delà de 30 cm
# Vent
|! Niveau | Effet
| 1 | La fumée se dissipe après chaque salve
| 2 | Feu –1 à portée maximale
| 3 | Fusées : Feu –2, risque de toucher un ami
| 4 | Artillerie au-delà de la moitié de sa portée : Feu –1
## VII|chaleur|Chaleur et froid|Fatigue et engelures
# Chaleur
|! Niveau | Effet
| 1 | Aucun effet
| 2 | +1 fatigue de plus par marche forcée ou charge
| 3 | De même pour un changement de formation
| 4 | En fin de manche, toute unité qui a agi teste son moral : +1 fatigue si raté
# Froid
|! Niveau | Effet
| 1 | Aucun effet
| 2 | Mouvement –1
| 3 | Plus de récupération de fatigue en fin de manche
| 4 | Engelures : toute unité sans abri teste son moral, +1 fatigue si raté
## VII|neige|Grêle, neige et blizzard|Les temps les plus durs
# Grêle {n19}
|! Niveau | Effet
| 1 | Reconnaissance –5 cm
| 2 | Moral –1 pour les unités à découvert
| 3 | Mouvement –1
| 4 | Pas de tir d’infanterie au-delà de 10 cm
# Neige {n19}
|! Niveau | Effet
| 1 | Mouvement –1
| 2 | Reconnaissance –5 cm
| 3 | Feu –1, plus de récupération de fatigue
| 4 | Mouvement –2 en tout, pas de marche forcée
# Blizzard
|! Niveau | Effet
| 1 | Mouvement –1, reconnaissance de 40 cm au plus
| 2 | Mouvement –2, reconnaissance de 30 cm au plus, Feu –1
| 3 | Reconnaissance et tir de 20 cm au plus, pas de coordination
| 4 | Ni marche forcée ni charge, engelures sans abri
## VII|fumee|Fumée de bataille|Après chaque salve
Le joueur qui a tiré lance un dé.
| 1 ou 2 | Visibilité réduite de moitié autour de la pièce, –1 au prochain tir
| 3 ou 4 | –1 au prochain tir
| 5 ou 6 | Aucun effet
- Vent au niveau 1 ou Vent tournant : la fumée se dissipe sans dé.
- Pas de vent : les malus s’accumulent, –2 puis –3.
## VII|modules|Composer le deck météo|Hiver, été et Péninsule ibérique
Le deck compte 30 à 50 cartes. Pour 40 cartes :
| Neutres | 15
| Positives | 9 : éclaircies 5, accalmie 2, vent tournant 2
| Mauvais temps | 12 à 16 : 3 ou 4 types, 4 cartes chacun
| Spéciales | 2 : gel et chaleur
# Hiver (Russie, Pologne)
Froid, neige et blizzard. Deux cartes Gel, aucune Chaleur.
# Été, Méditerranée
Chaleur, vent et orage. Ni froid, ni neige, ni blizzard, ni gel. Au niveau 2 d’orage, la boue dure 1 manche de plus.
# Péninsule ibérique
Brouillard, chaleur et pluie. Pendant les 3 premières manches, le brouillard a 1 niveau de plus.
## VII|nuit|Crépuscule et nuit|Commander quand la lumière baisse
Le scénario annonce les manches concernées avant la partie. Tir, mêlée et moral ne changent pas.
|! | Crépuscule | Nuit
| Cartes de général | 1 par général | Aucune
| Coordination | Normale | Impossible
| Reconnaissance, au plus | 40 cm | 20 cm
| Bonus de hauteur | Aucun | Aucun
Au crépuscule, 40 cm ne changent rien : la meilleure portée est de 35 cm. {n20}
La nuit, aucun nouvel ordre principal ne part et les aides de camp avancent à mi-vitesse. {v}
## VIII|objectifs|Objectifs et durée|Placer et contrôler les marqueurs
Les joueurs placent ensemble 3 à 5 objectifs visibles : village, colline, carrefour, pont. L’un d’eux est principal et vaut le double.
# Contrôler {v}
En fin de tour, une unité qui n’est pas en déroute est à 5 cm ou moins du marqueur, sans ennemi dans ce rayon. Sinon l’objectif est contesté et ne rapporte rien.
# Durée
| Corps contre corps | 12 à 24 tours
| Un secteur | 6 à 12 tours
## VIII|choisir|Choisir un système|Cinq façons de gagner
|! Système | Pour qui | Durée
| Par objectifs | Débutants | Courte
| Combiné | Intermédiaires | Moyenne
| Mixte | Le mode standard | Moyenne à longue
| Moral d’armée | Expérimentés | Variable
| Asymétrique | Scénarios et campagnes | Variable
En cas de doute, prends le système mixte. Le Moral d’armée peut s’ajouter à tous les autres.
> pvobjectifs|Points par objectifs
> combine|Système combiné
> moralarmee|Moral d’armée
> mixte|Système mixte
> asymetrique|Objectifs asymétriques
## VIII|pvobjectifs|Points par objectifs|Le système des débutants
À chaque fin de manche, un objectif contrôlé rapporte 1 PV, le principal 2 PV.
Le plus de PV gagne à la dernière manche. À égalité, c’est le joueur qui tient le plus d’objectifs.
## VIII|combine|Système combiné|Objectifs et destructions
Les PV des objectifs, plus ceux des pertes adverses.
| Unité ordinaire anéantie | 1
| Unité d’élite, artillerie | 2
| Unité de la Garde | 3
| Général de brigade tué | 1
| Général de division | 2
| Général de corps | 3
| Général en chef | 5
# Seuil de déroute
Une armée qui perd en une manche plus de la moitié de ses unités encore en état de combattre a perdu, quels que soient les points.
## VIII|moralarmee|Moral d’armée|Le compteur qui fait rompre une armée
À 0, l’armée rompt et la partie s’arrête. Si les deux tombent à 0 dans la même manche, personne ne gagne.
|! Bataille | Départ
| 10 unités ou moins | 15
| 11 à 20 unités | 25
| 21 unités et plus | 40
# Ce qui le change
|! Événement | Moral
| Unité ordinaire anéantie | –1
| Unité d’élite ou artillerie anéantie | –2
| Vieille Garde anéantie | –3
| Général de division tué | –2
| Général de corps tué | –3
| Général en chef tué | –5
| Objectif pris par l’ennemi | –1
| Moins de 33 % des effectifs, par manche | –1
| Objectif occupé | +1
| Unité de la Garde adverse anéantie | +1
# Autre version {t}
1 point par unité au départ, –1 par déroute et par anéantissement.
## VIII|mixte|Système mixte|Le mode standard
Le Moral d’armée dit si la partie s’arrête. Les PV des objectifs et des destructions désignent le vainqueur.
| Un Moral d’armée à 0 | L’adversaire gagne, quels que soient les PV
| Les deux à 0, même manche | Personne ne gagne
| Dernière manche | Le plus de PV gagne
| Égalité de PV | Le plus haut Moral d’armée gagne
## VIII|asymetrique|Objectifs asymétriques|Trois exemples de scénarios
Chaque camp a un objectif principal, un objectif secondaire et une condition de défaite immédiate.
# Défense d’un pont
|! | Attaquant | Défenseur
| Principal | Tenir le pont 3 manches de suite | Tenir le pont jusqu’au bout
| Secondaire | Faire traverser 3 unités | Infliger deux fois plus de pertes
| Défaite | Perdre plus de 50 % des unités | Pont pris 3 manches de suite
# Percée
|! | Attaquant | Défenseur
| Principal | Sortir 5 unités par le bord adverse | Empêcher toute sortie
| Secondaire | En sortir 3 | Limiter les sorties à 2
| Défaite | Perdre le général en chef | 5 unités sortent
# Bataille rangée
Les deux camps visent 3 objectifs sur 5 en fin de partie, ou à défaut plus d’objectifs que l’adversaire. Défaite à 0 de Moral d’armée.
## X|campcohesion|Cohésion entre batailles|Ce que garde chaque unité {c}
Tu as choisi que les unités gardent leurs PC d’une bataille à l’autre. Ce choix passe avant le tableau du document, qui leur rend des PC.
- Une unité en déroute le reste.
- Une unité anéantie est retirée, sauf renfort prévu par la campagne.
- Munitions : tout remplir ou +1, au choix sur l’écran de récupération.
## X|campfatigue|Fatigue entre batailles|Ce qui reste le lendemain
|! En fin de bataille | Au début de la suivante
| 0 à 1 | 0
| 2 à 3 | 1
| 4 à 5 | 2
# Modificateurs
| Victoire décisive, Moral d’armée adverse à 0 | –1
| Défaite, ton Moral d’armée à 0 | +1
| Victoire avec moins de 30 % de ton Moral d’armée | +1
| 2 jours ou plus entre les batailles | –1
## X|campgeneraux|Généraux blessés|Les suites d’une blessure {n16}
| Blessé grave | –1 PA pendant 2 batailles, ou 1 bataille et un repos en ville
| Blessé léger | Aucune suite
| Tué | Retiré définitivement
## G|glossaire|Glossaire|Les termes et les abréviations
| ADC | Aide de camp
| Arc avant | Zone devant l’unité, à 45° depuis ses coins avant. On y tire et on y charge
| Assaut (A) | Valeur de mêlée
| Aura | Rayon d’un général : 25, 50 ou 75 cm
| Bon ordre | 5 PC et plus
| Brigade cohérente {n9} | Brigade groupée, +1 aux tests de moral
| Consolidation | Prendre la place de l’ennemi mis en déroute
| Contre-charge | Réaction à une charge lancée à travers la zone de contrôle, par une unité qui a annoncé une charge, pour 1 PA
| Charge annoncée | Marqueur visible sur une unité qui va charger. Elle ne tire pas et ne fait pas de marche forcée
| Déroute | Unité à 0 PC. Elle recule et doit être ralliée
| Écran | Unité placée entre un observateur et sa cible
| Fatigue (MF) | Marqueurs de 0 à 5, qui interdisent des actions
| Feu (F) | Valeur de tir
| Flanc | Côté de l’unité. L’y attaquer donne +1
| Initiative | Décide qui commence la première manche
| Ligne de vue | Trait du milieu du front du tireur à la cible
| Manche | Les 6 phases jouées dans l’ordre
| Moral d’armée (MA) | Compteur d’armée. À 0, elle rompt
| PA | Points d’activation des généraux
| PC | Points de cohésion, de 0 à 8
| Percée {n17} | Citée par le document, sans règle
| Poursuite | Avance forcée après un test de contrôle raté
| PV | Points de victoire
| Ralliement | Test de moral pour regagner 1 PC
| Seuil de déroute | Plus de la moitié des unités perdues en une manche
| Zone de contrôle (ZOC) {n7} | Zone qui permet réactions et contre-charges
`;
