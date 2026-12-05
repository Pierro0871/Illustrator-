// Effet papier jauni / affiche ancienne : fond crème, taches, vignettage et grain,
// sur des calques séparés (faciles à masquer ou supprimer).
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
    var ab = doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect, z = { L: ab[0], T: ab[1], R: ab[2], B: ab[3], W: ab[2] - ab[0], H: ab[1] - ab[3], cx: (ab[0] + ab[2]) / 2, cy: (ab[1] + ab[3]) / 2, forme: null };
    var w = new Window("dialog", "Papier jauni");
    w.alignChildren = "left";
    var gF = w.add("group"); var cbFond = gF.add("checkbox", undefined, "Fond papier :"); cbFond.value = true;
    var eF = gF.add("edittext", undefined, "#F2E6CF"); eF.characters = 8;
    var cbTache = w.add("checkbox", undefined, "Taches et auréoles"); cbTache.value = true;
    var eNbT = champ(w, "   Nombre de taches :", "8");
    var cbVig = w.add("checkbox", undefined, "Vignettage (bords assombris)"); cbVig.value = true;
    var eVig = champ(w, "   Intensité du vignettage (%) :", "45");
    var cbGrain = w.add("checkbox", undefined, "Grain léger"); cbGrain.value = true;
    var cbPli = w.add("checkbox", undefined, "Plis (lignes de pliage)");
    boutons(w, "Vieillir");
    if (w.show() !== 1) return;

    var brun = makeColor([120, 80, 30]);
    if (cbFond.value) {
        var cf = doc.layers.add(); cf.name = "Papier — fond"; cf.move(doc, ElementPlacement.PLACEATEND);
        var f = cf.pathItems.rectangle(z.T, z.L, z.W, z.H); f.fillColor = makeColor(fromHex((eF.text.match(/[0-9a-fA-F]{6}/) || ["F2E6CF"])[0])); f.stroked = false;
        cf.locked = true;
    }
    var cv = doc.layers.add(); cv.name = "Papier — vieillissement";
    var grp = cv.groupItems.add(); grp.name = "Vieillissement";
    if (cbTache.value) {
        var nt = Math.round(num(eNbT, 8));
        for (var i = 0; i < nt; i++) {
            var r = rnd(0.04, 0.18) * Math.min(z.W, z.H), cx = rnd(z.L, z.R), cy = rnd(z.B, z.T), n = 10, pts = [];
            for (var k = 0; k < n; k++) { var a = k / n * 2 * Math.PI, rr = r * rnd(0.7, 1.25); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
            var p = grp.pathItems.add(); p.setEntirePath(pts); p.closed = true;
            for (var k = 0; k < n; k++) { var p0 = pts[(k - 1 + n) % n], p2 = pts[(k + 1) % n], q = p.pathPoints[k]; q.rightDirection = [pts[k][0] + (p2[0] - p0[0]) / 6, pts[k][1] + (p2[1] - p0[1]) / 6]; q.leftDirection = [pts[k][0] - (p2[0] - p0[0]) / 6, pts[k][1] - (p2[1] - p0[1]) / 6]; }
            var aureole = Math.random() < 0.4;
            if (aureole) { p.filled = false; p.stroked = true; p.strokeColor = brun; p.strokeWidth = rnd(1, 3); } else { p.filled = true; p.fillColor = brun; p.stroked = false; }
            p.opacity = rnd(4, 12); fusion(p, BlendModes.MULTIPLY);
            try { p.applyEffect('<LiveEffect name="Adobe PSL Gaussian Blur"><Dict data="R blur ' + Math.round(r / 6) + ' "/></LiveEffect>'); } catch (e) {}
        }
    }
    if (cbVig.value) {
        var gr = doc.gradients.add(); gr.name = "Vignettage"; gr.type = GradientType.RADIAL;
        gr.gradientStops[0].color = brun; gr.gradientStops[0].rampPoint = 45; try { gr.gradientStops[0].opacity = 0; } catch (e) {}
        gr.gradientStops[1].color = makeColor([70, 40, 10]); gr.gradientStops[1].rampPoint = 100; try { gr.gradientStops[1].opacity = 100; } catch (e) {}
        var gc = new GradientColor(); gc.gradient = gr;
        var v = grp.pathItems.ellipse(z.cy + z.H * 0.72, z.cx - z.W * 0.72, z.W * 1.44, z.H * 1.44); v.fillColor = gc; v.stroked = false;
        v.opacity = num(eVig, 45); fusion(v, BlendModes.MULTIPLY);
    }
    if (cbGrain.value) {
        var cp = grp.compoundPathItems.add(), nbg = Math.min(15000, Math.round(z.W / MM * z.H / MM / 12));
        for (var i = 0; i < nbg; i++) { var s = rnd(0.1, 0.35) * MM, x = rnd(z.L, z.R), y = rnd(z.B, z.T); cp.pathItems.ellipse(y + s / 2, x - s / 2, s, s); }
        for (var i = 0; i < cp.pathItems.length; i++) { cp.pathItems[i].fillColor = brun; cp.pathItems[i].stroked = false; }
        cp.opacity = 30; fusion(cp, BlendModes.MULTIPLY);
    }
    if (cbPli.value) {
        var plis = [[[z.cx, z.T], [z.cx, z.B]], [[z.L, z.cy], [z.R, z.cy]]];
        for (var i = 0; i < 2; i++) {
            var l1 = grp.pathItems.add(); l1.setEntirePath(plis[i]); l1.filled = false; l1.stroked = true; l1.strokeColor = brun; l1.strokeWidth = 1.2; l1.opacity = 25; fusion(l1, BlendModes.MULTIPLY);
            var l2 = grp.pathItems.add(); l2.setEntirePath(plis[i]); l2.translate(i ? 0 : 1.2, i ? -1.2 : 0); l2.filled = false; l2.stroked = true; l2.strokeColor = makeColor([255, 255, 255]); l2.strokeWidth = 1; l2.opacity = 40; fusion(l2, BlendModes.SCREEN);
        }
    }
    var masque = grp.pathItems.rectangle(z.T, z.L, z.W, z.H); masque.move(grp, ElementPlacement.PLACEATBEGINNING); grp.clipped = true; masque.clipping = true;
    alert("Papier vieilli : calques « Papier — fond » (en bas) et « Papier — vieillissement » (au-dessus).\nDéplacez vos illustrations entre les deux si besoin.");
})();
