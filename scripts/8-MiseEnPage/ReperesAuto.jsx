// Crée des repères : marges, colonnes, rangées, fonds perdus, centre.
#target illustrator
(function () {
    if (!app.documents.length) { alert("Aucun document ouvert."); return; }
    var doc = app.activeDocument, MM = 2.834645669;

    var w = new Window("dialog", "Repères automatiques");
    w.alignChildren = "left";
    function champ(label, val) { var g = w.add("group"); g.add("statictext", undefined, label).preferredSize.width = 160; var e = g.add("edittext", undefined, val); e.characters = 6; return e; }
    var eMarge = champ("Marges (mm) :", "10");
    var eCols = champ("Colonnes :", "12");
    var eRang = champ("Rangées :", "1");
    var eGout = champ("Gouttière (mm) :", "5");
    var eFP = champ("Fond perdu (mm) :", "3");
    var cbCentre = w.add("checkbox", undefined, "Repères au centre"); cbCentre.value = true;
    var gA = w.add("group"); gA.add("statictext", undefined, "Plans de travail :");
    var rActif = gA.add("radiobutton", undefined, "Actif"); rActif.value = true;
    gA.add("radiobutton", undefined, "Tous");
    var cbEff = w.add("checkbox", undefined, "Supprimer les repères créés précédemment par ce script"); cbEff.value = true;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Créer", { name: "ok" });
    if (w.show() !== 1) return;

    function num(e) { return parseFloat(e.text.replace(",", ".")) || 0; }
    var marge = num(eMarge) * MM, cols = Math.max(0, Math.round(num(eCols))), rangs = Math.max(0, Math.round(num(eRang))), gout = num(eGout) * MM, fp = num(eFP) * MM;
    var calque; try { calque = doc.layers.getByName("Repères (auto)"); calque.locked = false; } catch (e) { calque = doc.layers.add(); calque.name = "Repères (auto)"; }
    if (cbEff.value) for (var i = calque.pathItems.length - 1; i >= 0; i--) calque.pathItems[i].remove();

    var ext = 2000;
    function v(x, T, B) { var p = calque.pathItems.add(); p.setEntirePath([[x, T + ext], [x, B - ext]]); p.guides = true; }
    function h(y, L, R) { var p = calque.pathItems.add(); p.setEntirePath([[L - ext, y], [R + ext, y]]); p.guides = true; }
    var plans = [];
    if (rActif.value) plans.push(doc.artboards[doc.artboards.getActiveArtboardIndex()]); else for (var i = 0; i < doc.artboards.length; i++) plans.push(doc.artboards[i]);
    for (var k = 0; k < plans.length; k++) {
        var r = plans[k].artboardRect, L = r[0], T = r[1], R = r[2], B = r[3];
        if (marge) { v(L + marge, T, B); v(R - marge, T, B); h(T - marge, L, R); h(B + marge, L, R); }
        if (fp) { v(L - fp, T, B); v(R + fp, T, B); h(T + fp, L, R); h(B - fp, L, R); }
        if (cbCentre.value) { v((L + R) / 2, T, B); h((T + B) / 2, L, R); }
        var iL = L + marge, iR = R - marge, iT = T - marge, iB = B + marge;
        if (cols > 1) {
            var cw = (iR - iL - gout * (cols - 1)) / cols;
            for (var c = 1; c < cols; c++) { var x = iL + c * cw + (c - 1) * gout; v(x, T, B); if (gout) v(x + gout, T, B); }
        }
        if (rangs > 1) {
            var rh = (iT - iB - gout * (rangs - 1)) / rangs;
            for (var c = 1; c < rangs; c++) { var y = iT - c * rh - (c - 1) * gout; h(y, L, R); if (gout) h(y - gout, L, R); }
        }
    }
    calque.locked = true;
    alert("Repères créés sur le calque « Repères (auto) » (verrouillé).\nAffichage > Repères > Afficher/Masquer : Ctrl+;");
})();
