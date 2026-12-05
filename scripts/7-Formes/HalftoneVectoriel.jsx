// Trame de points vectorielle en dégradé (effet BD / sérigraphie).
// Zone : l'objet sélectionné (la trame est découpée à sa forme) ou le plan de travail actif.
#target illustrator
(function () {
    if (!app.documents.length) { alert("Aucun document ouvert."); return; }
    var doc = app.activeDocument, MM = 2.834645669;
    var forme = doc.selection.length === 1 ? doc.selection[0] : null;

    var w = new Window("dialog", "Halftone vectoriel");
    w.alignChildren = "left";
    w.add("statictext", undefined, forme ? "Zone : objet sélectionné" : "Zone : plan de travail actif");
    function champ(label, val) { var g = w.add("group"); g.add("statictext", undefined, label).preferredSize.width = 170; var e = g.add("edittext", undefined, val); e.characters = 6; return e; }
    var ePas = champ("Pas de la trame (mm) :", "4");
    var eAng = champ("Angle de la trame (°) :", "45");
    var eMin = champ("Taille mini (% du pas) :", "5");
    var eMax = champ("Taille maxi (% du pas) :", "110");
    var gF = w.add("group"); gF.add("statictext", undefined, "Point :");
    var ddF = gF.add("dropdownlist", undefined, ["Rond", "Carré", "Losange", "Ligne"]); ddF.selection = 0;
    var gD = w.add("group"); gD.add("statictext", undefined, "Dégradé :");
    var ddD = gD.add("dropdownlist", undefined, ["Linéaire", "Radial (centre plein)", "Radial (bords pleins)"]); ddD.selection = 0;
    var eDir = champ("Direction linéaire (°) :", "90");
    var cbCoul = w.add("checkbox", undefined, "Prendre la couleur de l'objet sélectionné"); cbCoul.value = !!forme; cbCoul.enabled = !!forme;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Créer", { name: "ok" });
    if (w.show() !== 1) return;

    function num(e, d) { var v = parseFloat(e.text.replace(",", ".")); return isNaN(v) ? d : v; }
    var pas = Math.max(0.5, num(ePas, 4)) * MM, ang = num(eAng, 45) * Math.PI / 180;
    var tMin = num(eMin, 5) / 100, tMax = num(eMax, 110) / 100, dir = num(eDir, 90) * Math.PI / 180;
    var b = forme ? forme.geometricBounds : doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;
    var L = b[0], T = b[1], R = b[2], B = b[3], cx = (L + R) / 2, cy = (T + B) / 2, W = R - L, H = T - B;
    var demiDiag = Math.sqrt(W * W + H * H) / 2;

    var couleur;
    if (cbCoul.value) { try { couleur = forme.typename === "CompoundPathItem" ? forme.pathItems[0].fillColor : forme.fillColor; } catch (e) {} }
    if (!couleur || couleur.typename === "NoColor") { couleur = new GrayColor(); couleur.gray = 100; }

    function intensite(x, y) {
        var dx = x - cx, dy = y - cy, t;
        if (ddD.selection.index === 0) t = 0.5 + (dx * Math.cos(dir) + dy * Math.sin(dir)) / (Math.abs(W * Math.cos(dir)) + Math.abs(H * Math.sin(dir)));
        else { t = Math.sqrt(dx * dx + dy * dy) / demiDiag; if (ddD.selection.index === 1) t = 1 - t; }
        return Math.max(0, Math.min(1, t));
    }
    var grp = doc.activeLayer.groupItems.add(); grp.name = "Halftone";
    var forme2 = ddF.selection.index, cosA = Math.cos(ang), sinA = Math.sin(ang), n = Math.ceil(demiDiag / pas) + 1, nb = 0;
    for (var i = -n; i <= n; i++) for (var j = -n; j <= n; j++) {
        var x = cx + (i * cosA - j * sinA) * pas, y = cy + (i * sinA + j * cosA) * pas;
        if (x < L - pas || x > R + pas || y < B - pas || y > T + pas) continue;
        var s = pas * (tMin + (tMax - tMin) * intensite(x, y));
        if (s < 0.05) continue;
        var p;
        if (forme2 === 0) p = grp.pathItems.ellipse(y + s / 2, x - s / 2, s, s);
        else if (forme2 === 1) { p = grp.pathItems.rectangle(y + s / 2, x - s / 2, s, s); p.rotate(ang * 180 / Math.PI); }
        else if (forme2 === 2) { p = grp.pathItems.add(); p.setEntirePath([[x, y + s / 2], [x + s / 2, y], [x, y - s / 2], [x - s / 2, y]]); p.closed = true; p.rotate(ang * 180 / Math.PI); }
        else { p = grp.pathItems.rectangle(y + s / 4, x - pas / 2, pas * 1.02, s / 2); p.rotate(ang * 180 / Math.PI); }
        p.filled = true; p.stroked = false; p.fillColor = couleur; nb++;
    }
    if (forme) {
        var masque = forme.duplicate(grp, ElementPlacement.PLACEATBEGINNING);
        if (masque.typename === "PathItem" || masque.typename === "CompoundPathItem") {
            grp.clipped = true;
            if (masque.typename === "CompoundPathItem") masque.pathItems[0].clipping = true; else masque.clipping = true;
        } else masque.remove();
        forme.hidden = true;
    }
    alert(nb + " points créés." + (forme ? "\nL'objet d'origine est masqué (Objet > Afficher tout pour le revoir)." : ""));
})();
