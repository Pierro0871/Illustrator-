// Extrait les couleurs de la sélection : nuances + planche avec HEX / RVB / CMJN.
#target illustrator
(function () {
    if (!app.documents.length || !app.activeDocument.selection.length) { alert("Sélectionnez des objets."); return; }
    var doc = app.activeDocument;
    // --- utilitaires couleur ---
    function toRGB(c) {
        switch (c.typename) {
            case "RGBColor": return [c.red, c.green, c.blue];
            case "CMYKColor": return app.convertSampleColor(ImageColorSpace.CMYK, [c.cyan, c.magenta, c.yellow, c.black], ImageColorSpace.RGB, ColorConvertPurpose.defaultpurpose);
            case "GrayColor": var v = 255 * (1 - c.gray / 100); return [v, v, v];
            case "SpotColor":
                var base = toRGB(c.spot.color); if (!base) return null;
                for (var i = 0; i < 3; i++) base[i] = 255 - (255 - base[i]) * c.tint / 100;
                return base;
        }
        return null;
    }
    function toCMYK(rgb) { return app.convertSampleColor(ImageColorSpace.RGB, rgb, ImageColorSpace.CMYK, ColorConvertPurpose.defaultpurpose); }
    function makeColor(rgb) {
        if (app.activeDocument.documentColorSpace === DocumentColorSpace.CMYK) {
            var k = toCMYK(rgb), c = new CMYKColor();
            c.cyan = k[0]; c.magenta = k[1]; c.yellow = k[2]; c.black = k[3]; return c;
        }
        var r = new RGBColor(); r.red = rgb[0]; r.green = rgb[1]; r.blue = rgb[2]; return r;
    }
    function hex(rgb) {
        var s = "#";
        for (var i = 0; i < 3; i++) { var h = Math.round(Math.max(0, Math.min(255, rgb[i]))).toString(16); s += (h.length < 2 ? "0" : "") + h; }
        return s.toUpperCase();
    }
    function fromHex(h) { h = h.replace("#", ""); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
    function dist(a, b) { return Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2) + Math.pow(a[2] - b[2], 2)); }
    // Parcourt récursivement des objets et appelle fn(item) sur chaque tracé / texte.
    function feuilles(items, fn) {
        for (var i = 0; i < items.length; i++) {
            var it = items[i];
            if (it.typename === "GroupItem") feuilles(it.pageItems, fn);
            else if (it.typename === "CompoundPathItem") { if (it.pathItems.length) fn(it.pathItems[0], it); }
            else if (it.typename === "PathItem" || it.typename === "TextFrame") fn(it, it);
        }
    }
    // --- fin utilitaires ---
    var w = new Window("dialog", "Extracteur de palette");
    w.alignChildren = "left";
    var cbContours = w.add("checkbox", undefined, "Inclure les contours"); cbContours.value = true;
    var cbNuances = w.add("checkbox", undefined, "Ajouter au panneau Nuances (groupe)"); cbNuances.value = true;
    var cbPlanche = w.add("checkbox", undefined, "Créer une planche à droite du plan de travail"); cbPlanche.value = true;
    var cbTri = w.add("checkbox", undefined, "Trier du clair au foncé"); cbTri.value = true;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Extraire", { name: "ok" });
    if (w.show() !== 1) return;

    var vues = {}, couleurs = [];
    function ajouter(c) {
        var rgb = toRGB(c); if (!rgb) return;
        var k = c.typename === "SpotColor" ? "spot:" + c.spot.name + c.tint : hex(rgb);
        if (vues[k]) return; vues[k] = true;
        couleurs.push({ color: c, rgb: rgb });
    }
    feuilles(doc.selection, function (it) {
        if (it.typename === "TextFrame") {
            var rs = it.textRanges;
            for (var j = 0; j < rs.length; j++) {
                ajouter(rs[j].characterAttributes.fillColor);
                if (cbContours.value) ajouter(rs[j].characterAttributes.strokeColor);
            }
        } else {
            if (it.filled) ajouter(it.fillColor);
            if (cbContours.value && it.stroked) ajouter(it.strokeColor);
        }
    });
    if (!couleurs.length) { alert("Aucune couleur unie trouvée."); return; }
    function lum(r) { return 0.299 * r[0] + 0.587 * r[1] + 0.114 * r[2]; }
    if (cbTri.value) couleurs.sort(function (a, b) { return lum(b.rgb) - lum(a.rgb); });

    if (cbNuances.value) {
        var grp = doc.swatchGroups.add(); grp.name = "Palette extraite";
        for (var i = 0; i < couleurs.length; i++) {
            if (couleurs[i].color.typename === "SpotColor") continue;
            var s = doc.swatches.add(); s.name = hex(couleurs[i].rgb); s.color = couleurs[i].color;
            grp.addSwatch(s);
        }
    }
    if (cbPlanche.value) {
        var calque = doc.layers.add(); calque.name = "Palette";
        var ab = doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;
        var x0 = ab[2] + 40, y0 = ab[1], taille = 60, cols = 6, noir = makeColor([0, 0, 0]);
        for (var i = 0; i < couleurs.length; i++) {
            var c = couleurs[i], x = x0 + (i % cols) * (taille + 20), y = y0 - Math.floor(i / cols) * (taille + 60);
            var rect = calque.pathItems.rectangle(y, x, taille, taille);
            rect.fillColor = c.color; rect.stroked = true; rect.strokeWidth = 0.25; rect.strokeColor = noir;
            var cm = c.color.typename === "CMYKColor" ? [c.color.cyan, c.color.magenta, c.color.yellow, c.color.black] : toCMYK(c.rgb);
            for (var k = 0; k < 4; k++) cm[k] = Math.round(cm[k]);
            var txt = hex(c.rgb) + "\rRVB " + Math.round(c.rgb[0]) + " " + Math.round(c.rgb[1]) + " " + Math.round(c.rgb[2]) + "\rCMJN " + cm.join(" ");
            if (c.color.typename === "SpotColor") txt = c.color.spot.name + "\r" + txt;
            var tf = calque.textFrames.pointText([x, y - taille - 10]);
            tf.contents = txt;
            tf.textRange.characterAttributes.size = 7;
            tf.textRange.characterAttributes.fillColor = noir;
        }
    }
    alert(couleurs.length + " couleur(s) extraite(s).");
})();
