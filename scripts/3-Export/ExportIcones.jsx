// Exporte chaque plan de travail en PNG à plusieurs tailles (un sous-dossier par taille).
// Astuce : un plan de travail carré par icône.
#target illustrator
(function () {
    if (!app.documents.length) { alert("Aucun document ouvert."); return; }
    var doc = app.activeDocument;

    var w = new Window("dialog", "Export d'icônes");
    w.alignChildren = "fill";
    w.add("statictext", undefined, "Largeurs en pixels (séparées par des virgules) :");
    var eT = w.add("edittext", undefined, "16, 24, 32, 48, 64, 128, 256, 512");
    var cbSvg = w.add("checkbox", undefined, "Exporter aussi en SVG"); cbSvg.value = true;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Exporter", { name: "ok" });
    if (w.show() !== 1) return;

    var tailles = [], parts = eT.text.split(/[,; ]+/);
    for (var i = 0; i < parts.length; i++) { var v = parseInt(parts[i], 10); if (v > 0) tailles.push(v); }
    if (!tailles.length) { alert("Aucune taille valide."); return; }
    var dossier = Folder.selectDialog("Dossier d'export"); if (!dossier) return;

    var cible = new ExportForScreensItemToExport();
    cible.artboards = "all"; cible.document = false;
    function sous(nom) { var f = new Folder(dossier + "/" + nom); if (!f.exists) f.create(); return f; }

    var erreurs = [];
    for (var i = 0; i < tailles.length; i++) {
        var o = new ExportForScreensOptionsPNG24();
        o.transparency = true; o.antiAliasing = AntiAliasingMethod.ARTOPTIMIZED;
        o.scaleType = ExportForScreensScaleType.SCALEBYWIDTH; o.scaleTypeValue = tailles[i];
        try { doc.exportForScreens(sous(tailles[i] + "px"), ExportForScreensType.SE_PNG24, o, cible, ""); }
        catch (e) { erreurs.push(tailles[i] + "px : " + e.message); }
    }
    if (cbSvg.value) {
        var s = new ExportForScreensOptionsWebOptimizedSVG();
        s.coordinatePrecision = 2; s.fontType = SVGFontType.OUTLINEFONT; s.svgResponsive = false;
        try { doc.exportForScreens(sous("SVG"), ExportForScreensType.SE_SVG, s, cible, ""); }
        catch (e) { erreurs.push("SVG : " + e.message); }
    }
    alert(doc.artboards.length + " icône(s) × " + tailles.length + " taille(s)\nDans : " + dossier.fsName +
          (erreurs.length ? "\n\nErreurs :\n" + erreurs.join("\n") : ""));
})();
