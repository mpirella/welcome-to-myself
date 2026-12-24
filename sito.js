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

    var li = el("li"), a = el("a", { href: "#" + id });
    a.append(el("img", { src: "foto/provino/" + nome, alt: "", height: 178, width: Math.round(178 * b.larghezza / b.altezza) }),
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

    blocco.append(el("span", { "class": "numero" }, b.numero), el("h2", { id: id + "-titolo" }, b.titolo),
      el("p", { "class": "presentazione" }, b.presentazione.trim()), comandi);
    s.append(foto, blocco, versi);
    $("brani").append(s);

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
  if (location.hash) { var meta = $(location.hash.slice(1)); if (meta) meta.scrollIntoView(); }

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
  function vai(i) { $("brano-" + BRANI[i].numero).scrollIntoView({ behavior: fermo.matches ? "auto" : "smooth" }); }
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
  $("ascolta-tutto").addEventListener("click", function () {
    if (ora >= 0) return alterna();
    var i = vicino(-1, 1);
    suona(i);
    vai(i);
  });

  /* Film */
  function codice(link) {
    var m = String(link).match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/);
    return m ? m[1] : link;
  }
  function apriFilm(b) {
    audio.pause();
    $("schermo").replaceChildren(el("iframe", {
      src: "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(codice(b.film)) + "?autoplay=1&rel=0",
      title: "Film: " + b.titolo, allow: "autoplay; fullscreen; encrypted-media; picture-in-picture",
      allowfullscreen: "", referrerpolicy: "strict-origin-when-cross-origin"
    }));
    $("film").showModal();
  }
  $("chiudi-film").addEventListener("click", function () { $("film").close(); });
  $("film").addEventListener("close", function () { $("schermo").replaceChildren(); });

  aggiorna();
})();
