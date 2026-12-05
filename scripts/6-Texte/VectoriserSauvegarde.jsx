// Vectorise les textes en gardant une copie modifiable sur un calque masqué et verrouillé.
// Relancer le script permet de RESTAURER les textes modifiables.
#target illustrator
(function () {
    if (!app.documents.length) { alert("Aucun document ouvert."); return; }
    var doc = app.activeDocument, NOM_CALQUE = "Textes (sauvegarde)", PREFIXE = "TXT-VECT-";
    var calque = null; try { calque = doc.layers.getByName(NOM_CALQUE); } catch (e) {}

    var w = new Window("dialog", "Vectoriser + sauvegarde");
    w.alignChildren = "left";
    var rVect = w.add("radiobutton", undefined, "Vectoriser les textes (en gardant une sauvegarde)");
    var rRest = w.add("radiobutton", undefined, "Restaurer les textes modifiables" + (calque ? " (" + calque.textFrames.length + " sauvegardé(s))" : ""));
    rRest.enabled = !!calque; rVect.value = true;
    var cbSel = w.add("checkbox", undefined, "Seulement la sélection"); cbSel.enabled = doc.selection.length > 0;
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "OK", { name: "ok" });
    if (w.show() !== 1) return;

    if (rVect.value) {
        var frames = [];
        if (cbSel.value) {
            (function p(items) { for (var i = 0; i < items.length; i++) { if (items[i].typename === "TextFrame") frames.push(items[i]); else if (items[i].typename === "GroupItem") p(items[i].pageItems); } })(doc.selection);
        } else for (var i = 0; i < doc.textFrames.length; i++) frames.push(doc.textFrames[i]);
        if (calque) { calque.locked = false; } else { calque = doc.layers.add(); calque.name = NOM_CALQUE; calque.move(doc, ElementPlacement.PLACEATEND); }
        calque.visible = true;
        var n = 0, id = new Date().getTime();
        for (var i = 0; i < frames.length; i++) {
            var tf = frames[i];
            if (tf.layer.name === NOM_CALQUE) continue;
            try {
                var cle = PREFIXE + id + "-" + i;
                var copie = tf.duplicate(calque, ElementPlacement.PLACEATEND);
                copie.name = cle; copie.note = tf.layer.name;
                var grp = tf.createOutline(); grp.name = cle;
                n++;
            } catch (e) {}
        }
        calque.visible = false; calque.locked = true;
        alert(n + " texte(s) vectorisé(s).\nLes originaux sont sur le calque masqué « " + NOM_CALQUE + " ».\nRelancez le script pour les restaurer.");
    } else {
        calque.locked = false; calque.visible = true;
        var groupes = {};
        for (var i = 0; i < doc.groupItems.length; i++) { var gi = doc.groupItems[i]; if (gi.name.indexOf(PREFIXE) === 0) groupes[gi.name] = gi; }
        var n = 0;
        for (var i = calque.textFrames.length - 1; i >= 0; i--) {
            var tf = calque.textFrames[i], dest = null;
            if (cbSel.value) {
                var choisi = false;
                for (var s = 0; s < doc.selection.length; s++) if (doc.selection[s].name === tf.name) choisi = true;
                if (!choisi) continue;
            }
            try { dest = doc.layers.getByName(tf.note); } catch (e) { dest = doc.layers[0]; }
            var gr = groupes[tf.name];
            try {
                dest.locked = false;
                if (gr) { tf.move(gr, ElementPlacement.PLACEBEFORE); gr.remove(); }
                else tf.move(dest, ElementPlacement.PLACEATBEGINNING);
                tf.name = ""; tf.note = ""; n++;
            } catch (e) {}
        }
        if (calque.pageItems.length === 0) calque.remove(); else { calque.visible = false; calque.locked = true; }
        alert(n + " texte(s) restauré(s).");
    }
})();
