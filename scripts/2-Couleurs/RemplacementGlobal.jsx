// Remplace une couleur par une autre dans tout le document.
// Sélectionnez 2 objets : leurs couleurs de fond servent de modèle.
#target illustrator
(function () {
    // Sauvegarde automatique (réglages : B-Controle > SauvegardeAuto)
    function sauvegardeAuto(raison) {
        try {
            var fp = new File(Folder.userData + "/MesOutilsIllustrator/sauvegarde-auto.txt");
            if (!fp.exists || !app.documents.length) return;
            fp.encoding = "UTF-8"; fp.open("r"); var txt = fp.read(); fp.close();
            if (!/actif=1/.test(txt)) return;
            var d = app.activeDocument; if (d.path == "") return;
            if (/enregistrer=1/.test(txt) && !d.saved) d.save();
            var m = txt.match(/dossier=(.*)/), max = parseInt((txt.match(/max=(\d+)/) || [0, 10])[1], 10);
            var dos = new Folder(m && m[1] ? m[1] : d.path + "/Sauvegardes auto"); if (!dos.exists) dos.create();
            var base = d.name.replace(/\.[^.]+$/, ""), ext = (d.name.match(/\.[^.]+$/) || [".ai"])[0], t = new Date();
            function p2(n) { return n < 10 ? "0" + n : n; }
            var stamp = t.getFullYear() + "-" + p2(t.getMonth() + 1) + "-" + p2(t.getDate()) + "_" + p2(t.getHours()) + "h" + p2(t.getMinutes()) + "m" + p2(t.getSeconds());
            new File(d.fullName).copy(new File(dos + "/" + base + "_" + stamp + "_" + raison.replace(/[^\w-]/g, "") + ext));
            var olds = dos.getFiles(function (f) { return f instanceof File && decodeURI(f.name).indexOf(base + "_20") === 0; });
            olds.sort(function (a, b) { return a.name < b.name ? -1 : 1; });
            for (var i = 0; i < olds.length - max; i++) olds[i].remove();
        } catch (e) {}
    }
    if (!app.documents.length || app.activeDocument.selection.length !== 2) {
        alert("Sélectionnez exactement 2 objets :\n- un avec la couleur à remplacer\n- un avec la nouvelle couleur"); return;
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
        if (it.filled) return it.fillColor;
        return it.stroked ? it.strokeColor : null;
    }
    function decrire(c) { var r = toRGB(c); return r ? (c.typename === "SpotColor" ? c.spot.name + " " : "") + hex(r) : "(non gérée)"; }
    var src = fondDe(doc.selection[1]), dst = fondDe(doc.selection[0]);
    if (!src || !dst || !toRGB(src)) { alert("Les objets doivent avoir une couleur unie."); return; }

    var w = new Window("dialog", "Remplacement global");
    w.alignChildren = "left";
    var tSrc = w.add("statictext", undefined, ""); tSrc.preferredSize.width = 300;
    var tDst = w.add("statictext", undefined, ""); tDst.preferredSize.width = 300;
    function maj() { tSrc.text = "Couleur à remplacer : " + decrire(src); tDst.text = "Nouvelle couleur : " + decrire(dst); }
    maj();
    w.add("button", undefined, "⇅ Inverser").onClick = function () { var t = src; src = dst; dst = t; maj(); };
    var gT = w.add("group"); gT.add("statictext", undefined, "Tolérance :");
    var sl = gT.add("slider", undefined, 0, 0, 100); sl.preferredSize.width = 180;
    var tv = gT.add("statictext", undefined, "0  "); sl.onChanging = function () { tv.text = Math.round(sl.value); };
    var cbF = w.add("checkbox", undefined, "Remplissages"); cbF.value = true;
    var cbS = w.add("checkbox", undefined, "Contours"); cbS.value = true;
    var cbT = w.add("checkbox", undefined, "Textes"); cbT.value = true;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Remplacer", { name: "ok" });
    if (w.show() !== 1) return;
    sauvegardeAuto("RemplacementCouleur");

    var srcRGB = toRGB(src), tol = Math.max(1, sl.value * 4.41);
    function correspond(c) {
        if (src.typename === "SpotColor" || c.typename === "SpotColor")
            return c.typename === src.typename && c.spot.name === src.spot.name && Math.abs(c.tint - src.tint) <= sl.value;
        var r = toRGB(c); return r && dist(r, srcRGB) <= tol;
    }
    var n = 0;
    for (var i = 0; i < doc.pathItems.length; i++) {
        var p = doc.pathItems[i];
        try {
            if (cbF.value && p.filled && correspond(p.fillColor)) { p.fillColor = dst; n++; }
            if (cbS.value && p.stroked && correspond(p.strokeColor)) { p.strokeColor = dst; n++; }
        } catch (e) {}
    }
    if (cbT.value) for (var i = 0; i < doc.textFrames.length; i++) {
        var rs = doc.textFrames[i].textRanges;
        for (var j = 0; j < rs.length; j++) {
            var ca = rs[j].characterAttributes;
            try {
                if (cbF.value && correspond(ca.fillColor)) { ca.fillColor = dst; n++; }
                if (cbS.value && correspond(ca.strokeColor)) { ca.strokeColor = dst; n++; }
            } catch (e) {}
        }
    }
    alert(n + " remplacement(s).");
})();
