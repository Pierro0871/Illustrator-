// Remplace une famille de polices par une autre dans tout le document (ou la sélection),
// en conservant la graisse quand elle existe (Bold -> Bold, Italic -> Italic...).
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

    // Familles utilisées dans le document
    var utilisees = {}, listeU = [];
    for (var i = 0; i < doc.textFrames.length; i++) {
        var rs = doc.textFrames[i].textRanges;
        for (var j = 0; j < rs.length; j++) {
            try { var f = rs[j].characterAttributes.textFont.family; if (!utilisees[f]) { utilisees[f] = true; listeU.push(f); } } catch (e) {}
        }
    }
    if (!listeU.length) { alert("Aucun texte dans le document."); return; }
    listeU.sort();
    // Familles installées
    var familles = {}, listeF = [];
    for (var i = 0; i < app.textFonts.length; i++) {
        var tf = app.textFonts[i];
        if (!familles[tf.family]) { familles[tf.family] = []; listeF.push(tf.family); }
        familles[tf.family].push(tf);
    }
    listeF.sort();

    var w = new Window("dialog", "Remplacer une police");
    w.alignChildren = "fill";
    var gS = w.add("group"); gS.add("statictext", undefined, "Remplacer :");
    var ddS = gS.add("dropdownlist", undefined, listeU); ddS.selection = 0; ddS.preferredSize.width = 260;
    w.add("statictext", undefined, "Par (tapez pour filtrer) :");
    var eF = w.add("edittext", undefined, "");
    var lb = w.add("listbox", undefined, listeF); lb.preferredSize = [340, 220];
    eF.onChanging = function () {
        var q = eF.text.toLowerCase(); lb.removeAll();
        for (var i = 0; i < listeF.length; i++) if (listeF[i].toLowerCase().indexOf(q) >= 0) lb.add("item", listeF[i]);
        if (lb.items.length) lb.selection = 0;
    };
    var rSel = w.add("checkbox", undefined, "Seulement dans la sélection"); rSel.enabled = doc.selection.length > 0;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Remplacer", { name: "ok" });
    if (w.show() !== 1 || !lb.selection) return;
    sauvegardeAuto("Police");

    var source = ddS.selection.text, cible = familles[lb.selection.text];
    function trouverStyle(style) {
        for (var i = 0; i < cible.length; i++) if (cible[i].style === style) return cible[i];
        var s = style.toLowerCase();
        for (var i = 0; i < cible.length; i++) if (cible[i].style.toLowerCase().indexOf(s) >= 0 || s.indexOf(cible[i].style.toLowerCase()) >= 0) return cible[i];
        for (var i = 0; i < cible.length; i++) if (/^(regular|roman|book|normal)$/i.test(cible[i].style)) return cible[i];
        return cible[0];
    }
    var frames = [];
    if (rSel.value) {
        (function parcourir(items) {
            for (var i = 0; i < items.length; i++) {
                if (items[i].typename === "TextFrame") frames.push(items[i]);
                else if (items[i].typename === "GroupItem") parcourir(items[i].pageItems);
            }
        })(doc.selection);
    } else for (var i = 0; i < doc.textFrames.length; i++) frames.push(doc.textFrames[i]);

    var n = 0, manquants = {};
    for (var i = 0; i < frames.length; i++) {
        var rs = frames[i].textRanges;
        for (var j = 0; j < rs.length; j++) {
            try {
                var ca = rs[j].characterAttributes, f = ca.textFont;
                if (f.family !== source) continue;
                var nv = trouverStyle(f.style);
                if (nv.style !== f.style) manquants[f.style + " → " + nv.style] = true;
                ca.textFont = nv; n++;
            } catch (e) {}
        }
    }
    var m = []; for (var k in manquants) m.push(k);
    alert(n + " passage(s) remplacé(s) : " + source + " → " + lb.selection.text +
          (m.length ? "\n\nStyles approchés :\n" + m.join("\n") : ""));
})();
