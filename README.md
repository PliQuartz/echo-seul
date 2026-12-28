# Écho seul

[**Try in English**](https://pliquartz.github.io/echo-seul/#en-blind) · [**Essayer en français**](https://pliquartz.github.io/echo-seul/#blind) · [**Offline ZIP · ZIP hors ligne**](https://github.com/PliQuartz/echo-seul/releases/download/v1.1.0/echo-seul-1.1.0.zip) · [MIT](LICENSE)

**Where did the wave start?** One sensor records a pulse in a simulated tank. Replay the echo in reverse and look for the strongest peak. How can both tanks score 24/24 and still tell different stories?

**D’où vient l’onde ?** Un seul capteur enregistre le choc. On rejoue l’écho à rebours et on cherche le pic le plus fort. Comment deux cuves à égalité sur 24 essais peuvent-elles donner des résultats si différents ?

[![Écho seul. The sensor is on the right, the search area on the left. Capteur à droite, zone de recherche à gauche.](apercu.png)](https://pliquartz.github.io/echo-seul/#en)

> **CSV exports from 1.0.0** · After leaving the page and going back in the same tab, a file marked `vide` could contain the nine-disc trace. Repeat any trial exported this way with 1.1.0. Set the source, tank, playback direction and sample count again. The filename and every row now use the computed trial.
>
> **Exports CSV de la 1.0.0** · Après un retour par Précédent dans le même onglet, un fichier marqué `vide` pouvait contenir la trace des neuf disques. Refaites les exports effectués ainsi avec la 1.1.0 en réglant de nouveau la source, la cuve, le sens et la durée. Le nom et les lignes proviennent désormais du même calcul.

## Quick start

1. Open the [English map](https://pliquartz.github.io/echo-seul/#en-blind). Offline, extract the entire ZIP and open `index.html` in Chrome or Edge. Select **English**, then **Map**. The simulation is silent and runs locally.
2. Keep **(13, 51)**. Choose **Replay with discs**. The cross marks the peak at (20, 48). The ring marks the source. Error **7.6 cells**. Select **Empty** to record the same pulse without obstacles. The estimate moves to (13, 50). Error **1 cell**. A hit allows up to three cells before rounding.
3. [Do all 12 hits survive a longer recording?](https://pliquartz.github.io/echo-seul/#en-longer) Choose **Try (45, 48) at 240 samples**. Predict the next result. Move **Samples** one step right to 300, then one more to 360. Leave **9 discs** and **Reverse** selected. Compare the peak and both signed values before opening the answer in **Results**.

**Your own test.** Under **Change source**, keep **Custom coordinates**. Enter whole numbers for X (9–49, rightwards) and Y (9–75, downwards). Select **Use this point**, then **Verdict**. **Save CSV** keeps all 480 rows and the same headers in either language. Change just one setting and compare.

**Keyboard.** Use Tab, arrows for choices and sliders, Enter or Space on buttons and Escape to cancel the dialog. End on the replay slider reveals the verdict. With reduced motion, **Show verdict** skips the animation. The triangle still plays it. **Français** switches language without restarting your trial. A link shares a section. Your settings stay in this tab.

Read the [research note and CSV key](RESEARCH.md). The full sweep includes the first 24 points. At 480 samples in reverse, nine discs produce **17 misses among 2,747 positions**, the empty tank none. The model knows the timing and geometry and uses the simulated return field. These counts apply only to this grid.

## Commencer

1. Ouvrez la [carte en français](https://pliquartz.github.io/echo-seul/#blind). Hors ligne, extrayez tout le ZIP et ouvrez `index.html` dans Chrome ou Edge, puis choisissez **Carte**. Aucun compte ni serveur. La simulation est silencieuse.
2. Gardez **(13, 51)**. Choisissez **Rejouer avec les disques**. La croix indique le pic en (20, 48), le cercle indique la source. L’erreur vaut **7,6 cases**. Passez sur **Vide**. Avec le même départ, le pic arrive en (13, 50). L’erreur vaut **1 case**. Une réussite tolère jusqu’à trois cases avant arrondi.
3. [Les 12 réussites sont-elles toutes conservées ?](https://pliquartz.github.io/echo-seul/#longer) Cliquez sur **Tester (45, 48) à 240 pas**. Prévoyez la suite. Passez **Écoute** à 300 puis 360 pas avec la flèche droite, sans changer la cuve ni le sens. Comparez le pic et les deux valeurs signées avant d’ouvrir la réponse dans **Résultats**.

Au clavier, utilisez Tab, les flèches pour les réglages, Entrée ou Espace sur les boutons et Échap pour annuler la saisie. Sur la courbe, Fin donne le verdict. Avec les animations réduites, **Afficher le verdict** saute le film. Le triangle permet toujours de le lancer. **English** change la langue en gardant l’essai en cours. Le lien partage une section sans enregistrer vos réglages.

## Trois essais à refaire

| Essai | Réglages ou raccourci | Observation à vérifier |
|---|---|---|
| Départ initial (23, 24) | 9 disques, à rebours, 480 puis 240 pas | Pic en (23, 24) puis en (48, 35). |
| Témoin (23, 48) | **Rejouer ce cas** sous le graphique | À l’endroit, les disques donnent un pic en (22, 48). Le témoin passe le seuil. |
| Hors série (13, 51) | **Rejouer avec les disques** sous la carte, puis **Vide** | À 480 pas, erreur de 7,6 cases puis de 1 case. |

Dans **Miroir**, deux départs symétriques donnent exactement la même trace avec le capteur sur l’axe. Décalez le capteur pour refaire la comparaison.

## Proposer un essai inédit

Choisissez un point hors des exemples et notez votre prévision. Dans **Changer la source**, gardez **Coordonnées libres**. Entrez deux entiers, X de 9 à 49 vers la droite, Y de 9 à 75 vers le bas. Activez **Utiliser ce point**, puis **Verdict**. **Trace CSV** conserve les 480 lignes dans les deux langues. Changez un seul réglage et comparez.

Le [protocole](PROTOCOLE.md) distingue les prévisions des explorations. Le balayage des 2 747 positions inclut les 24 de départ. À rebours sur 480 pas, on compte **17 échecs avec les disques**, aucun à vide. Le calcul connaît l’instant du choc et la géométrie. Il utilise le champ simulé dans toute la zone au retour. Ces chiffres valent pour cette grille.

## Refaire les calculs

Le navigateur suffit pour essayer. Les commandes ci-dessous relisent les données sans les remplacer. Ouvrez un terminal dans le dossier extrait avec Node.js et Python 3.12 ou plus récent. Aucune bibliothèque à ajouter. Le balayage facultatif peut prendre plusieurs minutes.

### Reproduce the calculations

The browser alone runs the experiment. For read-only checks, run these commands in the extracted folder with Node.js and Python 3.12 or newer. No packages required. The optional full sweep may take several minutes.

```powershell
node --test tests/ondes.test.cjs
node tests/serie.cjs
node tests/zone.cjs
node tests/pairs.cjs
python -B tests/reciprocite.py
```

**Optional full sweep · Contrôle intégral facultatif**

```powershell
python -B tests/reciprocite.py --zone
```

If the tank is missing, enable JavaScript and keep the extracted files and folders together. Si la cuve ne s’affiche pas, activez JavaScript et vérifiez que tous les fichiers et sous-dossiers sont restés ensemble après extraction.

## Contribuer

[Report an issue · Signaler un problème](https://github.com/PliQuartz/echo-seul/issues)

Please include the source, tank, direction, sample count, peak, error and browser version. For a new geometry, add a control and reproduction steps.

Précisez le départ, la cuve, le sens, la durée, le pic, l’erreur et la version du navigateur. Pour une autre géométrie, joignez un témoin et les étapes de reproduction.

---

**PliQuartz** · Écho seul 1.1.0
