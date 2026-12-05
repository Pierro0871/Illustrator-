// Ajoute des cotes (largeur / hauteur) autour des objets sélectionnés, sur un calque « Cotes ».
#target illustrator
(function () {
    if (!app.documents.length || !app.activeDocument.selection.length) { alert("Sélectionnez des objets."); return; }
    var doc = app.activeDocument;
    var sel = []; for (var i = 0; i < doc.selection.length; i++) sel.push(doc.selection[i]);

    var w = new Window("dialog", "Cotation automatique");
    w.alignChildren = "left";
    var gU = w.add("group"); gU.add("statictext", undefined, "Unité :");
    var ddU = gU.add("dropdownlist", undefined, ["mm", "cm", "px", "pt"]); ddU.selection = 0;
    var gM = w.add("group"); gM.add("statictext", undefined, "Mode :");
    var rChaque = gM.add("radiobutton", undefined, "Chaque objet"); rChaque.value = true;
    gM.add("radiobutton", undefined, "Ensemble de la sélection");
    var cbGeo = w.add("checkbox", undefined, "Ignorer l'épaisseur des contours"); cbGeo.value = true;
    var gT = w.add("group"); gT.add("statictext", undefined, "Taille du texte (pt) :");
    var eT = gT.add("edittext", undefined, "8"); eT.characters = 4;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Coter", { name: "ok" });
    if (w.show() !== 1) return;

    var facteurs = { mm: 1 / 2.834645669, cm: 1 / 28.34645669, px: 1, pt: 1 };
    var unite = ddU.selection.text, taille = parseFloat(eT.text) || 8, ecart = taille * 1.5;
    var calque; try { calque = doc.layers.getByName("Cotes"); } catch (e) { calque = doc.layers.add(); calque.name = "Cotes"; }
    calque.locked = false; calque.visible = true;
    var rouge;
    if (doc.documentColorSpace === DocumentColorSpace.CMYK) { rouge = new CMYKColor(); rouge.magenta = 100; rouge.yellow = 100; }
    else { rouge = new RGBColor(); rouge.red = 230; }

    function fmt(v) { v *= facteurs[unite]; return (unite === "px" || unite === "pt" ? String(Math.round(v)) : v.toFixed(1).replace(".", ",")) + " " + unite; }
    function trait(x1, y1, x2, y2) {
        var p = calque.pathItems.add(); p.setEntirePath([[x1, y1], [x2, y2]]);
        p.filled = false; p.stroked = true; p.strokeWidth = 0.5; p.strokeColor = rouge; return p;
    }
    function texte(t, cx, cy, angle) {
        var tf = calque.textFrames.pointText([0, 0]); tf.contents = t;
        tf.textRange.characterAttributes.size = taille;
        tf.textRange.characterAttributes.fillColor = rouge;
        if (angle) tf.rotate(angle);
        var b = tf.visibleBounds; tf.translate(cx - (b[0] + b[2]) / 2, cy - (b[1] + b[3]) / 2);
    }
    function coter(b) {
        var L = b[0], T = b[1], R = b[2], B = b[3], y = T + ecart, x = L - ecart, t = taille / 2;
        trait(L, y, R, y); trait(L, y - t, L, y + t); trait(R, y - t, R, y + t);
        texte(fmt(R - L), (L + R) / 2, y + taille * 0.8, 0);
        trait(x, T, x, B); trait(x - t, T, x + t, T); trait(x - t, B, x + t, B);
        texte(fmt(T - B), x - taille * 0.8, (T + B) / 2, 90);
    }
    function bornes(it) { return cbGeo.value ? it.geometricBounds : it.visibleBounds; }
    if (rChaque.value) for (var i = 0; i < sel.length; i++) coter(bornes(sel[i]));
    else {
        var b = bornes(sel[0]).slice();
        for (var i = 1; i < sel.length; i++) { var c = bornes(sel[i]); b[0] = Math.min(b[0], c[0]); b[1] = Math.max(b[1], c[1]); b[2] = Math.max(b[2], c[2]); b[3] = Math.min(b[3], c[3]); }
        coter(b);
    }
})();
