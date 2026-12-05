// Dispose la sélection en grille.
#target illustrator
(function () {
    if (!app.documents.length || app.activeDocument.selection.length < 2) { alert("Sélectionnez au moins 2 objets."); return; }
    var doc = app.activeDocument, MM = 2.834645669;
    var sel = []; for (var i = 0; i < doc.selection.length; i++) sel.push(doc.selection[i]);

    var w = new Window("dialog", "Grille automatique");
    w.alignChildren = "left";
    function champ(label, val) { var g = w.add("group"); g.add("statictext", undefined, label).preferredSize.width = 150; var e = g.add("edittext", undefined, val); e.characters = 6; return e; }
    var eCols = champ("Colonnes :", String(Math.ceil(Math.sqrt(sel.length))));
    var eGx = champ("Espacement horiz. (mm) :", "5");
    var eGy = champ("Espacement vert. (mm) :", "5");
    var cbEgal = w.add("checkbox", undefined, "Cellules de taille égale (objets centrés)"); cbEgal.value = true;
    var cbTri = w.add("checkbox", undefined, "Trier selon la position actuelle"); cbTri.value = true;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Appliquer", { name: "ok" });
    if (w.show() !== 1) return;

    var cols = Math.max(1, parseInt(eCols.text, 10) || 1);
    var gx = (parseFloat(eGx.text.replace(",", ".")) || 0) * MM;
    var gy = (parseFloat(eGy.text.replace(",", ".")) || 0) * MM;

    var left = Infinity, top = -Infinity, maxW = 0, maxH = 0;
    for (var i = 0; i < sel.length; i++) {
        var b = sel[i].visibleBounds;
        left = Math.min(left, b[0]); top = Math.max(top, b[1]);
        maxW = Math.max(maxW, b[2] - b[0]); maxH = Math.max(maxH, b[1] - b[3]);
    }
    if (cbTri.value) sel.sort(function (a, c) {
        var A = a.visibleBounds, C = c.visibleBounds;
        if (Math.abs(A[1] - C[1]) > 5) return C[1] - A[1];
        return A[0] - C[0];
    });

    function placer(it, x, y) { var b = it.visibleBounds; it.translate(x - b[0], y - b[1]); }
    if (cbEgal.value) {
        for (var i = 0; i < sel.length; i++) {
            var b = sel[i].visibleBounds, w2 = b[2] - b[0], h2 = b[1] - b[3];
            var col = i % cols, row = Math.floor(i / cols);
            placer(sel[i], left + col * (maxW + gx) + (maxW - w2) / 2, top - row * (maxH + gy) - (maxH - h2) / 2);
        }
    } else {
        var y = top;
        for (var r = 0; r * cols < sel.length; r++) {
            var x = left, hRow = 0;
            for (var c = 0; c < cols && r * cols + c < sel.length; c++) {
                var it = sel[r * cols + c], b = it.visibleBounds;
                placer(it, x, y);
                x += (b[2] - b[0]) + gx; hRow = Math.max(hRow, b[1] - b[3]);
            }
            y -= hRow + gy;
        }
    }
})();
