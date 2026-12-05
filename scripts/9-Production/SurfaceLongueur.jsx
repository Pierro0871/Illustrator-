// Surface et longueur des tracés sélectionnés, avec calcul de prix (devis découpe / impression).
#target illustrator
(function () {
    if (!app.documents.length || !app.activeDocument.selection.length) { alert("Sélectionnez des tracés."); return; }
    var doc = app.activeDocument, MM = 2.834645669;
    var surface = 0, longueur = 0, nb = 0, L = Infinity, T = -Infinity, R = -Infinity, B = Infinity;

    function mesurer(items) {
        for (var i = 0; i < items.length; i++) {
            var it = items[i];
            if (it.typename === "GroupItem") mesurer(it.pageItems);
            else if (it.typename === "CompoundPathItem") {
                var s = 0;
                for (var k = 0; k < it.pathItems.length; k++) { s += it.pathItems[k].area; longueur += it.pathItems[k].length; nb++; }
                surface += Math.abs(s);
            } else if (it.typename === "PathItem" && !it.guides) {
                surface += it.closed ? Math.abs(it.area) : 0; longueur += it.length; nb++;
            } else continue;
            var b = it.geometricBounds; L = Math.min(L, b[0]); T = Math.max(T, b[1]); R = Math.max(R, b[2]); B = Math.min(B, b[3]);
        }
    }
    mesurer(doc.selection);
    if (!nb) { alert("Aucun tracé dans la sélection (vectorisez d'abord les textes)."); return; }

    var s_mm2 = surface / (MM * MM), l_mm = longueur / MM;
    function f(v, d) { return v.toFixed(d).replace(".", ","); }
    var w = new Window("dialog", "Surface et longueur");
    w.alignChildren = "left";
    w.add("statictext", undefined, nb + " tracé(s)");
    w.add("statictext", undefined, "Surface : " + f(s_mm2 / 100, 2) + " cm²   (" + f(s_mm2 / 1e6, 4) + " m²)");
    w.add("statictext", undefined, "Longueur / périmètre : " + f(l_mm, 1) + " mm   (" + f(l_mm / 1000, 3) + " m)");
    w.add("statictext", undefined, "Encombrement : " + f((R - L) / MM, 1) + " × " + f((T - B) / MM, 1) + " mm");
    var pP = w.add("panel", undefined, "Devis"); pP.alignChildren = "left";
    function champ(label, val) { var g = pP.add("group"); g.add("statictext", undefined, label).preferredSize.width = 150; var e = g.add("edittext", undefined, val); e.characters = 7; return e; }
    var eM2 = champ("Prix au m² (€) :", "0");
    var eML = champ("Prix au m de découpe (€) :", "0");
    var eFix = champ("Frais fixes (€) :", "0");
    var eQ = champ("Quantité :", "1");
    var tot = pP.add("statictext", undefined, ""); tot.preferredSize.width = 300;
    function n(e) { return parseFloat(e.text.replace(",", ".")) || 0; }
    function calc() {
        var u = s_mm2 / 1e6 * n(eM2) + l_mm / 1000 * n(eML), q = Math.max(1, n(eQ));
        tot.text = "Unitaire : " + f(u, 2) + " €   Total : " + f(u * q + n(eFix), 2) + " €";
    }
    eM2.onChanging = eML.onChanging = eFix.onChanging = eQ.onChanging = calc; calc();
    var cbPoser = w.add("checkbox", undefined, "Écrire ces mesures sur le plan de travail");
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Fermer", { name: "ok" });
    w.show();
    if (cbPoser.value) {
        var t = doc.activeLayer.textFrames.pointText([L, B - 14]);
        t.contents = "Surface : " + f(s_mm2 / 100, 2) + " cm²  —  Longueur : " + f(l_mm, 1) + " mm  —  " + f((R - L) / MM, 1) + " × " + f((T - B) / MM, 1) + " mm";
        t.textRange.characterAttributes.size = 8;
    }
})();
