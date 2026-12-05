// Rapport complet sur le document actif (exportable en .txt).
#target illustrator
(function () {
    if (!app.documents.length) { alert("Aucun document ouvert."); return; }
    var doc = app.activeDocument, MM = 2.834645669, L = [];
    function mm(v) { return (Math.round(v / MM * 10) / 10).toString().replace(".", ","); }
    function titre(t) { L.push(""); L.push("■ " + t); }

    titre("Document");
    L.push("Nom : " + doc.name);
    L.push("Dossier : " + (doc.path != "" ? doc.path.fsName : "(non enregistré)"));
    if (doc.path != "") { var f = new File(doc.fullName); if (f.exists) L.push("Poids : " + Math.round(f.length / 1024) + " Ko"); }
    L.push("Mode colorimétrique : " + (doc.documentColorSpace === DocumentColorSpace.CMYK ? "CMJN" : "RVB"));
    L.push("Unité de règle : " + String(doc.rulerUnits).replace("RulerUnits.", ""));

    titre("Plans de travail (" + doc.artboards.length + ")");
    for (var i = 0; i < doc.artboards.length; i++) {
        var r = doc.artboards[i].artboardRect;
        L.push("  " + (i + 1) + ". " + doc.artboards[i].name + " — " + mm(r[2] - r[0]) + " × " + mm(r[1] - r[3]) + " mm (" + Math.round(r[2] - r[0]) + " × " + Math.round(r[1] - r[3]) + " px)");
    }

    titre("Calques (" + doc.layers.length + ")");
    for (var i = 0; i < doc.layers.length; i++) {
        var l = doc.layers[i];
        L.push("  " + l.name + " — " + l.pageItems.length + " objet(s)" + (l.visible ? "" : " [masqué]") + (l.locked ? " [verrouillé]" : "") + (l.layers.length ? " + " + l.layers.length + " sous-calque(s)" : ""));
    }

    titre("Objets");
    var types = {}, caches = 0, verr = 0;
    for (var i = 0; i < doc.pageItems.length; i++) {
        var it = doc.pageItems[i]; types[it.typename] = (types[it.typename] || 0) + 1;
        if (it.hidden) caches++; if (it.locked) verr++;
    }
    var noms = { PathItem: "Tracés", CompoundPathItem: "Tracés transparents", GroupItem: "Groupes", TextFrame: "Textes", PlacedItem: "Images liées", RasterItem: "Images incorporées", SymbolItem: "Symboles", MeshItem: "Filets de dégradé", PluginItem: "Objets d'effet / plugin", GraphItem: "Graphiques" };
    L.push("Total : " + doc.pageItems.length + "  (masqués : " + caches + ", verrouillés : " + verr + ")");
    for (var k in types) L.push("  " + (noms[k] || k) + " : " + types[k]);
    var pts = 0; for (var i = 0; i < doc.pathItems.length; i++) pts += doc.pathItems[i].pathPoints.length;
    L.push("Points d'ancrage : " + pts);

    titre("Polices");
    var pol = {}, nbp = 0;
    for (var i = 0; i < doc.textFrames.length; i++) {
        var rs = doc.textFrames[i].textRanges;
        for (var j = 0; j < rs.length; j++) { try { var f = rs[j].characterAttributes.textFont; var k = f.family + " " + f.style; if (!pol[k]) { pol[k] = 0; nbp++; } pol[k]++; } catch (e) {} }
    }
    if (!nbp) L.push("  Aucune"); else for (var k in pol) L.push("  " + k);

    titre("Couleurs");
    L.push("Nuances : " + doc.swatches.length + "   Dégradés : " + doc.gradients.length + "   Motifs : " + doc.patterns.length);
    var tons = []; for (var i = 0; i < doc.spots.length; i++) if (doc.spots[i].colorType === ColorModel.SPOT) tons.push(doc.spots[i].name);
    L.push("Tons directs : " + (tons.length ? tons.join(", ") : "aucun"));

    titre("Images");
    var manq = [];
    for (var i = 0; i < doc.placedItems.length; i++) {
        var p = doc.placedItems[i];
        try { L.push("  Liée : " + decodeURI(p.file.name) + (p.file.exists ? "" : "  ⚠ MANQUANTE")); if (!p.file.exists) manq.push(p); } catch (e) { L.push("  Liée : ⚠ lien rompu"); }
    }
    L.push("Incorporées : " + doc.rasterItems.length);
    titre("Autres");
    L.push("Symboles : " + doc.symbols.length + "   Styles graphiques : " + doc.graphicStyles.length + "   Styles de caractère : " + doc.characterStyles.length);

    var texte = L.join("\n").replace(/^\n/, "");
    var w = new Window("dialog", "Infos du document");
    var e = w.add("edittext", undefined, texte, { multiline: true, readonly: true, scrolling: true }); e.preferredSize = [520, 420];
    var g = w.add("group"); g.alignment = "right";
    var bTxt = g.add("button", undefined, "Enregistrer en .txt");
    g.add("button", undefined, "Fermer", { name: "ok" });
    bTxt.onClick = function () {
        var base = doc.name.replace(/\.[^.]+$/, "") + "_infos.txt";
        var f = doc.path != "" ? new File(doc.path + "/" + base).saveDlg("Enregistrer le rapport") : File.saveDialog("Enregistrer le rapport", "*.txt");
        if (!f) return;
        f.encoding = "UTF-8"; f.open("w"); f.write(texte); f.close();
        alert("Rapport enregistré :\n" + f.fsName);
    };
    w.show();
})();
