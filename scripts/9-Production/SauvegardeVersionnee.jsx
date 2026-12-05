// Enregistre le document puis en garde une copie numérotée (v01, v02...) dans un dossier « Versions »,
// avec un journal des modifications. Permet aussi d'ouvrir une ancienne version.
#target illustrator
(function () {
    if (!app.documents.length) { alert("Aucun document ouvert."); return; }
    var doc = app.activeDocument;
    if (doc.path == "") { alert("Enregistrez d'abord le document une première fois (Ctrl+S)."); return; }

    var base = doc.name.replace(/\.[^.]+$/, ""), ext = (doc.name.match(/\.[^.]+$/) || [".ai"])[0];
    var dossier = new Folder(doc.path + "/Versions"); if (!dossier.exists) dossier.create();
    var journal = new File(dossier + "/" + base + "_journal.txt");

    function versions() {
        var res = [], fs = dossier.getFiles(function (f) { return f instanceof File && decodeURI(f.name).indexOf(base + "_v") === 0; });
        for (var i = 0; i < fs.length; i++) { var m = decodeURI(fs[i].name).match(/_v(\d+)\./); if (m) res.push({ n: parseInt(m[1], 10), f: fs[i] }); }
        res.sort(function (a, b) { return b.n - a.n; });
        return res;
    }
    var vs = versions(), suivante = vs.length ? vs[0].n + 1 : 1;
    function pad(n) { return n < 10 ? "0" + n : String(n); }

    var w = new Window("dialog", "Sauvegarde versionnée");
    w.alignChildren = "fill";
    var pN = w.add("panel", undefined, "Nouvelle version : v" + pad(suivante)); pN.alignChildren = "fill";
    pN.add("statictext", undefined, "Commentaire (ce qui a changé) :");
    var eC = pN.add("edittext", undefined, ""); eC.active = true;
    var pA = w.add("panel", undefined, "Versions existantes (" + vs.length + ")"); pA.alignChildren = "fill";
    var lb = pA.add("listbox", undefined, []); lb.preferredSize = [380, 140];
    for (var i = 0; i < vs.length; i++) {
        var d = vs[i].f.modified;
        lb.add("item", "v" + pad(vs[i].n) + "   —   " + d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear() + " " + d.getHours() + "h" + pad(d.getMinutes()));
    }
    var gA = pA.add("group");
    var bOuvrir = gA.add("button", undefined, "Ouvrir la version choisie");
    var bDossier = gA.add("button", undefined, "Ouvrir le dossier");
    var bJournal = gA.add("button", undefined, "Voir le journal");
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Fermer", { name: "cancel" });
    g.add("button", undefined, "Sauvegarder v" + pad(suivante), { name: "ok" });

    bOuvrir.onClick = function () { if (lb.selection) { w.close(2); app.open(vs[lb.selection.index].f); } };
    bDossier.onClick = function () { dossier.execute(); };
    bJournal.onClick = function () { if (journal.exists) journal.execute(); else alert("Journal vide."); };
    if (w.show() !== 1) return;

    doc.save();
    var copie = new File(dossier + "/" + base + "_v" + pad(suivante) + ext);
    if (!new File(doc.fullName).copy(copie)) { alert("Échec de la copie : " + copie.fsName); return; }
    var d = new Date();
    journal.encoding = "UTF-8"; journal.open("a");
    journal.writeln("v" + pad(suivante) + "  " + d.toLocaleString() + "  " + (eC.text || "(sans commentaire)"));
    journal.close();
    alert("Version v" + pad(suivante) + " enregistrée dans :\n" + dossier.fsName);
})();
