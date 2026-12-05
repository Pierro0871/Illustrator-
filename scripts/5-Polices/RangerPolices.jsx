// Range des polices dans des dossiers (copie des fichiers, les originaux ne sont jamais déplacés).
// Source : polices du document actif ou toutes les polices installées.
// Classement : par famille, par première lettre, ou par catégorie (Serif, Sans, Script, Mono...).
#target illustrator
(function () {
    var w = new Window("dialog", "Ranger mes polices");
    w.alignChildren = "fill";
    var pS = w.add("panel", undefined, "Quelles polices ?"); pS.alignChildren = "left";
    var rDoc = pS.add("radiobutton", undefined, "Celles utilisées dans le document actif");
    var rTout = pS.add("radiobutton", undefined, "Toutes les polices installées");
    if (app.documents.length) rDoc.value = true; else { rTout.value = true; rDoc.enabled = false; }
    var pC = w.add("panel", undefined, "Classer par"); pC.alignChildren = "left";
    var rFam = pC.add("radiobutton", undefined, "Famille  (ex. Montserrat/Montserrat-Bold.otf)"); rFam.value = true;
    var rLet = pC.add("radiobutton", undefined, "Première lettre puis famille  (ex. M/Montserrat/...)");
    var rCat = pC.add("radiobutton", undefined, "Catégorie devinée puis famille  (Serif, Sans, Script, Mono, Display)");
    var cbListe = w.add("checkbox", undefined, "Créer aussi une liste (Polices.txt)"); cbListe.value = true;
    w.add("statictext", undefined, "Les fichiers sont COPIÉS : vos polices installées ne bougent pas.");
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Choisir le dossier…", { name: "ok" });
    if (w.show() !== 1) return;

    var dest = Folder.selectDialog("Dossier où ranger les polices"); if (!dest) return;

    // Liste des polices à traiter
    var polices = [], vues = {};
    function ajouter(f) { if (f && !vues[f.name]) { vues[f.name] = true; polices.push(f); } }
    if (rDoc.value) {
        var doc = app.activeDocument;
        for (var i = 0; i < doc.textFrames.length; i++) {
            var rs = doc.textFrames[i].textRanges;
            for (var j = 0; j < rs.length; j++) { try { ajouter(rs[j].characterAttributes.textFont); } catch (e) {} }
        }
    } else {
        for (var i = 0; i < app.textFonts.length; i++) ajouter(app.textFonts[i]);
    }
    if (!polices.length) { alert("Aucune police trouvée."); return; }

    function propre(s) { return String(s).replace(/[\\\/:*?"<>|]/g, "_").replace(/^\s+|\s+$/g, "") || "Sans nom"; }
    function categorie(fam) {
        var f = fam.toLowerCase();
        if (/mono|code|courier|consol|menlo/.test(f)) return "Mono";
        if (/script|hand|brush|signature|calligra|marker|pacifico|lobster/.test(f)) return "Script";
        if (/sans|grotesk|grotesque|gothic|helvetica|arial|futura|montserrat|roboto|inter|lato|open|poppins|verdana|segoe|myriad|avenir/.test(f)) return "Sans";
        if (/serif|times|garamond|georgia|baskerville|bodoni|caslon|minion|didot|playfair|merriweather|cambria/.test(f)) return "Serif";
        if (/display|poster|black|stencil|impact/.test(f)) return "Display";
        return "Autres";
    }
    function dossier(chemin) { var f = new Folder(chemin); if (!f.exists) f.create(); return f; }

    var copiees = 0, protegees = [], erreurs = [], liste = [];
    var progression = new Window("palette", "Rangement des polices…");
    var barre = progression.add("progressbar", undefined, 0, polices.length); barre.preferredSize.width = 300;
    progression.show();

    for (var i = 0; i < polices.length; i++) {
        barre.value = i + 1; if (i % 20 === 0) progression.update();
        var p = polices[i], fam = propre(p.family || p.name), loc = "";
        try { loc = p.location; } catch (e) {}
        liste.push(p.family + " — " + p.style + "   [" + (loc || "Adobe Fonts / protégée") + "]");
        if (!loc) { protegees.push(p.name); continue; }
        var fichier = new File(loc);
        if (!fichier.exists) { erreurs.push(p.name + " (fichier introuvable)"); continue; }
        var chemin = dest.fsName;
        if (rLet.value) chemin += "/" + fam.charAt(0).toUpperCase();
        if (rCat.value) chemin += "/" + categorie(fam);
        dossier(chemin);
        var cible = dossier(chemin + "/" + fam);
        var sortie = new File(cible.fsName + "/" + fichier.name);
        if (sortie.exists) { copiees++; continue; } // fichier déjà copié (ex. collection .ttc)
        if (fichier.copy(sortie)) copiees++; else erreurs.push(p.name + " (" + fichier.error + ")");
    }
    progression.close();

    if (cbListe.value) {
        liste.sort();
        var t = new File(dest.fsName + "/Polices.txt"); t.encoding = "UTF-8";
        t.open("w"); t.write(liste.join("\n")); t.close();
    }
    alert(copiees + " police(s) rangée(s) dans :\n" + dest.fsName +
          (protegees.length ? "\n\n" + protegees.length + " police(s) Adobe Fonts ignorée(s) (fichiers protégés, non copiables)." : "") +
          (erreurs.length ? "\n\nErreurs :\n" + erreurs.slice(0, 15).join("\n") : ""));
})();
