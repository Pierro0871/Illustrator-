var cs = new CSInterface();
document.querySelectorAll("button[data-fn]").forEach(function (b) {
  b.addEventListener("click", function () {
    cs.evalScript(b.dataset.fn, function (res) {
      document.getElementById("info").textContent = res;
    });
  });
});
