// Renomme tous les calques : <préfixe> 01, <préfixe> 02...
#target illustrator
(function () {
    if (app.documents.length === 0) { alert("Aucun document ouvert."); return; }
    var prefixe = prompt("Préfixe des calques :", "Calque");
    if (prefixe === null) return;
    var calques = app.activeDocument.layers;
    for (var i = 0; i < calques.length; i++) {
        var n = i + 1;
        calques[i].name = prefixe + " " + (n < 10 ? "0" + n : n);
    }
    alert(calques.length + " calque(s) renommé(s).");
})();
