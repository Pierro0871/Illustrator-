// Exporte chaque calque dans un fichier séparé (PNG et/ou SVG), recadré sur son contenu.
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
    var doc = app.activeDocument, MM = 2.834645669;

    var w = new Window("dialog", "Export par calque");
    w.alignChildren = "left";
    var cbPng = w.add("checkbox", undefined, "PNG"); cbPng.value = true;
    var gE = w.add("group"); gE.add("statictext", undefined, "Échelle PNG (%) :");
    var eEch = gE.add("edittext", undefined, "200"); eEch.characters = 5;
    var cbSvg = w.add("checkbox", undefined, "SVG"); cbSvg.value = true;
    var gM = w.add("group"); gM.add("statictext", undefined, "Marge (mm) :");
    var eMarge = gM.add("edittext", undefined, "0"); eMarge.characters = 5;
    var cbCaches = w.add("checkbox", undefined, "Ignorer les calques masqués"); cbCaches.value = true;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Exporter", { name: "ok" });
    if (w.show() !== 1) return;
    sauvegardeAuto("ExportCalques");

    var dossier = Folder.selectDialog("Dossier d'export"); if (!dossier) return;
    var ech = Math.min(776, parseFloat(eEch.text) || 100);
    var marge = (parseFloat(eMarge.text.replace(",", ".")) || 0) * MM;
    var n = 0;

    for (var i = 0; i < doc.layers.length; i++) {
        var L = doc.layers[i];
        if (cbCaches.value && !L.visible) continue;
        app.activeDocument = doc;
        var etatV = L.visible, etatL = L.locked;
        L.visible = true; L.locked = false;
        doc.selection = null;
        L.hasSelectedArtwork = true;
        var items = []; for (var k = 0; k < doc.selection.length; k++) items.push(doc.selection[k]);
        doc.selection = null;
        if (!items.length) { L.visible = etatV; L.locked = etatL; continue; }

        var nd = app.documents.add(doc.documentColorSpace);
        for (var k = 0; k < items.length; k++) { try { items[k].duplicate(nd.layers[0], ElementPlacement.PLACEATEND); } catch (e) {} }
        app.activeDocument = doc; L.visible = etatV; L.locked = etatL;
        app.activeDocument = nd;
        app.executeMenuCommand("selectall");
        nd.fitArtboardToSelectedArt(0);
        var r = nd.artboards[0].artboardRect;
        nd.artboards[0].artboardRect = [r[0] - marge, r[1] + marge, r[2] + marge, r[3] - marge];
        nd.selection = null;

        var nom = dossier + "/" + L.name.replace(/[\\\/:*?"<>|]/g, "_");
        if (cbPng.value) {
            var o = new ExportOptionsPNG24();
            o.transparency = true; o.antiAliasing = true; o.artBoardClipping = true;
            o.horizontalScale = o.verticalScale = ech;
            nd.exportFile(new File(nom + ".png"), ExportType.PNG24, o);
        }
        if (cbSvg.value) {
            var s = new ExportOptionsSVG();
            s.embedRasterImages = true; s.fontType = SVGFontType.OUTLINEFONT; s.coordinatePrecision = 3;
            nd.exportFile(new File(nom + ".svg"), ExportType.SVG, s);
        }
        nd.close(SaveOptions.DONOTSAVECHANGES);
        n++;
    }
    app.activeDocument = doc;
    alert(n + " calque(s) exporté(s) dans :\n" + dossier.fsName);
})();
