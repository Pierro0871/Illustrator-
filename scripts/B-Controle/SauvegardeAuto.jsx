// Réglages de la sauvegarde automatique : quand elle est active, les scripts qui modifient
// ou exportent (Nettoyeur, Remplacement global, Préparation découpe, exports...) font d'abord
// une copie de sécurité du fichier.
#target illustrator
(function () {
    var dossierPrefs = new Folder(Folder.userData + "/MesOutilsIllustrator");
    if (!dossierPrefs.exists) dossierPrefs.create();
    var fPrefs = new File(dossierPrefs + "/sauvegarde-auto.txt");
    var p = { actif: "0", enregistrer: "1", max: "10", dossier: "" };
    if (fPrefs.exists) {
        fPrefs.encoding = "UTF-8"; fPrefs.open("r");
        var lignes = fPrefs.read().split(/\r?\n/); fPrefs.close();
        for (var i = 0; i < lignes.length; i++) { var k = lignes[i].indexOf("="); if (k > 0) p[lignes[i].substr(0, k)] = lignes[i].substr(k + 1); }
    }

    var w = new Window("dialog", "Sauvegarde automatique");
    w.alignChildren = "fill";
    var cbActif = w.add("checkbox", undefined, "Activer la sauvegarde avant chaque script qui modifie ou exporte"); cbActif.value = p.actif === "1";
    var cbEnr = w.add("checkbox", undefined, "Enregistrer le document avant la copie (inclut les modifications en cours)"); cbEnr.value = p.enregistrer === "1";
    var gM = w.add("group"); gM.add("statictext", undefined, "Garder au maximum :");
    var eMax = gM.add("edittext", undefined, p.max); eMax.characters = 4; gM.add("statictext", undefined, "copies par fichier");
    var pD = w.add("panel", undefined, "Emplacement des copies"); pD.alignChildren = "fill";
    var rCote = pD.add("radiobutton", undefined, "Dossier « Sauvegardes auto » à côté du fichier");
    var rPerso = pD.add("radiobutton", undefined, "Un seul dossier :");
    var gD = pD.add("group"); var eD = gD.add("edittext", undefined, p.dossier); eD.characters = 34;
    var bD = gD.add("button", undefined, "…");
    if (p.dossier) rPerso.value = true; else rCote.value = true;
    bD.onClick = function () { var f = Folder.selectDialog("Dossier des sauvegardes"); if (f) { eD.text = f.fsName; rPerso.value = true; } };
    var bOuvrir = w.add("button", undefined, "Ouvrir le dossier des sauvegardes");
    bOuvrir.onClick = function () {
        var f = rPerso.value && eD.text ? new Folder(eD.text) : (app.documents.length && app.activeDocument.path != "" ? new Folder(app.activeDocument.path + "/Sauvegardes auto") : null);
        if (f && f.exists) f.execute(); else alert("Dossier inexistant (aucune sauvegarde pour l'instant).");
    };
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Enregistrer", { name: "ok" });
    if (w.show() !== 1) return;

    fPrefs.encoding = "UTF-8"; fPrefs.open("w");
    fPrefs.write("actif=" + (cbActif.value ? 1 : 0) + "\nenregistrer=" + (cbEnr.value ? 1 : 0) + "\nmax=" + (parseInt(eMax.text, 10) || 10) + "\ndossier=" + (rPerso.value ? eD.text : ""));
    fPrefs.close();
    alert("Sauvegarde automatique " + (cbActif.value ? "ACTIVÉE." : "désactivée."));
})();
