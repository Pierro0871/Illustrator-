// Exporte chaque plan de travail en PNG à plusieurs tailles (un sous-dossier par taille).
// Astuce : un plan de travail carré par icône.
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

    var w = new Window("dialog", "Export d'icônes");
    w.alignChildren = "fill";
    w.add("statictext", undefined, "Largeurs en pixels (séparées par des virgules) :");
    var eT = w.add("edittext", undefined, "16, 24, 32, 48, 64, 128, 256, 512");
    var cbSvg = w.add("checkbox", undefined, "Exporter aussi en SVG"); cbSvg.value = true;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Exporter", { name: "ok" });
    if (w.show() !== 1) return;
    sauvegardeAuto("ExportIcones");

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
