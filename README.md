# Écho seul

[**Lancer la simulation · Try the simulation**](https://pliquartz.github.io/echo-seul/#blind) · [**ZIP hors ligne · Offline ZIP**](https://github.com/PliQuartz/echo-seul/releases/download/v1.0.0/echo-seul-1.0.0.zip) · [MIT](LICENSE)

**D’où vient l’onde ?** Un unique capteur enregistre un choc dans une cuve simulée. Il rejoue l’écho. Peut-on retrouver le choc derrière neuf obstacles ?

[Comparer les deux cuves](https://pliquartz.github.io/echo-seul/#blind) au point **(13, 51)**. Choisissez **Rejouer avec les disques**, puis **Vide**. À rebours sur 480 pas, l’erreur passe de **7,6 cases à 1 case**. L’expérience est en français, sans son. Elle fonctionne aussi hors ligne.

[![Aperçu du retour de l’onde, avec le capteur orange à droite et la zone de recherche à gauche.](apercu.png)](https://pliquartz.github.io/echo-seul/#blind)

## Quick start

**One sensor, two simulated tanks.** Reversing 480 samples located all 24 initial sources within three grid cells in both tanks. Testing all 2,747 positions revealed **17 misses with nine discs and none in the empty tank**.

Extract the entire ZIP and open `index.html` in Chrome or Edge. The interface is in French. Under **Ce que les 24 points ont manqué**, select **Rejouer avec les disques** for (13, 51), then **Vide**. The error drops from 7.6 cells to 1. The simulation assumes known geometry and impact time.

For a shorter recording, set the **Écoute** slider to **240 pas**. To try another point, select **Changer la source**, keep **Coordonnées libres**, enter whole numbers for X (9–49) and Y (9–75), then select **Utiliser ce point** and **Verdict**. Change only the tank to compare results.

## Commencer

Extrayez tout le dossier de l’archive et ouvrez **`index.html`** dans Chrome ou Edge. Laissez les sous-dossiers à leur place. Il n’y a rien à installer. Aucun compte, serveur ou accès au réseau. L’animation ne démarre que sur demande.

1. Gardez **9 disques**, **À rebours** et **480 pas**. Cliquez sur le triangle sous la cuve pour lancer le film. **Verdict** donne directement le résultat.
2. La croix marque le pic mesuré dans le rectangle. Le cercle révèle la source. Une distance de trois cases ou moins compte pour une réussite. Le capteur reste à droite, en orange.
3. Après le verdict, passez sur **À l’endroit**. Le trajet de retour est recalculé avec les mêmes valeurs dans leur ordre d’origine. Revenez à **À rebours** et réglez le curseur **Écoute** sur **240 pas** pour conserver le même départ.
4. Pour essayer un autre point, choisissez **Changer la source** et gardez **Coordonnées libres**. Entrez X de 9 à 49 et Y de 9 à 75 en nombres entiers. Cliquez sur **Utiliser ce point**. La source reste cachée jusqu’au **Verdict** sous la cuve. Changez uniquement la cuve pour comparer. X augmente vers la droite et Y vers le bas. **Trace CSV** exporte les 480 valeurs et le verdict après la mesure.

Le premier écran montre un instant du retour avant le verdict. Faites glisser le curseur de la courbe pour voir chaque pas. Au clavier, utilisez Tab, les flèches dans les réglages et sur la courbe, puis Entrée ou Espace sur les boutons. Échap ferme la boîte de dialogue. Quand la réduction des animations est activée, le grand bouton donne le verdict immédiatement. Le triangle sous la cuve permet toujours une lecture volontaire.

## Trois essais à refaire

| Essai | Réglages ou raccourci | Observation à vérifier |
|---|---|---|
| Départ initial (23, 24) | 9 disques, à rebours, 480 puis 240 pas | Pic en (23, 24) puis en (48, 35). |
| Témoin (23, 48) | « Rejouer ce cas » sous le graphique | À l’endroit, les disques donnent un pic en (22, 48). Le témoin passe le seuil. |
| Hors série (13, 51) | « Rejouer avec les disques » sous la carte, puis « Vide » | À 480 pas, erreur de 7,6 cases puis de 1 case. |

Dans **Limite**, deux départs symétriques produisent exactement la même trace avec un capteur sur l’axe. Décalez le capteur pour refaire la comparaison.

## Proposer un essai inédit

Choisissez une position hors des exemples. Avant de lancer, notez une prévision susceptible d’être fausse. Relevez le point de départ, la cuve, le sens, la durée, le pic observé et l’écart. Changez un seul paramètre puis comparez. Pour un essai masqué, une autre personne peut choisir les réglages et ne révéler le sens de lecture qu’après votre jugement.

## Refaire les calculs

Le [protocole](PROTOCOLE.md) distingue la série initiale et les explorations ultérieures. Il décrit les limites, les fichiers de données, les sources et les équations. Le navigateur suffit pour faire les essais interactifs. Pour contrôler les séries automatiquement, ouvrez un terminal dans le dossier de l’expérience.

```powershell
node --test tests/ondes.test.cjs
node tests/serie.cjs
node tests/zone.cjs
python -B tests/reciprocite.py
```

Les trois premières commandes utilisent Node.js, la dernière utilise Python 3.12 ou plus récent. Aucune bibliothèque à ajouter. Environnement de référence Windows, Node.js 24.15.0 et Python 3.13.2. Les commandes ci-dessus relisent les données sans les écraser. Lors de nos essais, ces quatre commandes ont pris entre 36 et 69 secondes au total. Le contrôle facultatif de la grille entière avec `python -B tests/reciprocite.py --zone` a pris environ 4 à 8 minutes selon l’essai.

Si la cuve ne s’affiche pas, vérifiez que les fichiers JavaScript, le dossier `donnees` et la feuille de style sont restés à côté de `index.html`, que JavaScript est actif et que le dossier a été extrait de toute archive.

**Portée.** V1 expérimentale. Le retour utilise la géométrie exacte de la simulation et l’instant du choc est connu. La réussite numérique ne prédit pas les performances dans une pièce réelle.

## Contribuer

Pour signaler un résultat inattendu, indiquez le point, la cuve, le sens, la durée, le pic et la distance. Pour une nouvelle géométrie, joignez un témoin et les étapes de reproduction. Précisez la version du navigateur et les tests exécutés.

[Signaler un problème · Report an issue](https://github.com/PliQuartz/echo-seul/issues) · Please include the source coordinates, tank, recording length, peak and error.

---

**PliQuartz** · Écho seul V1
