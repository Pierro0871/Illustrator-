// Sème aléatoirement des copies des objets sélectionnés sur le plan de travail actif.
#target illustrator
(function () {
    if (!app.documents.length || !app.activeDocument.selection.length) { alert("Sélectionnez un ou plusieurs objets modèles."); return; }
    var doc = app.activeDocument;
    var sources = []; for (var i = 0; i < doc.selection.length; i++) sources.push(doc.selection[i]);

    var w = new Window("dialog", "Générateur de motifs");
    w.alignChildren = "left";
    function champ(label, val) { var g = w.add("group"); g.add("statictext", undefined, label).preferredSize.width = 150; var e = g.add("edittext", undefined, val); e.characters = 6; return e; }
    var eNb = champ("Nombre de copies :", "60");
    var eMin = champ("Échelle min (%) :", "40");
    var eMax = champ("Échelle max (%) :", "120");
    var cbRot = w.add("checkbox", undefined, "Rotation aléatoire"); cbRot.value = true;
    var cbOpa = w.add("checkbox", undefined, "Opacité aléatoire (40–100 %)");
    var cbChev = w.add("checkbox", undefined, "Éviter les chevauchements"); cbChev.value = true;
    var cbDeb = w.add("checkbox", undefined, "Autoriser le débordement du plan de travail");
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Générer", { name: "ok" });
    if (w.show() !== 1) return;

    function num(e, d) { var v = parseFloat(e.text.replace(",", ".")); return isNaN(v) ? d : v; }
    var nb = num(eNb, 60), sMin = num(eMin, 40), sMax = Math.max(sMin, num(eMax, 120));
    var ab = doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;
    var calque = doc.layers.add(); calque.name = "Motif";
    var places = [];
    function chevauche(b) {
        for (var i = 0; i < places.length; i++) {
            var p = places[i];
            if (b[0] < p[2] && b[2] > p[0] && b[1] > p[3] && b[3] < p[1]) return true;
        }
        return false;
    }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    var crees = 0;
    for (var n = 0; n < nb; n++) {
        var d = sources[Math.floor(Math.random() * sources.length)].duplicate(calque, ElementPlacement.PLACEATEND);
        var s = rnd(sMin, sMax);
        d.resize(s, s, true, true, true, true, s);
        if (cbRot.value) d.rotate(rnd(0, 360));
        if (cbOpa.value) d.opacity = rnd(40, 100);
        var ok = false;
        for (var essai = 0; essai < (cbChev.value ? 40 : 1); essai++) {
            var b = d.visibleBounds, wd = b[2] - b[0], ht = b[1] - b[3];
            var x = cbDeb.value ? rnd(ab[0] - wd / 2, ab[2] - wd / 2) : rnd(ab[0], Math.max(ab[0], ab[2] - wd));
            var y = cbDeb.value ? rnd(ab[3] + ht / 2, ab[1] + ht / 2) : rnd(Math.min(ab[1], ab[3] + ht), ab[1]);
            d.translate(x - b[0], y - b[1]);
            b = d.visibleBounds;
            if (!cbChev.value || !chevauche(b)) { places.push(b); ok = true; break; }
        }
        if (ok) crees++; else d.remove();
    }
    alert(crees + " copie(s) créée(s) sur le calque « Motif »." + (crees < nb ? "\n(Pas assez de place pour les autres.)" : ""));
})();
