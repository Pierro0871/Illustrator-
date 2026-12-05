// Recolore aléatoirement la sélection à partir d'une palette.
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
    var w = new Window("dialog", "Variantes aléatoires");
    w.alignChildren = "fill";
    var rPal = w.add("radiobutton", undefined, "Palette HEX ci-dessous :"); rPal.value = true;
    var ePal = w.add("edittext", undefined, "#E63946, #F1FAEE, #A8DADC, #457B9D, #1D3557", { multiline: true });
    ePal.preferredSize = [320, 50];
    var rMel = w.add("radiobutton", undefined, "Mélanger les couleurs déjà présentes dans la sélection");
    var rAlea = w.add("radiobutton", undefined, "Couleurs totalement aléatoires");
    var cbF = w.add("checkbox", undefined, "Remplissages"); cbF.value = true;
    var cbS = w.add("checkbox", undefined, "Contours"); cbS.value = false;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Recolorer", { name: "ok" });
    if (w.show() !== 1) return;

    var cibles = [];
    feuilles(doc.selection, function (it, parent) { cibles.push({ it: it, parent: parent }); });
    var palette = [];
    if (rPal.value) {
        var re = /#?([0-9a-fA-F]{6})/g, m;
        while ((m = re.exec(ePal.text))) palette.push(makeColor(fromHex(m[1])));
        if (!palette.length) { alert("Aucune couleur HEX valide."); return; }
    } else if (rMel.value) {
        for (var i = 0; i < cibles.length; i++) {
            var it = cibles[i].it;
            var c = it.typename === "TextFrame" ? it.textRange.characterAttributes.fillColor : (it.filled ? it.fillColor : null);
            if (c && c.typename !== "NoColor") palette.push(c);
        }
        if (!palette.length) { alert("Aucune couleur à mélanger."); return; }
    }
    function tirer() {
        if (rAlea.value) return makeColor([Math.random() * 255, Math.random() * 255, Math.random() * 255]);
        return palette[Math.floor(Math.random() * palette.length)];
    }
    function appliquer(p, c) {
        if (cbF.value) p.fillColor = c;
        if (cbS.value && p.stroked) p.strokeColor = c;
    }
    for (var i = 0; i < cibles.length; i++) {
        var it = cibles[i].it, par = cibles[i].parent, c = tirer();
        try {
            if (it.typename === "TextFrame") {
                if (cbF.value) it.textRange.characterAttributes.fillColor = c;
                if (cbS.value) it.textRange.characterAttributes.strokeColor = c;
            } else if (par.typename === "CompoundPathItem") {
                for (var k = 0; k < par.pathItems.length; k++) appliquer(par.pathItems[k], c);
            } else appliquer(it, c);
        } catch (e) {}
    }
})();
