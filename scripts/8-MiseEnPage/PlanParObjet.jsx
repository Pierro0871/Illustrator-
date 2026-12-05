// Crée un plan de travail autour de chaque objet sélectionné.
#target illustrator
(function () {
    if (!app.documents.length || !app.activeDocument.selection.length) { alert("Sélectionnez des objets."); return; }
    var doc = app.activeDocument, MM = 2.834645669;
    var sel = []; for (var i = 0; i < doc.selection.length; i++) sel.push(doc.selection[i]);

    var w = new Window("dialog", "Un plan de travail par objet");
    w.alignChildren = "left";
    var gM = w.add("group"); gM.add("statictext", undefined, "Marge (mm) :");
    var eM = gM.add("edittext", undefined, "5"); eM.characters = 5;
    var cbCarre = w.add("checkbox", undefined, "Plans carrés (pour icônes)");
    var cbArr = w.add("checkbox", undefined, "Arrondir les dimensions au pixel"); cbArr.value = true;
    var gN = w.add("group"); gN.add("statictext", undefined, "Nom :");
    var rNomObj = gN.add("radiobutton", undefined, "Nom de l'objet"); rNomObj.value = true;
    gN.add("radiobutton", undefined, "Numéro");
    var gP = w.add("group"); gP.add("statictext", undefined, "Préfixe :");
    var eP = gP.add("edittext", undefined, "Plan "); eP.characters = 12;
    var cbSuppr = w.add("checkbox", undefined, "Supprimer les plans de travail existants");
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Créer", { name: "ok" });
    if (w.show() !== 1) return;

    var marge = (parseFloat(eM.text.replace(",", ".")) || 0) * MM, anciens = doc.artboards.length;
    sel.sort(function (a, b) { var A = a.visibleBounds, B = b.visibleBounds; return Math.abs(A[1] - B[1]) > 5 ? B[1] - A[1] : A[0] - B[0]; });
    for (var i = 0; i < sel.length; i++) {
        var b = sel[i].visibleBounds, L = b[0] - marge, T = b[1] + marge, R = b[2] + marge, B = b[3] - marge;
        if (cbCarre.value) {
            var c = Math.max(R - L, T - B), cx = (L + R) / 2, cy = (T + B) / 2;
            L = cx - c / 2; R = cx + c / 2; T = cy + c / 2; B = cy - c / 2;
        }
        if (cbArr.value) { L = Math.floor(L); T = Math.ceil(T); R = Math.ceil(R); B = Math.floor(B); }
        try {
            var a = doc.artboards.add([L, T, R, B]);
            a.name = (rNomObj.value && sel[i].name) ? sel[i].name : eP.text + (i + 1);
        } catch (e) { alert("Limite de plans de travail atteinte (" + doc.artboards.length + ")."); break; }
    }
    if (cbSuppr.value) for (var i = anciens - 1; i >= 0; i--) { try { doc.artboards.remove(i); } catch (e) {} }
    alert(sel.length + " plan(s) de travail créé(s).");
})();
