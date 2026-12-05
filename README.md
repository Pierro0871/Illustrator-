# Plugins Adobe Illustrator

Outils perso pour Adobe Illustrator 30.x (Windows).

## 1. Scripts (`scripts/*.jsx`) : le plus simple

Installation : copier les `.jsx` dans
`C:\Program Files\Adobe\Adobe Illustrator 2026\Presets\fr_FR\Scripts\`
puis redémarrer Illustrator → menu **Fichier > Scripts**.
Ou sans installation : **Fichier > Scripts > Autre script…** (Ctrl+F12).

| Script | Rôle |
|---|---|
| `RenommerCalques.jsx` | Renomme tous les calques avec un préfixe + numéro |
| `ExporterPlanchesPNG.jsx` | Exporte chaque plan de travail en PNG dans un dossier |
| `CouleursDocument.jsx` | Liste les couleurs de remplissage utilisées dans la sélection |

## 2. Panneau CEP (`panel/`) : une fenêtre dans Illustrator

1. Activer le mode debug (une fois) : `regedit` → `HKEY_CURRENT_USER\Software\Adobe\CSXS.12`
   (ou la version la plus haute présente), créer la chaîne `PlayerDebugMode` = `1`.
2. Copier le dossier `panel` vers
   `C:\Users\<vous>\AppData\Roaming\Adobe\CEP\extensions\MesOutils`
3. Redémarrer Illustrator → **Fenêtre > Extensions > Mes Outils**.

Le panneau (HTML/JS) appelle `panel/host.jsx` via `CSInterface.evalScript`.
Copier `CSInterface.js` depuis https://github.com/Adobe-CEP/CEP-Resources (dossier `CEP_12.x`) dans `panel/js/`.

## Docs
- Référence scripting : https://ai-scripting.docsforadobe.dev/
- CEP : https://github.com/Adobe-CEP/CEP-Resources
