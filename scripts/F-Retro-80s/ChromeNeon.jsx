// Chrome et néon 80s : dégradé métal chromé ou tube néon lumineux, sur texte et formes.
// Les effets sont créés sur une copie ; l'original est masqué (Objet > Afficher tout pour le revoir).
#target illustrator
(function () {
    if (!app.documents.length || !app.activeDocument.selection.length) { alert("Sélectionnez un texte ou des formes."); return; }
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
    var w = new Window("dialog", "Chrome et néon");
    w.alignChildren = "left";
    var rChrome = w.add("radiobutton", undefined, "Chrome (dégradé métal avec ligne d'horizon)"); rChrome.value = true;
    var gCh = w.add("group"); gCh.add("statictext", undefined, "   Variante :");
    var ddCh = gCh.add("dropdownlist", undefined, ["Chrome classique (ciel / sol)", "Or 80s", "Argent froid", "Chrome rose"]); ddCh.selection = 0;
    var rNeon = w.add("radiobutton", undefined, "Néon (tube lumineux)");
    var gN = w.add("group"); gN.add("statictext", undefined, "   Couleur néon :");
    var eN = gN.add("edittext", undefined, "#FF2975"); eN.characters = 8;
    var eE = champ(w, "   Épaisseur du tube (pt) :", "2");
    var cbCont = w.add("checkbox", undefined, "Chrome : contour foncé"); cbCont.value = true;
    var cbMasq = w.add("checkbox", undefined, "Masquer l'original"); cbMasq.value = true;
    boutons(w, "Appliquer");
    if (w.show() !== 1) return;

    var sel = []; for (var i = 0; i < doc.selection.length; i++) sel.push(doc.selection[i]);
    var grp = nouveauGroupe(rChrome.value ? "Chrome" : "Néon", hautDePile(sel));
    var copie = grp.groupItems.add();
    for (var i = sel.length - 1; i >= 0; i--) sel[i].duplicate(copie, ElementPlacement.PLACEATBEGINNING);
    // Textes -> contours (un dégradé couvre alors tout le mot)
    (function p(its) { for (var i = its.length - 1; i >= 0; i--) { if (its[i].typename === "TextFrame") its[i].createOutline(); else if (its[i].typename === "GroupItem") p(its[i].pageItems); } })(copie.pageItems);
    var paths = [];
    (function q(its) { for (var i = 0; i < its.length; i++) { var it = its[i]; if (it.typename === "PathItem") paths.push(it); else if (it.typename === "GroupItem") q(it.pageItems); else if (it.typename === "CompoundPathItem") q(it.pathItems); } })(copie.pageItems);

    if (rChrome.value) {
        var jeux = [
            [["#0B1A4A", 0], ["#3D7BD9", 30], ["#E8F4FF", 49], ["#3B1F0E", 50], ["#B5651D", 62], ["#FFD8A8", 85], ["#FFFFFF", 100]],
            [["#4A2A00", 0], ["#C98A1B", 30], ["#FFF3B0", 49], ["#6B3E00", 50], ["#E0A526", 70], ["#FFF8D6", 100]],
            [["#1E2A38", 0], ["#8FA3B8", 35], ["#FFFFFF", 49], ["#2E3B4A", 50], ["#A9B8C9", 75], ["#F2F6FA", 100]],
            [["#3A0A3D", 0], ["#C33C9F", 30], ["#FFE1F5", 49], ["#2A0B3A", 50], ["#8E44AD", 70], ["#FFC6FF", 100]]];
        var jeu = jeux[ddCh.selection.index], gr = doc.gradients.add();
        gr.name = "Chrome " + ddCh.selection.text; gr.type = GradientType.LINEAR;
        while (gr.gradientStops.length < jeu.length) gr.gradientStops.add();
        for (var i = 0; i < jeu.length; i++) { var s = gr.gradientStops[i]; s.rampPoint = jeu[i][1]; s.midPoint = 50; s.color = makeColor(fromHex(jeu[i][0].replace("#", ""))); }
        var gc = new GradientColor(); gc.gradient = gr; gc.angle = -90;
        var fonce = makeColor([20, 10, 40]);
        for (var i = 0; i < paths.length; i++) { var p = paths[i]; p.filled = true; p.fillColor = gc; p.stroked = cbCont.value; if (cbCont.value) { p.strokeColor = fonce; p.strokeWidth = 1.5; } }
        // Un seul dégradé pour tout le mot
        try { doc.selection = null; copie.selected = true; app.executeMenuCommand("compoundPath"); } catch (e) {}
    } else {
        var c = makeColor(fromHex((eN.text.match(/[0-9a-fA-F]{6}/) || ["FF2975"])[0])), blanc = makeColor([255, 255, 255]), ep = num(eE, 2);
        for (var i = 0; i < paths.length; i++) { var p = paths[i]; p.filled = false; p.stroked = true; p.strokeColor = c; p.strokeWidth = ep; p.strokeJoin = StrokeJoin.ROUNDENDJOIN; p.strokeCap = StrokeCap.ROUNDENDCAP; }
        // halo : copies plus épaisses et transparentes derrière, cœur blanc devant
        var halos = [[6, 18], [3.5, 30], [2, 55]];
        for (var h = 0; h < halos.length; h++) {
            var d = copie.duplicate(copie, ElementPlacement.PLACEAFTER);
            (function r(its) { for (var i = 0; i < its.length; i++) { var it = its[i]; if (it.typename === "PathItem") it.strokeWidth = ep * halos[h][0]; else if (it.pageItems) r(it.pageItems); else if (it.pathItems) r(it.pathItems); } })(d.pageItems);
            d.opacity = halos[h][1];
            try { d.applyEffect('<LiveEffect name="Adobe PSL Gaussian Blur"><Dict data="R blur ' + (ep * halos[h][0] / 2) + ' "/></LiveEffect>'); } catch (e) {}
        }
        var coeur = copie.duplicate(copie, ElementPlacement.PLACEBEFORE);
        (function r2(its) { for (var i = 0; i < its.length; i++) { var it = its[i]; if (it.typename === "PathItem") { it.strokeWidth = Math.max(0.3, ep * 0.35); it.strokeColor = blanc; } else if (it.pageItems) r2(it.pageItems); else if (it.pathItems) r2(it.pathItems); } })(coeur.pageItems);
        coeur.opacity = 85;
    }
    if (cbMasq.value) for (var i = 0; i < sel.length; i++) sel[i].hidden = true;
    alert((rChrome.value ? "Chrome" : "Néon") + " créé dans le groupe « " + grp.name + " ».\nAstuce néon : posez-le sur un fond très sombre.");
})();
