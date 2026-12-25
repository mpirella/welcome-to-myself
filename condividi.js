/* Pulsante "Condividi". Sul telefono apre il pannello del telefono, sul computer un piccolo menu.
   Nella pagina: <span class="cond"><button data-condividi="indirizzo" data-titolo="titolo">Condividi</button></span> */
(function () {
  "use strict";
  var aperto = null;
  function chiudi(torna) {
    if (!aperto) return;
    var b = aperto.b; aperto.m.remove(); b.setAttribute("aria-expanded", "false"); aperto = null;
    if (torna) b.focus();
  }
  function copia(testo) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(testo);
    return new Promise(function (si, no) {
      var t = document.createElement("textarea"); t.value = testo; t.style.cssText = "position:fixed;opacity:0"; document.body.append(t); t.select();
      var ok = document.execCommand("copy"); t.remove(); ok ? si() : no();
    });
  }
  function menu(b, url, titolo) {
    var u = encodeURIComponent(url), t = encodeURIComponent(titolo), m = document.createElement("span");
    m.className = "cond-menu";
    [["Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + u], ["X", "https://x.com/intent/post?text=" + t + "&url=" + u], ["WhatsApp", "https://wa.me/?text=" + t + "%20" + u]].forEach(function (v) {
      var a = document.createElement("a"); a.href = v[1]; a.target = "_blank"; a.rel = "noopener"; a.textContent = v[0];
      a.addEventListener("click", function () { setTimeout(function () { chiudi(false); }, 0); }); m.append(a);
    });
    var c = document.createElement("button"); c.type = "button"; c.textContent = "Copia il link";
    c.addEventListener("click", function () {
      copia(url).then(function () { c.textContent = "Link copiato"; setTimeout(function () { if (aperto && aperto.m === m) chiudi(true); }, 1200); }, function () { window.prompt("Copia il link", url); });
    });
    m.append(c); b.parentNode.append(m); b.setAttribute("aria-expanded", "true"); aperto = { b: b, m: m };
    var r = m.getBoundingClientRect();
    if (r.right > document.documentElement.clientWidth - 8) m.classList.add("a-destra");
    if (r.bottom > innerHeight - (document.querySelector(".barra:not([hidden])") ? 90 : 8)) m.classList.add("in-su");
    m.firstChild.focus({ preventScroll: true });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-condividi]");
    if (!b) { if (aperto && !aperto.m.contains(e.target)) chiudi(false); return; }
    var url = b.getAttribute("data-condividi"), titolo = b.getAttribute("data-titolo"), gia = aperto && aperto.b === b;
    chiudi(false); if (gia) return;
    if (navigator.share && matchMedia("(pointer:coarse)").matches) {
      navigator.share({ title: titolo, text: titolo, url: url }).catch(function (x) { if (x.name !== "AbortError") menu(b, url, titolo); });
    } else menu(b, url, titolo);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && aperto) { e.preventDefault(); chiudi(true); } });
})();
