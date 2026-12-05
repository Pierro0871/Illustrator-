# Plugins Adobe Illustrator

Outils perso pour Adobe Illustrator 30.x (Windows).

## ⚡ Installation rapide

1. Télécharger le dépôt (bouton **Code > Download ZIP**) et le dézipper.
2. Fermer Illustrator.
3. Double-cliquer sur **`Installer.bat`** → accepter la demande d'administrateur → choisir **1. Tout installer**.
4. Ouvrir Illustrator :
   - **Fichier > Scripts** → sous-menus 1-Organisation à 9-Production, puis A-SansRisque à G-Retro-Finitions
   - **Fenêtre > Extensions > Mes Outils** → panneau avec un bouton par script

Pour tout retirer : **`Desinstaller.bat`**. Pour mettre à jour : retélécharger et relancer `Installer.bat`.

L'installation manuelle est décrite ci-dessous.

## 1. Scripts (`scripts/`)

**Installation** : copier le contenu de `scripts/` (les sous-dossiers) dans
`C:\Program Files\Adobe\Adobe Illustrator 2026\Presets\fr_FR\Scripts\`
puis redémarrer Illustrator → **Fichier > Scripts** (un sous-menu par dossier).
Sans installation : **Fichier > Scripts > Autre script…** (Ctrl+F12).

Astuce : on peut assigner un raccourci clavier à un script via une action (panneau Actions > Insérer une option de menu).

| Dossier | Script | Rôle |
|---|---|---|
| 1-Organisation | `Nettoyeur` | Supprime calques vides, points isolés, textes vides, objets masqués, nuances et symboles inutilisés |
| | `RenommageEnLot` | Chercher/remplacer, préfixe, suffixe, numérotation (calques, plans de travail, objets) |
| | `GrilleAutomatique` | Dispose la sélection en grille (colonnes, espacements) |
| | `RepartitionCercle` | Répartit la sélection sur un cercle ou un arc |
| 2-Couleurs | `ExtracteurPalette` | Couleurs de la sélection → groupe de nuances + planche HEX/RVB/CMJN |
| | `RemplacementGlobal` | Remplace une couleur par une autre dans tout le document (avec tolérance) |
| | `VariantesAleatoires` | Recolore aléatoirement depuis une palette HEX |
| | `VerificateurContraste` | Ratio de contraste WCAG entre texte et fond (AA / AAA) |
| 3-Export | `ExportMultiFormats` | PNG 1x/2x/3x, JPG, SVG, PDF en une fois |
| | `ExportParCalque` | Un fichier PNG/SVG par calque, recadré sur son contenu |
| | `ExportIcones` | Chaque plan de travail en PNG 16→512 px (+ SVG) |
| | `PDFImprimeur` | Vérifications (CMJN, textes, liens, filets) puis PDF/X avec fonds perdus |
| 4-Creation | `GenerateurMotifs` | Semis aléatoire des objets sélectionnés (taille, rotation, opacité) |
| | `CotationAutomatique` | Cotes largeur/hauteur en mm, cm, px ou pt |
| | `PreparationDecoupe` | Textes vectorisés, contour CutContour, doublons supprimés, longueur de coupe |
| 5-Polices | `RangerPolices` | Copie les polices (du document ou toutes) dans des dossiers par famille, lettre ou catégorie + liste |
| 6-Texte | `NumerotationAuto` | Duplique un modèle en grille et remplace `###` par 001, 002… |
| | `RemplacerPolice` | Remplace une famille par une autre en gardant les graisses |
| | `VectoriserSauvegarde` | Vectorise les textes, garde les originaux sur un calque masqué, **restauration possible** |
| 7-Formes | `EffetFaitMain` | Déforme légèrement les tracés (original conservé sur un calque masqué) |
| | `FormesAleatoires` | Blobs, étoiles, polygones irréguliers avec palette |
| | `HalftoneVectoriel` | Trame de points / carrés / losanges / lignes en dégradé, découpée à la forme |
| | `QRCode` | QR code vectoriel : URL, texte, Wi-Fi, e-mail, téléphone, SMS |
| 8-MiseEnPage | `PlanParObjet` | Un plan de travail autour de chaque objet |
| | `ReperesAuto` | Marges, colonnes, rangées, fonds perdus, centre |
| | `PlancheMockup` | Planche de présentation de tous les plans de travail |
| 9-Production | `InfosDocument` | Rapport complet du document (export .txt) |
| | `SurfaceLongueur` | Surface, périmètre et calcul de devis |
| | `SauvegardeVersionnee` | Copies v01, v02… + journal des modifications, réouverture d'une version |
| A-SansRisque | `Instantane` | Photos de la sélection sur un calque caché, restaurables à tout moment (même après réouverture) |
| | `AplatirReversible` | Décompose aspect, textes, symboles, contours… relancer sur le groupe « ⟲ » pour revenir |
| | `VectoriserContoursReversible` | Vectorise les contours (+ fusion optionnelle), réversible |
| | `PathfinderReversible` | Union, soustraction, intersection, division… réversible |
| B-Controle | `ModeEssai` | Mettre à l'essai → modifier → comparer AVANT/APRÈS → garder ou revenir |
| | `SauvegardeAuto` | Réglages : copie de sécurité automatique avant les scripts qui modifient ou exportent |
| | `VerrouillerProtege` | Protège logo / mentions : verrouillage + vérification (déplacé, modifié, supprimé) |
| | `Comparer2Versions` | Différences avec une autre version + superposition en transparence |
| C-Variantes | `DeclinaisonsCouleurs` | Copies du plan de travail recolorées par palette |
| | `DeclinaisonsFormats` | Copies adaptées en carré, story, bannière, A4… (fond étiré, contenu centré) |
| | `VersionNoirBlanc` | Copie en niveaux de gris, monochrome ou une seule teinte |
| | `VersionInversee` | Copie pour fond sombre (luminosité inversée, teintes gardées) |
| D-Retro-Textures | `Pointillisme` | Points aléatoires plus denses dans les ombres (dégradé linéaire / radial), découpés à la forme |
| | `GrainVintage` | Grain clair/foncé en mode Produit / Superposition |
| | `TrameLignes` | Lignes droites ou ondulées d'épaisseur variable (gravure, op-art) |
| | `DecalageRisographie` | 2–3 encres riso décalées en mode Produit |
| E-Retro-70s | `BandesRetro` | Bandes multicolores qui suivent un tracé (arc-en-ciel 70s par défaut) |
| | `SoleilRaye` | Soleil en dégradé coupé de bandes de plus en plus épaisses |
| | `Sunburst` | Rayons alternés, droits ou en spirale |
| | `DeformationGroovy` | Effet Déformation modifiable, ou vague / gonflement / fonte réels (réversible) |
| F-Retro-80s | `GrilleSynthwave` | Sol en perspective, ciel dégradé, lueur néon |
| | `OmbreRetroEmpilee` | Ombres en couches de couleurs, extrusion pleine ou lignes |
| | `ChromeNeon` | Chrome (4 variantes) ou tube néon avec halo |
| | `MotifMemphis` | Zigzags, triangles, ronds, confettis, vagues, croix… |
| G-Retro-Finitions | `PalettesRetro` | 10 palettes 70s / 80s / riso dans le panneau Nuances |
| | `VHSScanlines` | Scanlines, décalage RVB, bandes de tracking |
| | `PapierJauni` | Fond crème, taches, vignettage, grain, plis |
| | `UsureTampon` | Trous et rayures (rendu tampon usé), réversible |

![Aperçu des scripts rétro](docs/apercu-retro.png)

> Les polices Adobe Fonts sont protégées : elles sont listées mais ne peuvent pas être copiées.

## 2. Panneau CEP (`panel/`) : une fenêtre dans Illustrator

1. Activer le mode debug (une fois) : `regedit` → `HKEY_CURRENT_USER\Software\Adobe\CSXS.12`
   (ou la version la plus haute présente), créer la chaîne `PlayerDebugMode` = `1`.
2. Copier le dossier `panel` vers
   `C:\Users\<vous>\AppData\Roaming\Adobe\CEP\extensions\MesOutils`
3. Redémarrer Illustrator → **Fenêtre > Extensions > Mes Outils**.

Le panneau (HTML/JS) appelle `panel/host.jsx` via `CSInterface.evalScript`.
`CSInterface.js` (Adobe, CEP 12) est inclus. Le panneau liste automatiquement les scripts copiés dans son sous-dossier `scripts/`.

## Docs
- Référence scripting : https://ai-scripting.docsforadobe.dev/
- CEP : https://github.com/Adobe-CEP/CEP-Resources
