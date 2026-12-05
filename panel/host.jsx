// Fonctions ExtendScript appelées depuis le panneau.
function compterObjets() {
    if (!app.documents.length) return "Aucun document";
    return app.activeDocument.pageItems.length + " objet(s)";
}
function centrerSelection() {
    if (!app.documents.length) return "Aucun document";
    var doc = app.activeDocument, sel = doc.selection;
    if (!sel.length) return "Rien de sélectionné";
    var r = doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;
    var cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2;
    for (var i = 0; i < sel.length; i++) {
        var b = sel[i].geometricBounds;
        sel[i].translate(cx - (b[0] + b[2]) / 2, cy - (b[1] + b[3]) / 2);
    }
    return sel.length + " objet(s) centré(s)";
}
function aleatoireCouleurs() {
    if (!app.documents.length) return "Aucun document";
    var sel = app.activeDocument.selection, n = 0;
    for (var i = 0; i < sel.length; i++) {
        if (sel[i].filled !== undefined) {
            var c = new RGBColor();
            c.red = Math.random() * 255; c.green = Math.random() * 255; c.blue = Math.random() * 255;
            sel[i].fillColor = c; n++;
        }
    }
    return n + " objet(s) recoloré(s)";
}

// --- Lanceur de scripts ---
// Renvoie "Catégorie|Nom|chemin" séparés par des retours à la ligne.
function listerScripts(racine) {
    var dossier = new Folder(racine), out = [];
    if (!dossier.exists) return "";
    var cats = dossier.getFiles(function (f) { return f instanceof Folder; });
    cats.sort(function (a, b) { return a.name < b.name ? -1 : 1; });
    for (var i = 0; i < cats.length; i++) {
        var fichiers = cats[i].getFiles("*.jsx");
        fichiers.sort(function (a, b) { return a.name < b.name ? -1 : 1; });
        for (var j = 0; j < fichiers.length; j++)
            out.push(decodeURI(cats[i].name) + "|" + decodeURI(fichiers[j].name).replace(/\.jsx$/i, "") + "|" + fichiers[j].fsName.replace(/\\/g, "/"));
    }
    return out.join("\n");
}
function lancerScript(chemin) {
    try { $.evalFile(new File(chemin)); return ""; } catch (e) { return "Erreur : " + e.message; }
}
