// Vectorise les contours (pour la découpe, un logo, une police...) en gardant les contours modifiables.
// Relancer sur l'objet « ⟲ » pour revenir aux contours d'origine.
#target illustrator
(function () {
    if (!app.documents.length || !app.activeDocument.selection.length) { alert("Sélectionnez des objets."); return; }
    var doc = app.activeDocument;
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
    var g = selectionReversible();
    if (g) { if (confirm("Revenir aux contours modifiables de « " + g.name + " » ?")) restaurer(g); return; }

    var w = new Window("dialog", "Vectoriser les contours (réversible)");
    w.alignChildren = "left";
    var cbAsp = w.add("checkbox", undefined, "Décomposer l'aspect avant (effets, profils de contour)"); cbAsp.value = true;
    var cbFus = w.add("checkbox", undefined, "Fusionner le résultat en une seule forme (Pathfinder Union)");
    var gb = w.add("group"); gb.alignment = "right";
    gb.add("button", undefined, "Annuler", { name: "cancel" });
    gb.add("button", undefined, "Vectoriser", { name: "ok" });
    if (w.show() !== 1) return;

    appliquerReversible("Contours vectorisés", function () {
        if (cbAsp.value) app.executeMenuCommand("expandStyle");
        app.executeMenuCommand("OffsetPath v22");
        if (cbFus.value) {
            app.executeMenuCommand("group");
            app.executeMenuCommand("Live Pathfinder Add");
            app.executeMenuCommand("expandStyle");
        }
    });
})();
