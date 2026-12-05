// Génère des formes aléatoires : blobs organiques, étoiles, polygones irréguliers.
#target illustrator
(function () {
    if (!app.documents.length) app.documents.add();
    var doc = app.activeDocument, MM = 2.834645669;

    var w = new Window("dialog", "Formes aléatoires");
    w.alignChildren = "left";
    var gT = w.add("group"); gT.add("statictext", undefined, "Type :");
    var dd = gT.add("dropdownlist", undefined, ["Blobs organiques", "Étoiles", "Polygones irréguliers", "Mélange"]); dd.selection = 0;
    function champ(label, val) { var g = w.add("group"); g.add("statictext", undefined, label).preferredSize.width = 160; var e = g.add("edittext", undefined, val); e.characters = 6; return e; }
    var eNb = champ("Nombre :", "12");
    var eMin = champ("Taille min (mm) :", "15");
    var eMax = champ("Taille max (mm) :", "40");
    var ePts = champ("Points (min-max) :", "5-9");
    var eIrr = champ("Irrégularité (%) :", "35");
    var gC = w.add("group"); gC.add("statictext", undefined, "Couleurs HEX :");
    var eCol = gC.add("edittext", undefined, "#FF6B6B, #FFD93D, #6BCB77, #4D96FF, #9B5DE5"); eCol.characters = 32;
    var gD = w.add("group"); gD.add("statictext", undefined, "Disposition :");
    var rAlea = gD.add("radiobutton", undefined, "Aléatoire"); rAlea.value = true;
    gD.add("radiobutton", undefined, "Grille");
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Générer", { name: "ok" });
    if (w.show() !== 1) return;

    function num(e, d) { var v = parseFloat(e.text.replace(",", ".")); return isNaN(v) ? d : v; }
    var nb = Math.max(1, num(eNb, 12)), tMin = num(eMin, 15) * MM, tMax = Math.max(tMin, num(eMax, 40) * MM);
    var irr = num(eIrr, 35) / 100, pp = ePts.text.split("-"), pMin = Math.max(3, parseInt(pp[0], 10) || 5), pMax = Math.max(pMin, parseInt(pp[1] || pp[0], 10) || pMin);
    var couleurs = [], re = /#?([0-9a-fA-F]{6})/g, m;
    while ((m = re.exec(eCol.text))) {
        var h = m[1], rgb = [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)], c;
        if (doc.documentColorSpace === DocumentColorSpace.CMYK) {
            var k = app.convertSampleColor(ImageColorSpace.RGB, rgb, ImageColorSpace.CMYK, ColorConvertPurpose.defaultpurpose);
            c = new CMYKColor(); c.cyan = k[0]; c.magenta = k[1]; c.yellow = k[2]; c.black = k[3];
        } else { c = new RGBColor(); c.red = rgb[0]; c.green = rgb[1]; c.blue = rgb[2]; }
        couleurs.push(c);
    }
    if (!couleurs.length) { var c0 = new GrayColor(); c0.gray = 70; couleurs.push(c0); }

    function rnd(a, b) { return a + Math.random() * (b - a); }
    var ab = doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;
    var calque = doc.layers.add(); calque.name = "Formes aléatoires";
    var cols = Math.ceil(Math.sqrt(nb)), cellW = (ab[2] - ab[0]) / cols, cellH = (ab[1] - ab[3]) / Math.ceil(nb / cols);

    function blob(cx, cy, r, n) {
        var pts = [];
        for (var i = 0; i < n; i++) {
            var a = i / n * Math.PI * 2 + rnd(-0.2, 0.2) / n * Math.PI * 2, rr = r * (1 + rnd(-irr, irr));
            pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
        }
        var p = calque.pathItems.add(); p.setEntirePath(pts); p.closed = true;
        for (var i = 0; i < n; i++) { // Catmull-Rom -> Bézier
            var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
            var tx = (p2[0] - p0[0]) / 6, ty = (p2[1] - p0[1]) / 6, q = p.pathPoints[i];
            q.rightDirection = [p1[0] + tx, p1[1] + ty]; q.leftDirection = [p1[0] - tx, p1[1] - ty]; q.pointType = PointType.SMOOTH;
        }
        return p;
    }
    function etoile(cx, cy, r, n) {
        var pts = [], ri = r * rnd(0.35, 0.6), rot = rnd(0, Math.PI * 2);
        for (var i = 0; i < n * 2; i++) {
            var a = rot + i / (n * 2) * Math.PI * 2, rr = (i % 2 ? ri : r) * (1 + rnd(-irr, irr) / 2);
            pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
        }
        var p = calque.pathItems.add(); p.setEntirePath(pts); p.closed = true; return p;
    }
    function polygone(cx, cy, r, n) {
        var angles = [];
        for (var i = 0; i < n; i++) angles.push(rnd(0, Math.PI * 2));
        angles.sort(function (a, b) { return a - b; });
        var pts = [];
        for (var i = 0; i < n; i++) { var rr = r * (1 + rnd(-irr, irr)); pts.push([cx + Math.cos(angles[i]) * rr, cy + Math.sin(angles[i]) * rr]); }
        var p = calque.pathItems.add(); p.setEntirePath(pts); p.closed = true; return p;
    }
    var types = [blob, etoile, polygone];
    for (var i = 0; i < nb; i++) {
        var taille = rnd(tMin, tMax), r = taille / 2, cx, cy;
        if (rAlea.value) { cx = rnd(ab[0] + r, ab[2] - r); cy = rnd(ab[3] + r, ab[1] - r); }
        else { r = Math.min(r, Math.min(cellW, cellH) * 0.4); cx = ab[0] + (i % cols + 0.5) * cellW; cy = ab[1] - (Math.floor(i / cols) + 0.5) * cellH; }
        var f = dd.selection.index < 3 ? types[dd.selection.index] : types[Math.floor(Math.random() * 3)];
        var p = f(cx, cy, r, Math.floor(rnd(pMin, pMax + 1)));
        p.filled = true; p.stroked = false; p.fillColor = couleurs[Math.floor(Math.random() * couleurs.length)];
    }
})();
