// Déformation groovy / psychédélique : vague, gonflement, fonte, torsion...
// Mode « Effet » : déformation modifiable (panneau Aspect). Mode « Tracés » : déformation réelle, réversible.
#target illustrator
(function () {
    if (!app.documents.length || !app.activeDocument.selection.length) { alert("Sélectionnez des formes ou du texte."); return; }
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
    // --- Opérations réversibles (sauvegarde sur un calque masqué) ---
    var CALQUE_SAUV = "Sauvegardes (réversible)";
    function calqueSauvegarde() {
        var c; try { c = doc.layers.getByName(CALQUE_SAUV); } catch (e) { c = doc.layers.add(); c.name = CALQUE_SAUV; c.move(doc, ElementPlacement.PLACEATEND); }
        c.locked = false; c.visible = true; return c;
    }
    function fermerSauvegarde(c) { if (c.pageItems.length === 0) c.remove(); else { c.visible = false; c.locked = true; } }
    function selectionReversible() {
        for (var i = 0; i < doc.selection.length; i++) if (doc.selection[i].name.indexOf("⟲ ") === 0) return doc.selection[i];
        return null;
    }
    // Sauvegarde la sélection puis exécute action(items) ; le résultat est regroupé dans « ⟲ libellé #id ».
    function appliquerReversible(libelle, action) {
        var items = []; for (var i = 0; i < doc.selection.length; i++) items.push(doc.selection[i]);
        var id = String(new Date().getTime()).slice(-7), c = calqueSauvegarde();
        var sauv = c.groupItems.add(); sauv.name = id; sauv.note = items[0].layer.name;
        for (var i = items.length - 1; i >= 0; i--) items[i].duplicate(sauv, ElementPlacement.PLACEATBEGINNING);
        fermerSauvegarde(c);
        doc.selection = null; for (var i = 0; i < items.length; i++) items[i].selected = true;
        action(items);
        var res = []; for (var i = 0; i < doc.selection.length; i++) res.push(doc.selection[i]);
        if (!res.length) return null;
        var g;
        if (res.length === 1 && res[0].typename === "GroupItem") g = res[0];
        else {
            g = res[0].layer.groupItems.add(); g.move(res[0], ElementPlacement.PLACEBEFORE);
            for (var i = 0; i < res.length; i++) res[i].move(g, ElementPlacement.PLACEATEND);
        }
        g.name = "⟲ " + libelle + " #" + id;
        doc.selection = null; g.selected = true;
        return g;
    }
    function restaurer(g) {
        var id = g.name.replace(/^.*#/, ""), c = calqueSauvegarde(), sauv = null;
        for (var i = 0; i < c.groupItems.length; i++) if (c.groupItems[i].name === id) sauv = c.groupItems[i];
        if (!sauv) { fermerSauvegarde(c); alert("Sauvegarde introuvable pour " + g.name); return false; }
        doc.selection = null;
        for (var i = 0; i < sauv.pageItems.length; i++) { var d = sauv.pageItems[i].duplicate(g, ElementPlacement.PLACEBEFORE); d.selected = true; }
        g.remove(); sauv.remove(); fermerSauvegarde(c);
        return true;
    }
    // --- fin opérations réversibles ---
    var g0 = selectionReversible();
    if (g0) { if (confirm("Annuler la déformation de « " + g0.name + " » ?")) restaurer(g0); return; }

    var w = new Window("dialog", "Déformation groovy");
    w.alignChildren = "left";
    var pE = w.add("panel", undefined, "Mode"); pE.alignChildren = "left";
    var rEffet = pE.add("radiobutton", undefined, "Effet modifiable (Effet > Déformation)"); rEffet.value = true;
    var rTrace = pE.add("radiobutton", undefined, "Déformation réelle des tracés (réversible)");
    var styles = ["Arc", "Arc inférieur", "Arc supérieur", "Arche", "Renflement", "Coquille inférieure", "Coquille supérieure", "Drapeau", "Onde", "Poisson", "Hausse", "Œil de poisson", "Gonflement", "Compression", "Torsion"];
    var gS = w.add("group"); gS.add("statictext", undefined, "Style (effet) :").preferredSize.width = 170;
    var ddS = gS.add("dropdownlist", undefined, styles); ddS.selection = 8;
    var gT = w.add("group"); gT.add("statictext", undefined, "Style (tracés) :").preferredSize.width = 170;
    var ddT = gT.add("dropdownlist", undefined, ["Vague horizontale", "Vague verticale", "Gonflement", "Fonte (coulures)", "Torsion", "Psyché (double vague)"]); ddT.selection = 0;
    var eF = champ(w, "Intensité (%) :", "40");
    var eO = champ(w, "Nombre d'ondulations :", "2");
    var cbV = w.add("checkbox", undefined, "Orientation verticale (mode effet)");
    boutons(w, "Déformer");
    if (w.show() !== 1) return;

    var force = num(eF, 40) / 100, ondes = Math.max(0.5, num(eO, 2));
    if (rEffet.value) {
        var xml = '<LiveEffect name="Adobe Deform"><Dict data="I DeformStyle ' + (ddS.selection.index + 1) + ' R DeformValue ' + force + ' R DeformHoriz 0 R DeformVert 0 B Rotate ' + (cbV.value ? 1 : 0) + ' "/></LiveEffect>';
        var n = 0;
        for (var i = 0; i < doc.selection.length; i++) { try { doc.selection[i].applyEffect(xml); n++; } catch (e) {} }
        if (n) alert("Effet appliqué à " + n + " objet(s). Modifiable via Fenêtre > Aspect (double-clic sur « Déformation »).");
        else alert("L'effet n'a pas pu être appliqué automatiquement.\nUtilisez le mode « Déformation réelle des tracés ».");
        return;
    }
    var mode = ddT.selection.index;
    appliquerReversible("Groovy", function (items) {
        // Vectorise les textes
        (function p(its) { for (var i = 0; i < its.length; i++) { if (its[i].typename === "TextFrame") { var o = its[i].createOutline(); o.selected = true; } else if (its[i].typename === "GroupItem") p(its[i].pageItems); } })(items);
        var sel = []; for (var i = 0; i < doc.selection.length; i++) sel.push(doc.selection[i]);
        var L = Infinity, T = -Infinity, R = -Infinity, B = Infinity;
        for (var i = 0; i < sel.length; i++) { var b = sel[i].geometricBounds; L = Math.min(L, b[0]); T = Math.max(T, b[1]); R = Math.max(R, b[2]); B = Math.min(B, b[3]); }
        var W = R - L, H = T - B, cx = (L + R) / 2, cy = (T + B) / 2;
        function f(pt) {
            var x = pt[0], y = pt[1], u = (x - L) / W, v = (y - B) / H;
            switch (mode) {
                case 0: return [x, y + Math.sin(u * ondes * 2 * Math.PI) * H * force * 0.25];
                case 1: return [x + Math.sin(v * ondes * 2 * Math.PI) * W * force * 0.25, y];
                case 2: var k = 1 + force * Math.sin(v * Math.PI); return [cx + (x - cx) * k, y];
                case 3: var dr = Math.pow(1 - v, 2) * H * force * 0.6 * (0.5 + 0.5 * Math.sin(u * ondes * 2 * Math.PI)); return [x, y - dr];
                case 4: var a = (v - 0.5) * force * Math.PI; return [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a) * 0.3, y];
                default: return [x + Math.sin(v * ondes * 2 * Math.PI) * W * force * 0.15, y + Math.sin(u * ondes * 2 * Math.PI) * H * force * 0.15];
            }
        }
        function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
        function decoupe(c, n, out) {
            var r = c;
            for (var k = n; k > 1; k--) { var t = 1 / k, ab = lerp(r[0], r[1], t), bc = lerp(r[1], r[2], t), cd = lerp(r[2], r[3], t), abc = lerp(ab, bc, t), bcd = lerp(bc, cd, t), m = lerp(abc, bcd, t); out.push([r[0], ab, abc, m]); r = [m, bcd, cd, r[3]]; }
            out.push(r);
        }
        var paths = [];
        (function q(its) { for (var i = 0; i < its.length; i++) { var it = its[i]; if (it.typename === "PathItem") paths.push(it); else if (it.typename === "GroupItem") q(it.pageItems); else if (it.typename === "CompoundPathItem") q(it.pathItems); } })(sel);
        for (var i = 0; i < paths.length; i++) {
            var p = paths[i], src = p.pathPoints, nb = src.length; if (nb < 2) continue;
            var ferme = p.closed, morceaux = [];
            for (var j = 0; j < (ferme ? nb : nb - 1); j++) decoupe([src[j].anchor, src[j].rightDirection, src[(j + 1) % nb].leftDirection, src[(j + 1) % nb].anchor], 6, morceaux);
            var nouv = [], ancres = [];
            for (var k = 0; k < morceaux.length; k++) {
                var gauche = k > 0 ? morceaux[k - 1][2] : (ferme ? morceaux[morceaux.length - 1][2] : src[0].leftDirection);
                nouv.push([f(morceaux[k][0]), f(gauche), f(morceaux[k][1])]);
            }
            if (!ferme) { var d = morceaux[morceaux.length - 1]; nouv.push([f(d[3]), f(d[2]), f(src[nb - 1].rightDirection)]); }
            for (var k = 0; k < nouv.length; k++) ancres.push(nouv[k][0]);
            try { p.setEntirePath(ancres); for (var k = 0; k < nouv.length; k++) { p.pathPoints[k].leftDirection = nouv[k][1]; p.pathPoints[k].rightDirection = nouv[k][2]; } } catch (e) {}
        }
    });
})();
