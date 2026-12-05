// Protège des éléments à ne pas toucher (logo, mentions légales...) :
// verrouillage + repère invisible, puis vérification qu'ils n'ont été ni déplacés, ni modifiés, ni supprimés.
#target illustrator
(function () {
    if (!app.documents.length) { alert("Aucun document ouvert."); return; }
    var doc = app.activeDocument, TAG = "protege";
    function lire(it) { try { return it.tags.getByName(TAG).value; } catch (e) { return null; } }
    function poser(it, v) { try { it.tags.getByName(TAG).value = v; } catch (e) { var t = it.tags.add(); t.name = TAG; t.value = v; } }
    function empreinte(it) {
        var b = it.geometricBounds, s = [];
        for (var i = 0; i < 4; i++) s.push(Math.round(b[i] * 10));
        if (it.typename === "TextFrame") s.push(it.contents.length + ":" + it.contents.substr(0, 40));
        if (it.typename === "PathItem") s.push(it.pathPoints.length);
        return s.join(",");
    }
    function protegesActuels() {
        var res = [];
        for (var i = 0; i < doc.pageItems.length; i++) { var v = lire(doc.pageItems[i]); if (v) res.push({ it: doc.pageItems[i], v: v }); }
        return res;
    }
    // Registre (liste des éléments protégés) stocké dans le document : un tracé invisible
    function registre(creer) {
        var c = null; try { c = doc.layers.getByName("Registre protégé"); } catch (e) {
            if (!creer) return null; c = doc.layers.add(); c.name = "Registre protégé"; c.move(doc, ElementPlacement.PLACEATEND);
        }
        c.locked = false; c.visible = true;
        var p = null; for (var i = 0; i < c.pathItems.length; i++) if (c.pathItems[i].name === "registre") p = c.pathItems[i];
        if (!p && creer) { p = c.pathItems.rectangle(0, 0, 1, 1); p.name = "registre"; p.filled = false; p.stroked = false; p.note = ""; }
        return { calque: c, p: p };
    }
    function fermer(r) { if (r) { r.calque.visible = false; r.calque.locked = true; } }

    var proteges = protegesActuels();
    var w = new Window("dialog", "Éléments protégés");
    w.alignChildren = "fill";
    w.add("statictext", undefined, proteges.length + " élément(s) protégé(s) dans ce document.");
    var b1 = w.add("button", undefined, "🔒 Protéger la sélection (" + doc.selection.length + ")"); b1.enabled = doc.selection.length > 0;
    var b2 = w.add("button", undefined, "🔍 Vérifier les éléments protégés");
    var b3 = w.add("button", undefined, "Sélectionner les éléments protégés (déverrouillés temporairement)");
    var b4 = w.add("button", undefined, "Retirer la protection de la sélection");
    var b5 = w.add("button", undefined, "Re-verrouiller tout ce qui est protégé");
    w.add("button", undefined, "Fermer", { name: "cancel" });
    var act = null;
    b1.onClick = function () { act = 1; w.close(1); }; b2.onClick = function () { act = 2; w.close(1); };
    b3.onClick = function () { act = 3; w.close(1); }; b4.onClick = function () { act = 4; w.close(1); };
    b5.onClick = function () { act = 5; w.close(1); };
    w.show(); if (!act) return;

    if (act === 1) {
        var r = registre(true), ids = r.p.note ? r.p.note.split(";") : [], sel = [];
        for (var i = 0; i < doc.selection.length; i++) sel.push(doc.selection[i]);
        for (var i = 0; i < sel.length; i++) {
            var id = "P" + String(new Date().getTime()).slice(-6) + i, nom = sel[i].name || sel[i].typename;
            poser(sel[i], id + "|" + empreinte(sel[i]));
            ids.push(id + "=" + nom.replace(/[;=]/g, " "));
            sel[i].locked = true;
        }
        r.p.note = ids.join(";"); fermer(r);
        doc.selection = null;
        alert(sel.length + " élément(s) protégé(s) et verrouillé(s).");
    } else if (act === 2) {
        var r = registre(false), attendus = {}, ok = 0, modif = [], trouves = {};
        if (r && r.p && r.p.note) { var l = r.p.note.split(";"); for (var i = 0; i < l.length; i++) { var kv = l[i].split("="); attendus[kv[0]] = kv[1]; } }
        fermer(r);
        for (var i = 0; i < proteges.length; i++) {
            var parts = proteges[i].v.split("|"), id = parts[0]; trouves[id] = true;
            if (empreinte(proteges[i].it) === parts[1]) ok++; else modif.push((proteges[i].it.name || proteges[i].it.typename) + " (" + id + ")");
        }
        var manquants = []; for (var k in attendus) if (!trouves[k]) manquants.push(attendus[k] + " (" + k + ")");
        alert("Vérification des éléments protégés\n\n✔ Intacts : " + ok +
              "\n" + (modif.length ? "⚠ Déplacés / modifiés : " + modif.length + "\n  " + modif.join("\n  ") : "✔ Aucun déplacé / modifié") +
              "\n" + (manquants.length ? "✘ SUPPRIMÉS : " + manquants.length + "\n  " + manquants.join("\n  ") : "✔ Aucun supprimé"));
    } else if (act === 3) {
        doc.selection = null;
        for (var i = 0; i < proteges.length; i++) { try { proteges[i].it.locked = false; proteges[i].it.selected = true; } catch (e) {} }
        alert(proteges.length + " élément(s) sélectionné(s). Relancez le script puis « Re-verrouiller » une fois terminé.");
    } else if (act === 4) {
        var r = registre(false), n = 0;
        for (var i = 0; i < doc.selection.length; i++) {
            var it = doc.selection[i], v = lire(it); if (!v) continue;
            try { it.tags.getByName(TAG).remove(); } catch (e) {}
            if (r && r.p) { var id = v.split("|")[0], l = r.p.note.split(";"), keep = []; for (var j = 0; j < l.length; j++) if (l[j].indexOf(id + "=") !== 0) keep.push(l[j]); r.p.note = keep.join(";"); }
            n++;
        }
        fermer(r);
        alert(n + " élément(s) ne sont plus protégés.");
    } else {
        for (var i = 0; i < proteges.length; i++) { try { proteges[i].it.locked = true; } catch (e) {} }
        doc.selection = null;
        alert(proteges.length + " élément(s) re-verrouillé(s).");
    }
})();
