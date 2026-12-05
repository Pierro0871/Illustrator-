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
