// Grille synthwave 80s : sol quadrillé en perspective + ciel en dégradé + lueur néon.
#target illustrator
(function () {
    if (!app.documents.length) app.documents.add();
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
    // --- Outils rétro communs ---
    var MM = 2.834645669;
    var PALETTES = {
        "70s Groovy": "#E76F24 #F4A259 #F2C14E #8C5A2B #5B3A29 #3E7C59",
        "70s Disco": "#F7E3AF #F2B134 #ED553B #A53F2B #4F2C1D",
        "70s Hippie": "#F9C80E #F86624 #EA3546 #662E9B #43BCCD",
        "70s Terre": "#F1DCA7 #D9A05B #C2662D #8B3A1F #4A2511",
        "80s Synthwave": "#FFD319 #FF901F #FF2975 #F222FF #8C1EFF #241734",
        "80s Miami": "#FF71CE #01CDFE #05FFA1 #B967FF #FFFB96",
        "80s Memphis": "#FF5A5F #FFB400 #00A699 #007A87 #1A1A1A",
        "80s Néon": "#FE00FE #00FFFF #FFFF00 #FF0080 #39FF14",
        "Riso": "#FF48B0 #0078BF #FFE800 #00838A #FF665E #765BA7",
        "Papier vintage": "#F4E9D8 #E8D5B7 #D9C3A0 #8B6F47 #3B2F2F"
    };
    function nomsPalettes() { var n = []; for (var k in PALETTES) n.push(k); return n; }
    function lirePalette(txt) {
        var res = [], re = /#?([0-9a-fA-F]{6})/g, m;
        while ((m = re.exec(txt))) res.push(makeColor(fromHex(m[1])));
        return res;
    }
    // Champ « palette » : liste déroulante de palettes + champ HEX modifiable
    function champPalette(parent, defaut) {
        var g = parent.add("group"); g.orientation = "column"; g.alignChildren = "fill";
        var g1 = g.add("group"); g1.add("statictext", undefined, "Palette :");
        var dd = g1.add("dropdownlist", undefined, nomsPalettes());
        var e = g.add("edittext", undefined, ""); e.characters = 44;
        dd.onChange = function () { e.text = PALETTES[dd.selection.text]; };
        var noms = nomsPalettes(), i0 = 0; for (var i = 0; i < noms.length; i++) if (noms[i] === defaut) i0 = i;
        dd.selection = i0; e.text = PALETTES[noms[i0]];
        return e;
    }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function num(e, d) { var v = parseFloat(String(e.text).replace(",", ".")); return isNaN(v) ? d : v; }
    function champ(parent, label, val, largeur) {
        var g = parent.add("group"); g.add("statictext", undefined, label).preferredSize.width = largeur || 170;
        var e = g.add("edittext", undefined, val); e.characters = 7; return e;
    }
    function boutons(w, ok) {
        var g = w.add("group"); g.alignment = "right";
        g.add("button", undefined, "Annuler", { name: "cancel" });
        g.add("button", undefined, ok || "Créer", { name: "ok" });
    }
    // Zone : l'objet sélectionné (forme) ou le plan de travail actif
    function zone() {
        var f = (doc.selection.length === 1 && /PathItem|CompoundPathItem|GroupItem|TextFrame/.test(doc.selection[0].typename)) ? doc.selection[0] : null;
        var b = f ? f.geometricBounds : doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;
        return { forme: f, L: b[0], T: b[1], R: b[2], B: b[3], W: b[2] - b[0], H: b[1] - b[3], cx: (b[0] + b[2]) / 2, cy: (b[1] + b[3]) / 2 };
    }
    // Découpe un groupe à la forme sélectionnée (masque d'écrêtage) ou au rectangle de la zone.
    // Pour un texte ou un groupe, la découpe se fait au rectangle englobant.
    function decouper(grp, z) {
        var m = null;
        if (z.forme && (z.forme.typename === "PathItem" || z.forme.typename === "CompoundPathItem")) m = z.forme.duplicate(grp, ElementPlacement.PLACEATBEGINNING);
        else m = grp.pathItems.rectangle(z.T, z.L, z.W, z.H);
        m.move(grp, ElementPlacement.PLACEATBEGINNING);
        grp.clipped = true;
        if (m.typename === "CompoundPathItem") m.pathItems[0].clipping = true; else m.clipping = true;
    }
    function nouveauGroupe(nom, au_dessus) {
        var g = doc.activeLayer.groupItems.add(); g.name = nom;
        if (au_dessus) try { g.move(au_dessus, ElementPlacement.PLACEBEFORE); } catch (e) {}
        return g;
    }
    // Intensité 0..1 selon un dégradé : 0 uniforme, 1 linéaire (angle), 2 radial centre, 3 radial bords
    function intensite(z, mode, angleDeg, x, y) {
        if (mode === 0) return 1;
        var dx = x - z.cx, dy = y - z.cy;
        if (mode === 1) {
            var a = angleDeg * Math.PI / 180, ext = Math.abs(z.W * Math.cos(a)) / 2 + Math.abs(z.H * Math.sin(a)) / 2;
            return Math.max(0, Math.min(1, 0.5 + (dx * Math.cos(a) + dy * Math.sin(a)) / (2 * ext)));
        }
        var d = Math.sqrt(dx * dx / (z.W * z.W / 4) + dy * dy / (z.H * z.H / 4));
        d = Math.min(1, d);
        return mode === 2 ? 1 - d : d;
    }
    function listeDegrades(parent) {
        var g = parent.add("group"); g.add("statictext", undefined, "Répartition :").preferredSize.width = 170;
        var dd = g.add("dropdownlist", undefined, ["Uniforme", "Dégradé linéaire", "Dégradé radial (centre dense)", "Dégradé radial (bords denses)"]); dd.selection = 1;
        return dd;
    }
    // Passe une couleur en mode de fusion (Produit, Superposition...)
    function fusion(it, mode) { try { it.blendingMode = mode; } catch (e) {} }
    // Objet le plus haut / le plus bas de la pile parmi une sélection
    function zPos(it) { try { return it.zOrderPosition; } catch (e) { return 0; } }
    function hautDePile(sel) { var h = sel[0]; for (var i = 1; i < sel.length; i++) if (sel[i].parent === h.parent && zPos(sel[i]) > zPos(h)) h = sel[i]; return h; }
    function basDePile(sel) { var b = sel[sel.length - 1]; for (var i = 0; i < sel.length; i++) if (sel[i].parent === b.parent && zPos(sel[i]) < zPos(b)) b = sel[i]; return b; }
    // --- fin outils rétro ---
    var ab = doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect, L = ab[0], T = ab[1], R = ab[2], B = ab[3], W = R - L, H = T - B;
    var w = new Window("dialog", "Grille synthwave");
    w.alignChildren = "left";
    var eHor = champ(w, "Horizon (% depuis le bas) :", "40");
    var eV = champ(w, "Lignes verticales :", "24");
    var eH = champ(w, "Lignes horizontales :", "14");
    var eP = champ(w, "Perspective (1 = douce, 3 = forte) :", "2,2");
    var eEp = champ(w, "Épaisseur des lignes (pt) :", "1,5");
    var gC = w.add("group"); gC.add("statictext", undefined, "Couleur des lignes :").preferredSize.width = 170;
    var eC = gC.add("edittext", undefined, "#FF2975"); eC.characters = 8;
    var cbLueur = w.add("checkbox", undefined, "Lueur néon"); cbLueur.value = true;
    var cbSol = w.add("checkbox", undefined, "Sol sombre"); cbSol.value = true;
    var gS = w.add("group"); var cbCiel = gS.add("checkbox", undefined, "Ciel en dégradé :"); cbCiel.value = true;
    var eS1 = gS.add("edittext", undefined, "#241734"); eS1.characters = 8;
    var eS2 = gS.add("edittext", undefined, "#F222FF"); eS2.characters = 8;
    boutons(w);
    if (w.show() !== 1) return;

    var yH = B + H * num(eHor, 40) / 100, nV = Math.max(2, Math.round(num(eV, 24))), nH = Math.max(1, Math.round(num(eH, 14))), pw = Math.max(0.5, num(eP, 2.2));
    var coul = makeColor(fromHex((eC.text.match(/[0-9a-fA-F]{6}/) || ["FF2975"])[0])), ep = num(eEp, 1.5);
    var calque = doc.layers.add(); calque.name = "Synthwave";
    if (cbCiel.value) {
        var gr = doc.gradients.add(); gr.name = "Ciel synthwave"; gr.type = GradientType.LINEAR;
        gr.gradientStops[0].color = makeColor(fromHex(eS1.text.replace("#", ""))); gr.gradientStops[1].color = makeColor(fromHex(eS2.text.replace("#", "")));
        var gc = new GradientColor(); gc.gradient = gr; gc.angle = -90;
        var ciel = calque.pathItems.rectangle(T, L, W, T - yH); ciel.fillColor = gc; ciel.stroked = false; ciel.name = "Ciel";
    }
    if (cbSol.value) { var sol = calque.pathItems.rectangle(yH, L, W, yH - B); sol.fillColor = makeColor([20, 8, 30]); sol.stroked = false; sol.name = "Sol"; }
    var grille = calque.groupItems.add(); grille.name = "Grille";
    var vx = (L + R) / 2, etendue = W * 2.2;
    for (var i = 0; i <= nV; i++) { // lignes fuyantes
        var xb = vx - etendue / 2 + etendue * i / nV, p = grille.pathItems.add();
        p.setEntirePath([[vx + (xb - vx) * 0.02, yH], [xb, B - H * 0.05]]);
    }
    for (var k = 0; k <= nH; k++) { // horizontales en perspective
        var t = Math.pow(k / nH, pw), y = yH - (yH - B) * t, p2 = grille.pathItems.add();
        p2.setEntirePath([[L - 10, y], [R + 10, y]]);
    }
    for (var i = 0; i < grille.pathItems.length; i++) { var q = grille.pathItems[i]; q.filled = false; q.stroked = true; q.strokeColor = coul; q.strokeWidth = ep; }
    var masque = grille.pathItems.rectangle(yH, L, W, yH - B); masque.move(grille, ElementPlacement.PLACEATBEGINNING); grille.clipped = true; masque.clipping = true;
    if (cbLueur.value) {
        var lueur = grille.duplicate(grille, ElementPlacement.PLACEAFTER); lueur.name = "Lueur";
        for (var i = 0; i < lueur.pathItems.length; i++) if (!lueur.pathItems[i].clipping) lueur.pathItems[i].strokeWidth = ep * 5;
        lueur.opacity = 35;
        try { lueur.applyEffect('<LiveEffect name="Adobe PSL Gaussian Blur"><Dict data="R blur 6 "/></LiveEffect>'); } catch (e) {}
        fusion(lueur, BlendModes.SCREEN);
    }
    var ligneH = calque.pathItems.add(); ligneH.setEntirePath([[L, yH], [R, yH]]); ligneH.stroked = true; ligneH.strokeColor = coul; ligneH.strokeWidth = ep * 2; ligneH.filled = false;
    alert("Décor synthwave créé sur le calque « Synthwave ».\nAstuce : ajoutez « Soleil rayé » centré sur l'horizon.");
})();
