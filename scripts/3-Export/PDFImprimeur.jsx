// Vérifie le document puis exporte un PDF prêt pour l'imprimeur.
#target illustrator
(function () {
    // Sauvegarde automatique (réglages : B-Controle > SauvegardeAuto)
    function sauvegardeAuto(raison) {
        try {
            var fp = new File(Folder.userData + "/MesOutilsIllustrator/sauvegarde-auto.txt");
            if (!fp.exists || !app.documents.length) return;
            fp.encoding = "UTF-8"; fp.open("r"); var txt = fp.read(); fp.close();
            if (!/actif=1/.test(txt)) return;
            var d = app.activeDocument; if (d.path == "") return;
            if (/enregistrer=1/.test(txt) && !d.saved) d.save();
            var m = txt.match(/dossier=(.*)/), max = parseInt((txt.match(/max=(\d+)/) || [0, 10])[1], 10);
            var dos = new Folder(m && m[1] ? m[1] : d.path + "/Sauvegardes auto"); if (!dos.exists) dos.create();
            var base = d.name.replace(/\.[^.]+$/, ""), ext = (d.name.match(/\.[^.]+$/) || [".ai"])[0], t = new Date();
            function p2(n) { return n < 10 ? "0" + n : n; }
            var stamp = t.getFullYear() + "-" + p2(t.getMonth() + 1) + "-" + p2(t.getDate()) + "_" + p2(t.getHours()) + "h" + p2(t.getMinutes()) + "m" + p2(t.getSeconds());
            new File(d.fullName).copy(new File(dos + "/" + base + "_" + stamp + "_" + raison.replace(/[^\w-]/g, "") + ext));
            var olds = dos.getFiles(function (f) { return f instanceof File && decodeURI(f.name).indexOf(base + "_20") === 0; });
            olds.sort(function (a, b) { return a.name < b.name ? -1 : 1; });
            for (var i = 0; i < olds.length - max; i++) olds[i].remove();
        } catch (e) {}
    }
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
    sauvegardeAuto("PDF");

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
