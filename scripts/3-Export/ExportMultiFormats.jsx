// Exporte les plans de travail en PNG 1x/2x/3x, JPG, SVG et PDF en une fois.
#target illustrator
(function () {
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
