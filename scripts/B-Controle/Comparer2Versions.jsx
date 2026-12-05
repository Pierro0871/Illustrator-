// Compare le document actif avec une autre version (.ai) : liste des différences
// et superposition optionnelle de l'autre version en transparence.
#target illustrator
(function () {
    if (!app.documents.length) { alert("Aucun document ouvert."); return; }
    var doc = app.activeDocument, MM = 2.834645669;
    var depart = doc.path != "" ? (new Folder(doc.path + "/Versions").exists ? new Folder(doc.path + "/Versions") : doc.path) : Folder.myDocuments;
    var fichier = File(depart + "/x").openDlg("Version à comparer avec « " + doc.name + " »", "Illustrator:*.ai;*.pdf;*.eps");
    if (!fichier) return;
    if (doc.path != "" && fichier.fsName === new File(doc.fullName).fsName) { alert("Choisissez un autre fichier que le document actif."); return; }

    function profil(d) {
        var p = { plans: {}, calques: {}, types: {}, textes: {}, polices: {}, nuances: {}, liens: {}, total: d.pageItems.length };
        for (var i = 0; i < d.artboards.length; i++) { var r = d.artboards[i].artboardRect; p.plans[d.artboards[i].name] = Math.round((r[2] - r[0]) / MM) + "×" + Math.round((r[1] - r[3]) / MM) + " mm"; }
        for (var i = 0; i < d.layers.length; i++) p.calques[d.layers[i].name] = d.layers[i].pageItems.length;
        for (var i = 0; i < d.pageItems.length; i++) { var t = d.pageItems[i].typename; p.types[t] = (p.types[t] || 0) + 1; }
        for (var i = 0; i < d.textFrames.length; i++) {
            var c = d.textFrames[i].contents.replace(/[\r\n]+/g, " ⏎ "); p.textes[c] = (p.textes[c] || 0) + 1;
            try { var f = d.textFrames[i].textRange.characterAttributes.textFont; p.polices[f.family + " " + f.style] = true; } catch (e) {}
        }
        for (var i = 0; i < d.swatches.length; i++) p.nuances[d.swatches[i].name] = true;
        for (var i = 0; i < d.placedItems.length; i++) { try { p.liens[decodeURI(d.placedItems[i].file.name)] = true; } catch (e) {} }
        return p;
    }
    var A = profil(doc);
    var autre = app.open(fichier), B = profil(autre);
    var L = [];
    function court(s) { return s.length > 70 ? s.substr(0, 67) + "…" : s; }
    function diffCles(titre, a, b, valeur) {
        var aj = [], su = [], ch = [];
        for (var k in a) { if (!(k in b)) aj.push(k); else if (valeur && a[k] !== b[k]) ch.push(k + " : " + b[k] + " → " + a[k]); }
        for (var k in b) if (!(k in a)) su.push(k);
        if (!aj.length && !su.length && !ch.length) return;
        L.push(""); L.push("■ " + titre);
        for (var i = 0; i < aj.length; i++) L.push("  + " + court(aj[i]) + (valeur && typeof a[aj[i]] !== "boolean" ? "  (" + a[aj[i]] + ")" : ""));
        for (var i = 0; i < su.length; i++) L.push("  − " + court(su[i]));
        for (var i = 0; i < ch.length; i++) L.push("  ~ " + court(ch[i]));
    }
    L.push("Actuel : " + doc.name + "   vs   Autre : " + decodeURI(fichier.name));
    L.push("Objets : " + B.total + " → " + A.total + " (" + (A.total - B.total >= 0 ? "+" : "") + (A.total - B.total) + ")");
    L.push("(+ ajouté dans l'actuel, − absent de l'actuel, ~ modifié)");
    diffCles("Plans de travail", A.plans, B.plans, true);
    diffCles("Calques (nombre d'objets)", A.calques, B.calques, true);
    diffCles("Types d'objets", A.types, B.types, true);
    diffCles("Textes", A.textes, B.textes, false);
    diffCles("Polices", A.polices, B.polices, false);
    diffCles("Nuances", A.nuances, B.nuances, false);
    diffCles("Images liées", A.liens, B.liens, false);
    if (L.length <= 3) L.push("\n✔ Aucune différence de structure détectée (les positions et couleurs ne sont pas comparées en détail).");

    var w = new Window("dialog", "Comparaison de versions");
    var e = w.add("edittext", undefined, L.join("\n"), { multiline: true, readonly: true, scrolling: true }); e.preferredSize = [560, 380];
    var cbSup = w.add("checkbox", undefined, "Superposer l'autre version en transparence sur un calque (pour comparer visuellement)");
    var g = w.add("group"); g.alignment = "right"; g.add("button", undefined, "Fermer", { name: "ok" });
    w.show();

    if (cbSup.value) {
        app.activeDocument = doc;
        var c = doc.layers.add(); c.name = "Comparaison — " + decodeURI(fichier.name);
        app.activeDocument = autre;
        for (var i = autre.layers.length - 1; i >= 0; i--) {
            var lay = autre.layers[i]; if (!lay.visible) continue;
            for (var j = lay.pageItems.length - 1; j >= 0; j--) { try { if (lay.pageItems[j].parent.typename === "Layer") lay.pageItems[j].duplicate(c, ElementPlacement.PLACEATBEGINNING); } catch (e2) {} }
        }
        app.activeDocument = doc;
        c.opacity = 40; c.locked = true;
    }
    autre.close(SaveOptions.DONOTSAVECHANGES);
    app.activeDocument = doc;
    if (cbSup.value) alert("Autre version superposée à 40 % sur le calque « Comparaison ». Supprimez ce calque une fois terminé.");
})();
