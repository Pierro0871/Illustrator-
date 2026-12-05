// Remplace une famille de polices par une autre dans tout le document (ou la sélection),
// en conservant la graisse quand elle existe (Bold -> Bold, Italic -> Italic...).
#target illustrator
(function () {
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
