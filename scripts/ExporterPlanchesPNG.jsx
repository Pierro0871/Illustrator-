// Exporte chaque plan de travail en PNG (fond transparent, 2x).
#target illustrator
(function () {
    if (app.documents.length === 0) { alert("Aucun document ouvert."); return; }
    var doc = app.activeDocument;
    var dossier = Folder.selectDialog("Dossier d'export");
    if (!dossier) return;
    var opts = new ExportOptionsPNG24();
    opts.transparency = true;
    opts.antiAliasing = true;
    opts.artBoardClipping = true;
    opts.horizontalScale = opts.verticalScale = 200;
    var base = doc.name.replace(/\.[^.]+$/, "");
    for (var i = 0; i < doc.artboards.length; i++) {
        doc.artboards.setActiveArtboardIndex(i);
        var nom = doc.artboards[i].name.replace(/[\\\/:*?"<>|]/g, "_");
        doc.exportFile(new File(dossier + "/" + base + "_" + nom + ".png"), ExportType.PNG24, opts);
    }
    alert(doc.artboards.length + " plan(s) exporté(s) dans :\n" + dossier.fsName);
})();
