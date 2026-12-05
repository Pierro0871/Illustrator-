// Répartit la sélection autour d'un cercle (ou d'un arc).
#target illustrator
(function () {
    if (!app.documents.length || app.activeDocument.selection.length < 2) { alert("Sélectionnez au moins 2 objets."); return; }
    var doc = app.activeDocument, MM = 2.834645669;
    var sel = []; for (var i = 0; i < doc.selection.length; i++) sel.push(doc.selection[i]);

    var L = Infinity, T = -Infinity, R = -Infinity, B = Infinity;
    for (var i = 0; i < sel.length; i++) {
        var b = sel[i].visibleBounds;
        L = Math.min(L, b[0]); T = Math.max(T, b[1]); R = Math.max(R, b[2]); B = Math.min(B, b[3]);
    }
    var cx = (L + R) / 2, cy = (T + B) / 2;

    var w = new Window("dialog", "Répartition sur un cercle");
    w.alignChildren = "left";
    function champ(label, val) { var g = w.add("group"); g.add("statictext", undefined, label).preferredSize.width = 160; var e = g.add("edittext", undefined, val); e.characters = 6; return e; }
    var eR = champ("Rayon (mm) :", String(Math.round(Math.max(R - L, T - B) / 2 / MM)));
    var eDep = champ("Angle de départ (°) :", "90");
    var eArc = champ("Arc total (°) :", "360");
    var cbHor = w.add("checkbox", undefined, "Sens horaire"); cbHor.value = true;
    var cbRot = w.add("checkbox", undefined, "Orienter les objets vers l'extérieur"); cbRot.value = false;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Appliquer", { name: "ok" });
    if (w.show() !== 1) return;

    function num(e) { return parseFloat(e.text.replace(",", ".")) || 0; }
    var r = num(eR) * MM, dep = num(eDep), arc = num(eArc) || 360, n = sel.length;
    var pas = arc >= 360 ? 360 / n : arc / (n - 1);
    if (cbHor.value) pas = -pas;

    for (var i = 0; i < n; i++) {
        var ang = dep + i * pas, rad = ang * Math.PI / 180;
        if (cbRot.value) sel[i].rotate(ang - 90);
        var b = sel[i].visibleBounds;
        sel[i].translate(cx + r * Math.cos(rad) - (b[0] + b[2]) / 2, cy + r * Math.sin(rad) - (b[1] + b[3]) / 2);
    }
})();
