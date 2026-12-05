// Renommage en lot de calques, plans de travail ou objets sélectionnés.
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
    sauvegardeAuto("Renommage");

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
