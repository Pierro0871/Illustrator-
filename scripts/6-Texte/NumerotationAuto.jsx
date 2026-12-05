// Numérotation automatique : duplique la sélection en grille et remplace ### par 001, 002...
// Le nombre de # donne le nombre de chiffres (## = 01, #### = 0001).
#target illustrator
(function () {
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
