/* Scrive le pagine dei brani (cartella "brani") partendo da brani.js, e l'elenco dei brani in index.html.
   Uso, dalla cartella del sito:  node strumenti/genera.js  */
"use strict";
const fs = require("fs"), path = require("path"), qui = path.join(__dirname, "..");
const leggi = f => fs.readFileSync(path.join(qui, f), "utf8"), scrivi = (f, t) => fs.writeFileSync(path.join(qui, f), t);
const BRANI = new Function(leggi("brani.js") + ";return BRANI")();
const SITO = "https://welcometomyself.martinopirella.com/";
const e = t => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const indice = leggi("index.html");
const parte = (a, b) => indice.slice(indice.indexOf(a), indice.indexOf(b) + b.length);
/* Dentro la cartella "brani" gli indirizzi salgono di un livello */
const su = t => t.replace(/(href|src)="(?!https?:|#|\.\.)([^"]+)"/g, '$1="../$2"');
const misura = (b, lato) => Math.round(b.larghezza * Math.min(1, lato / Math.max(b.larghezza, b.altezza)));

/* Fila di piccole foto in fondo a ogni brano: quale altezza della foto mostrare, in percentuale */
const TAGLIO = [98, 5, 27, 0, 32, 51, 36, 18, 53, 53, 44, 7, 30];
const fila = qui => BRANI.map((b, i) => {
  const foto = `<img loading="lazy" src="../foto/provino/${b.foto}.jpg" alt="" width="${Math.round(360 * b.larghezza / b.altezza)}" height="360" style="object-position:50% ${TAGLIO[i] || 0}%">`;
  const dentro = `<span class="mini">${foto}</span><span class="n" aria-hidden="true">${b.numero}</span><span class="nome" aria-hidden="true">${e(b.titolo)}</span>`;
  return i === qui ? `      <li><span class="voce" aria-current="page" role="img" aria-label="${b.numero} ${e(b.titolo)}, questo brano">${dentro}</span></li>` : `      <li><a class="voce" href="${b.foto}.html" aria-label="${b.numero} ${e(b.titolo)}">${dentro}</a></li>`;
}).join("\n");

const elenco = BRANI.map(b => {
  const r = b.larghezza / b.altezza;
  return `    <li style="--r:${r.toFixed(4)}"><a href="brani/${b.foto}.html"><img src="foto/provino/${b.foto}.jpg" alt="" width="${Math.round(360 * r)}" height="360"><span>${b.numero} ${e(b.titolo)}</span></a></li>`;
}).join("\n");
scrivi("index.html", indice.replace(/(<ol id="provino">)[\s\S]*?(<\/ol>)/, (m, a, z) => a + "\n" + elenco + "\n  " + z));

const testata = su(parte('<header class="alto">', "</header>")), piede = su(parte('<footer class="scuro">', "</footer>")), coda = su(indice.slice(indice.indexOf('<div class="barra"')));
const stile = indice.match(/stile\.css\?v=\d+/)[0];
BRANI.forEach((b, i) => {
  const r = b.larghezza / b.altezza, me = misura(b, 1000), gr = Math.max(misura(b, 2000), me + 1), url = SITO + "brani/" + b.foto;
  const tono = i % 2 ? "chiaro" : "scuro", vicini = [[BRANI[i - 1], "prima", "Prima"], [BRANI[i + 1], "dopo", "Dopo"]];
  const frase = b.presentazione.trim(), breve = frase.length < 190 ? frase : frase.slice(0, 190).replace(/\s+\S*$/, "") + "…";
  scrivi("brani/" + b.foto + ".html", `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(b.titolo)}, Welcome to Myself</title>
<meta name="description" content="${e(breve)}">
<meta name="theme-color" content="#ffffff">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="it_IT">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${e(b.titolo)}, Martino Pirella">
<meta property="og:description" content="${e(breve)}">
<meta property="og:image" content="${SITO}foto/anteprime/${b.foto}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Una fotografia di Martino Pirella">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../foto/provino/11-una-spunta-sola.jpg">
<link rel="preload" href="../font/archivo-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../${stile}">
</head>
<body>

${testata}

<div id="contenuto">
<main class="${tono}">
  <section class="brano ${tono}" style="--r:${r.toFixed(4)};--max:${b.massimo || 900}px" aria-labelledby="titolo">
    <div class="foto"><img src="../foto/medie/${b.foto}.jpg" srcset="../foto/medie/${b.foto}.jpg ${me}w, ../foto/grandi/${b.foto}.jpg ${gr}w" sizes="(max-width:820px) 100vw, 52vw" width="${b.larghezza}" height="${b.altezza}" alt="${e(b.descrizione)}"></div>
    <div class="blocco">
      <span class="numero">${b.numero}</span>
      <h1 id="titolo" tabindex="-1">${e(b.titolo)}</h1>
      <p class="presentazione">${e(frase)}</p>
      <div class="comandi"><button type="button" class="pieno" data-suona="${i}">Ascolta</button>${b.film ? `<button type="button" class="filo" data-film="${e(b.film)}" data-nome="${e(b.titolo)}">Guarda il film</button>` : ""}${b.suno ? `<a class="filo" href="${e(b.suno)}" target="_blank" rel="noopener">Ascolta su Suno</a>` : ""}<span class="cond"><button type="button" class="filo" aria-expanded="false" aria-label="Condividi ${e(b.titolo)}" data-condividi="${url}" data-titolo="${e(b.titolo)}, Martino Pirella">Condividi</button></span></div>
    </div>
  </section>
  <section class="due parole-brano">
    <h2>Il testo</h2>
    <div class="versi">
${b.testo.trim().split(/\n\s*\n/).map(s => `      <p>${e(s)}</p>`).join("\n")}
    </div>
  </section>
  <nav class="vicini" aria-label="Altri brani">
${vicini.map(([v, c, p]) => v ? `    <a class="${c}" href="${v.foto}.html"><img loading="lazy" src="../foto/provino/${v.foto}.jpg" alt="" width="${Math.round(360 * v.larghezza / v.altezza)}" height="360"><span><span>${p}</span><strong>${v.numero} ${e(v.titolo)}</strong></span></a>` : `    <a class="${c} solo" href="../index.html#brani"><span><span>${p}</span><strong>Tutti i brani</strong></span></a>`).join("\n")}
  </nav>
  <nav class="fila" aria-label="Tutti i brani">
    <ol>
${fila(i)}
    </ol>
  </nav>
</main>
</div>

${piede}

${coda}`);
});
console.log(BRANI.length + " pagine scritte");
