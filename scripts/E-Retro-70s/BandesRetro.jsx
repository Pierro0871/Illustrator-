// Bandes rétro 70s : bandes parallèles multicolores qui suivent un tracé.
// Sélectionnez un tracé ouvert (courbe, S, arc...) ; sans sélection, un arc-en-ciel est créé.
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
    var w = new Window("dialog", "Bandes rétro 70s");
    w.alignChildren = "left";
    var ePal = champPalette(w, "70s Groovy");
    var eL = champ(w, "Largeur d'une bande (mm) :", "6");
    var eG = champ(w, "Espace entre bandes (mm) :", "0");
    var gS = w.add("group"); gS.add("statictext", undefined, "Position :").preferredSize.width = 170;
    var ddS = gS.add("dropdownlist", undefined, ["Centrées sur le tracé", "D'un côté", "De l'autre côté"]); ddS.selection = 1;
    var cbRond = w.add("checkbox", undefined, "Extrémités arrondies"); cbRond.value = true;
    var cbOrig = w.add("checkbox", undefined, "Masquer le tracé d'origine"); cbOrig.value = true;
    boutons(w);
    if (w.show() !== 1) return;

    var cols = lirePalette(ePal.text); if (!cols.length) { alert("Palette vide."); return; }
    var larg = num(eL, 6) * MM, ecart = num(eG, 0) * MM, n = cols.length;
    function lerp(a, b, t) { return a + (b - a) * t; }
    function bez(p0, p1, p2, p3, t) { var u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; }
    // Points le long du tracé
    var pts = [], ferme = false, source = null;
    if (doc.selection.length === 1 && doc.selection[0].typename === "PathItem") {
        source = doc.selection[0]; ferme = source.closed;
        var pp = source.pathPoints, nb = pp.length, segs = ferme ? nb : nb - 1;
        for (var s = 0; s < segs; s++) {
            var A = pp[s], B = pp[(s + 1) % nb];
            for (var k = 0; k < 24; k++) pts.push(bez(A.anchor, A.rightDirection, B.leftDirection, B.anchor, k / 24));
        }
        if (!ferme) pts.push(pp[nb - 1].anchor);
    } else { // arc-en-ciel par défaut
        var ab = doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect, cx = (ab[0] + ab[2]) / 2, cy = ab[3] + (ab[1] - ab[3]) * 0.15, r = (ab[2] - ab[0]) * 0.3;
        for (var k = 0; k <= 90; k++) { var a = Math.PI - Math.PI * k / 90; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    }
    function decaler(d) {
        var res = [], m = pts.length;
        for (var i = 0; i < m; i++) {
            var a = pts[ferme ? (i - 1 + m) % m : Math.max(0, i - 1)], b = pts[ferme ? (i + 1) % m : Math.min(m - 1, i + 1)];
            var tx = b[0] - a[0], ty = b[1] - a[1], l = Math.sqrt(tx * tx + ty * ty) || 1;
            res.push([pts[i][0] - ty / l * d, pts[i][1] + tx / l * d]);
        }
        return res;
    }
    var grp = nouveauGroupe("Bandes rétro", source), pas = larg + ecart, signe = ddS.selection.index === 2 ? -1 : 1;
    for (var i = 0; i < n; i++) {
        var d = ddS.selection.index === 0 ? (i - (n - 1) / 2) * pas : signe * (i + 0.5) * pas;
        var p = grp.pathItems.add(); p.setEntirePath(decaler(d)); p.closed = ferme;
        p.filled = false; p.stroked = true; p.strokeWidth = larg + 0.3; p.strokeColor = cols[i];
        p.strokeCap = cbRond.value ? StrokeCap.ROUNDENDCAP : StrokeCap.BUTTENDCAP; p.strokeJoin = StrokeJoin.ROUNDENDJOIN;
    }
    if (source && cbOrig.value) source.hidden = true;
    alert(n + " bandes créées.\nAstuce : Objet > Tracé > Vectoriser le contour pour les transformer en formes pleines.");
})();
