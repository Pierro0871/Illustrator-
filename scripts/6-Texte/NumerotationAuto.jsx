// Numérotation automatique : duplique la sélection en grille et remplace ### par 001, 002...
// Le nombre de # donne le nombre de chiffres (## = 01, #### = 0001).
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
    if (!app.documents.length || !app.activeDocument.selection.length) {
        alert("Sélectionnez le modèle (ticket, billet...) contenant un texte avec ### à l'endroit du numéro."); return;
    }
    var doc = app.activeDocument, MM = 2.834645669;
    var modele = []; for (var i = 0; i < doc.selection.length; i++) modele.push(doc.selection[i]);

    function textes(items, out) {
        for (var i = 0; i < items.length; i++) {
            if (items[i].typename === "TextFrame") out.push(items[i]);
            else if (items[i].typename === "GroupItem") textes(items[i].pageItems, out);
        }
        return out;
    }
    var avecMarque = [], tous = textes(modele, []);
    for (var i = 0; i < tous.length; i++) if (/#+/.test(tous[i].contents)) avecMarque.push(tous[i]);
    if (!avecMarque.length) { alert("Aucun texte contenant ### dans la sélection."); return; }

    var w = new Window("dialog", "Numérotation automatique");
    w.alignChildren = "left";
    function champ(label, val) { var g = w.add("group"); g.add("statictext", undefined, label).preferredSize.width = 150; var e = g.add("edittext", undefined, val); e.characters = 6; return e; }
    var eDeb = champ("Premier numéro :", "1");
    var eQte = champ("Quantité :", "10");
    var ePas = champ("Pas :", "1");
    var eCols = champ("Colonnes :", "2");
    var eGx = champ("Espacement horiz. (mm) :", "0");
    var eGy = champ("Espacement vert. (mm) :", "0");
    var ePre = champ("Préfixe (ex. N°) :", "");
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Numéroter", { name: "ok" });
    if (w.show() !== 1) return;
    sauvegardeAuto("Numerotation");

    function num(e, d) { var v = parseFloat(e.text.replace(",", ".")); return isNaN(v) ? d : v; }
    var deb = num(eDeb, 1), qte = Math.max(1, num(eQte, 10)), pas = num(ePas, 1), cols = Math.max(1, num(eCols, 1));
    var gx = num(eGx, 0) * MM, gy = num(eGy, 0) * MM;

    var L = Infinity, T = -Infinity, R = -Infinity, B = Infinity;
    for (var i = 0; i < modele.length; i++) { var b = modele[i].visibleBounds; L = Math.min(L, b[0]); T = Math.max(T, b[1]); R = Math.max(R, b[2]); B = Math.min(B, b[3]); }
    var lw = R - L, lh = T - B;

    var originaux = []; for (var i = 0; i < avecMarque.length; i++) originaux.push(avecMarque[i].contents);
    function remplir(frames, n) {
        for (var i = 0; i < frames.length; i++) {
            frames[i].contents = frames[i].contents.replace(/#+/g, function (m) {
                var s = String(n); while (s.length < m.length) s = "0" + s; return ePre.text + s;
            });
        }
    }
    for (var k = qte - 1; k >= 1; k--) {
        var dx = (k % cols) * (lw + gx), dy = -Math.floor(k / cols) * (lh + gy), copies = [];
        for (var i = 0; i < modele.length; i++) { var d = modele[i].duplicate(); d.translate(dx, dy); copies.push(d); }
        var fr = [], tt = textes(copies, []);
        for (var i = 0; i < tt.length; i++) if (/#+/.test(tt[i].contents)) fr.push(tt[i]);
        remplir(fr, deb + k * pas);
    }
    remplir(avecMarque, deb);
    alert(qte + " exemplaire(s) numérotés de " + deb + " à " + (deb + (qte - 1) * pas) + ".");
})();
