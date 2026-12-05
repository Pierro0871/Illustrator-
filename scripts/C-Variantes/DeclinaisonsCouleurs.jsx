// Déclinaisons de couleurs : copie un plan de travail une fois par palette et le recolore.
// Les couleurs sont associées par luminosité (la plus claire -> la plus claire de la palette...).
#target illustrator
(function () {
    if (!app.documents.length) { alert("Aucun document ouvert."); return; }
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
    // --- Copie d'un plan de travail et recoloration ---
    // Duplique le contenu du plan « index » sur un nouveau plan (largeur/hauteur optionnelles), à droite de tous les plans.
    function dupliquerPlan(index, nom, largeur, hauteur) {
        var src = doc.artboards[index], r = src.artboardRect, maxR = -Infinity;
        for (var i = 0; i < doc.artboards.length; i++) maxR = Math.max(maxR, doc.artboards[i].artboardRect[2]);
        var W = largeur || (r[2] - r[0]), H = hauteur || (r[1] - r[3]);
        var L = maxR + 40, T = r[1];
        doc.artboards.setActiveArtboardIndex(index);
        doc.selection = null; doc.selectObjectsOnActiveArtboard();
        var items = []; for (var i = 0; i < doc.selection.length; i++) items.push(doc.selection[i]);
        doc.selection = null;
        var dx = L - r[0], dy = T - r[1], copies = [];
        for (var i = items.length - 1; i >= 0; i--) { var d = items[i].duplicate(); d.translate(dx, dy); copies.unshift(d); }
        var ab = doc.artboards.add([L, T, L + W, T - H]); ab.name = nom;
        return { plan: ab, copies: copies, source: [r[0] + dx, r[1] + dy, r[2] + dx, r[3] + dy] };
    }
    // Applique fn(couleur) -> nouvelle couleur (ou null) à tous les remplissages, contours et textes.
    function recolorer(items, fn) {
        function c(col) { if (!col || col.typename === "NoColor" || col.typename === "GradientColor" || col.typename === "PatternColor") return null; return fn(col); }
        function chemin(p) {
            try { if (p.filled) { var n = c(p.fillColor); if (n) p.fillColor = n; } } catch (e) {}
            try { if (p.stroked) { var n2 = c(p.strokeColor); if (n2) p.strokeColor = n2; } } catch (e) {}
        }
        for (var i = 0; i < items.length; i++) {
            var it = items[i];
            if (it.typename === "GroupItem") recolorer(it.pageItems, fn);
            else if (it.typename === "CompoundPathItem") { for (var k = 0; k < it.pathItems.length; k++) chemin(it.pathItems[k]); }
            else if (it.typename === "PathItem") chemin(it);
            else if (it.typename === "TextFrame") {
                var rs = it.textRanges;
                for (var j = 0; j < rs.length; j++) {
                    try { var ca = rs[j].characterAttributes, n = c(ca.fillColor); if (n) ca.fillColor = n; var n3 = c(ca.strokeColor); if (n3) ca.strokeColor = n3; } catch (e) {}
                }
            }
        }
    }
    function choisirPlan(w) {
        var g = w.add("group"); g.add("statictext", undefined, "Plan de travail :");
        var noms = []; for (var i = 0; i < doc.artboards.length; i++) noms.push((i + 1) + ". " + doc.artboards[i].name);
        var dd = g.add("dropdownlist", undefined, noms); dd.selection = doc.artboards.getActiveArtboardIndex(); return dd;
    }
    function lum(rgb) { return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255; }
    function rgbVersHsl(r) {
        var R = r[0] / 255, G = r[1] / 255, B = r[2] / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), h = 0, s = 0, l = (mx + mn) / 2;
        if (mx !== mn) {
            var d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
            h = mx === R ? (G - B) / d + (G < B ? 6 : 0) : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; h /= 6;
        }
        return [h, s, l];
    }
    function hslVersRgb(h, s, l) {
        function f(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; }
        if (s === 0) return [l * 255, l * 255, l * 255];
        var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
        return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255];
    }
    // --- fin ---
    var w = new Window("dialog", "Déclinaisons de couleurs");
    w.alignChildren = "fill";
    var ddPlan = choisirPlan(w);
    w.add("statictext", undefined, "Une palette par ligne (nom: couleurs HEX) :");
    var eP = w.add("edittext", undefined,
        "Océan: #03045E #0077B6 #00B4D8 #90E0EF #CAF0F8\nCoucher de soleil: #3D0C02 #9E2A2B #E09F3E #FFD6A5 #FFF3E0\nForêt: #1B4332 #2D6A4F #52B788 #B7E4C7 #F1FAEE\nPastel: #6D6875 #B5838D #E5989B #FFB4A2 #FFCDB2",
        { multiline: true }); eP.preferredSize = [460, 110];
    var cbBlanc = w.add("checkbox", undefined, "Ne pas changer le blanc et le noir purs"); cbBlanc.value = true;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Créer les déclinaisons", { name: "ok" });
    if (w.show() !== 1) return;

    var palettes = [], lignes = eP.text.split(/[\r\n]+/);
    for (var i = 0; i < lignes.length; i++) {
        var nom = lignes[i].indexOf(":") > 0 ? lignes[i].split(":")[0] : "Palette " + (i + 1), cols = [], re = /#?([0-9a-fA-F]{6})/g, m;
        while ((m = re.exec(lignes[i]))) cols.push(fromHex(m[1]));
        if (cols.length) { cols.sort(function (a, b) { return lum(a) - lum(b); }); palettes.push({ nom: nom, cols: cols }); }
    }
    if (!palettes.length) { alert("Aucune palette valide."); return; }

    var idx = ddPlan.selection.index, base = doc.artboards[idx].name;
    for (var p = 0; p < palettes.length; p++) {
        var res = dupliquerPlan(idx, base + " — " + palettes[p].nom);
        // Couleurs présentes, triées par luminosité
        var presentes = [], vues = {};
        recolorer(res.copies, function (c) { var r = toRGB(c); if (r) { var h = hex(r); if (!vues[h]) { vues[h] = true; presentes.push({ h: h, l: lum(r) }); } } return null; });
        presentes.sort(function (a, b) { return a.l - b.l; });
        var correspondance = {}, pal = palettes[p].cols;
        for (var i = 0; i < presentes.length; i++) {
            var k = presentes.length === 1 ? Math.floor(pal.length / 2) : Math.round(i / (presentes.length - 1) * (pal.length - 1));
            correspondance[presentes[i].h] = pal[k];
        }
        recolorer(res.copies, function (c) {
            var r = toRGB(c); if (!r) return null; var h = hex(r);
            if (cbBlanc.value && (h === "#FFFFFF" || h === "#000000")) return null;
            return correspondance[h] ? makeColor(correspondance[h]) : null;
        });
    }
    alert(palettes.length + " déclinaison(s) créée(s) à droite des plans de travail.");
})();
