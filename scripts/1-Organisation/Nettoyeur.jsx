// Nettoyeur de document : calques vides, points isolés, textes vides,
// objets masqués, nuances et symboles inutilisés.
#target illustrator
(function () {
    if (!app.documents.length) { alert("Aucun document ouvert."); return; }
    var doc = app.activeDocument;

    var w = new Window("dialog", "Nettoyeur de document");
    w.alignChildren = "left";
    var cbPoints = w.add("checkbox", undefined, "Points isolés"); cbPoints.value = true;
    var cbTextes = w.add("checkbox", undefined, "Textes vides"); cbTextes.value = true;
    var cbMasques = w.add("checkbox", undefined, "Objets masqués"); cbMasques.value = false;
    var cbNuances = w.add("checkbox", undefined, "Nuances inutilisées"); cbNuances.value = true;
    var cbSymboles = w.add("checkbox", undefined, "Symboles inutilisés"); cbSymboles.value = true;
    var cbCalques = w.add("checkbox", undefined, "Calques vides"); cbCalques.value = true;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Nettoyer", { name: "ok" });
    if (w.show() !== 1) return;

    function toArray(col) { var a = []; for (var i = 0; i < col.length; i++) a.push(col[i]); return a; }
    function removeAll(arr) { var n = 0; for (var i = arr.length - 1; i >= 0; i--) { try { arr[i].remove(); n++; } catch (e) {} } return n; }
    var rapport = [];

    if (cbPoints.value) {
        var pts = [], paths = toArray(doc.pathItems);
        for (var i = 0; i < paths.length; i++) if (paths[i].pathPoints.length < 2) pts.push(paths[i]);
        rapport.push("Points isolés : " + removeAll(pts));
    }
    if (cbTextes.value) {
        var vides = [], tfs = toArray(doc.textFrames);
        for (var i = 0; i < tfs.length; i++) if (/^\s*$/.test(tfs[i].contents)) vides.push(tfs[i]);
        rapport.push("Textes vides : " + removeAll(vides));
    }
    if (cbMasques.value) {
        var caches = [], items = toArray(doc.pageItems);
        for (var i = 0; i < items.length; i++) if (items[i].hidden) caches.push(items[i]);
        rapport.push("Objets masqués : " + removeAll(caches));
    }
    if (cbSymboles.value) {
        var utilises = {};
        for (var i = 0; i < doc.symbolItems.length; i++) utilises[doc.symbolItems[i].symbol.name] = true;
        var n = 0;
        for (var i = doc.symbols.length - 1; i >= 0; i--) {
            if (!utilises[doc.symbols[i].name]) { try { doc.symbols[i].remove(); n++; } catch (e) {} }
        }
        rapport.push("Symboles : " + n);
    }
    if (cbNuances.value) {
        var used = {};
        function key(c) {
            switch (c.typename) {
                case "RGBColor": return "rgb" + Math.round(c.red) + "," + Math.round(c.green) + "," + Math.round(c.blue);
                case "CMYKColor": return "cmyk" + Math.round(c.cyan) + "," + Math.round(c.magenta) + "," + Math.round(c.yellow) + "," + Math.round(c.black);
                case "GrayColor": return "gray" + Math.round(c.gray);
                case "SpotColor": return "spot" + c.spot.name;
                case "GradientColor":
                    var st = c.gradient.gradientStops;
                    for (var k = 0; k < st.length; k++) mark(st[k].color);
                    return "grad" + c.gradient.name;
                case "PatternColor": return "pat" + c.pattern.name;
            }
            return null;
        }
        function mark(c) { var k = key(c); if (k) used[k] = true; }
        for (var i = 0; i < doc.pathItems.length; i++) {
            var p = doc.pathItems[i];
            if (p.filled) mark(p.fillColor);
            if (p.stroked) mark(p.strokeColor);
        }
        for (var i = 0; i < doc.textFrames.length; i++) {
            var rs = doc.textFrames[i].textRanges;
            for (var j = 0; j < rs.length; j++) {
                mark(rs[j].characterAttributes.fillColor);
                mark(rs[j].characterAttributes.strokeColor);
            }
        }
        var n = 0;
        for (var i = doc.swatches.length - 1; i >= 0; i--) {
            var s = doc.swatches[i], c = s.color;
            if (c.typename === "NoColor") continue;
            if (c.typename === "SpotColor" && c.spot.colorType === ColorModel.REGISTRATION) continue;
            var k = key(c);
            if (k && !used[k]) { try { s.remove(); n++; } catch (e) {} }
        }
        rapport.push("Nuances : " + n);
    }
    if (cbCalques.value) {
        var nb = 0;
        function nettoyer(layers, racine) {
            for (var i = layers.length - 1; i >= 0; i--) {
                var l = layers[i];
                nettoyer(l.layers, false);
                if (l.pageItems.length === 0 && l.layers.length === 0 && (!racine || doc.layers.length > 1)) {
                    try { l.locked = false; l.remove(); nb++; } catch (e) {}
                }
            }
        }
        nettoyer(doc.layers, true);
        rapport.push("Calques vides : " + nb);
    }
    alert("Nettoyage terminé (Ctrl+Z pour annuler)\n\n" + rapport.join("\n") +
          "\n\nNB : les couleurs utilisées seulement dans des styles graphiques ou symboles ne sont pas détectées.");
})();
