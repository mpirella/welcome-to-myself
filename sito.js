(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, attr, testo) {
    var e = document.createElement(tag);
    for (var k in attr || {}) e.setAttribute(k, attr[k]);
    if (testo != null) e.textContent = testo;
    return e;
  };
  var fermo = window.matchMedia("(prefers-reduced-motion: reduce)");
  var ICONA_PLAY = "M1 1l18 10L1 21z", ICONA_PAUSA = "M2 1h6v20H2zM12 1h6v20h-6z";

  var audio = new Audio();
  audio.preload = "none";
  var ora = -1; // indice del brano in ascolto

  /* Costruzione della pagina */
  BRANI.forEach(function (b, i) {
    var nome = b.foto + ".jpg", id = "brano-" + b.numero;

    var li = el("li", { style: "--r:" + (b.larghezza / b.altezza).toFixed(4) }), a = el("a", { href: "#" + id });
    a.append(el("img", { src: "foto/provino/" + nome, alt: "", height: 360, width: Math.round(360 * b.larghezza / b.altezza) }),
      el("span", {}, b.numero + " " + b.titolo));
    li.append(a);
    $("provino").append(li);

    var s = el("section", { id: id, "class": "brano " + (i % 2 ? "chiaro" : "scuro"), "aria-labelledby": id + "-titolo" });
    s.style.setProperty("--r", (b.larghezza / b.altezza).toFixed(4));
    s.style.setProperty("--max", b.massimo ? b.massimo + "px" : "900px");

    var foto = el("div", { "class": "foto" });
    var gr = Math.min(1, 2000 / Math.max(b.larghezza, b.altezza)), me = Math.min(1, 1000 / Math.max(b.larghezza, b.altezza));
    foto.append(el("img", {
      loading: "lazy", alt: b.descrizione, width: b.larghezza, height: b.altezza,
      sizes: "(max-width:820px) 100vw, 52vw",
      srcset: "foto/medie/" + nome + " " + Math.round(b.larghezza * me) + "w, foto/grandi/" + nome + " " + Math.max(Math.round(b.larghezza * gr), Math.round(b.larghezza * me) + 1) + "w",
      src: "foto/medie/" + nome
    }));

    var blocco = el("div", { "class": "blocco" }), comandi = el("div", { "class": "comandi" });
    b.pulsante = el("button", { type: "button", "class": "pieno", disabled: "" }, "In arrivo");
    b.pulsante.addEventListener("click", function () { i === ora ? alterna() : suona(i); });
    comandi.append(b.pulsante);

    if (b.suno) comandi.append(el("a", { href: b.suno, target: "_blank", rel: "noopener", "class": "filo", style: "display:inline-flex;align-items:center" }, "Ascolta su Suno"));

    var versi = el("div", { "class": "versi", id: id + "-versi", hidden: "" });
    b.testo.trim().split(/\n\s*\n/).forEach(function (strofa) { versi.append(el("p", {}, strofa)); });
    var leggi = el("button", { type: "button", "class": "filo", "aria-expanded": "false", "aria-controls": id + "-versi" }, "Leggi il testo");
    leggi.addEventListener("click", function () {
      var apri = versi.hidden;
      versi.hidden = !apri;
      s.classList.toggle("aperto", apri);
      leggi.textContent = apri ? "Chiudi il testo" : "Leggi il testo";
      leggi.setAttribute("aria-expanded", apri);
      s.scrollIntoView({ behavior: "auto", block: "start" });
    });
    comandi.append(leggi);

    if ("film" in b) {
      var film = el("button", { type: "button", "class": "filo" }, b.film ? "Guarda il film" : "Film in arrivo");
      film.disabled = !b.film;
      film.addEventListener("click", function () { apriFilm(b, film); });
      comandi.append(film);
    }

    var cond = el("span", { "class": "cond" });
    cond.append(el("button", { type: "button", "class": "filo", "aria-expanded": "false", "aria-label": "Condividi " + b.titolo, "data-condividi": "https://welcometomyself.martinopirella.com/#" + id, "data-titolo": b.titolo + ", Martino Pirella" }, "Condividi"));
    comandi.append(cond);

    blocco.append(el("span", { "class": "numero" }, b.numero), el("h2", { id: id + "-titolo" }, b.titolo),
      el("p", { "class": "presentazione" }, b.presentazione.trim()), comandi);
    s.append(foto, blocco, versi);
    $("lista").append(s);

    /* Il pulsante si accende da solo se il file mp3 esiste */
    var prova = new Audio();
    prova.preload = "metadata";
    prova.addEventListener("loadedmetadata", function () {
      b.pronto = true;
      prova.removeAttribute("src");
      aggiorna();
    }, { once: true });
    prova.src = "audio/" + b.foto + ".mp3";
  });

  /* Provino: divide le foto in righe equilibrate, tutte larghe quanto la pagina */
  function provino() {
    var ol = $("provino"), W = ol.clientWidth, g = parseFloat(getComputedStyle(ol).columnGap) || 0;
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
  if (window.ResizeObserver) new ResizeObserver(provino).observe($("provino")); else window.addEventListener("resize", provino);
  provino();

  /* Ascolto */
  function vicino(da, passo) {
    for (var i = da + passo; i >= 0 && i < BRANI.length; i += passo) if (BRANI[i].pronto) return i;
    return -1;
  }
  function suona(i) {
    ora = i;
    audio.src = "audio/" + BRANI[i].foto + ".mp3";
    $("barra").hidden = false;
    document.body.classList.add("ascolta");
    $("cosa").textContent = BRANI[i].numero + " " + BRANI[i].titolo;
    avvia();
    if ("mediaSession" in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: BRANI[i].titolo, artist: "Martino Pirella", album: "Welcome to Myself",
        artwork: [{ src: new URL("foto/00-copertina.jpg", location.href).href, sizes: "1200x1200", type: "image/jpeg" }]
      });
    }
  }
  function avvia() { var p = audio.play(); if (p) p.catch(aggiorna); }
  function alterna() { audio.paused ? avvia() : audio.pause(); }
  function salta(passo) {
    var i = vicino(ora, passo);
    if (i < 0) return;
    suona(i);
    vai(i);
  }
  function vai(i) { if (vista === "disco") $("brano-" + BRANI[i].numero).scrollIntoView({ behavior: fermo.matches ? "auto" : "smooth" }); }
  function minuti(s) { s = Math.floor(s || 0); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); }
  function aggiorna() {
    var va = ora >= 0 && !audio.paused;
    BRANI.forEach(function (b, i) {
      b.pulsante.disabled = !b.pronto;
      b.pulsante.textContent = !b.pronto ? "In arrivo" : i === ora && va ? "Pausa" : "Ascolta";
    });
    var primo = vicino(-1, 1);
    $("ascolta-tutto").disabled = primo < 0;
    $("ascolta-tutto").textContent = primo < 0 ? "In arrivo" : va ? "Pausa" : "Ascolta";
    $("play").setAttribute("aria-label", va ? "Pausa" : "Riproduci");
    $("play").querySelector("path").setAttribute("d", va ? ICONA_PAUSA : ICONA_PLAY);
    $("prima").disabled = vicino(ora, -1) < 0;
    $("dopo").disabled = ora < 0 || vicino(ora, 1) < 0;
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
  $("cosa").addEventListener("click", function () {
    if (ora < 0) return;
    var h = "#brano-" + BRANI[ora].numero;
    clic = true;
    if (location.hash === h) { clic = false; strada(false); } else location.hash = h;
  });
  $("ascolta-tutto").addEventListener("click", function () {
    if (ora >= 0) return alterna();
    var i = vicino(-1, 1);
    suona(i);
    vai(i);
  });

  /* Le tre parti del sito stanno in una pagina sola: passando dall'una
     all'altra la musica continua e il punto del disco resta memorizzato */
  var TITOLI = { disco: "Welcome to Myself, Martino Pirella", progetto: "Il progetto, Welcome to Myself", crediti: "Crediti, Welcome to Myself" };
  var vista = "disco", punto = 0, indietro = false;
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.addEventListener("scroll", function () { if (vista === "disco") punto = window.scrollY; }, { passive: true });
  function mostra(nuova, meta, primo) {
    var torna = indietro;
    indietro = false;
    function cambia() {
      var resta = punto;
      vista = "";
      ["disco", "progetto", "crediti"].forEach(function (v) { $("vista-" + v).hidden = v !== nuova; });
      document.querySelectorAll(".alto nav a").forEach(function (a) {
        if (a.dataset.vista === nuova && nuova !== "disco") a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      });
      document.title = TITOLI[nuova];
      if (nuova === "disco" && torna) window.scrollTo({ top: resta, behavior: "instant" });
      else if (meta) meta.scrollIntoView({ behavior: "instant" });
      else window.scrollTo({ top: 0, behavior: "instant" });
      vista = nuova;
      if (!primo && nuova !== "disco") $("vista-" + nuova).querySelector("h1").focus({ preventScroll: true });
    }
    if (document.startViewTransition && !primo && !fermo.matches) document.startViewTransition(cambia); else cambia();
  }
  function strada(primo) {
    var h = location.hash.slice(1);
    if (h === "progetto" || h === "crediti") { if (vista !== h || primo) mostra(h, null, primo); return; }
    var meta = h && h !== "inizio" ? $(h) : null;
    if (vista !== "disco" || primo) mostra("disco", meta, primo);
    else if (indietro) indietro = false;
    else if (meta) meta.scrollIntoView({ behavior: fermo.matches ? "auto" : "smooth" });
    else window.scrollTo({ top: 0, behavior: fermo.matches ? "auto" : "smooth" });
  }
  var clic = false;
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    clic = true;
    if (a.getAttribute("href") === location.hash) { e.preventDefault(); clic = false; var h = a.hash.slice(1); if (h === vista) window.scrollTo({ top: 0, behavior: "smooth" }); else strada(false); }
  });
  window.addEventListener("hashchange", function () { indietro = !clic; clic = false; strada(false); });

  /* Film */
  function codice(link) {
    var m = String(link).match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/);
    return m ? m[1] : link;
  }
  function apriFilm(b) {
    audio.pause();
    /* Dalla copia sul computer, senza indirizzo web, YouTube rifiuta il video: si apre sul suo sito */
    if (location.protocol === "file:") { window.open(b.film, "_blank"); return; }
    $("schermo").replaceChildren(el("iframe", {
      src: "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(codice(b.film)) + "?autoplay=1&rel=0",
      title: "Film: " + b.titolo, allow: "autoplay; fullscreen; encrypted-media; picture-in-picture",
      allowfullscreen: "", referrerpolicy: "strict-origin-when-cross-origin"
    }));
    $("film").showModal();
    $("film").focus();
  }
  $("chiudi-film").addEventListener("click", function () { $("film").close(); });
  $("film").addEventListener("close", function () { $("schermo").replaceChildren(); });

  aggiorna();
  strada(true);
})();
