// Renommage en lot de calques, plans de travail ou objets sélectionnés.
#target illustrator
(function () {
    if (!app.documents.length) { alert("Aucun document ouvert."); return; }
    var doc = app.activeDocument;

    var w = new Window("dialog", "Renommage en lot");
    w.alignChildren = "fill";
    var pCible = w.add("panel", undefined, "Cible"); pCible.orientation = "row";
    var rCalques = pCible.add("radiobutton", undefined, "Calques");
    var rPlans = pCible.add("radiobutton", undefined, "Plans de travail");
    var rObjets = pCible.add("radiobutton", undefined, "Objets sélectionnés");
    if (doc.selection.length) rObjets.value = true; else rCalques.value = true;

    function champ(parent, label, val, largeur) {
        var g = parent.add("group"); g.add("statictext", undefined, label).preferredSize.width = 110;
        var e = g.add("edittext", undefined, val); e.characters = largeur || 20; return e;
    }
    var pTexte = w.add("panel", undefined, "Nom"); pTexte.alignChildren = "left";
    var cbGarder = pTexte.add("checkbox", undefined, "Garder le nom d'origine"); cbGarder.value = true;
    var eFind = champ(pTexte, "Chercher :", "");
    var eRepl = champ(pTexte, "Remplacer par :", "");
    var ePre = champ(pTexte, "Préfixe :", "");
    var eSuf = champ(pTexte, "Suffixe :", "");
    var pNum = w.add("panel", undefined, "Numérotation"); pNum.alignChildren = "left";
    var cbNum = pNum.add("checkbox", undefined, "Ajouter un numéro à la fin");
    var eDebut = champ(pNum, "Début :", "1", 5);
    var eChiffres = champ(pNum, "Nb de chiffres :", "2", 5);
    var eSep = champ(pNum, "Séparateur :", " ", 5);
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Renommer", { name: "ok" });
    if (w.show() !== 1) return;

    var cibles = rCalques.value ? doc.layers : rPlans.value ? doc.artboards : doc.selection;
    if (!cibles.length) { alert("Rien à renommer."); return; }
    var debut = parseInt(eDebut.text, 10) || 1, chiffres = parseInt(eChiffres.text, 10) || 1;

    function pad(n) { var s = String(n); while (s.length < chiffres) s = "0" + s; return s; }
    for (var i = 0; i < cibles.length; i++) {
        var nom = cbGarder.value ? cibles[i].name : "";
        if (eFind.text !== "") nom = nom.split(eFind.text).join(eRepl.text);
        nom = ePre.text + nom + eSuf.text;
        if (cbNum.value) nom += (nom ? eSep.text : "") + pad(debut + i);
        try { cibles[i].name = nom; } catch (e) {}
    }
    alert(cibles.length + " élément(s) renommé(s).");
})();
