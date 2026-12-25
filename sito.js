(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var fermo = window.matchMedia("(prefers-reduced-motion: reduce)");
  var ICONA_PLAY = "M1 1l18 10L1 21z", ICONA_PAUSA = "M2 1h6v20H2zM12 1h6v20h-6z";
  var BASE = new URL(".", document.currentScript.src).href; // la cartella del sito
  var web = location.protocol !== "file:";

  /* Testata, piede e barra restano fissi mentre cambia la pagina: i loro indirizzi diventano completi */
  document.querySelectorAll(".alto a, footer a, .barra a, link[rel=icon]").forEach(function (a) { a.href = a.href; });

  /* Ascolto */
  var audio = new Audio(), ora = -1;
  audio.preload = "none";
  function pagina(i) { return BASE + "brani/" + BRANI[i].foto + ".html"; }
  function pulito(u) { return u.replace(/[?#].*$/, "").replace(/(index)?\.html$/, ""); }
  function qui() { /* numero del brano aperto, -1 se siamo altrove */
    var p = pulito(location.href);
    for (var i = 0; i < BRANI.length; i++) if (pulito(pagina(i)) === p) return i;
    return -1;
  }
  function suona(i) {
    ora = i;
    audio.src = BASE + "audio/" + BRANI[i].foto + ".mp3";
    $("barra").hidden = false;
    document.body.classList.add("ascolta");
    $("cosa").textContent = BRANI[i].numero + " " + BRANI[i].titolo;
    $("cosa").href = pagina(i);
    avvia();
    if ("mediaSession" in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: BRANI[i].titolo, artist: "Martino Pirella", album: "Welcome to Myself",
        artwork: [{ src: BASE + "foto/00-copertina.jpg", sizes: "1200x1200", type: "image/jpeg" }]
      });
    }
  }
  function avvia() { var p = audio.play(); if (p) p.catch(aggiorna); }
  function alterna() { audio.paused ? avvia() : audio.pause(); }
  function salta(passo) {
    var i = ora + passo, segue = qui() === ora;
    if (i < 0 || i >= BRANI.length) return;
    suona(i);
    if (segue && web) vai(pagina(i)); // chi sta leggendo il brano in ascolto passa al successivo
  }
  function minuti(s) { s = Math.floor(s || 0); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); }
  function aggiorna() {
    var va = ora >= 0 && !audio.paused;
    document.querySelectorAll("[data-suona]").forEach(function (b) {
      var suo = b.dataset.suona === "tutto" || +b.dataset.suona === ora;
      b.textContent = va && suo ? "Pausa" : "Ascolta";
    });
    $("play").setAttribute("aria-label", va ? "Pausa" : "Riproduci");
    $("play").querySelector("path").setAttribute("d", va ? ICONA_PAUSA : ICONA_PLAY);
    $("prima").disabled = ora <= 0;
    $("dopo").disabled = ora < 0 || ora >= BRANI.length - 1;
  }
  function tempo() {
    var p = audio.duration ? audio.currentTime / audio.duration : 0;
    $("linea").value = p * 1000;
    $("linea").style.setProperty("--p", p * 100 + "%");
    $("linea").setAttribute("aria-valuetext", minuti(audio.currentTime) + " di " + minuti(audio.duration));
    $("tempo").textContent = minuti(audio.currentTime) + " / " + minuti(audio.duration);
  }
  audio.addEventListener("play", aggiorna);
  audio.addEventListener("pause", aggiorna);
  audio.addEventListener("timeupdate", tempo);
  audio.addEventListener("loadedmetadata", tempo);
  audio.addEventListener("ended", function () { salta(1); });
  $("linea").addEventListener("input", function () { if (audio.duration) { audio.currentTime = this.value / 1000 * audio.duration; tempo(); } });
  $("play").addEventListener("click", alterna);
  $("prima").addEventListener("click", function () { salta(-1); });
  $("dopo").addEventListener("click", function () { salta(1); });

  /* Provino: divide le foto in righe equilibrate, tutte larghe quanto la pagina */
  function provino() {
    var ol = $("provino");
    if (!ol) return;
    var W = ol.clientWidth, g = parseFloat(getComputedStyle(ol).columnGap) || 0;
    if (!W) return;
    var r = BRANI.map(function (b) { return b.larghezza / b.altezza; }), n = r.length;
    var tot = r.reduce(function (a, b) { return a + b; }, 0);
    var righe = Math.max(2, Math.round(tot * (W < 700 ? 104 : W < 1500 ? 170 : 230) / W));
    var media = tot / righe, memo = {};
    function dividi(da, k) { /* [costo, fine della riga] */
      var c = da + "," + k;
      if (memo[c]) return memo[c];
      var meglio = [Infinity, n], s = 0;
      if (k === 1) { for (var i = da; i < n; i++) s += r[i]; return memo[c] = [Math.pow(s - media, 2), n]; }
      for (var f = da + 1; f <= n - k + 1; f++) {
        s += r[f - 1];
        var costo = Math.pow(s - media, 2) + dividi(f, k - 1)[0];
        if (costo < meglio[0]) meglio = [costo, f];
      }
      return memo[c] = meglio;
    }
    for (var da = 0, k = righe; k > 0; k--) {
      var fine = dividi(da, k)[1], somma = 0, x;
      for (x = da; x < fine; x++) somma += r[x];
      for (x = da; x < fine; x++) ol.children[x].style.width = Math.floor((W - g * (fine - da - 1)) * r[x] / somma * 100) / 100 - 0.02 + "px";
      da = fine;
    }
  }
  window.addEventListener("resize", provino);

  /* Cambio di pagina senza fermare la musica: si sostituisce solo la parte centrale.
     Se qualcosa non va, il link si apre nel modo normale. */
  var turno = 0, corrente = location.href.replace(/#.*$/, "");
  function prepara() {
    provino();
    aggiorna();
    var p = pulito(location.href);
    document.querySelectorAll(".alto nav a").forEach(function (a) {
      if (!a.hash && pulito(a.href) === p) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }
  function posto(y) { /* dove fermarsi: all'ancora, al punto di prima o in cima */
    var meta = location.hash && $(location.hash.slice(1));
    if (y != null) window.scrollTo({ top: y, behavior: "instant" });
    else if (meta) meta.scrollIntoView({ behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }
  function ricorda() { history.replaceState({ y: window.scrollY }, ""); }
  function mostra(url, y, nuova) {
    var mio = ++turno;
    return fetch(url.replace(/#.*$/, "")).then(function (r) { if (!r.ok) throw r; return r.text(); }).then(function (t) {
      if (mio !== turno) return;
      var d = new DOMParser().parseFromString(t, "text/html"), parte = d.getElementById("contenuto");
      if (!parte) throw 0;
      function cambia() {
        if (nuova) { ricorda(); history.pushState({}, "", url.replace(/index\.html/, "").replace(/\.html/, "")); }
        corrente = location.href.replace(/#.*$/, "");
        $("contenuto").replaceChildren.apply($("contenuto"), Array.from(document.adoptNode(parte).childNodes));
        document.title = d.title;
        prepara();
        posto(y);
        var h = $("contenuto").querySelector("h1[tabindex]");
        if (h && !location.hash) h.focus({ preventScroll: true });
      }
      if (document.startViewTransition && !fermo.matches) document.startViewTransition(cambia); else cambia();
    }).catch(function () { if (mio === turno) nuova ? location.assign(url) : location.reload(); });
  }
  function vai(url) { return mostra(url, null, true); }
  if (web && "scrollRestoration" in history) {
    history.scrollRestoration = "manual";
    var attesa;
    window.addEventListener("scroll", function () { clearTimeout(attesa); attesa = setTimeout(function () { if (location.href.replace(/#.*$/, "") === corrente) ricorda(); }, 150); }, { passive: true });
    window.addEventListener("popstate", function (ev) {
      var y = ev.state && ev.state.y;
      if (location.href.replace(/#.*$/, "") === corrente) posto(y); else mostra(location.href, y, false);
    });
  }

  document.addEventListener("click", function (ev) {
    var t = ev.target.closest && ev.target.closest("[data-suona],[data-film],a[href]");
    if (!t) return;
    if (t.dataset.suona) {
      if (t.dataset.suona === "tutto") { if (ora >= 0) alterna(); else { suona(0); if (web) vai(pagina(0)); } }
      else if (+t.dataset.suona === ora) alterna(); else suona(+t.dataset.suona);
      return;
    }
    if (t.dataset.film) { apriFilm(t); return; }
    if (!web || ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || t.target) return;
    if (t.href.indexOf(BASE) !== 0 || /\.pdf$/.test(t.pathname)) return;
    ev.preventDefault();
    if (pulito(t.href) === pulito(location.href)) {
      if (t.hash !== location.hash) { ricorda(); history.pushState({}, "", t.hash || location.pathname); }
      var meta = t.hash && $(t.hash.slice(1)), modo = fermo.matches ? "auto" : "smooth";
      if (meta) meta.scrollIntoView({ behavior: modo }); else window.scrollTo({ top: 0, behavior: modo });
    } else vai(t.href);
  });

  /* Film */
  function apriFilm(b) {
    audio.pause();
    /* Dalla copia sul computer, senza indirizzo web, YouTube rifiuta il video: si apre sul suo sito */
    if (!web) { window.open(b.dataset.film, "_blank"); return; }
    var m = b.dataset.film.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/), f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(m ? m[1] : b.dataset.film) + "?autoplay=1&rel=0";
    f.title = "Film: " + b.dataset.nome;
    f.allow = "autoplay; fullscreen; encrypted-media; picture-in-picture";
    f.allowFullscreen = true;
    f.referrerPolicy = "strict-origin-when-cross-origin";
    $("schermo").replaceChildren(f);
    $("film").showModal();
    $("film").focus();
  }
  $("chiudi-film").addEventListener("click", function () { $("film").close(); });
  $("film").addEventListener("close", function () { $("schermo").replaceChildren(); });

  prepara();
  if (web) posto(history.state && history.state.y);
})();
