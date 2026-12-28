# Écho seul · Protocole et résultats de la V1

[English research note](RESEARCH.md) · [Essais guidés](README.md) · Édition 1.1.0

**Question.** Les détours imposés par des disques réfléchissants aident-ils un capteur unique à retrouver un choc dans une cuve numérique ?

Un signal court peut atteindre le capteur par plusieurs chemins. Si on le rejoue dans le sens inverse, les contributions qui ont pris le plus de temps repartent les premières. Certaines peuvent se rejoindre à proximité de leur point de départ. Les détours peuvent aussi arriver trop tard pour être enregistrés. L’expérience mesure où se forme le plus grand écart à zéro à un instant fixé.

## Ce qui existait déjà

Draeger et Fink ont étudié le retournement d’ondes élastiques avec un seul élément dans une cavité en silicium, par simulation et expérience. [Physical Review Letters 79, 407 (1997), résumé des auteurs](https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.79.407).

L’exemple de reconstruction photoacoustique 2D de k-Wave s’appuie sur un réseau circulaire. Il illustre aussi la précaution de changer de grille et d’ajouter du bruit pour éviter une reconstruction artificiellement favorable. [Documentation k-Wave, exemple circulaire](https://www.k-wave.org/documentation/example_pr_2D_tr_circular_sensor.php).

Écho seul met le principe à l’épreuve dans une page hors ligne. On peut inverser une trace unique, la raccourcir, rejouer le témoin à l’endroit, inspecter les points où le verdict se trompe et créer une ambiguïté parfaite par symétrie. Ce modèle scalaire idéal reste volontairement identique dans les deux sens. La démonstration ne reproduit pas quantitativement l’expérience sur silicium. Aucun code, graphique ou jeu de mesures des publications n’est incorporé.

## Série décidée avant le premier calcul

**Prévision combinée.** Avec 480 échantillons, j’attendais au moins 16 réussites sur 24 à rebours dans la cuve à disques, au moins 4 de plus que dans la cuve vide et au plus 3 réussites à l’endroit dans la cuve à disques. Il suffisait qu’une des trois conditions manque pour la rejeter.

Les 24 points sont le produit de quatre colonnes (12, 23, 34, 45) et de six lignes (12, 24, 36, 48, 60, 72), parcourues de gauche à droite puis de haut en bas. Les quatre conditions partagent les mêmes positions. Chaque cuve produit son propre enregistrement, utilisé tel quel puis renversé.

| Cuve | À rebours | À l’endroit |
|---|---:|---:|
| Vide | 24/24 | 0/24 |
| Neuf disques | 24/24 | 1/24 |

**Prévision réfutée.** L’avantage est nul. « Retrouvée » tolère un écart de trois cases. En cuve vide, le cas 14 présente une erreur d’une case à rebours. C’est aussi le cas où le témoin à l’endroit réussit dans l’autre cuve. Une lecture normale peut donc atteindre le seuil. Un champ intégralement nul, lui, ne fournit aucune position.

## Modèle reproductible

Les unités sont des cases et des pas de temps. Le champ scalaire est sans unité physique calibrée. La grille s’étend de (0, 0) en haut à gauche à (120, 84) en bas à droite. Un nœud sur un disque ou à l’intérieur en est exclu. Les neuf triplets indiquent centre X, centre Y et rayon.

```text
(59,14,6)   (61,41,7)   (56,68,5)
(77,25,7)   (75,54,6)   (81,75,4)
(94,10,4)   (96,39,6)   (97,65,6)
```

Chaque nœud dans l’eau échange avec ses voisins horizontaux et verticaux dans l’eau. Aucun échange à travers les parois ou les disques. Pour un nœud i, avec les deux états initiaux à zéro, la règle est

```text
p[i,t+1] = 2 p[i,t] − p[i,t−1]
         + 0,62² × somme sur les voisins j de (p[j,t] − p[i,t])
         + émission[i,t]
```

1. Au départ choisi uniquement, injecter une ondelette de Ricker de forme `(1 − 2q) exp(−q)` avec `q = (π × 0,08 × (t − 16))²` pour t de 0 à 32 inclus, puis zéro. La crête est positive.
2. Enregistrer `r[t] = p[capteur,t]` en (111, 34) pour t de 0 à 479, avant la mise à jour. L’échantillon à t = 0 vaut donc zéro.
3. Remettre la cuve au repos. Rejouer au capteur les 480 valeurs de `r[479−t]` ou, pour le témoin, de `r[t]`. La somme des carrés des 480 échantillons est inchangée par l’inversion. C’est la trace qui est contrôlée. Le champ dans la cuve dépend des interférences.
4. Au pas 463, soit 479 − 16, chercher le maximum **absolu** du champ de retour pour x de 9 à 49 et y de 9 à 75 inclus. Garder le premier point en cas d’égalité exacte, par ligne puis colonne. Un maximum nul ne désigne aucun point. La zone compte 41 × 67 = 2 747 positions. La localisation ignore la liste des départs.
5. Révéler alors le départ et calculer la distance euclidienne au point retenu. Si elle ne dépasse pas trois cases, compter une réussite. Aucune interpolation ni correction d’après le résultat.

Les verdicts utilisent la double précision. Le film stocke des copies en simple précision et interpole le champ signé pour l’affichage. Le contraste est fixe pendant un retour, ajusté entre les essais. Les nombres affichés près du verdict sont arrondis. Le bouton de lecture saute le début presque silencieux du film, que le curseur peut parcourir. La mesure intervient avant les 17 dernières injections, sans modifier la trace exportée.

## Analyses complémentaires, après la série initiale

### Couper l’enregistrement

Avant de lancer la série raccourcie, j’ai prévu un désavantage des disques à 240 pas. Une égalité ou un avantage aurait contredit cette seconde prévision. On conserve les N premiers échantillons et on met les 480 − N autres à zéro avant de retourner les 480 valeurs. L’horloge du retour et le rectangle restent identiques.

| N | 180 | 240 | 300 | 360 | 420 | 480 |
|---|---:|---:|---:|---:|---:|---:|
| Vide, réussites sur 24 | 5 | 21 | 24 | 24 | 24 | 24 |
| Disques, réussites sur 24 | 1 | 12 | 17 | 20 | 24 | 24 |

Les disques perdent neuf réussites à 240 pas par rapport à la cuve vide. L’observation est compatible avec des arrivées plus tardives. L’énergie reçue et la répartition spatiale changent elles aussi. Ce calcul n’isole pas leur contribution. Les six durées réutilisent les mêmes départs.

### Explorer les positions oubliées

À rebours sur 480 pas, un balayage des 2 747 positions, **24 initiales incluses**, donne 2 747 réussites sans disques et 2 730 avec. Les 17 erreurs supérieures à trois cases se situent dans les colonnes 13, 14 et 15. Quatorze se trouvent entre les lignes 45 et 53, trois aux lignes 74 et 75. Pour (13, 51), le verdict passe de (13, 50) en cuve vide à (20, 48) avec les disques. Les erreurs correspondantes sont 1 et √58 ≈ 7,62.

Un détail du cas (13, 51) a motivé une vérification supplémentaire. Le creux au pic vaut −0,016477 et le champ au départ +0,016095. Parmi les 17 échecs, les 17 pics retenus ont un signe négatif. Parmi les 2 730 réussites dans cette cuve, aucun. **Ce constat est exploratoire.** La crête émise est positive dans tous ces essais. Multiplier la trace par −1 inverse les signes du retour et laisse les distances inchangées. Le signe seul ne permet donc pas de détecter une erreur si la polarité est inconnue. Le critère initial est conservé.

### Une écoute plus longue conserve-t-elle chaque réussite ?

Avec neuf disques à rebours, le total passe de 12 à 17 réussites entre 240 et 300 échantillons. Avant de lire la suite, essayez (45, 48) à 240, 300 et 360 pas. Gardez la même cuve et le même sens.

Ce rapprochement des lignes de [verdicts.csv](donnees/verdicts.csv) par coordonnées a été choisi **après** la série. Neuf départs restent des réussites et quatre restent des échecs. Huit deviennent des réussites et trois cessent de l’être, les cas 16, 18 et 23. On peut refaire ce [contrôle par cas](tests/pairs.cjs) avec `node tests/pairs.cjs`.

Au départ (45, 48), cas 16, les pics successifs sont (45, 48), (28, 73) et (45, 48). Les distances sont donc 0, √914 ≈ 30,2 et 0. Entre 240 et 300 pas, le champ au départ augmente de +0,004144 à +0,004268. À 300 pas, le creux de −0,007875 en (28, 73) l’emporte en valeur absolue. Un champ plus fort au bon endroit ne suffit pas à y situer le maximum.

### Deux origines indiscernables

En cuve vide avec capteur sur l’axe (111, 42), les points (23, 24) et (23, 60) produisent deux traces non nulles identiques à chacun des 480 pas. La réflexion verticale échange les départs et laisse le capteur et les parois inchangés. Les deux pics sont égaux. La règle de départage rend (23, 24) dans les deux cas, d’où une erreur de 36 pour le second. Replacer le capteur en (111, 34) donne 99 valeurs identiques sur 480 et un écart absolu maximal proche de 0,101402. Les valeurs communes incluent le silence initial.

## Vérification par une autre voie

Le calcul direct de [ondes.js](ondes.js) propage l’onde à l’aller et de nouveau au retour. Le [contrôle Python](tests/reciprocite.py) construit séparément le graphe de l’eau et calcule une seule réponse impulsionnelle par configuration. Il ne charge aucun JavaScript. Il vérifie les échantillons, les coordonnées, les amplitudes, les erreurs et les réussites à partir des CSV.

Les liaisons sont symétriques. La réponse `g_i(m)` à un top unité envoyé du capteur vers un point i est donc aussi celle du trajet opposé. On obtient la trace au capteur en convoluant la source avec cette réponse. À la mesure, le champ d’un point candidat j vaut la somme, pour m de 1 à 463, de

- `g_j(m) × r[16+m]` à rebours,
- `g_j(m) × r[463−m]` à l’endroit.

Pour la version courte, les indices de r supérieurs ou égaux à N valent zéro. Les pics sont comparés en coordonnées entières. Les différences d’arrondi des champs et distances doivent rester sous 10⁻¹⁰. Le script [zone.cjs](tests/zone.cjs) emploie aussi cette réciprocité pour le balayage, puis refait directement 90 retours, soit les 24 points initiaux, les 17 échecs et les quatre coins, dans les deux cuves. Pour contrôler aussi tout le balayage en Python, lancer `python -B tests/reciprocite.py --zone` depuis le dossier de l’expérience.

### Fichiers et provenance

Toutes les valeurs ont été générées localement avec le modèle précédent. Aucune mesure humaine ni donnée tierce. CSV UTF-8, virgule de séparation, point décimal, première ligne de noms. Les 24 numéros de cas commencent à 1 et le temps commence à 0.

| Fichier dans `donnees/` | Contenu hors en-tête |
|---|---|
| [traces.csv](donnees/traces.csv) | 23 040 lignes, soit 24 départs × 2 cuves × 480 valeurs |
| [verdicts.csv](donnees/verdicts.csv) | 336 verdicts, dont les 96 du protocole initial à 480 pas et 240 retours courts |
| [miroir.csv](donnees/miroir.csv) | 480 paires d’échantillons avec le capteur sur l’axe |
| [zone.csv](donnees/zone.csv) | 2 747 départs avec positions prédites, distances et champs signés aux pics dans les deux cuves |
| [limite.csv](donnees/limite.csv) | Les deux traces brutes du point (13, 51) |
| [champs.csv](donnees/champs.csv) | Les deux valeurs signées au pic et au départ pour chacun des 17 échecs |

Les petits fichiers `serie.js` et `limites.js` fournissent les totaux et les points du graphique et de la carte, lisibles hors ligne. Les scripts de test vérifient ces fichiers. Le bouton **Trace CSV** donne pour le cas courant la trace complète, la trace après coupure et les valeurs réinjectées. Les colonnes du verdict se répètent sur les 480 lignes pour faciliter la comparaison de plusieurs exports. Les scripts `serie.cjs` et `zone.cjs` ne remplacent les données qu’avec l’option explicite `--ecrire`.

## Limites

On connaît l’instant du départ, la zone d’origine, les parois, les obstacles et la vitesse. La trace vient d’un seul point. Pour estimer la position, on a aussi besoin du champ simulé sur toute la zone au retour. Une cuve réelle demanderait un modèle calibré ou des mesures supplémentaires. Pas d’absorption, de bruit, de bande passante instrumentale, de troisième dimension ni de changement entre l’aller et le retour.

Deux codes vérifient les calculs du même modèle. Ils ne constituent pas deux expériences physiques indépendantes. Le balayage est exhaustif sur cette grille uniquement. La question reste ouverte pour d’autres géométries, d’autres durées, une autre polarité et une reconstruction imparfaite.
