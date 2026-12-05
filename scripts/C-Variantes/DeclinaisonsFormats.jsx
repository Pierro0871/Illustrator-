// Déclinaisons de formats : adapte un visuel à plusieurs formats (réseaux sociaux, print...)
// sur de nouveaux plans de travail. L'original n'est pas modifié.
#target illustrator
(function () {
    if (!app.documents.length) { alert("Aucun document ouvert."); return; }
    var doc = app.activeDocument, MM = 2.834645669;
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
    var formats = [
        ["Carré 1080 × 1080 (Instagram)", 1080, 1080], ["Portrait 1080 × 1350 (Instagram)", 1080, 1350],
        ["Story 1080 × 1920", 1080, 1920], ["Paysage 1920 × 1080", 1920, 1080],
        ["Bannière 1500 × 500 (X / Twitter)", 1500, 500], ["Couverture 1584 × 396 (LinkedIn)", 1584, 396],
        ["A4 portrait", 210 * MM, 297 * MM], ["A4 paysage", 297 * MM, 210 * MM], ["A5 portrait", 148 * MM, 210 * MM],
        ["Carte de visite 85 × 55", 85 * MM, 55 * MM]];
    var w = new Window("dialog", "Déclinaisons de formats");
    w.alignChildren = "fill";
    var ddPlan = choisirPlan(w);
    var pF = w.add("panel", undefined, "Formats"); pF.alignChildren = "left";
    var cbs = [];
    for (var i = 0; i < formats.length; i++) { var cb = pF.add("checkbox", undefined, formats[i][0]); cb.value = i < 4; cbs.push(cb); }
    var gP = pF.add("group"); var cbPerso = gP.add("checkbox", undefined, "Perso (px) :");
    var eW = gP.add("edittext", undefined, "1200"); eW.characters = 5; gP.add("statictext", undefined, "×");
    var eH = gP.add("edittext", undefined, "628"); eH.characters = 5;
    var gA = w.add("group"); gA.add("statictext", undefined, "Ajustement :");
    var rCont = gA.add("radiobutton", undefined, "Tout visible"); rCont.value = true;
    gA.add("radiobutton", undefined, "Remplir (rogné)");
    var eMarge = (function () { var g = w.add("group"); g.add("statictext", undefined, "Marge (%) :"); var e = g.add("edittext", undefined, "5"); e.characters = 4; return e; })();
    var cbFond = w.add("checkbox", undefined, "Étirer le fond (objet qui couvre tout le plan d'origine)"); cbFond.value = true;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Créer", { name: "ok" });
    if (w.show() !== 1) return;

    var choisis = [];
    for (var i = 0; i < cbs.length; i++) if (cbs[i].value) choisis.push(formats[i]);
    if (cbPerso.value) choisis.push(["Perso " + eW.text + "×" + eH.text, parseFloat(eW.text) || 1200, parseFloat(eH.text) || 628]);
    if (!choisis.length) return;
    var idx = ddPlan.selection.index, base = doc.artboards[idx].name, marge = (parseFloat(eMarge.text) || 0) / 100;

    for (var f = 0; f < choisis.length; f++) {
        var F = choisis[f], res = dupliquerPlan(idx, base + " — " + F[0], F[1], F[2]);
        var a = res.plan.artboardRect, s = res.source, sw = s[2] - s[0], sh = s[1] - s[3];
        var fond = null, reste = [];
        for (var i = 0; i < res.copies.length; i++) {
            var b = res.copies[i].geometricBounds;
            if (cbFond.value && !fond && b[0] <= s[0] + 1 && b[1] >= s[1] - 1 && b[2] >= s[2] - 1 && b[3] <= s[3] + 1) fond = res.copies[i]; else reste.push(res.copies[i]);
        }
        if (fond) { fond.resize(F[1] / sw * 100, F[2] / sh * 100); var fb = fond.geometricBounds; fond.translate(a[0] - fb[0], a[1] - fb[1]); }
        if (!reste.length) continue;
        var grp = doc.activeLayer.groupItems.add();
        for (var i = 0; i < reste.length; i++) reste[i].move(grp, ElementPlacement.PLACEATEND);
        if (fond) grp.move(fond, ElementPlacement.PLACEBEFORE);
        var W = F[1] * (1 - 2 * marge), H = F[2] * (1 - 2 * marge);
        var refW = fond ? sw : grp.geometricBounds[2] - grp.geometricBounds[0], refH = fond ? sh : grp.geometricBounds[1] - grp.geometricBounds[3];
        var k = rCont.value ? Math.min(W / refW, H / refH) : Math.max(W / refW, H / refH);
        // centre de référence : le plan d'origine si fond, sinon le contenu
        var cxs = fond ? (s[0] + s[2]) / 2 : (grp.geometricBounds[0] + grp.geometricBounds[2]) / 2;
        var cys = fond ? (s[1] + s[3]) / 2 : (grp.geometricBounds[1] + grp.geometricBounds[3]) / 2;
        var gb = grp.geometricBounds, gcx = (gb[0] + gb[2]) / 2, gcy = (gb[1] + gb[3]) / 2;
        grp.resize(k * 100, k * 100, true, true, true, true, k * 100);
        gb = grp.geometricBounds;
        var ncx = (gb[0] + gb[2]) / 2, ncy = (gb[1] + gb[3]) / 2;
        grp.translate((a[0] + a[2]) / 2 + (gcx - cxs) * k - ncx, (a[1] + a[3]) / 2 + (gcy - cys) * k - ncy);
        if (!rCont.value) {
            var clip = grp.pathItems.rectangle(a[1], a[0], a[2] - a[0], a[1] - a[3]);
            clip.move(grp, ElementPlacement.PLACEATBEGINNING); grp.clipped = true; clip.clipping = true;
        }
    }
    alert(choisis.length + " format(s) créé(s) à droite des plans de travail.\nVérifiez les textes et marges de chaque version.");
})();
