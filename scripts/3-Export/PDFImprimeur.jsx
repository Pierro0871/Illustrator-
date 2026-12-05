// Vérifie le document puis exporte un PDF prêt pour l'imprimeur.
#target illustrator
(function () {
    if (!app.documents.length) { alert("Aucun document ouvert."); return; }
    var doc = app.activeDocument;
    if (!doc.saved || doc.path == "") {
        if (!confirm("Le document doit d'abord être enregistré. L'enregistrer maintenant ?")) return;
        try { doc.save(); } catch (e) { alert("Enregistrez le document (Ctrl+S) puis relancez."); return; }
        if (doc.path == "") return;
    }

    // --- Vérifications ---
    var rapport = [], alertes = 0;
    function ligne(ok, txt) { rapport.push((ok ? "✔ " : "⚠ ") + txt); if (!ok) alertes++; }
    ligne(doc.documentColorSpace === DocumentColorSpace.CMYK, "Mode colorimétrique : " + (doc.documentColorSpace === DocumentColorSpace.CMYK ? "CMJN" : "RVB (à convertir en CMJN ?)"));
    var polices = {}, nbPol = 0;
    for (var i = 0; i < doc.textFrames.length; i++) {
        try { var f = doc.textFrames[i].textRange.characterAttributes.textFont.name; if (!polices[f]) { polices[f] = 1; nbPol++; } } catch (e) {}
    }
    ligne(doc.textFrames.length === 0, doc.textFrames.length + " bloc(s) de texte non vectorisé(s)" + (nbPol ? " (" + nbPol + " police(s))" : ""));
    var manquants = 0;
    for (var i = 0; i < doc.placedItems.length; i++) {
        try { if (!doc.placedItems[i].file.exists) manquants++; } catch (e) { manquants++; }
    }
    ligne(manquants === 0, doc.placedItems.length + " image(s) liée(s), " + manquants + " manquante(s)");
    ligne(true, doc.rasterItems.length + " image(s) incorporée(s) (vérifiez leur résolution : 300 ppp)");
    var fins = 0;
    for (var i = 0; i < doc.pathItems.length; i++) { var p = doc.pathItems[i]; if (p.stroked && p.strokeWidth < 0.25) fins++; }
    ligne(fins === 0, fins + " filet(s) plus fin(s) que 0,25 pt");
    var tons = [];
    for (var i = 0; i < doc.spots.length; i++) if (doc.spots[i].colorType === ColorModel.SPOT) tons.push(doc.spots[i].name);
    ligne(true, "Tons directs : " + (tons.length ? tons.join(", ") : "aucun"));

    // --- Dialogue ---
    var w = new Window("dialog", "PDF pour l'imprimeur");
    w.alignChildren = "fill";
    var pR = w.add("panel", undefined, "Vérifications (" + alertes + " alerte(s))");
    pR.add("edittext", undefined, rapport.join("\n"), { multiline: true, readonly: true }).preferredSize = [380, 130];
    var gP = w.add("group"); gP.add("statictext", undefined, "Paramètre PDF :");
    var presets = app.PDFPresetsList, dd = gP.add("dropdownlist", undefined, presets), choix = 0;
    for (var i = 0; i < presets.length; i++) if (/X-4/.test(presets[i])) { choix = i; break; }
    if (!choix) for (var i = 0; i < presets.length; i++) if (/X-1a/.test(presets[i])) { choix = i; break; }
    dd.selection = choix;
    var gB = w.add("group"); gB.add("statictext", undefined, "Fond perdu (mm) :");
    var eB = gB.add("edittext", undefined, "3"); eB.characters = 4;
    var cbTraits = w.add("checkbox", undefined, "Traits de coupe"); cbTraits.value = true;
    var cbVect = w.add("checkbox", undefined, "Vectoriser les textes dans le PDF (le .ai reste intact)"); cbVect.value = true;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Exporter le PDF", { name: "ok" });
    if (w.show() !== 1) return;

    var original = doc.fullName, base = doc.name.replace(/\.[^.]+$/, "");
    var fp = (parseFloat(eB.text.replace(",", ".")) || 0) * 2.834645669;
    if (cbVect.value) for (var i = doc.textFrames.length - 1; i >= 0; i--) { try { doc.textFrames[i].createOutline(); } catch (e) {} }

    var o = new PDFSaveOptions();
    o.pDFPreset = dd.selection.text;
    o.bleedOffsetRect = [fp, fp, fp, fp];
    o.trimMarks = cbTraits.value;
    o.preserveEditability = false;
    var sortie = new File(doc.path + "/" + base + "_imprimeur.pdf");
    doc.saveAs(sortie, o);
    doc.close(SaveOptions.DONOTSAVECHANGES);
    app.open(original);
    alert("PDF créé :\n" + sortie.fsName);
})();
