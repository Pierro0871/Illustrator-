// Crée une planche de présentation : tous les plans de travail réduits sur une page,
// avec cadre, ombre, titres et en-tête. Le document d'origine n'est pas modifié.
#target illustrator
(function () {
    if (!app.documents.length) { alert("Aucun document ouvert."); return; }
    var doc = app.activeDocument, MM = 2.834645669;

    var w = new Window("dialog", "Planche de présentation");
    w.alignChildren = "left";
    var gF = w.add("group"); gF.add("statictext", undefined, "Format :");
    var ddF = gF.add("dropdownlist", undefined, ["A4 paysage", "A3 paysage", "A4 portrait", "1920 × 1080 px"]); ddF.selection = 1;
    var gT = w.add("group"); gT.add("statictext", undefined, "Titre :");
    var eT = gT.add("edittext", undefined, doc.name.replace(/\.[^.]+$/, "")); eT.characters = 30;
    var gS = w.add("group"); gS.add("statictext", undefined, "Sous-titre :");
    var d = new Date(), eS = gS.add("edittext", undefined, "Présentation — " + d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear()); eS.characters = 30;
    var cbNoms = w.add("checkbox", undefined, "Afficher le nom de chaque plan"); cbNoms.value = true;
    var cbOmbre = w.add("checkbox", undefined, "Ombre portée"); cbOmbre.value = true;
    var gFd = w.add("group"); gFd.add("statictext", undefined, "Fond (HEX) :");
    var eFond = gFd.add("edittext", undefined, "#EDEDED"); eFond.characters = 8;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Créer", { name: "ok" });
    if (w.show() !== 1) return;

    var formats = [[297, 210, MM], [420, 297, MM], [210, 297, MM], [1920, 1080, 1]];
    var f = formats[ddF.selection.index], PW = f[0] * f[2], PH = f[1] * f[2];
    function rgb(h) { h = h.replace("#", ""); var c = new RGBColor(); c.red = parseInt(h.substr(0, 2), 16) || 0; c.green = parseInt(h.substr(2, 2), 16) || 0; c.blue = parseInt(h.substr(4, 2), 16) || 0; return c; }

    var n = doc.artboards.length, rects = [], contenus = [];
    for (var i = 0; i < n; i++) {
        doc.artboards.setActiveArtboardIndex(i);
        doc.selection = null; doc.selectObjectsOnActiveArtboard();
        var it = []; for (var k = 0; k < doc.selection.length; k++) it.push(doc.selection[k]);
        contenus.push(it); rects.push(doc.artboards[i].artboardRect);
    }
    doc.selection = null;

    var nd = app.documents.add(DocumentColorSpace.RGB, PW, PH);
    var ab = nd.artboards[0].artboardRect, L0 = ab[0], T0 = ab[1];
    var fond = nd.pathItems.rectangle(T0, L0, PW, PH); fond.fillColor = rgb(eFond.text); fond.stroked = false; fond.locked = true;

    var unite = Math.min(PW, PH) / 30, entete = unite * 4, marge = unite * 1.5;
    var titre = nd.textFrames.pointText([L0 + marge, T0 - marge - unite * 1.2]);
    titre.contents = eT.text; titre.textRange.characterAttributes.size = unite * 1.4; titre.textRange.characterAttributes.fillColor = rgb("#222222");
    var st = nd.textFrames.pointText([L0 + marge, T0 - marge - unite * 2.6]);
    st.contents = eS.text; st.textRange.characterAttributes.size = unite * 0.7; st.textRange.characterAttributes.fillColor = rgb("#777777");

    var zoneW = PW - 2 * marge, zoneH = PH - entete - 2 * marge, meilleur = 1, meilleurE = 0;
    for (var c = 1; c <= n; c++) { // nb de colonnes qui maximise la taille des vignettes
        var r = Math.ceil(n / c), e = Infinity;
        for (var i = 0; i < n; i++) {
            var rw = rects[i][2] - rects[i][0], rh = rects[i][1] - rects[i][3];
            e = Math.min(e, Math.min((zoneW / c - marge) / rw, (zoneH / r - marge - unite) / rh));
        }
        if (e > meilleurE) { meilleurE = e; meilleur = c; }
    }
    var cols = meilleur, rangs = Math.ceil(n / cols), cw = zoneW / cols, ch = zoneH / rangs;
    for (var i = 0; i < n; i++) {
        var r = rects[i], rw = r[2] - r[0], rh = r[1] - r[3];
        var grp = nd.groupItems.add();
        var bg = grp.pathItems.rectangle(r[1], r[0], rw, rh); bg.fillColor = rgb("#FFFFFF"); bg.stroked = false;
        for (var k = 0; k < contenus[i].length; k++) { try { contenus[i][k].duplicate(grp, ElementPlacement.PLACEATBEGINNING); } catch (e) {} }
        var clip = grp.pathItems.rectangle(r[1], r[0], rw, rh); clip.move(grp, ElementPlacement.PLACEATBEGINNING);
        grp.clipped = true; clip.clipping = true;
        var s = meilleurE * 100;
        grp.resize(s, s, true, true, true, true, s);
        var col = i % cols, row = Math.floor(i / cols);
        var cx = L0 + marge + col * cw + cw / 2, cy = T0 - entete - marge - row * ch - (ch - unite) / 2;
        var b = grp.geometricBounds; grp.translate(cx - (b[0] + b[2]) / 2, cy - (b[1] + b[3]) / 2);
        b = grp.geometricBounds;
        if (cbOmbre.value) {
            var o = nd.pathItems.rectangle(b[1] - unite * 0.25, b[0] + unite * 0.25, b[2] - b[0], b[1] - b[3]);
            o.fillColor = rgb("#000000"); o.opacity = 15; o.stroked = false; o.move(grp, ElementPlacement.PLACEAFTER);
        }
        if (cbNoms.value) {
            var t = nd.textFrames.pointText([b[0], b[3] - unite * 0.8]);
            t.contents = doc.artboards[i].name; t.textRange.characterAttributes.size = unite * 0.5; t.textRange.characterAttributes.fillColor = rgb("#555555");
        }
    }
    alert("Planche créée dans un nouveau document (" + n + " plan(s)).");
})();
