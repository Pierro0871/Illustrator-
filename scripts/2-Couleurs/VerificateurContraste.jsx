// Contraste WCAG entre 2 objets : l'objet du dessus (texte) et celui du dessous (fond).
#target illustrator
(function () {
    if (!app.documents.length || app.activeDocument.selection.length !== 2) {
        alert("Sélectionnez 2 objets : le texte (au-dessus) et le fond (en dessous)."); return;
    }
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
    function fondDe(it) {
        if (it.typename === "TextFrame") return it.textRange.characterAttributes.fillColor;
        if (it.typename === "GroupItem") return it.pageItems.length ? fondDe(it.pageItems[0]) : null;
        if (it.typename === "CompoundPathItem") return it.pathItems.length ? fondDe(it.pathItems[0]) : null;
        return it.filled ? it.fillColor : null;
    }
    var avant = doc.selection[0], arriere = doc.selection[1];
    var a = fondDe(avant), b = fondDe(arriere);
    var ra = a && toRGB(a), rb = b && toRGB(b);
    if (!ra || !rb) { alert("Les deux objets doivent avoir un fond de couleur unie."); return; }

    function lumRel(rgb) {
        var v = [];
        for (var i = 0; i < 3; i++) { var c = rgb[i] / 255; v.push(c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)); }
        return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
    }
    var l1 = lumRel(ra), l2 = lumRel(rb);
    var ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    function ok(seuil) { return ratio >= seuil ? "✔ OK" : "✘ insuffisant"; }

    var info = "";
    if (avant.typename === "TextFrame") {
        var t = avant.textRange.characterAttributes.size;
        info = "\nTaille du texte : " + Math.round(t * 10) / 10 + " pt" + (t >= 18 ? " (grand texte)" : "") + "\n";
    }
    alert("Contraste : " + ratio.toFixed(2).replace(".", ",") + " : 1\n" +
          "Texte " + hex(ra) + " / fond " + hex(rb) + "\n" + info +
          "\nAA texte normal (4,5) : " + ok(4.5) +
          "\nAA grand texte (3) : " + ok(3) +
          "\nAAA texte normal (7) : " + ok(7) +
          "\nAAA grand texte (4,5) : " + ok(4.5));
})();
