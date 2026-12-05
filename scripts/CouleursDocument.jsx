// Liste les couleurs de remplissage uniques de la sélection.
#target illustrator
(function () {
    if (app.documents.length === 0 || app.activeDocument.selection.length === 0) {
        alert("Sélectionnez des objets."); return;
    }
    var vues = {}, liste = [];
    function decrire(c) {
        switch (c.typename) {
            case "RGBColor": return "RVB " + Math.round(c.red) + "," + Math.round(c.green) + "," + Math.round(c.blue);
            case "CMYKColor": return "CMJN " + [c.cyan, c.magenta, c.yellow, c.black].map(Math.round).join(",");
            case "SpotColor": return "Ton direct " + c.spot.name;
            case "GrayColor": return "Gris " + Math.round(c.gray) + "%";
            default: return null;
        }
    }
    function parcourir(items) {
        for (var i = 0; i < items.length; i++) {
            var it = items[i];
            if (it.typename === "GroupItem") parcourir(it.pageItems);
            else if (it.typename === "CompoundPathItem") parcourir(it.pathItems);
            else if (it.filled && it.fillColor) {
                var d = decrire(it.fillColor);
                if (d && !vues[d]) { vues[d] = true; liste.push(d); }
            }
        }
    }
    parcourir(app.activeDocument.selection);
    alert(liste.length + " couleur(s) :\n\n" + liste.join("\n"));
})();
