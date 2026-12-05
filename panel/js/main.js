var cs = new CSInterface();
var info = document.getElementById("info");

document.querySelectorAll("button[data-fn]").forEach(function (b) {
  b.addEventListener("click", function () {
    cs.evalScript(b.dataset.fn, function (res) { info.textContent = res; });
  });
});

// Boutons générés à partir du dossier "scripts" copié par l'installateur.
function nomLisible(n) { return n.replace(/([a-zà-ÿ])([A-Z])/g, "$1 $2"); }
var racine = cs.getSystemPath(SystemPath.EXTENSION) + "/scripts";
cs.evalScript('listerScripts("' + racine.replace(/\\/g, "/") + '")', function (res) {
  if (!res || res === "EvalScript error.") return;
  var zone = document.getElementById("scripts"), cat = null;
  res.split("\n").forEach(function (ligne) {
    var p = ligne.split("|");
    if (p[0] !== cat) {
      cat = p[0];
      var h = document.createElement("h3");
      h.textContent = cat.replace(/^\d+-/, "");
      zone.appendChild(h);
    }
    var b = document.createElement("button");
    b.textContent = nomLisible(p[1]);
    b.addEventListener("click", function () {
      info.textContent = "";
      cs.evalScript('lancerScript("' + p[2].replace(/"/g, '\\"') + '")', function (r) { info.textContent = r; });
    });
    zone.appendChild(b);
  });
});
