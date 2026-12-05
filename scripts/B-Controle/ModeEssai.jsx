// Mode essai : mettez la sélection « à l'essai », modifiez-la librement,
// puis relancez le script pour comparer AVANT / APRÈS et valider ou annuler.
#target illustrator
(function () {
    if (!app.documents.length) { alert("Aucun document ouvert."); return; }
    var doc = app.activeDocument, NOM = "Essai — AVANT", TAG = "essai";
    var calque = null; try { calque = doc.layers.getByName(NOM); } catch (e) {}
    function lireTag(it) { try { return it.tags.getByName(TAG).value; } catch (e) { return null; } }
    function poserTag(it) { try { it.tags.getByName(TAG); } catch (e) { var t = it.tags.add(); t.name = TAG; t.value = "1"; } }
    function oterTag(it) { try { it.tags.getByName(TAG).remove(); } catch (e) {} }
    function objetsEnEssai() {
        var res = [];
        for (var L = 0; L < doc.layers.length; L++) {
            var lay = doc.layers[L]; if (lay.name === NOM) continue;
            for (var i = 0; i < lay.pageItems.length; i++) if (lay.pageItems[i].parent.typename === "Layer" && lireTag(lay.pageItems[i])) res.push(lay.pageItems[i]);
        }
        return res;
    }

    if (!calque) { // --- Démarrer un essai ---
        if (!doc.selection.length) { alert("Sélectionnez les objets à mettre à l'essai."); return; }
        if (!confirm("Démarrer un essai sur " + doc.selection.length + " objet(s) ?\n\nModifiez-les librement, puis relancez « Mode essai » pour comparer, valider ou annuler.")) return;
        var items = []; for (var i = 0; i < doc.selection.length; i++) items.push(doc.selection[i]);
        calque = doc.layers.add(); calque.name = NOM; calque.move(doc, ElementPlacement.PLACEATEND);
        for (var i = items.length - 1; i >= 0; i--) {
            poserTag(items[i]);
            var cp = items[i].duplicate(calque, ElementPlacement.PLACEATBEGINNING); cp.note = items[i].layer.name;
        }
        calque.visible = false; calque.locked = true;
        return;
    }

    // --- Essai en cours ---
    var actuels = objetsEnEssai(), vueAvant = false;
    function basculer(avant) {
        calque.visible = avant;
        for (var i = 0; i < actuels.length; i++) { try { actuels[i].hidden = avant; } catch (e) {} }
        app.redraw();
    }
    var w = new Window("dialog", "Mode essai en cours");
    w.alignChildren = "fill";
    w.add("statictext", undefined, "Essai en cours : " + calque.pageItems.length + " objet(s) d'origine, " + actuels.length + " objet(s) modifié(s).");
    var bComp = w.add("button", undefined, "👁  Afficher AVANT");
    bComp.onClick = function () { vueAvant = !vueAvant; basculer(vueAvant); bComp.text = vueAvant ? "👁  Afficher APRÈS" : "👁  Afficher AVANT"; };
    var g = w.add("group"); g.alignment = "fill";
    var bVal = g.add("button", undefined, "✔ Garder la modification");
    var bAnn = g.add("button", undefined, "✘ Revenir à AVANT");
    w.add("button", undefined, "Continuer l'essai", { name: "cancel" });
    var choix = null;
    bVal.onClick = function () { choix = "valider"; w.close(1); };
    bAnn.onClick = function () { choix = "annuler"; w.close(1); };
    w.show();
    basculer(false);
    if (!choix) return;

    calque.locked = false;
    if (choix === "valider") {
        for (var i = 0; i < actuels.length; i++) oterTag(actuels[i]);
        calque.remove();
    } else {
        for (var i = 0; i < actuels.length; i++) { try { actuels[i].remove(); } catch (e) {} }
        doc.selection = null;
        for (var i = calque.pageItems.length - 1; i >= 0; i--) {
            var src = calque.pageItems[i], dest;
            try { dest = doc.layers.getByName(src.note); } catch (e) { dest = doc.layers[0]; }
            dest.locked = false;
            var r = src.duplicate(dest, ElementPlacement.PLACEATBEGINNING); r.note = ""; oterTag(r); r.selected = true;
        }
        calque.remove();
    }
})();
