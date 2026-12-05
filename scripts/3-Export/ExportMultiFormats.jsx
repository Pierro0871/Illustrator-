// Exporte les plans de travail en PNG 1x/2x/3x, JPG, SVG et PDF en une fois.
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

    var w = new Window("dialog", "Export multi-formats");
    w.alignChildren = "fill";
    var pF = w.add("panel", undefined, "Formats"); pF.alignChildren = "left";
    var cb1 = pF.add("checkbox", undefined, "PNG 1x"); cb1.value = true;
    var cb2 = pF.add("checkbox", undefined, "PNG 2x"); cb2.value = true;
    var cb3 = pF.add("checkbox", undefined, "PNG 3x");
    var cbJ = pF.add("checkbox", undefined, "JPG");
    var cbS = pF.add("checkbox", undefined, "SVG"); cbS.value = true;
    var cbP = pF.add("checkbox", undefined, "PDF");
    var pA = w.add("panel", undefined, "Plans de travail"); pA.orientation = "row";
    var rTous = pA.add("radiobutton", undefined, "Tous"); rTous.value = true;
    pA.add("radiobutton", undefined, "Actif seulement");
    var gP = w.add("group"); gP.add("statictext", undefined, "Préfixe des fichiers :");
    var ePre = gP.add("edittext", undefined, doc.name.replace(/\.[^.]+$/, "") + "_"); ePre.characters = 20;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Exporter", { name: "ok" });
    if (w.show() !== 1) return;
    sauvegardeAuto("Export");

    var dossier = Folder.selectDialog("Dossier d'export"); if (!dossier) return;
    var cible = new ExportForScreensItemToExport();
    cible.artboards = rTous.value ? "all" : String(doc.artboards.getActiveArtboardIndex() + 1);
    cible.document = false;
    var erreurs = [], faits = [];

    function sous(nom) { var f = new Folder(dossier + "/" + nom); if (!f.exists) f.create(); return f; }
    function exporter(nom, type, opts) {
        try { doc.exportForScreens(sous(nom), type, opts, cible, ePre.text); faits.push(nom); }
        catch (e) { erreurs.push(nom + " : " + e.message); }
    }
    function png(s) {
        var o = new ExportForScreensOptionsPNG24();
        o.antiAliasing = AntiAliasingMethod.ARTOPTIMIZED; o.transparency = true;
        o.scaleType = ExportForScreensScaleType.SCALEBYFACTOR; o.scaleTypeValue = s;
        exporter("PNG@" + s + "x", ExportForScreensType.SE_PNG24, o);
    }
    if (cb1.value) png(1);
    if (cb2.value) png(2);
    if (cb3.value) png(3);
    if (cbJ.value) {
        var oj = new ExportForScreensOptionsJPEG();
        oj.antiAliasing = AntiAliasingMethod.ARTOPTIMIZED;
        oj.scaleType = ExportForScreensScaleType.SCALEBYFACTOR; oj.scaleTypeValue = 1;
        exporter("JPG", ExportForScreensType.SE_JPEG100, oj);
    }
    if (cbS.value) {
        var os = new ExportForScreensOptionsWebOptimizedSVG();
        os.coordinatePrecision = 3; os.fontType = SVGFontType.OUTLINEFONT;
        os.rasterImageLocation = RasterImageLocation.EMBED; os.svgResponsive = true;
        exporter("SVG", ExportForScreensType.SE_SVG, os);
    }
    if (cbP.value) exporter("PDF", ExportForScreensType.SE_PDF, new ExportForScreensPDFOptions());

    alert("Exporté : " + (faits.join(", ") || "rien") + "\nDans : " + dossier.fsName +
          (erreurs.length ? "\n\nErreurs :\n" + erreurs.join("\n") : ""));
})();
