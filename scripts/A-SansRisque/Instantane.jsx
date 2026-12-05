// Instantanés : photographie la sélection sur un calque masqué, pour la restaurer plus tard
// (même après avoir fermé et rouvert le fichier).
#target illustrator
(function () {
    if (!app.documents.length) { alert("Aucun document ouvert."); return; }
    var doc = app.activeDocument, NOM = "Instantanés", TAG = "instantane";
    function calque(creer) {
        var c = null; try { c = doc.layers.getByName(NOM); } catch (e) {
            if (!creer) return null;
            c = doc.layers.add(); c.name = NOM; c.move(doc, ElementPlacement.PLACEATEND);
        }
        c.locked = false; c.visible = true; return c;
    }
    function fermer(c) { if (!c) return; if (c.pageItems.length === 0) c.remove(); else { c.visible = false; c.locked = true; } }
    function lireTag(it) { try { return it.tags.getByName(TAG).value; } catch (e) { return null; } }
    function poserTag(it, v) { try { it.tags.getByName(TAG).value = v; } catch (e) { var t = it.tags.add(); t.name = TAG; t.value = v; } }
    function pad(n) { return n < 10 ? "0" + n : n; }

    var c = calque(false), snaps = [];
    if (c) for (var i = 0; i < c.groupItems.length; i++) snaps.push(c.groupItems[i]);
    fermer(c);

    var w = new Window("dialog", "Instantanés");
    w.alignChildren = "fill";
    var pN = w.add("panel", undefined, "Nouvel instantané de la sélection (" + doc.selection.length + " objet(s))"); pN.orientation = "row";
    var d = new Date(), eNom = pN.add("edittext", undefined, "Version " + pad(d.getHours()) + "h" + pad(d.getMinutes())); eNom.characters = 24;
    var bPrendre = pN.add("button", undefined, "📸 Prendre"); bPrendre.enabled = doc.selection.length > 0;
    var pL = w.add("panel", undefined, "Instantanés enregistrés"); pL.alignChildren = "fill";
    var lb = pL.add("listbox", undefined, []); lb.preferredSize = [380, 160];
    for (var i = 0; i < snaps.length; i++) lb.add("item", snaps[i].name + "   (" + snaps[i].pageItems.length + " objet(s))");
    var cbRemp = pL.add("checkbox", undefined, "Remplacer la version actuelle (sinon : ajouter à côté)"); cbRemp.value = true;
    var gA = pL.add("group");
    var bRest = gA.add("button", undefined, "⟲ Restaurer");
    var bSuppr = gA.add("button", undefined, "Supprimer");
    w.add("button", undefined, "Fermer", { name: "cancel" });
    var action = null;
    bPrendre.onClick = function () { action = "prendre"; w.close(1); };
    bRest.onClick = function () { if (lb.selection) { action = "restaurer"; w.close(1); } };
    bSuppr.onClick = function () { if (lb.selection) { action = "supprimer"; w.close(1); } };
    if (w.show() !== 1 || !action) return;

    if (action === "prendre") {
        var items = []; for (var i = 0; i < doc.selection.length; i++) items.push(doc.selection[i]);
        var id = String(new Date().getTime()).slice(-8);
        for (var i = 0; i < items.length; i++) { var v = lireTag(items[i]); poserTag(items[i], v ? v : id); }
        c = calque(true);
        var g = c.groupItems.add(); g.name = eNom.text || ("Instantané " + id); g.note = id + "|" + items[0].layer.name;
        for (var i = items.length - 1; i >= 0; i--) {
            var cp = items[i].duplicate(g, ElementPlacement.PLACEATBEGINNING); cp.note = items[i].layer.name;
        }
        fermer(c);
        alert("Instantané « " + g.name + " » enregistré.");
    } else {
        c = calque(true);
        var snap = c.groupItems[lb.selection.index];
        if (action === "supprimer") {
            if (confirm("Supprimer l'instantané « " + snap.name + " » ?")) snap.remove();
            fermer(c); return;
        }
        var id = snap.note.split("|")[0], n = 0;
        // Valeurs de tag de l'instantané (les objets d'un même groupe de travail)
        var ids = {}; for (var i = 0; i < snap.pageItems.length; i++) { var v = lireTag(snap.pageItems[i]); if (v) ids[v] = true; }
        ids[id] = true;
        if (cbRemp.value) {
            var aSuppr = [];
            for (var L = 0; L < doc.layers.length; L++) {
                var lay = doc.layers[L]; if (lay.name === NOM) continue;
                for (var i = 0; i < lay.pageItems.length; i++) { var v = lireTag(lay.pageItems[i]); if (v && ids[v] && lay.pageItems[i].parent.typename === "Layer") aSuppr.push(lay.pageItems[i]); }
            }
            for (var i = 0; i < aSuppr.length; i++) { try { aSuppr[i].remove(); n++; } catch (e) {} }
        }
        doc.selection = null;
        for (var i = snap.pageItems.length - 1; i >= 0; i--) {
            var src = snap.pageItems[i], dest;
            try { dest = doc.layers.getByName(src.note); } catch (e) { dest = doc.layers[0]; }
            dest.locked = false; dest.visible = true;
            var r = src.duplicate(dest, ElementPlacement.PLACEATBEGINNING); r.note = ""; r.selected = true;
        }
        fermer(c);
        alert("Instantané « " + snap.name + " » restauré" + (cbRemp.value ? " (" + n + " objet(s) remplacé(s))." : "."));
    }
})();
