// Effet « fait main » : subdivise et déforme légèrement les tracés sélectionnés.
// Option : garde l'original sur un calque masqué.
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
    if (!app.documents.length || !app.activeDocument.selection.length) { alert("Sélectionnez des tracés."); return; }
    var doc = app.activeDocument, MM = 2.834645669;

    var w = new Window("dialog", "Effet fait main");
    w.alignChildren = "left";
    function champ(label, val) { var g = w.add("group"); g.add("statictext", undefined, label).preferredSize.width = 170; var e = g.add("edittext", undefined, val); e.characters = 6; return e; }
    var eAmp = champ("Amplitude (mm) :", "0,6");
    var eSub = champ("Subdivisions par segment :", "3");
    var eCou = champ("Courbure des poignées (%) :", "30");
    var cbSauve = w.add("checkbox", undefined, "Garder l'original sur un calque masqué"); cbSauve.value = true;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Appliquer", { name: "ok" });
    if (w.show() !== 1) return;
    sauvegardeAuto("FaitMain");

    function num(e, d) { var v = parseFloat(e.text.replace(",", ".")); return isNaN(v) ? d : v; }
    var amp = num(eAmp, 0.6) * MM, sub = Math.max(1, Math.round(num(eSub, 3))), cou = num(eCou, 30) / 100;

    var paths = [];
    (function p(items) {
        for (var i = 0; i < items.length; i++) {
            var it = items[i];
            if (it.typename === "PathItem") paths.push(it);
            else if (it.typename === "GroupItem") p(it.pageItems);
            else if (it.typename === "CompoundPathItem") p(it.pathItems);
        }
    })(doc.selection);

    if (cbSauve.value) {
        var cal; try { cal = doc.layers.getByName("Originaux (fait main)"); cal.locked = false; cal.visible = true; } catch (e) { cal = doc.layers.add(); cal.name = "Originaux (fait main)"; }
        for (var i = 0; i < doc.selection.length; i++) { try { doc.selection[i].duplicate(cal, ElementPlacement.PLACEATEND); } catch (e) {} }
        cal.visible = false; cal.locked = true;
    }

    function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
    function rnd() { return (Math.random() * 2 - 1); }
    // Découpe une courbe de Bézier [p0, c1, c2, p3] en n morceaux égaux (de Casteljau)
    function decouper(courbe, n, out) {
        var reste = courbe;
        for (var k = n; k > 1; k--) {
            var t = 1 / k, a = reste[0], b = reste[1], c = reste[2], d = reste[3];
            var ab = lerp(a, b, t), bc = lerp(b, c, t), cd = lerp(c, d, t), abc = lerp(ab, bc, t), bcd = lerp(bc, cd, t), m = lerp(abc, bcd, t);
            out.push([a, ab, abc, m]);
            reste = [m, bcd, cd, d];
        }
        out.push(reste);
    }

    var n = 0;
    for (var i = 0; i < paths.length; i++) {
        var p = paths[i];
        if (p.guides || p.clipping || p.pathPoints.length < 2) continue;
        var src = p.pathPoints, nb = src.length, ferme = p.closed, morceaux = [];
        var segs = ferme ? nb : nb - 1;
        for (var j = 0; j < segs; j++) {
            var A = src[j], Bp = src[(j + 1) % nb];
            decouper([A.anchor, A.rightDirection, Bp.leftDirection, Bp.anchor], sub, morceaux);
        }
        var nouv = [];
        for (var k = 0; k < morceaux.length; k++) {
            var gauche = k > 0 ? morceaux[k - 1][2] : (ferme ? morceaux[morceaux.length - 1][2] : src[0].leftDirection);
            nouv.push({ a: morceaux[k][0], l: gauche, r: morceaux[k][1] });
        }
        if (!ferme) { var der = morceaux[morceaux.length - 1]; nouv.push({ a: der[3], l: der[2], r: src[nb - 1].rightDirection }); }
        // Déformation
        var anchors = [];
        for (var j = 0; j < nouv.length; j++) {
            var dx = rnd() * amp, dy = rnd() * amp, q = nouv[j];
            var hx = rnd() * amp * cou * 2, hy = rnd() * amp * cou * 2;
            q.a = [q.a[0] + dx, q.a[1] + dy];
            q.l = [q.l[0] + dx + hx, q.l[1] + dy + hy];
            q.r = [q.r[0] + dx - hx, q.r[1] + dy - hy];
            anchors.push(q.a);
        }
        try {
            p.setEntirePath(anchors);
            for (var j = 0; j < nouv.length; j++) {
                var pp = p.pathPoints[j];
                pp.leftDirection = nouv[j].l; pp.rightDirection = nouv[j].r; pp.pointType = PointType.SMOOTH;
            }
            n++;
        } catch (e) {}
    }
    alert(n + " tracé(s) modifié(s)." + (cbSauve.value ? "\nOriginaux sur le calque masqué « Originaux (fait main) »." : ""));
})();
