// Prépare des tracés pour la découpe (laser, plotter, vinyle) :
// vectorise les textes, retire les fonds, applique un contour de coupe, supprime les doublons, calcule la longueur.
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
    if (!app.documents.length) { alert("Aucun document ouvert."); return; }
    var doc = app.activeDocument;

    var w = new Window("dialog", "Préparation découpe");
    w.alignChildren = "left";
    var gP = w.add("group"); gP.add("statictext", undefined, "Portée :");
    var rSel = gP.add("radiobutton", undefined, "Sélection"); var rDoc = gP.add("radiobutton", undefined, "Tout le document");
    if (doc.selection.length) rSel.value = true; else rDoc.value = true;
    var cbTxt = w.add("checkbox", undefined, "Vectoriser les textes"); cbTxt.value = true;
    var cbFond = w.add("checkbox", undefined, "Supprimer les remplissages"); cbFond.value = true;
    var gC = w.add("group"); gC.add("statictext", undefined, "Contour :");
    var ddC = gC.add("dropdownlist", undefined, ["Ton direct « CutContour » (magenta)", "Rouge pur", "Ne pas changer"]); ddC.selection = 0;
    var gE = w.add("group"); gE.add("statictext", undefined, "Épaisseur (pt) :");
    var eE = gE.add("edittext", undefined, "0,25"); eE.characters = 5;
    var cbDbl = w.add("checkbox", undefined, "Supprimer les tracés en double (superposés)"); cbDbl.value = true;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Préparer", { name: "ok" });
    if (w.show() !== 1) return;
    sauvegardeAuto("Decoupe");

    // 1. Textes -> contours
    function collecterTextes(items, out) {
        for (var i = 0; i < items.length; i++) {
            if (items[i].typename === "TextFrame") out.push(items[i]);
            else if (items[i].typename === "GroupItem") collecterTextes(items[i].pageItems, out);
        }
    }
    var racines = [];
    if (rSel.value) for (var i = 0; i < doc.selection.length; i++) racines.push(doc.selection[i]);
    if (cbTxt.value) {
        var tfs = [];
        if (rDoc.value) for (var i = 0; i < doc.textFrames.length; i++) tfs.push(doc.textFrames[i]); else collecterTextes(racines, tfs);
        for (var i = 0; i < tfs.length; i++) {
            try {
                var grp = tfs[i].createOutline();
                for (var k = 0; k < racines.length; k++) if (racines[k] === tfs[i]) racines[k] = grp;
            } catch (e) {}
        }
    }
    // 2. Tracés concernés
    var paths = [];
    function collecter(items) {
        for (var i = 0; i < items.length; i++) {
            var it = items[i];
            if (it.typename === "PathItem") paths.push(it);
            else if (it.typename === "GroupItem") collecter(it.pageItems);
            else if (it.typename === "CompoundPathItem") collecter(it.pathItems);
        }
    }
    if (rDoc.value) for (var i = 0; i < doc.pathItems.length; i++) paths.push(doc.pathItems[i]); else collecter(racines);

    // 3. Couleur de coupe
    var couleur = null;
    if (ddC.selection.index === 0) {
        var sp; try { sp = doc.spots.getByName("CutContour"); } catch (e) {
            sp = doc.spots.add(); sp.name = "CutContour"; sp.colorType = ColorModel.SPOT;
            if (doc.documentColorSpace === DocumentColorSpace.CMYK) { var c = new CMYKColor(); c.magenta = 100; sp.color = c; }
            else { var r = new RGBColor(); r.red = 255; r.blue = 255; sp.color = r; }
        }
        couleur = new SpotColor(); couleur.spot = sp; couleur.tint = 100;
    } else if (ddC.selection.index === 1) {
        if (doc.documentColorSpace === DocumentColorSpace.CMYK) { couleur = new CMYKColor(); couleur.magenta = 100; couleur.yellow = 100; }
        else { couleur = new RGBColor(); couleur.red = 255; }
    }
    var ep = parseFloat(eE.text.replace(",", ".")) || 0.25;

    // 4. Doublons, styles, longueur
    var vus = {}, doublons = 0, total = 0, nb = 0;
    for (var i = 0; i < paths.length; i++) {
        var p = paths[i];
        try {
            if (p.guides || p.clipping) continue;
            if (cbDbl.value) {
                var b = p.geometricBounds, k = Math.round(b[0] * 10) + "|" + Math.round(b[1] * 10) + "|" + Math.round(b[2] * 10) + "|" + Math.round(b[3] * 10) + "|" + p.pathPoints.length;
                if (vus[k]) { p.remove(); doublons++; continue; }
                vus[k] = true;
            }
            if (cbFond.value) p.filled = false;
            if (couleur) { p.stroked = true; p.strokeColor = couleur; p.strokeWidth = ep; }
            total += p.length; nb++;
        } catch (e) {}
    }
    var mm = total / 2.834645669;
    alert("Prêt pour la découpe.\n\n" + nb + " tracé(s)\n" + doublons + " doublon(s) supprimé(s)\n" +
          "Longueur de coupe totale : " + (mm / 1000).toFixed(2).replace(".", ",") + " m (" + Math.round(mm) + " mm)");
})();
