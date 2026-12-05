// Pathfinder (union, soustraction, intersection...) en gardant les formes d'origine.
// Relancer sur l'objet « ⟲ » pour récupérer les formes séparées.
#target illustrator
(function () {
    if (!app.documents.length || !app.activeDocument.selection.length) { alert("Sélectionnez au moins 2 formes."); return; }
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
    if (g) { if (confirm("Récupérer les formes d'origine de « " + g.name + " » ?")) restaurer(g); return; }
    if (doc.selection.length < 2) { alert("Sélectionnez au moins 2 formes."); return; }

    var ops = [
        ["Union (réunion)", "Live Pathfinder Add"],
        ["Soustraire l'avant-plan", "Live Pathfinder Subtract"],
        ["Intersection", "Live Pathfinder Intersect"],
        ["Exclusion", "Live Pathfinder Exclude"],
        ["Soustraire l'arrière-plan", "Live Pathfinder Minus Back"],
        ["Diviser", "Live Pathfinder Divide"],
        ["Découper (Trim)", "Live Pathfinder Trim"],
        ["Fusionner (Merge)", "Live Pathfinder Merge"]];
    var noms = []; for (var i = 0; i < ops.length; i++) noms.push(ops[i][0]);

    var w = new Window("dialog", "Pathfinder réversible");
    w.alignChildren = "fill";
    var lb = w.add("listbox", undefined, noms); lb.selection = 0; lb.preferredSize = [260, 170];
    var cbDeg = w.add("checkbox", undefined, "Dissocier le résultat (pour Diviser / Découper)");
    w.add("statictext", undefined, "Les formes d'origine sont gardées sur un calque masqué.");
    var gb = w.add("group"); gb.alignment = "right";
    gb.add("button", undefined, "Annuler", { name: "cancel" });
    gb.add("button", undefined, "Appliquer", { name: "ok" });
    lb.onDoubleClick = function () { w.close(1); };
    if (w.show() !== 1 || !lb.selection) return;

    var op = ops[lb.selection.index];
    appliquerReversible(op[0], function () {
        app.executeMenuCommand("group");
        app.executeMenuCommand(op[1]);
        app.executeMenuCommand("expandStyle");
        if (cbDeg.value) app.executeMenuCommand("ungroup");
    });
})();
