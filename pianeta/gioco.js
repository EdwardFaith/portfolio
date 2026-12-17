/* ============================================================
   IL PIANETA — IL GIOCO (gioco.js)
   Il ciclo, la camera, il disegno, e tutto quello che si tocca:
   la barra in basso, lo zaino (I), le casse, l'armeria, la mappa (M),
   l'aiuto (H), il menu rosso (Esc), la morte, il salvataggio.

   Il salvataggio sta nel browser (localStorage, «pianeta:v1»): il seme
   del pianeta, tutto quello che è stato scavato e costruito, i
   liquidi, le casse aperte, lo zaino, dove sei, che ora è. Si salva da
   solo ogni trenta secondi, quando si chiude la pagina, e quando si
   scende alla metro.

   Si arriva dalla stazione delle terre (?da=stazione): si sale dalla
   banchina murata in fondo alla buca, e sopra c'è la spiaggia.
   ============================================================ */
(function (root) {
  "use strict";

  var P = root.PIANETA;
  var u = P.u, B = P.B, D = B.def, W = P.W, O = P.O, C = P.C, BE = P.BE, CI = P.CI, MT = P.MT;
  var TS = P.TS, LW = P.LW, LH = P.LH;
  var doc = root.document;

  var cv = doc.getElementById("tela");
  var ctx = cv.getContext("2d");
  var vetroCv = doc.getElementById("vetro");
  var G = P.G = {};

  var VW = 1280, VH = 720, dpr = 1, zoom = 1;
  var cam = { x: 0, y: 0 };
  var stato = { ora: 0.32, giorno: 1, ragnoVinto: false, visti: {}, nuovo: true };
  /* il mondo grande ha un salvataggio suo. Quello del pianeta piccolo
     («pianeta:v1») non si tocca mai: se c'è, la prima volta se ne
     prende solo lo zaino, perché quello che avevi in tasca venga con te */
  var CHIAVE = "pianeta:v2", VECCHIA = "pianeta:v1";
  P.tempo = 0;

  function query(k) {
    var m = new RegExp("[?&]" + k + "=([^&]*)").exec(String(root.location.search || ""));
    return m ? decodeURIComponent(m[1]) : null;
  }

  /* ============================================================
     LA MISURA
     ============================================================ */
  function misura() {
    dpr = Math.min(2, root.devicePixelRatio || 1);
    VW = root.innerWidth || 1280; VH = root.innerHeight || 720;
    cv.width = Math.round(VW * dpr); cv.height = Math.round(VH * dpr);
    /* il telefono in piedi: più stretto, quindi si guarda più lontano */
    var inPiedi = VH > VW * 1.2;
    /* si vede più mondo, e il coniglio resta piccolo: in orizzontale
       44 blocchi in altezza, in piedi (telefono) 54 */
    zoom = inPiedi ? Math.max(0.42, Math.min(VH / (54 * TS), VW / (36 * TS))) : Math.max(0.5, Math.min(VH / (44 * TS), VW / (30 * TS)));
    B.scala(zoom * dpr);
  }
  misura();
  root.addEventListener("resize", misura);
  P.montaMouse(cv);

  /* ============================================================
     IL SALVATAGGIO
     ============================================================ */
  function salva() {
    var s0 = G.misure ? G.misure.ora() : 0;
    try {
      esploInStato();
      if (P.GE) stato.gente = P.GE.salva();
      var o = {
        mondo: W.esporta(),
        c: { x: C.x, y: C.y, vita: C.vita, vitaMax: C.vitaMax, en: C.en, enMax: C.enMax, casa: C.casa },
        zaino: O.zaino, sel: O.sel, stato: stato
      };
      var js = JSON.stringify(o);
      root.localStorage.setItem(CHIAVE, js);
      if (G.misure) { G.misure.salva = G.misure.ora() - s0; G.misure.peso = js.length; }
      return true;
    } catch (e) {
      if (root.console) console.warn("[pianeta] non si salva", e);
      return false;
    }
  }
  G.salva = salva;
  function carica() {
    try {
      var s = root.localStorage.getItem(CHIAVE);
      if (!s) return false;
      var o = JSON.parse(s);
      if (!W.importa(o.mondo)) return false;
      C.x = o.c.x; C.y = o.c.y; C.vita = o.c.vita; C.vitaMax = o.c.vitaMax; C.en = o.c.en; C.enMax = o.c.enMax; C.casa = o.c.casa || null;
      for (var i = 0; i < 40; i++) O.zaino[i] = o.zaino[i] || null;
      O.sel = o.sel || 0;
      if (o.stato) { stato = o.stato; stato.nuovo = false; stato.visti = stato.visti || {}; }
      if (W.mappaCambiata) {
        /* il giro del mondo è cambiato (le città nuove): si ricomincia
           dalla banchina, con lo zaino, i giorni e quello che si sa */
        stato.fermate = {}; stato.fermate[W.BIOMA.spiaggia.i] = 1;
        delete stato.assedio; stato.gente = null;
        var sr = W.luoghi.stazione; o.c.x = (sr.x - 2) * TS + 10; o.c.y = (sr.y - 1) * TS;
        C.x = o.c.x; C.y = o.c.y;
        G.dici("lo Scrittore ha riscritto le terre: adesso le città sono quattro");
      }
      esploDaStato();
      if (P.GE) P.GE.carica(stato.gente);
      /* il pianeta si rifà dal seme ogni volta: se nel frattempo la
         città (o la metro) è stata ricostruita, il coniglio salvato può
         trovarsi dentro un muro. Si rimette in piedi lì dov'era, sopra
         il pieno: è così che la grata n.2 della soffitta riprende
         l'ultima partita senza sorprese */
      var vx = C.x, vy = C.y;
      C.posa(Math.floor(vx / TS), Math.floor(vy / TS));
      if (Math.abs(C.y - vy) < TS * 0.75) C.y = vy;
      return true;
    } catch (e) {
      if (root.console) console.warn("[pianeta] salvataggio rotto, si ricomincia", e);
      return false;
    }
  }
  /* lo zaino del pianeta piccolo: si legge, non si cancella */
  function zainoVecchio() {
    try {
      var s = root.localStorage.getItem(VECCHIA);
      if (!s) return false;
      var o = JSON.parse(s);
      if (!o || !o.zaino) return false;
      var n = 0;
      for (var i = 0; i < 40; i++) { O.zaino[i] = o.zaino[i] || null; if (O.zaino[i]) n++; }
      O.sel = o.sel || 0;
      return n > 0;
    } catch (e) { return false; }
  }
  function nuovoPianeta(seme, conZaino) {
    W.genera(seme || (Math.floor(Math.random() * 900000) + 1000));
    B.svuota();
    O.kit();
    if (conZaino && zainoVecchio()) G.dici("lo zaino del pianeta piccolo è venuto con te");
    C.vita = C.vitaMax = 100; C.en = C.enMax = 100; C.casa = null;
    stato = { ora: 0.32, giorno: 1, ragnoVinto: false, visti: {}, fermate: {}, nuovo: true };
    /* ci si sveglia in banchina: la prima fermata la sai già */
    stato.fermate[W.BIOMA.spiaggia.i] = 1;
    esploDaStato();
    BE.svuota();
    if (P.GE) { P.GE.carica(null); P.GE.svuota(); }
    var s = W.luoghi.stazione;
    C.posa(s.x - 2, s.y - 1);
    C.dir = -1;
  }
  G.nuovoPianeta = function () {
    try { root.localStorage.removeItem(CHIAVE); } catch (e) { }
    nuovoPianeta();
    salva();
    titolo = { t: 0, nome: "IL PIANETA", sotto: W.biomaNome(Math.floor(C.x / TS)) };
  };

  root.addEventListener("pagehide", salva);
  doc.addEventListener("visibilitychange", function () { if (doc.hidden) salva(); });

  /* ============================================================
     GLI AVVISI, IL TITOLO, LA SCOSSA
     ============================================================ */
  var avvisi = [];
  G.dici = function (t) {
    avvisi.push({ t: 0, testo: t });
    if (avvisi.length > 4) avvisi.shift();
    var d = doc.getElementById("didascalia"); if (d) d.textContent = t;
  };
  var scossa = 0;
  G.scossa = function (n) { scossa = Math.max(scossa, n); };
  var titolo = null;
  var biomaQui = null;
  G.raccolto = function (it) {
    var nome = O.nome(it);
    raccolti.push({ t: 0, testo: "+" + (it.n > 1 ? it.n + " " : "") + nome, rar: it.rar });
    if (raccolti.length > 5) raccolti.shift();
  };
  var raccolti = [];
  G.statoGioco = function () { return stato; };
  G.ragnoVinto = function () {
    stato.ragnoVinto = true;
    G.dici("il ragno grande come il sole è caduto. il bosco respira.");
    salva();
  };
  var morteInfo = null;
  G.morte = function (chi, perse) { morteInfo = { t: 0, perse: perse, chi: chi }; titolo = null; chiudiTutto(); };
  G.rinato = function () { morteInfo = null; };

  /* ============================================================
     LE FINESTRE: zaino, cassa, armeria, mappa, aiuto
     ============================================================ */
  var ui = { zaino: false, cassa: null, armeria: false, mappa: 0, aiuto: false, linea: false, ascensore: null, parla: null, banco: null };
  var inMano = null; /* quello che si sta spostando col mouse nello zaino */
  G.uiAperta = function () { return ui.zaino || !!ui.cassa || ui.armeria || ui.linea || !!ui.ascensore || !!ui.parla || !!ui.banco; };
  G.rotellaPresa = function () { return (ui.armeria && offerteScroll.attivo) || (!!ui.banco && bancoScroll.attivo); };
  function chiudiTutto() {
    if (inMano) { if (O.aggiungi(inMano) > 0) BE.cadi(C.x, C.y - 30, inMano); inMano = null; }
    if (ui.parla && P.GE) P.GE.chiudiParla(ui.parla);
    ui.zaino = false; ui.cassa = null; ui.armeria = false; ui.ascensore = null; ui.parla = null; ui.banco = null;
  }
  G.apriCassa = function (tx, ty) {
    var i = ty * LW + u.giraT(tx);
    var cs = W.casse[i];
    if (!cs) { cs = W.casse[i] = { liv: 1, bioma: "mia", c: [] }; }
    if (!cs.c) cs.c = O.riempiCassa(cs, i);
    while (cs.c.length < 20) cs.c.push(null);
    ui.cassa = { idx: i, cs: cs, tx: tx, ty: ty };
    ui.zaino = true;
    P.snd("cassa");
  };
  var offerte = null, offerteGiorno = -1, offerteScroll = { y: 0, attivo: false };
  /* IL CRAFTING: "mani" (C), "lavoro" (il tavolo), "fornace" */
  var bancoScroll = { y: 0, attivo: false };
  G.apriBanco = function (tipo, tx, ty) {
    chiudiTutto();
    ui.banco = { tipo: tipo, tx: tx, ty: ty };
    bancoScroll.y = 0;
    P.snd("porta");
  };
  G.apriArmeria = function () {
    if (offerteGiorno !== stato.giorno) { offerte = O.offerte(stato.giorno); offerteGiorno = stato.giorno; }
    ui.armeria = true; ui.zaino = false; ui.cassa = null;
    P.snd("porta");
  };
  /* dal menu si scende alla metro: alla fermata già vista più vicina.
     Un sipario d'inchiostro, e si è lì */
  function fermataScopertaVicina() {
    var tx = Math.floor(C.x / TS), best = null, bd = 1e9;
    (W.fermate || []).forEach(function (f) {
      if (!stato.fermate || !stato.fermate[f.r]) return;
      var d = Math.abs(u.dxT(tx, f.porta));
      if (d < bd) { bd = d; best = f; }
    });
    return best || W.luoghi.metro;
  }
  G.vaiStazione = function () {
    P.snd("inchiostro");
    sipario = {
      t: 0, fn: function () {
        var f = fermataScopertaVicina();
        C.posa(f.porta - 3, f.by - 1); C.dir = 1;
        cam.x = C.x - VW / zoom / 2; cam.y = C.y - VH / zoom / 2;
        salva();
      }
    };
  };
  /* si è scelto il museo: il viaggio si riavvolge */
  G.viaggio = function () {
    salva();
    sipario = { t: 0, dove: "../museo.html?stanza=hub&x=11240&da=treno", lento: true };
  };
  var sipario = null;

  /* ============================================================
     LA LINEA — dentro il treno si sceglie dove scendere
     ============================================================ */
  /* L'ASCENSORE dei palazzi alti: si sceglie il piano, buio, si arriva */
  G.apriAscensore = function (tx, ty) {
    var a = W.ascensoreIn && W.ascensoreIn(tx);
    if (!a) return;
    chiudiTutto();
    var qui = 0;
    for (var i = 0; i < a.righe.length; i++) if (ty <= a.righe[i] - 1 && ty >= a.righe[i] - 2) qui = i;
    ui.ascensore = { a: a, qui: qui };
    P.snd("porta");
  };
  function nomePiano(i) { return i === 0 ? "T" : String(i); }
  function vaiAlPiano(a, i) {
    ui.ascensore = null;
    P.snd("porta");
    sipario = {
      t: 0, fn: function () {
        C.x = a.x * TS + TS / 2; C.y = a.righe[i] * TS - 0.01; C.vx = 0; C.vy = 0;
        cam.x = C.x - VW / zoom / 2; cam.y = C.y - VH / zoom / 2;
        G.dici(i === 0 ? "pianterreno" : "piano " + i);
      }
    };
  }
  function disegnaAscensore(c) {
    var A = ui.ascensore, a = A.a, n = a.righe.length;
    var col = Math.min(n, 4), righe = Math.ceil(n / col);
    var bs = 46, gap = 10, w = col * bs + (col - 1) * gap + 40, h = righe * (bs + gap) + 92;
    var x0 = Math.round(VW / 2 - w / 2), y0 = Math.max(8, Math.round(VH / 2 - h / 2));
    pannello(c, x0, y0, w, h, "ASCENSORE");
    /* i bottoni d'ottone, dal piano più alto in giù */
    for (var k = 0; k < n; k++) {
      var i = n - 1 - k, cx = x0 + 20 + (k % col) * (bs + gap), cy = y0 + 42 + Math.floor(k / col) * (bs + gap);
      var eQui = i === A.qui;
      c.fillStyle = eQui ? "rgba(196,33,28,0.85)" : "rgba(184,150,62,0.85)";
      c.beginPath(); c.arc(cx + bs / 2, cy + bs / 2, bs / 2 - 2, 0, 6.3); c.fill();
      c.strokeStyle = "#151313"; c.lineWidth = 2; c.stroke();
      c.fillStyle = eQui ? "#efe6d0" : "#151313"; c.font = "bold 16px " + FONT; c.textAlign = "center";
      c.fillText(nomePiano(i), cx + bs / 2, cy + bs / 2 + 6);
      if (!eQui) zona(cx, cy, bs, bs, (function (ii) { return function () { vaiAlPiano(a, ii); }; })(i), { bottone: true });
    }
    c.textAlign = "left";
    var by = y0 + h - 40;
    bottone(c, x0 + 14, by, w - 28, 24, "esci", function () { ui.ascensore = null; });
  }

  /* parlare con la gente di città (gente.js) */
  G.apriParla = function (o) { chiudiTutto(); ui.parla = o; ui.mappa = 0; ui.aiuto = false; };
  G.stato = function () { return stato; };

  G.apriLinea = function () {
    chiudiTutto();
    ui.linea = true; ui.mappa = 0; ui.aiuto = false;
  };
  function restaQui() {
    ui.linea = false;
    var f = MT.fermata();
    MT.arrivo(f ? f.r : null);
  }
  function viaggiaA(r) {
    ui.linea = false;
    P.snd("treno");
    sipario = {
      t: 0, fn: function () {
        MT.arrivo(r);
        cam.x = C.x - VW / zoom / 2; cam.y = C.y - VH / zoom / 2;
        titolo = { t: 0, sotto: W.fermate[r].nome };
        salva();
      }
    };
  }

  /* ============================================================
     LE SCOPERTE — il mondo si scopre camminando
     esplo     una casella ogni dieci colonne: ci sei passato vicino
     visti     le regioni dove hai messo piede
     fermate   le fermate dove sei sceso a piedi (o col treno)
     ============================================================ */
  var CEL = 10, esplo = new Uint8Array(Math.ceil(LW / CEL));
  function esploDaStato() {
    esplo.fill(0);
    var s = stato.esplorato || "";
    for (var i = 0; i < esplo.length && i < s.length; i++) esplo[i] = s.charCodeAt(i) === 49 ? 1 : 0;
    stato.fermate = stato.fermate || {};
    stato.visti = stato.visti || {};
    /* le quattro città stanno sulla linea da subito: dalla metro ci si va
       senza averle scoperte. Gli altri posti si scoprono camminando */
    (W.BIOMI || []).forEach(function (b, i) {
      if (b.citta && W.fermate && W.fermate.some(function (f) { return f.r === i; })) stato.fermate[i] = 1;
    });
  }
  function esploInStato() {
    var a = new Array(esplo.length);
    for (var i = 0; i < esplo.length; i++) a[i] = esplo[i] ? "1" : "0";
    stato.esplorato = a.join("");
  }
  function scopri(tx, ty, vw) {
    var c0 = Math.floor(cam.x / TS) - 4, c1 = c0 + Math.ceil(vw / TS) + 8;
    for (var x = c0; x <= c1 + CEL; x += CEL) esplo[Math.floor(u.giraT(Math.min(x, c1)) / CEL)] = 1;
    var reg = W.regione(tx);
    if (!stato.visti[reg.id]) stato.visti[reg.id] = 1;
    var f = W.fermataVicina(tx).f;
    if (f && !stato.fermate[f.r] && ty >= f.cielo && ty <= f.by + 1) {
      var dx = u.dxT(f.hx0, tx);
      if (dx >= 0 && dx < f.hx1 - f.hx0) {
        stato.fermate[f.r] = 1;
        G.dici("una fermata nuova sulla linea: " + f.nome);
        P.snd("compra");
      }
    }
  }
  G.scoperte = function () { return { fermate: stato.fermate, visti: stato.visti, esplo: esplo }; };

  /* ============================================================
     IL DISEGNO DELL'INTERFACCIA (pixel di schermo)
     ============================================================ */
  var hot = [];       /* i rettangoli che si possono cliccare in questo fotogramma */
  function zona(x, y, w, h, fn, dato) { hot.push({ x: x, y: y, w: w, h: h, fn: fn, dato: dato }); }
  var FONT = "Inconsolata, Consolas, monospace";

  function casella(c, x, y, s, it, sel, t) {
    c.fillStyle = sel ? "rgba(120,16,14,0.78)" : "rgba(12,10,10,0.72)";
    c.fillRect(x, y, s, s);
    c.strokeStyle = sel ? "#e0473a" : "rgba(235,228,209,0.18)";
    c.lineWidth = sel ? 2 : 1;
    c.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
    if (!it) return;
    /* il nome, sempre scritto in fondo alla casella (anche sul telefono,
       dove il cursore non passa sopra a niente): l'icona sale un po' */
    var fh = Math.max(7, Math.min(10, Math.round(s * 0.2))), striscia = fh + 3;
    var ic = s - 6 - Math.round(striscia * 0.55);
    O.icona(c, it, x + (s - ic) / 2, y + 2, ic, t);
    if (it.n > 1) {
      c.font = "bold 11px " + FONT; c.textAlign = "right";
      c.fillStyle = "#000"; c.fillText(it.n, x + s - 2, y + 12);
      c.fillStyle = "#efe6d0"; c.fillText(it.n, x + s - 3, y + 11);
      c.textAlign = "left";
    }
    c.fillStyle = "rgba(0,0,0,0.62)"; c.fillRect(x + 1, y + s - striscia - 1, s - 2, striscia);
    if (it.id === "arma" && it.rar) {
      c.fillStyle = O.COL_RAR[it.rar]; c.fillRect(x + 1, y + s - striscia - 2, s - 2, 1.5);
    }
    c.font = fh + "px " + FONT; c.textAlign = "center";
    c.fillStyle = it.id === "arma" && it.rar ? O.COL_RAR[it.rar] : "rgba(235,228,209,0.92)";
    c.fillText(nomeCorto(c, it, s - 4), x + s / 2, y + s - 4);
    c.textAlign = "left";
  }
  /* il nome che ci sta in una casella: senza articolo, poi accorciato */
  var nomiCorti = {};
  function nomeCorto(c, it, maxW) {
    var n = O.nome(it).replace(/^(?:(?:il|lo|la|i|gli|le|un|una|uno) |l'|un')/i, "");
    var k = c.font + "|" + maxW + "|" + n;
    if (nomiCorti[k] != null) return nomiCorti[k];
    var r = n;
    if (c.measureText(r).width > maxW) {
      /* prima si prova con la parola più importante, poi si taglia */
      var parole = n.split(" ");
      if (parole.length > 1 && c.measureText(parole[0]).width <= maxW) {
        r = parole[0];
        for (var i = 1; i < parole.length && c.measureText(r + " " + parole[i]).width <= maxW; i++) r += " " + parole[i];
      } else {
        while (r.length > 2 && c.measureText(r + "…").width > maxW) r = r.slice(0, -1);
        r += "…";
      }
    }
    return (nomiCorti[k] = r);
  }

  function barra(c, x, y, w, h, k, col, nome, val) {
    c.fillStyle = "rgba(10,8,8,0.7)"; c.fillRect(x, y, w, h);
    c.fillStyle = col; c.fillRect(x + 1, y + 1, (w - 2) * u.fra(k, 0, 1), h - 2);
    c.strokeStyle = "rgba(235,228,209,0.25)"; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    c.font = "10px " + FONT; c.fillStyle = "rgba(235,228,209,0.75)";
    c.fillText(nome.toUpperCase(), x, y - 4);
    c.textAlign = "right"; c.fillText(val, x + w, y - 4); c.textAlign = "left";
  }

  /* la barra degli oggetti sul telefono: misure, e quanto spazio lascia
     sotto i tasti tondi (in px dal fondo dello schermo). In piedi va da
     bordo a bordo, sopra la radio del sito (in basso a sinistra); in
     orizzontale è più piccola, sta in fondo al centro, e i tasti tondi
     le stanno accanto */
  function barraTocco() {
    var gap = 3, s = Math.floor(Math.min(VH < 460 ? 34 : 42, (VW - 16 - gap * 9) / 10));
    var w = s * 10 + gap * 9, x0 = Math.round(VW / 2 - w / 2);
    var sopraRadio = x0 < 60;
    return { s: s, x0: x0, w: w, y0: VH - s - (sopraRadio ? 52 : 10), accanto: x0 + w < VW - 150 };
  }
  function sopraBarra() {
    var b = barraTocco();
    return b.accanto ? 14 : VH - b.y0 + 12;
  }
  /* una scritta che non ci sta (il telefono in piedi): si rimpicciolisce */
  function adatta(c, testo, px, maxW) {
    c.font = px + "px " + FONT;
    var w = c.measureText(testo).width;
    if (w > maxW) c.font = Math.max(8, Math.floor(px * maxW / w)) + "px " + FONT;
  }

  var tooltip = null;
  /* la scheda di un oggetto: nome, e sotto tutto quello che fa */
  function schedaOggetto(it) {
    var R = [{ t: O.nome(it) + (it.n > 1 ? " ×" + it.n : ""), col: it.id === "arma" ? O.COL_RAR[it.rar] : "#efe6d0" }];
    if (it.id === "arma") {
      var f = O.FORME[it.forma] || {}, tipi = { mischia: "corpo a corpo", affondo: "affondo", tiro: "a distanza", carica: "si carica tenendo premuto", fulmine: "fulmine a catena", fiamma: "fiamma continua" };
      R.push({ t: O.RARITA[it.rar] + " · livello " + it.liv + " · " + (tipi[f.tipo] || f.tipo) });
      R.push({ t: "danno " + it.danno + " · " + (1 / Math.max(0.05, it.cad)).toFixed(1) + " colpi al secondo" + (f.en ? " · energia " + f.en : "") });
      var ab = [];
      if (f.portata) ab.push("portata " + f.portata);
      if (f.raffica) ab.push("raffica di " + f.raffica);
      if (f.esplode) ab.push("esplode");
      if (f.scudo) ab.push("para i colpi");
      if (f.plana) ab.push("fa planare");
      if (f.rompe) ab.push("rompe i blocchi");
      if (f.cancella) ab.push("cancella");
      if (f.beve) ab.push("beve vita");
      if (f.brucia) ab.push("brucia");
      if (f.rallenta) ab.push("rallenta");
      if (f.tela) ab.push("taglia le tele");
      if (ab.length) R.push({ t: ab.join(" · ") });
      if (it.mal && O.MALEDIZIONI[it.mal]) R.push({ t: "maledizione: " + O.MALEDIZIONI[it.mal].desc, col: "#ff6a52" });
    } else {
      var d = O.descrivi(it);
      if (d) R.push({ t: d });
      var def = O.def[it.id];
      if (def) {
        if (def.cura) R.push({ t: "cura " + def.cura });
        if (def.tipo === "piccone") R.push({ t: "potenza " + def.pot + " · portata " + def.portata });
        if (def.tipo === "lancio") R.push({ t: "danno " + def.danno });
      }
    }
    return R;
  }
  function disegnaHUD(c, t, dt) {
    hot.length = 0;
    var m = P.mouse;
    var tocco = !!P.TOCCO_ATTIVO;
    /* ---- la barra in basso ---- */
    var s = Math.round(Math.min(46, (VW - 40) / 10.5));
    var x0 = Math.round(VW / 2 - (s * 10 + 4 * 9) / 2), y0 = VH - s - 14;
    /* il telefono: una fila sola, in fondo, da bordo a bordo. Le
       levette nascono sopra (un dito sulla barra è un tocco, non una
       levetta: montaTocco) e i tasti tondi stanno sopra a destra */
    var dueFile = tocco && VH > VW;
    if (tocco) { var bt = barraTocco(); s = bt.s; x0 = bt.x0; y0 = bt.y0; }
    for (var i = 0; i < 10; i++) {
      var x = x0 + i * (s + (tocco ? 3 : 4));
      var y1 = y0;
      casella(c, x, y1, s, O.zaino[i], i === O.sel, t);
      c.font = "9px " + FONT; c.fillStyle = "rgba(235,228,209,0.4)"; c.fillText(String((i + 1) % 10), x + 3, y1 + 10);
      zona(x, y1, s, s, cliccaCasella, { lista: O.zaino, i: i, barra: true });
    }
    /* il nome di quello che hai in mano */
    var mano = O.inMano();
    if (mano) {
      c.font = "13px " + FONT; c.textAlign = "center";
      c.fillStyle = mano.id === "arma" ? O.COL_RAR[mano.rar] : "rgba(235,228,209,0.85)";
      if (tocco) { c.textAlign = "left"; c.font = "11px " + FONT; c.fillText(O.nome(mano), x0, y0 - 7); }
      else c.fillText(O.nome(mano), VW / 2, y0 - 10);
      c.textAlign = "left";
    }
    /* ---- vita ed energia ---- */
    var bw = Math.min(220, VW * 0.3);
    barra(c, 18, 28, bw, 10, C.vita / C.vitaMax, "#b51e1a", "vita", Math.ceil(C.vita) + "/" + C.vitaMax);
    barra(c, 18, 58, bw * 0.8, 7, C.en / C.enMax, "#d8d0b8", "energia", Math.floor(C.en) + "/" + C.enMax);
    /* ---- dove si è, che ora è ---- */
    var tx = Math.floor(C.x / TS), ty = Math.floor(C.y / TS);
    var prof = ty - W.alto[u.giraT(tx)];
    c.font = "11px " + FONT; c.textAlign = "right"; c.fillStyle = "rgba(235,228,209,0.6)";
    /* in piedi, sotto il bottone rosso: in alto al centro c'è lo schermo intero */
    var oy = dueFile ? 82 : 0, ox = dueFile ? VW - 18 : VW - 100;
    var ore = Math.floor(stato.ora * 24), min = Math.floor((stato.ora * 24 - ore) * 60);
    c.fillText((CI.notte(stato.ora) ? "☾ " : "◉ ") + ("0" + ore).slice(-2) + ":" + ("0" + min).slice(-2) + " · giorno " + stato.giorno + (P.SE ? " · " + P.SE.nomeFase() : ""), ox, 26 + oy);
    var qq = prof <= 3 && W.quartiere ? W.quartiere(tx, ty) : null;
    c.fillText(prof > 3 ? W.strato(ty).nome + " · " + prof : qq ? W.biomaNome(tx) + " · " + qq.nome : W.biomaNome(tx), ox, 42 + oy);
    if (C.strato) { c.fillStyle = "#e0a070"; c.fillText("Z · si lavora nel muro di fondo", ox, 58 + oy); }
    c.textAlign = "left";

    /* ---- l'assedio della città (assedio.js) ---- */
    if (P.AS) P.AS.disegnaHUD(c, VW, VH, t, FONT);
    /* ---- il ragno ---- */
    var b = BE.boss();
    if (b) {
      var w = Math.min(520, VW * 0.6), bx = VW / 2 - w / 2;
      c.font = "12px " + FONT; c.textAlign = "center"; c.fillStyle = "#efe6d0";
      c.fillText(b.s.nome.toUpperCase(), VW / 2, 84);
      c.textAlign = "left";
      c.fillStyle = "rgba(0,0,0,0.7)"; c.fillRect(bx, 90, w, 8);
      c.fillStyle = "#c0181c"; c.fillRect(bx + 1, 91, (w - 2) * b.vita / b.vitaMax, 6);
    }

    /* ---- la porta aperta del treno ---- */
    var pt = MT && !G.uiAperta() ? MT.portaVicina() : null;
    if (pt) {
      var px2 = u.dxPx(cam.x, pt.x) * zoom, py2 = (pt.y - 8 - cam.y) * zoom;
      c.font = "12px " + FONT; c.textAlign = "center";
      var tw2 = c.measureText("E · sali").width + 14;
      c.fillStyle = "rgba(236,229,212,0.92)"; c.fillRect(px2 - tw2 / 2, py2 - 18, tw2, 18);
      c.fillStyle = "#1a1614"; c.fillText("E · sali", px2, py2 - 5);
      c.textAlign = "left";
      if (tocco) zona(px2 - tw2 / 2, py2 - 18, tw2, 18, function () { P.premuto.usa = true; });
    }
    /* ---- quello che si può usare (E) ---- */
    else if (C.usaVicino && !G.uiAperta() && C.morto <= 0) {
      var q = C.usaVicino, nome = "", qx, qy;
      if (q.npc === "armaiolo") { nome = "E · l'armeria"; qx = (u.dxPx(cam.x, BE.armaiolo.x)) * zoom; qy = (BE.armaiolo.y - 76 - cam.y) * zoom; }
      else if (q.npc === "settimana") { nome = q.nome; qx = u.dxPx(cam.x, q.px) * zoom; qy = (q.py - cam.y) * zoom; }
      else if (q.npc) { var pq = P.GE.chi(q.gid); nome = pq ? "E · " + pq.nome : ""; qx = pq ? u.dxPx(cam.x, pq.x) * zoom : 0; qy = pq ? (pq.y - 76 - cam.y) * zoom : 0; }
      else {
        var dd = D[q.id];
        nome = dd.usa === "cassa" ? "E · apri" : dd.usa === "porta" ? (q.id === 28 ? "E · apri la porta" : "E · chiudi la porta") : dd.usa === "metro" ? "E · scendi alla metro" : dd.usa === "altare" ? (BE.boss() ? "" : "E · sveglia il ragno") : dd.usa === "ascensore" ? "E · l'ascensore" : dd.usa === "armadio" ? (C.nascosto ? "E · esci" : "E · nasconditi") : dd.usa === "letto" ? (C.nascosto ? "E · esci" : "E · sotto il letto") : dd.usa === "botola" ? (C.nascosto ? "E · esci" : "E · nella botola") : P.RG ? P.RG.etichetta(dd.usa) : "";
        qx = (u.dxPx(cam.x, q.tx * TS + TS / 2)) * zoom; qy = (q.ty * TS - 8 - cam.y) * zoom;
      }
      if (nome) {
        c.font = "12px " + FONT; c.textAlign = "center";
        var tw = c.measureText(nome).width + 14;
        c.fillStyle = "rgba(236,229,212,0.92)"; c.fillRect(qx - tw / 2, qy - 18, tw, 18);
        c.fillStyle = "#1a1614"; c.fillText(nome, qx, qy - 5);
        c.textAlign = "left";
        if (tocco) zona(qx - tw / 2, qy - 18, tw, 18, function () { P.premuto.usa = true; });
      }
    }

    /* ---- gli avvisi ---- */
    c.textAlign = "center"; c.font = "14px " + FONT;
    for (var k = 0; k < avvisi.length; k++) {
      var a = avvisi[k];
      a.t += dt;
      var al = Math.min(1, a.t * 4, (4 - a.t) * 1.5);
      if (al <= 0) continue;
      c.fillStyle = "rgba(235,228,209," + al + ")";
      adatta(c, a.testo, 14, VW - 24); c.fillText(a.testo, VW / 2, 130 + k * 20);
    }
    avvisi = avvisi.filter(function (a) { return a.t < 4; });
    c.textAlign = "left";
    /* le cose raccolte, in basso a sinistra */
    c.font = "12px " + FONT;
    for (k = 0; k < raccolti.length; k++) {
      var r = raccolti[k];
      r.t += dt;
      var al2 = Math.min(1, (3 - r.t) * 2);
      if (al2 <= 0) continue;
      c.fillStyle = r.rar ? O.COL_RAR[r.rar] : "rgba(235,228,209," + al2 + ")";
      c.globalAlpha = al2;
      c.fillText(r.testo, 18, VH - (tocco ? 220 : (stato.nuovo && P.tempo < 45 ? 130 : 90)) - (raccolti.length - k) * 16);
      c.globalAlpha = 1;
    }
    raccolti = raccolti.filter(function (r) { return r.t < 3; });

    /* ---- il titolo e il nome del bioma ---- */
    if (titolo) {
      titolo.t += dt;
      var tk = Math.min(1, titolo.t * 1.2, (5.5 - titolo.t) * 0.8);
      if (tk <= 0) titolo = null;
      else {
        c.save(); c.globalAlpha = tk; c.textAlign = "center";
        if (titolo.nome) {
          c.font = "11px " + FONT; c.fillStyle = "rgba(235,228,209,0.7)";
          adatta(c, "E M A N U E L E   B A C C I G A L U P I   ·   P R E S E N T A", 11, VW - 24); c.fillText("E M A N U E L E   B A C C I G A L U P I   ·   P R E S E N T A", VW / 2, VH * 0.3);
          c.font = "bold " + Math.round(Math.min(78, VW / 11)) + "px " + FONT;
          c.fillStyle = "rgba(255,0,90,0.35)"; c.fillText(titolo.nome, VW / 2 - 3, VH * 0.3 + 70);
          c.fillStyle = "rgba(0,190,255,0.3)"; c.fillText(titolo.nome, VW / 2 + 3, VH * 0.3 + 70);
          c.fillStyle = "#efe6d0"; c.fillText(titolo.nome, VW / 2, VH * 0.3 + 70);
          adatta(c, titolo.sotto.toUpperCase().split("").join(" "), 16, VW - 24); c.fillStyle = "rgba(235,228,209,0.85)";
          c.fillText(titolo.sotto.toUpperCase().split("").join(" "), VW / 2, VH * 0.3 + 110);
        } else {
          adatta(c, titolo.sotto.toUpperCase().split("").join(" "), 15, VW - 24); c.fillStyle = "rgba(235,228,209,0.85)";
          c.fillText(titolo.sotto.toUpperCase().split("").join(" "), VW / 2, 110);
          c.strokeStyle = "rgba(196,33,28,0.6)"; c.beginPath(); c.moveTo(VW / 2 - 120, 122); c.lineTo(VW / 2 + 120, 122); c.stroke();
        }
        c.restore();
      }
    }

    /* ---- i comandi, all'inizio ---- */
    if (stato.nuovo && P.tempo < 45 && !tocco) {
      var ak = Math.min(1, (45 - P.tempo) / 3);
      c.font = "12px " + FONT; c.fillStyle = "rgba(235,228,209," + (0.6 * ak) + ")";
      var righe = ["A D cammina · SPAZIO salta · SHIFT corre", "clic: scava, costruisce, colpisce · tasto destro: il muro di fondo",
        "E usa · I zaino · C crea · M mappa · Q butta · H aiuto · Esc menu"];
      righe.forEach(function (rr, ii) { c.fillText(rr, 18, VH - 110 + ii * 16); });
    }

    /* ---- le finestre ---- */
    if (ui.zaino) disegnaZaino(c, t);
    if (ui.armeria) disegnaArmeria(c, t);
    if (ui.banco) disegnaBanco(c, t);
    if (ui.mappa === 1) disegnaMappa(c, t);
    if (ui.mappa === 2) disegnaGiro(c, t);
    if (ui.linea) disegnaLinea(c, t);
    if (ui.ascensore) disegnaAscensore(c, t);
    if (ui.parla && P.GE) P.GE.disegnaParla(c, t, ui.parla, { pannello: pannello, bottone: bottone, zona: zona, VW: VW, VH: VH, FONT: FONT, chiudi: function () { ui.parla = null; } });
    if (ui.aiuto) disegnaAiuto(c);

    /* la cosa presa col mouse segue il mouse */
    if (inMano) casellaVolante(c, m.x - 20, m.y - 20, 40, inMano, t);
    if (tooltip && !inMano) {
      var it = tooltip.it, righe = schedaOggetto(it);
      c.font = "13px " + FONT;
      var ww = 0, k2;
      for (k2 = 0; k2 < righe.length; k2++) { c.font = (k2 ? "11px " : "13px ") + FONT; ww = Math.max(ww, c.measureText(righe[k2].t).width); }
      ww += 20;
      var hh = 12 + righe.length * 16 + 4;
      var tx0 = Math.max(4, Math.min(VW - ww - 6, m.x + 16)), ty0 = Math.max(4, Math.min(VH - hh - 6, m.y + 14));
      c.fillStyle = "rgba(10,8,8,0.95)"; c.fillRect(tx0, ty0, ww, hh);
      c.strokeStyle = "rgba(196,33,28,0.6)"; c.strokeRect(tx0 + 0.5, ty0 + 0.5, ww - 1, hh - 1);
      for (k2 = 0; k2 < righe.length; k2++) {
        c.font = (k2 ? "11px " : "13px ") + FONT;
        c.fillStyle = righe[k2].col || (k2 ? "rgba(235,228,209,0.72)" : "#efe6d0");
        c.fillText(righe[k2].t, tx0 + 10, ty0 + 17 + k2 * 16);
      }
    }

    /* ---- il nome di quello che c'è sotto il cursore, nel mondo ---- */
    if (!tooltip && !inMano && !P.TOCCO_ATTIVO && m.mosso && P.mira && !G.uiAperta() && !ui.mappa && !ui.aiuto && !morteInfo && !sopraHot(m.x, m.y)) {
      var nq = nomeQui(P.mira);
      if (nq) {
        c.font = "12px " + FONT;
        var w1 = c.measureText(nq.nome).width; c.font = "10px " + FONT;
        var w2 = nq.sotto ? c.measureText(nq.sotto).width : 0, ww2 = Math.max(w1, w2) + 16, hh2 = nq.sotto ? 34 : 20;
        var qx = Math.min(VW - ww2 - 6, m.x + 16), qy = Math.min(VH - hh2 - 6, m.y + 16);
        c.fillStyle = "rgba(10,8,8,0.82)"; c.fillRect(qx, qy, ww2, hh2);
        c.fillStyle = nq.col || "#efe6d0"; c.fillRect(qx, qy, 2, hh2);
        c.font = "12px " + FONT; c.fillStyle = nq.col || "#efe6d0"; c.fillText(nq.nome, qx + 9, qy + 14);
        if (nq.sotto) { c.font = "10px " + FONT; c.fillStyle = "rgba(235,228,209,0.6)"; c.fillText(nq.sotto, qx + 9, qy + 28); }
      }
    }

    /* ---- la morte ---- */
    if (P.SE) P.SE.disegnaHUD(c, VW, VH, dt, FONT);
    if (P.PG) P.PG.disegnaHUD(c, VW, VH, dt);
    if (morteInfo) {
      morteInfo.t += dt;
      var mk = Math.min(1, morteInfo.t * 1.5);
      var mangiato = morteInfo.chi === "primogenito";
      c.fillStyle = morteInfo.chi === "bambino" || mangiato ? "rgba(0,0,0," + (0.9 * mk) + ")" : "rgba(40,0,2," + (0.55 * mk) + ")"; c.fillRect(0, 0, VW, VH);
      c.textAlign = "center"; c.globalAlpha = mk;
      var preso = morteInfo.chi === "bambino";
      c.font = "bold 44px " + FONT; c.fillStyle = "#e9dfcb"; c.fillText(mangiato ? "TI HA MANGIATO" : preso ? "TI HA PRESO" : "SEI MORTO", VW / 2, VH * 0.42);
      c.font = "14px " + FONT; c.fillStyle = "rgba(235,228,209,0.75)";
      c.fillText(mangiato ? "il primogenito dello Scrittore non muore. Adesso è più grande. A una certa, si scappa." : preso ? "lui non si ferisce. Si scappa, ci si nasconde." : morteInfo.perse ? "le ossa che avevi addosso sono rimaste per terra: " + morteInfo.perse : "ti svegli dove ti sei svegliato la prima volta", VW / 2, VH * 0.42 + 34);
      c.globalAlpha = 1; c.textAlign = "left";
    }
  }

  function casellaVolante(c, x, y, s, it, t) {
    O.icona(c, it, x, y, s, t);
    if (it.n > 1) { c.font = "bold 11px " + FONT; c.fillStyle = "#efe6d0"; c.fillText(it.n, x + s - 10, y + s); }
  }

  /* lo zaino: 4 file da 10. Un clic prende, un clic posa (o scambia);
     il destro prende metà. Con una cassa aperta, il clic sposta. */
  function disegnaZaino(c, t) {
    var s = Math.round(Math.min(44, (VW - 60) / 10.6)), g = 4;
    var w = s * 10 + g * 9, x0 = Math.round(VW / 2 - w / 2);
    var h = s * 4 + g * 3;
    var y0 = Math.round(VH * 0.5 - h / 2 + (ui.cassa ? 70 : 0));
    pannello(c, x0 - 14, y0 - 34, w + 28, h + 48, "ZAINO");
    for (var r = 0; r < 4; r++) for (var q = 0; q < 10; q++) {
      var i = r * 10 + q, x = x0 + q * (s + g), y = y0 + r * (s + g);
      casella(c, x, y, s, O.zaino[i], i === O.sel, t);
      zona(x, y, s, s, cliccaCasella, { lista: O.zaino, i: i });
    }
    if (ui.cassa) {
      var cs = ui.cassa.cs, cy0 = y0 - 34 - 20 - (s * 2 + g) - 34;
      pannello(c, x0 - 14, cy0, w + 28, s * 2 + g + 48, "CASSA");
      for (var k = 0; k < 20; k++) {
        var cx = x0 + (k % 10) * (s + g), cy = cy0 + 34 + Math.floor(k / 10) * (s + g);
        casella(c, cx, cy, s, cs.c[k], false, t);
        zona(cx, cy, s, s, cliccaCasella, { lista: cs.c, i: k, cassa: true });
      }
      /* prendi tutto */
      var bx = x0 + w - 110, by = cy0 + 8;
      bottone(c, bx, by, 110, 20, "prendi tutto", function () {
        for (var k2 = 0; k2 < cs.c.length; k2++) {
          if (!cs.c[k2]) continue;
          var resto = O.aggiungi(cs.c[k2]);
          if (resto <= 0) cs.c[k2] = null; else cs.c[k2].n = resto;
        }
        P.snd("raccogli");
      });
    }
    c.font = "11px " + FONT; c.fillStyle = "rgba(235,228,209,0.45)";
    var aiutoZ = P.TOCCO_ATTIVO ? (ui.cassa ? "tocca: sposta fra zaino e cassa" : "tocca: prendi e posa · fuori: butta") : (ui.cassa ? "clic: sposta fra zaino e cassa · I o Esc: chiude" : "clic: prendi e posa · destro: metà · fuori dallo zaino: butta · I o Esc: chiude");
    adatta(c, aiutoZ, 11, VW - x0 - 8); c.fillStyle = "rgba(235,228,209,0.45)";
    c.fillText(aiutoZ, x0, y0 + h + 8);
  }
  function pannello(c, x, y, w, h, nome) {
    c.fillStyle = "rgba(8,6,6,0.9)"; c.fillRect(x, y, w, h);
    c.strokeStyle = "rgba(196,33,28,0.7)"; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    c.fillStyle = "#c4211c"; c.fillRect(x, y, 3, h);
    c.font = "12px " + FONT; c.fillStyle = "#efe6d0";
    c.fillText(nome.split("").join(" "), x + 14, y + 20);
    zona(x, y, w, h, function () { }, { pannello: true });
  }
  function bottone(c, x, y, w, h, testo, fn, spento) {
    var m = P.mouse, sopra = m.x >= x && m.x < x + w && m.y >= y && m.y < y + h;
    c.fillStyle = spento ? "rgba(40,36,34,0.8)" : sopra ? "rgba(160,24,20,0.9)" : "rgba(90,14,12,0.85)";
    c.fillRect(x, y, w, h);
    c.font = "12px " + FONT; c.textAlign = "center"; c.fillStyle = spento ? "rgba(235,228,209,0.35)" : "#efe6d0";
    c.fillText(testo, x + w / 2, y + h / 2 + 4); c.textAlign = "left";
    zona(x, y, w, h, function () { if (!spento) fn(); else P.snd("no"); }, { bottone: true });
  }

  function cliccaCasella(z, destro) {
    var L = z.dato.lista, i = z.dato.i;
    /* la barra, a zaino chiuso: sceglie */
    if (z.dato.barra && !ui.zaino) { O.sel = i; return; }
    /* con la cassa aperta: un clic sposta subito dall'altra parte */
    if (ui.cassa && !inMano && L[i]) {
      if (z.dato.cassa) {
        var resto = O.aggiungi(L[i]);
        if (resto <= 0) L[i] = null; else L[i].n = resto;
      } else {
        var cc = ui.cassa.cs.c;
        var it = L[i], posto = -1;
        for (var k = 0; k < cc.length; k++) if (cc[k] && it.id !== "arma" && cc[k].id === it.id && cc[k].n < O.max(it)) { posto = k; break; }
        if (posto < 0) for (k = 0; k < cc.length; k++) if (!cc[k]) { posto = k; break; }
        if (posto >= 0) {
          if (cc[posto]) { var m2 = Math.min(it.n, O.max(it) - cc[posto].n); cc[posto].n += m2; it.n -= m2; if (!it.n) L[i] = null; }
          else { cc[posto] = it; L[i] = null; }
        }
      }
      P.snd("posa", 0.5);
      return;
    }
    if (destro && !inMano && L[i] && L[i].n > 1) {
      var meta = Math.ceil(L[i].n / 2);
      inMano = { id: L[i].id, n: meta };
      L[i].n -= meta;
      return;
    }
    if (!inMano) { if (L[i]) { inMano = L[i]; L[i] = null; } return; }
    if (!L[i]) { L[i] = inMano; inMano = null; return; }
    if (L[i].id === inMano.id && inMano.id !== "arma") {
      var m = Math.min(inMano.n, O.max(inMano) - L[i].n);
      L[i].n += m; inMano.n -= m;
      if (!inMano.n) inMano = null;
      return;
    }
    var tmp = L[i]; L[i] = inMano; inMano = tmp;
  }

  function disegnaArmeria(c, t) {
    var w = Math.min(640, VW - 30), h = Math.min(VH - 60, 520);
    var x0 = Math.round(VW / 2 - w / 2), y0 = Math.round(VH / 2 - h / 2);
    pannello(c, x0, y0, w, h, "L'ARMERIA");
    /* il neon rosso */
    c.strokeStyle = "rgba(255,50,40," + (0.6 + Math.sin(t * 9) * 0.15) + ")"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x0 + 120, y0 + 16); c.lineTo(x0 + w - 20, y0 + 16); c.stroke();
    /* quello che hai */
    var mat = ["osso", "ferro", "occhio", "seta"], mx = x0 + 16;
    c.font = "12px " + FONT;
    mat.forEach(function (id) {
      O.icona(c, { id: id, n: 1 }, mx, y0 + 30, 20, t);
      c.fillStyle = "#efe6d0"; c.fillText(String(O.conta(id)), mx + 22, y0 + 45);
      mx += 70;
    });
    var riga = 46, top = y0 + 62, vis = Math.floor((h - 80) / riga);
    var n = offerte.length;
    offerteScroll.attivo = n > vis;
    if (P.mouse.rot && ui.armeria) offerteScroll.y = u.fra(offerteScroll.y + P.mouse.rot, 0, Math.max(0, n - vis));
    for (var k = 0; k < vis && k + offerteScroll.y < n; k++) {
      var o = offerte[k + offerteScroll.y], y = top + k * riga;
      c.fillStyle = k % 2 ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.045)";
      c.fillRect(x0 + 10, y, w - 20, riga - 4);
      O.icona(c, o.it, x0 + 16, y + 3, 36, t);
      c.font = "13px " + FONT;
      c.fillStyle = o.it.id === "arma" ? O.COL_RAR[o.it.rar] : "#efe6d0";
      var nome = O.nome(o.it) + (o.it.n > 1 ? " ×" + o.it.n : "");
      c.fillText(nome.length > 44 ? nome.slice(0, 43) + "…" : nome, x0 + 60, y + 17);
      c.font = "11px " + FONT; c.fillStyle = "rgba(235,228,209,0.55)";
      var ds = O.descrivi(o.it);
      c.fillText(ds.length > 60 ? ds.slice(0, 59) + "…" : ds, x0 + 60, y + 33);
      /* il prezzo */
      var px = x0 + w - 200;
      for (var pk in o.prezzo) {
        if (!o.prezzo.hasOwnProperty(pk)) continue;
        O.icona(c, { id: pk, n: 1 }, px, y + 10, 18, t);
        c.font = "12px " + FONT; c.fillStyle = O.conta(pk) >= o.prezzo[pk] ? "#efe6d0" : "#ff6a52";
        c.fillText(String(o.prezzo[pk]), px + 19, y + 24);
        px += 44;
      }
      (function (o, k) {
        var puo = O.puoPagare(o.prezzo);
        bottone(c, x0 + w - 70, y + 9, 56, 22, "prendi", function () {
          if (!O.puoPagare(o.prezzo)) { P.snd("no"); return; }
          O.paga(o.prezzo);
          var it = o.it.id === "arma" ? JSON.parse(JSON.stringify(o.it)) : { id: o.it.id, n: o.it.n };
          var resto = O.aggiungi(it);
          if (resto > 0) BE.cadi(C.x, C.y - 30, it.id === "arma" ? it : { id: it.id, n: resto });
          if (o.it.id === "arma") offerte.splice(offerte.indexOf(o), 1);
          P.snd("compra");
          G.dici("preso: " + O.nome(o.it));
        }, !puo);
        zona(x0 + 16, y + 3, 36, 36, function () { }, { tip: o.it });
      })(o, k);
    }
    c.font = "11px " + FONT; c.fillStyle = "rgba(235,228,209,0.45)";
    c.fillText("le armi cambiano ogni giorno · rotella: scorri · E o Esc: chiude", x0 + 16, y0 + h - 10);
  }

  /* COSA C'È QUI: le bestie, la gente, le cose cadute, i blocchi, i
     liquidi, il muro di fondo. Per il nome al passaggio del cursore */
  function sopraHot(x, y) {
    for (var i = 0; i < hot.length; i++) { var h = hot[i]; if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) return true; }
    return false;
  }
  var NOMI_LQ = { 1: "il mare nero", 2: "latte", 3: "sangue", 4: "acqua" };
  function nomeQui(p) {
    var i, e;
    for (i = 0; i < BE.tutti.length; i++) {
      e = BE.tutti[i];
      if (e.vita <= 0 || (e.alfa != null && e.alfa < 0.3)) continue;
      if (Math.abs(u.dxPx(e.x, p.x)) < e.w + 5 && p.y < e.y + 3 && p.y > e.y - e.h - 5)
        return { nome: e.s.nome || e.specie, col: e.s.amico ? "#9affc8" : e.s.neutro ? (e.rabbia > 0 ? "#ff8a70" : "#e8d8a8") : "#ff8a70",
          sotto: e.s.amico ? "" : (e.s.neutro ? (e.rabbia > 0 ? "ce l'ha con te · " : "della città · non ti attacca · ") : "") + (e.specie === "primogenito" ? "non muore · si scioglie fra " + Math.max(0, Math.ceil(e.res)) + " / " + e.resMax : "vita " + Math.max(0, Math.ceil(e.vita)) + " / " + Math.ceil(e.vitaMax)) };
    }
    if (P.GE && P.GE.corpi) {
      var gl = P.GE.corpi();
      for (i = 0; i < gl.length; i++) {
        e = gl[i];
        if (e.p && Math.abs(u.dxPx(e.x, p.x)) < 12 && p.y < e.y + 8 && p.y > e.y - 64) return { nome: e.posa === "dorme" ? e.p.nome + " (dorme)" : e.p.nome || "qualcuno", col: "#e8d8a8" };
      }
    }
    for (i = 0; i < BE.cadute.length; i++) {
      var cd = BE.cadute[i];
      if (Math.abs(u.dxPx(cd.x, p.x)) < 12 && Math.abs(cd.y - p.y) < 14) return { nome: O.nome(cd.it) + (cd.it.n > 1 ? " ×" + cd.it.n : ""), col: cd.it.id === "arma" ? O.COL_RAR[cd.it.rar] : "#efe6d0", sotto: "passaci sopra: lo prendi" };
    }
    var tx = Math.floor(u.giraPx(p.x) / TS), ty = Math.floor(p.y / TS);
    if (ty < 0 || ty >= P.LH) return null;
    var id = W.fg(tx, ty);
    if (id && D[id]) {
      var d = D[id], sotto = "";
      if (d.usa) sotto = "E: usa";
      else if (d.liv >= 99) sotto = "non si rompe";
      else if (d.liv > 1) sotto = "dura: serve un piccone " + (d.liv >= 3 ? "d'occhio" : "di ferro");
      else if (d.cade) sotto = "cade, se sotto è vuoto";
      else if (d.scala) sotto = "ci si arrampica";
      else if (d.spine) sotto = "punge";
      return { nome: d.nome, sotto: sotto };
    }
    var lq = W.liq(tx, ty);
    if (lq) return { nome: NOMI_LQ[W.liqT(tx, ty)] || "liquido", col: "#9ac8e8" };
    var bg = W.bg(tx, ty);
    if (bg && D[bg]) return { nome: D[bg].nome, sotto: "il muro di fondo", col: "rgba(235,228,209,0.7)" };
    return null;
  }
  var NOMI_BANCO = { mani: "CON LE MANI", lavoro: "IL TAVOLO DA LAVORO", fornace: "LA FORNACE" };
  function disegnaBanco(c, t) {
    var tipo = ui.banco.tipo, lista = O.ricette(tipo);
    /* quelle che si possono fare, prima */
    lista = lista.filter(function (r) { return O.puoPagare(r.costo); }).concat(lista.filter(function (r) { return !O.puoPagare(r.costo); }));
    var w = Math.min(640, VW - 30), h = Math.min(VH - 60, 540);
    var x0 = Math.round(VW / 2 - w / 2), y0 = Math.round(VH / 2 - h / 2);
    pannello(c, x0, y0, w, h, NOMI_BANCO[tipo] || "CRAFTING");
    c.font = "11px " + FONT; c.fillStyle = "rgba(235,228,209,0.5)";
    var sotto = tipo === "mani" ? "il tavolo da lavoro e la fornace sanno fare di più" : tipo === "lavoro" ? "il legno, l'osso, la seta · la fornace fa il ferro" : "il ferro, il vetro, la pietra, le armi di metallo";
    adatta(c, sotto, 11, w - 30); c.fillStyle = "rgba(235,228,209,0.5)";
    c.fillText(sotto, x0 + 16, y0 + 40);
    var riga = 46, top = y0 + 52, vis = Math.max(1, Math.floor((h - 72) / riga)), n = lista.length;
    bancoScroll.attivo = n > vis;
    if (P.mouse.rot) bancoScroll.y = u.fra(bancoScroll.y + P.mouse.rot, 0, Math.max(0, n - vis));
    var stretto = w < 470;
    for (var k = 0; k < vis && k + bancoScroll.y < n; k++) {
      var r = lista[k + bancoScroll.y], y = top + k * riga, puo = O.puoPagare(r.costo);
      c.fillStyle = k % 2 ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.045)";
      c.fillRect(x0 + 10, y, w - 20, riga - 4);
      c.globalAlpha = puo ? 1 : 0.55;
      O.icona(c, r.it, x0 + 16, y + 3, 36, t);
      c.font = "13px " + FONT;
      c.fillStyle = r.arma ? O.COL_RAR[0] : "#efe6d0";
      var nome = O.nome(r.it) + (r.it.n > 1 ? " ×" + r.it.n : "");
      c.fillText(nome.length > 30 ? nome.slice(0, 29) + "…" : nome, x0 + 60, y + 17);
      /* quello che serve: verde se c'è, rosso se manca */
      var px = x0 + 60, py = y + 28;
      for (var ck in r.costo) {
        if (!r.costo.hasOwnProperty(ck)) continue;
        O.icona(c, { id: ck, n: 1 }, px, py, 14, t);
        c.font = "11px " + FONT; c.fillStyle = O.conta(ck) >= r.costo[ck] ? "#9affc8" : "#ff6a52";
        var tc = O.conta(ck) + "/" + r.costo[ck];
        c.fillText(tc, px + 16, py + 11);
        px += 22 + c.measureText(tc).width + (stretto ? 4 : 10);
      }
      c.globalAlpha = 1;
      (function (r) {
        bottone(c, x0 + w - 70, y + 9, 56, 24, "fai", function () {
          if (!O.puoPagare(r.costo)) { P.snd("no"); return; }
          var it = O.fai(r);
          if (!it) return;
          var resto = O.aggiungi(it);
          if (resto > 0) BE.cadi(C.x, C.y - 30, it.id === "arma" ? it : { id: it.id, n: resto });
          P.snd("compra");
          if (P.FX) P.FX.polvere(C.x, C.y - 40, "#e8c070", 8);
          G.dici("fatto: " + O.nome(it) + (it.n > 1 ? " ×" + it.n : ""));
        }, !puo);
        zona(x0 + 16, y + 3, 36, 36, function () { }, { tip: r.it });
      })(r);
    }
    c.font = "11px " + FONT; c.fillStyle = "rgba(235,228,209,0.45)";
    var piede = P.TOCCO_ATTIVO ? "tocca «fai» · fuori: chiude" : "rotella: scorri · E, C o Esc: chiude";
    c.fillText(piede, x0 + 16, y0 + h - 10);
  }

  /* la mappa: quello che c'è intorno, un pixel per blocco */
  var mappaCv = null, mappaT = 0;
  var COL_MAPPA = {};
  function colMappa(id) {
    if (COL_MAPPA[id]) return COL_MAPPA[id];
    var d = D[id];
    var col = d.c1 || ({ tronco: "#5b2421", chioma: "#8a1a1a", lumino: "#ffcc80", lampada: "#ffe0a0", cassa: "#c9a560", porta: "#6a4a30", "porta aperta": "#3a2a1a", ragnatela: "#bbb", scala: "#5a3f2a", metro: "#7fd6a0", palo: "#222" }[d.nome] || "#666");
    var p = parseInt(col.slice(1), 16);
    return (COL_MAPPA[id] = [(p >> 16) & 255, (p >> 8) & 255, p & 255]);
  }
  function disegnaMappa(c, t) {
    var MW = Math.min(360, Math.floor((VW - 60) / 2)), MH = Math.min(200, Math.floor((VH - 120) / 2));
    if (!mappaCv) mappaCv = doc.createElement("canvas");
    if (mappaCv.width !== MW || mappaCv.height !== MH) { mappaCv.width = MW; mappaCv.height = MH; mappaT = 0; }
    mappaT -= 1 / 60;
    var cx = Math.floor(C.x / TS), cy = Math.floor(C.y / TS);
    if (mappaT <= 0) {
      mappaT = 0.4;
      var mc = mappaCv.getContext("2d"), img = mc.createImageData(MW, MH), d = img.data;
      for (var y = 0; y < MH; y++) for (var x = 0; x < MW; x++) {
        /* a blocchi interi: con una mappa larga dispari si cercherebbe
           a mezzo blocco, e non si troverebbe niente */
        var tx = cx - (MW >> 1) + x, ty = cy - (MH >> 1) + y, i = (y * MW + x) * 4;
        var id = W.fg(tx, ty), lq = W.liq(tx, ty), rgb;
        if (ty < 0) rgb = [30, 28, 34];
        else if (id) rgb = colMappa(id);
        else if (lq) rgb = W.liqT(tx, ty) === 2 ? [220, 215, 200] : W.liqT(tx, ty) === 3 ? [110, 10, 14] : W.liqT(tx, ty) === 4 ? [50, 110, 170] : [20, 26, 36];
        else if (W.bg(tx, ty)) { var b = colMappa(W.bg(tx, ty)); rgb = [b[0] * 0.35, b[1] * 0.35, b[2] * 0.35]; }
        else rgb = [52, 48, 46];
        d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255;
      }
      mc.putImageData(img, 0, 0);
    }
    var sc = 2, w = MW * sc, h = MH * sc, x0 = Math.round(VW / 2 - w / 2), y0 = Math.round(VH / 2 - h / 2);
    pannello(c, x0 - 12, y0 - 34, w + 24, h + 76, "QUI");
    c.font = "11px " + FONT; c.fillStyle = "rgba(235,228,209,0.45)"; c.textAlign = "right";
    c.fillText("M: il giro intero", x0 + w, y0 - 14); c.textAlign = "left";
    c.imageSmoothingEnabled = false;
    c.drawImage(mappaCv, x0, y0, w, h);
    c.imageSmoothingEnabled = true;
    c.fillStyle = "#ff3b30"; c.fillRect(x0 + w / 2 - 3, y0 + h / 2 - 6, 6, 6);
    /* i posti con un nome */
    c.font = "11px " + FONT;
    for (var k in W.luoghi) {
      var L = W.luoghi[k];
      if (k === "risveglio" || k === "metro") continue;
      var lx = u.dxT(cx, L.x), ly = L.y - cy;
      if (Math.abs(lx) < MW / 2 && Math.abs(ly) < MH / 2) {
        c.fillStyle = "#ffd070"; c.fillRect(x0 + w / 2 + lx * sc - 2, y0 + h / 2 + ly * sc - 2, 5, 5);
        c.fillStyle = "#efe6d0"; c.fillText(L.nome, x0 + w / 2 + lx * sc + 6, y0 + h / 2 + ly * sc + 4);
      }
    }
    /* il giro intero: una striscia coi biomi, e dove sei */
    var sy = y0 + h + 12, sw = w;
    /* diciassette regioni: quelle viste hanno il loro colore, le altre
       sono buie; il nome si scrive solo per quella dove sei */
    var qui = W.regione(cx);
    W.BIOMI.forEach(function (b) {
      var bx = x0 + b.x0 / LW * sw, bw = b.w / LW * sw;
      c.fillStyle = stato.visti && stato.visti[b.id] ? b.col : "#1a1616";
      c.fillRect(bx, sy, bw - 1, 10);
    });
    var px0 = x0 + u.giraT(cx) / LW * sw;
    c.fillStyle = "#ff3b30"; c.fillRect(px0 - 1, sy - 3, 3, 16);
    c.fillStyle = "rgba(235,228,209,0.8)";
    c.textAlign = px0 < x0 + 80 ? "left" : px0 > x0 + sw - 80 ? "right" : "center";
    c.fillText(qui.nome, px0, sy + 26);
    c.textAlign = "left";
  }

  /* LA LINEA: il binario rosso, le diciassette fermate in fila. Quelle
     viste hanno il colore della loro regione e si toccano; le altre
     sono tre puntini. In fondo: il museo, o restare dove si è */
  /* il primo riparo sopra una colonna (per la pioggia): in città il
     tetto dei palazzi, altrove la terra */
  function tettoPx(px) {
    var tx = u.giraT(Math.floor(px / TS)), Cc = W.citta;
    if (Cc && Cc.pronta) { var k = tx - Cc.x0; if (k >= 0 && k < Cc.b.w) return Cc.tetto[k] * TS; }
    return W.alto[tx] * TS;
  }

  function disegnaLinea(c, t) {
    var F = W.fermate || [], n = F.length, m = P.mouse;
    var qui = MT.fermata();
    var rh = Math.max(17, Math.min(26, Math.floor((VH - 170) / (n + 1))));
    var w = Math.min(520, VW - 24), h = n * rh + 104;
    var x0 = Math.round(VW / 2 - w / 2), y0 = Math.max(8, Math.round(VH / 2 - h / 2));
    pannello(c, x0, y0, w, h, "LA LINEA");
    var lx = x0 + 34, top = y0 + 40;
    /* il binario, e il treno che ci corre sopra */
    c.strokeStyle = "rgba(196,33,28,0.85)"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(lx, top + rh / 2); c.lineTo(lx, top + (n - 1) * rh + rh / 2); c.stroke();
    var corsa = ((t * 0.35) % 1) * (n - 1) * rh;
    c.fillStyle = "rgba(255,226,160,0.85)"; c.fillRect(lx - 2, top + rh / 2 + corsa - 6, 4, 12);
    for (var i = 0; i < n; i++) {
      var f = F[i], y = top + i * rh, cy = y + rh / 2;
      var vista = !!(stato.fermate && stato.fermate[f.r]), eQui = !!qui && qui.r === f.r;
      var sopra = vista && !eQui && m.x >= x0 + 10 && m.x < x0 + w - 10 && m.y >= y && m.y < y + rh;
      if (sopra) { c.fillStyle = "rgba(160,24,20,0.5)"; c.fillRect(x0 + 10, y + 1, w - 20, rh - 2); }
      c.fillStyle = vista ? W.BIOMI[f.r].col : "#1a1616";
      c.strokeStyle = eQui ? "#ff3b30" : (vista ? "#efe6d0" : "rgba(235,228,209,0.25)");
      c.lineWidth = eQui ? 3 : 1.5;
      c.beginPath(); c.arc(lx, cy, eQui ? 7 : 5.5, 0, 6.3); c.fill(); c.stroke();
      c.font = "13px " + FONT; c.textAlign = "left";
      if (!vista) { c.fillStyle = "rgba(235,228,209,0.25)"; c.fillText("· · ·", lx + 18, cy + 4); continue; }
      if (eQui) { c.fillStyle = "#ff6a52"; c.fillText(f.nome + "  ·  sei qui", lx + 18, cy + 4); continue; }
      c.fillStyle = "#efe6d0"; c.fillText(f.nome, lx + 18, cy + 4);
      zona(x0 + 10, y + 1, w - 20, rh - 2, (function (r) { return function () { viaggiaA(r); }; })(f.r), { bottone: true });
    }
    var by = top + n * rh + 10, bw = Math.floor((w - 40) / 2);
    bottone(c, x0 + 14, by, bw, 24, "il museo", function () { ui.linea = false; G.viaggio(); });
    bottone(c, x0 + 26 + bw, by, bw, 24, "resto qui", restaQui);
    c.font = "11px " + FONT; c.fillStyle = "rgba(235,228,209,0.45)";
    c.fillText(P.TOCCO_ATTIVO ? "le fermate si scoprono scendendo" : "le fermate si scoprono scendendo nelle stazioni · Esc: resto qui", x0 + 14, by + 42);
  }

  /* IL GIRO: tutto il pianeta in una striscia, da ovest a est, dal
     cielo all'inchiostro. Si vede solo dove sei passato; il resto è
     buio. Le fermate viste sono anelli verdi; tu sei la riga rossa */
  var giroCv = null, giroT = 0;
  function rgbDi(hex) { var p = parseInt(hex.slice(1), 16); return [(p >> 16) & 255, (p >> 8) & 255, p & 255]; }
  function dipingiGiro(cv, iw, ih, yTop, yBot) {
    var g = cv.getContext("2d"), img = g.createImageData(iw, ih), d = img.data;
    var righe = [];
    for (var py = 0; py < ih; py++) {
      var yy = yTop + py / ih * (yBot - yTop);
      righe.push({ y: yy, s: W.STRATI.indexOf(W.strato(yy)) });
    }
    for (var px = 0; px < iw; px++) {
      var x = Math.floor(px / iw * LW), vista = esplo[Math.floor(x / CEL)];
      var b = W.regione(x), hc = W.alto[x], rgb = rgbDi(b.col);
      for (py = 0; py < ih; py++) {
        var y = righe[py].y, k = (py * iw + px) * 4, r, gg, bb;
        if (!vista) { var nn = ((px * 7 + py * 13) % 11) < 1 ? 17 : 10; r = nn; gg = nn - 1; bb = nn; }
        else if (y < hc) {
          if (b.acqua && y >= W.MARE) { r = 16; gg = 26; bb = 32; }
          else { r = 34; gg = 32; bb = 38; }
        } else {
          var dd = y - hc, s = righe[py].s;
          var f = dd < 5 ? 1 : (0.5 - s * 0.045) * (s % 2 ? 0.86 : 1);
          r = rgb[0] * f; gg = rgb[1] * f; bb = rgb[2] * f;
          if (dd >= 5 && W.STRATI[s].id === "stomaco") { r = 70; gg = 14; bb = 18; }
          if (dd >= 5 && W.STRATI[s].id === "cameretta") { r = 22; gg = 18; bb = 26; }
        }
        d[k] = r; d[k + 1] = gg; d[k + 2] = bb; d[k + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  }
  function disegnaGiro(c, t) {
    var m = P.mouse;
    var w = Math.min(980, VW - 24), x0 = Math.round(VW / 2 - w / 2);
    var iw = w - 28, ih = Math.max(120, Math.min(300, Math.round(VH * 0.42)));
    var largo = iw / W.BIOMI.length > 52;
    var h = ih + (largo ? 116 : 86), y0 = Math.max(8, Math.round(VH / 2 - h / 2));
    pannello(c, x0, y0, w, h, "IL GIRO");
    var ix = x0 + 14, iy = y0 + 36;
    var yTop = Math.max(0, W.MARE - 110), yBot = LH;
    if (!giroCv) giroCv = doc.createElement("canvas");
    if (giroCv.width !== iw || giroCv.height !== ih) { giroCv.width = iw; giroCv.height = ih; giroT = 0; }
    giroT -= 1 / 60;
    if (giroT <= 0) { giroT = 1; dipingiGiro(giroCv, iw, ih, yTop, yBot); }
    c.imageSmoothingEnabled = false; c.drawImage(giroCv, ix, iy); c.imageSmoothingEnabled = true;
    function X(tx) { return ix + u.giraT(tx) / LW * iw; }
    function Y(ty) { return iy + (ty - yTop) / (yBot - yTop) * ih; }
    /* i confini delle regioni */
    c.fillStyle = "rgba(235,228,209,0.08)";
    W.BIOMI.forEach(function (b) { c.fillRect(Math.round(X(b.x0)), iy, 1, ih); });
    /* gli strati, a sinistra, appena scritti */
    c.font = "9px " + FONT; c.fillStyle = "rgba(235,228,209,0.28)";
    W.STRATI.forEach(function (s) { c.fillText(s.nome, ix + 4, Y(s.y0) + 10); });
    /* le fermate viste */
    (W.fermate || []).forEach(function (f) {
      if (!stato.fermate || !stato.fermate[f.r]) return;
      var fx = X(f.porta), fy = Y(f.by);
      c.strokeStyle = "rgba(127,214,160,0.95)"; c.lineWidth = 2;
      c.beginPath(); c.arc(fx, fy, 4, 0, 6.3); c.stroke();
    });
    /* tu */
    var px = X(Math.floor(C.x / TS)), py = Y(C.y / TS);
    c.fillStyle = "rgba(255,59,48,0.55)"; c.fillRect(px - 0.5, iy, 1.5, ih);
    c.fillStyle = "#ff3b30"; c.beginPath(); c.arc(px, py, 3.5, 0, 6.3); c.fill();
    /* i nomi: sotto, a file alterne; quelle mai viste sono un punto di domanda */
    var sy = iy + ih + 14, nv = 0;
    c.font = "10px " + FONT; c.textAlign = "center";
    W.BIOMI.forEach(function (b, i) {
      var vista = !!(stato.visti && stato.visti[b.id]);
      if (vista) nv++;
      var cx = X(b.x0 + b.w / 2);
      c.fillStyle = vista ? b.col : "#1a1616"; c.fillRect(X(b.x0) + 1, sy - 10, b.w / LW * iw - 2, 4);
      if (!largo) return;
      c.fillStyle = vista ? "rgba(235,228,209,0.8)" : "rgba(235,228,209,0.25)";
      c.fillText(vista ? b.nome.replace(/^(il|la|le|i|lo) /, "") : "?", cx, sy + 8 + (i % 2) * 14);
    });
    c.textAlign = "left";
    /* sotto il dito (o il mouse): il nome della regione */
    var sotto = null;
    if (m.x >= ix && m.x < ix + iw && m.y >= iy && m.y < sy) {
      var rb = W.regione(Math.floor((m.x - ix) / iw * LW));
      sotto = stato.visti && stato.visti[rb.id] ? rb.nome : "un posto dove non sei mai stato";
    }
    var nf = 0; for (var k in stato.fermate) if (stato.fermate.hasOwnProperty(k)) nf++;
    c.font = "11px " + FONT; c.fillStyle = "rgba(235,228,209,0.6)";
    var fondo = y0 + h - 12;
    c.fillText(sotto || ("regioni viste " + nv + "/" + W.BIOMI.length + " · fermate " + nf + "/" + W.fermate.length + " · M: chiude"), x0 + 14, fondo);
    zona(ix, iy, iw, ih, function () { }, { pannello: true });
  }

  function disegnaAiuto(c) {
    var righe = [
      ["A D  ← →", "cammina (SHIFT: corre)"],
      ["SPAZIO  W", "salta: più lo tieni, più sali"],
      ["S", "giù dalle passerelle e dalle scale"],
      ["clic", "usa quello che hai in mano, verso il mouse"],
      ["", "piccone: scava · blocco: costruisce · arma: colpisce"],
      ["tasto destro", "lo stesso, nel muro di fondo (Z: inverte)"],
      ["1…0  rotella", "sceglie dalla barra"],
      ["E", "apre casse e porte, scende alla metro"],
      ["", "parla con la gente · ascensore · armadio: nasconditi"],
      ["I", "lo zaino"],
      ["Q", "butta quello che hai in mano"],
      ["M", "la mappa: qui, poi il giro intero"],
      ["R", "la radio"],
      ["Esc", "il menu"]
    ];
    var w = Math.min(600, VW - 30), h = righe.length * 22 + 70;
    var x0 = VW / 2 - w / 2, y0 = VH / 2 - h / 2;
    pannello(c, x0, y0, w, h, "COMANDI");
    c.font = "13px " + FONT;
    righe.forEach(function (r, i) {
      c.fillStyle = "#ff6a52"; c.fillText(r[0], x0 + 20, y0 + 50 + i * 22);
      c.fillStyle = "rgba(235,228,209,0.85)"; c.fillText(r[1], x0 + 170, y0 + 50 + i * 22);
    });
  }

  /* i clic sull'interfaccia: chi viene colpito per primo vince (l'ultimo disegnato) */
  function interfaccia() {
    var m = P.mouse;
    m.sopraUI = false;
    tooltip = null;
    var premibile = false;
    for (var j = hot.length - 1; j >= 0; j--) {
      var h = hot[j];
      if (m.x >= h.x && m.x < h.x + h.w && m.y >= h.y && m.y < h.y + h.h) {
        premibile = !(h.dato && h.dato.pannello);
        break;
      }
    }
    doc.getElementById("tela").classList.toggle("premibile", premibile);
    doc.body.classList.toggle("pn-finestra", !!(ui.mappa || ui.aiuto || G.uiAperta()));
    doc.body.classList.toggle("pn-linea", !!(ui.linea || ui.parla || ui.ascensore));
    for (var i = hot.length - 1; i >= 0; i--) {
      var z = hot[i];
      if (m.x >= z.x && m.x < z.x + z.w && m.y >= z.y && m.y < z.y + z.h) {
        m.sopraUI = true;
        if (z.dato && z.dato.lista && z.dato.lista[z.dato.i]) tooltip = { it: z.dato.lista[z.dato.i] };
        if (z.dato && z.dato.tip) tooltip = { it: z.dato.tip };
        if (m.sinP || m.desP) {
          z.fn(z, m.desP);
          m.sinP = m.desP = false;
          m.sin = m.des = false;
        }
        return;
      }
    }
    /* un clic fuori dallo zaino con qualcosa in mano: lo si butta */
    if (inMano && (m.sinP || m.desP)) {
      var dir = u.dxPx(C.x, P.mira.x) >= 0 ? 1 : -1;
      BE.cadi(C.x + dir * 20, C.y - 30, inMano, dir * 200, -180);
      inMano = null;
      m.sinP = m.desP = false; m.sin = m.des = false;
      m.sopraUI = true;
    }
    if (G.uiAperta()) {
      /* con una finestra aperta il mondo non si tocca */
      m.sopraUI = true;
      if (ui.armeria && (m.sinP || m.desP)) { ui.armeria = false; m.sinP = m.desP = false; m.sin = m.des = false; }
      if (ui.banco && (m.sinP || m.desP)) { ui.banco = null; m.sinP = m.desP = false; m.sin = m.des = false; }
    }
  }

  /* ============================================================
     IL MENU ROSSO (Esc)
     ============================================================ */
  var menu = null, inPausa = false;
  P.inPausa = function () { return inPausa; };
  function montaMenu() {
    var MR = root.MenuRosso;
    if (!MR) return;
    var sf = MR.sfera({ misura: 38, fisso: true, titolo: "menu (Esc)" });
    sf.addEventListener("click", function () { menu.apri(); });
    menu = MR.finestra({
      titolo: "PAUSA",
      dove: function () { return "sei su <b>il pianeta</b> · " + MR.esc(W.biomaNome(Math.floor(C.x / TS))); },
      voci: [
        { id: "riprendi", nome: "riprendi", tasto: "Esc", azione: function () { menu.chiudi(); } },
        {
          id: "comandi", nome: "i comandi", pagina: function (el) {
            el.innerHTML = '<h2>I comandi</h2><div class="mr-tasti">' +
              [["A D", "cammina"], ["Shift", "corre"], ["Spazio / W", "salta (tenuto: più in alto)"], ["S", "giù dalle passerelle"],
              ["clic", "piccone: scava · blocco: costruisce · arma: colpisce"], ["tasto destro", "lo stesso, nel muro di fondo"],
              ["Z", "inverte davanti e fondo"], ["1…0, rotella", "la barra"], ["E", "casse, porte, armeria, il treno, altare, i banchi"], ["C", "il crafting: con le mani, poi sul tavolo da lavoro e nella fornace"],
              ["I", "zaino"], ["Q", "butta"], ["M", "mappa (due volte: il giro)"], ["R", "radio"]].map(function (r) { return "<kbd>" + r[0] + "</kbd><span>" + r[1] + "</span>"; }).join("") +
              "</div><h3>il pianeta</h3><p>Gira su sé stesso: chi cammina sempre dritto torna dove è partito. Diciassette posti in fila, dal mare nero alla piana di cenere; nel mezzo, Lucidus City. Sotto, sette strati: le cantine, le fogne, le miniere, la città sepolta, il lago, lo stomaco, la cameretta. All'armeria in città le ossa diventano armi.</p><p>Il ragno grande come il sole dorme sopra il nido, nel bosco. L'altare lo sveglia.</p>";
          }
        },
        { id: "metro", nome: "scendi alla metro", azione: function () { menu.chiudi(); G.vaiStazione(); } },
        { id: "salva", nome: "salva adesso", azione: function () { G.dici(salva() ? "salvato" : "non si riesce a salvare"); menu.chiudi(); } },
        {
          id: "nuovo", nome: "un pianeta nuovo", pagina: function (el) {
            el.innerHTML = "<h2>Un pianeta nuovo</h2><p>Tutto quello che hai scavato, costruito e raccolto si perde. Il pianeta rinasce da un altro seme.</p>" +
              '<div class="mr-mete"><button class="mr-meta" id="pn-si">sì, ricomincia<small>non si torna indietro</small></button></div>';
            el.querySelector("#pn-si").addEventListener("click", function () { menu.chiudi(); G.nuovoPianeta(); });
          }
        },
        "sep",
        { id: "siti", nome: "gli altri siti", pagina: function (el) { el.innerHTML = "<h2>Gli altri siti</h2>" + MR.htmlSiti("../", "2d"); } },
        { id: "corridoio", nome: "torna al corridoio", azione: function () { salva(); root.location.href = "../museo.html?stanza=hub&x=40&da=terre"; } }
      ],
      apre: function () { inPausa = true; salva(); },
      chiude: function () { inPausa = false; },
      vai: function (href) { salva(); root.location.href = href; }
    });
  }
  root.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (menu && menu.aperto) return;
    /* nel treno, Esc vuol dire: resto qui */
    if (ui.linea) { restaQui(); e.preventDefault(); return; }
    if (ui.mappa || ui.aiuto || G.uiAperta()) { chiudiTutto(); ui.mappa = 0; ui.aiuto = false; e.preventDefault(); return; }
    if (menu) { menu.apri(); e.preventDefault(); }
  });

  /* ============================================================
     I COMANDI DEL TELEFONO
     ============================================================ */
  P.TOCCO = { fuoco: false, fuocoP: false, x: 0, y: 0 };
  function montaTocco() {
    var CT = root.ComandiTouch;
    if (!CT || !CT.touch) return;
    P.TOCCO_ATTIVO = true;
    doc.documentElement.classList.add("ct-pianeta");
    CT.monta({
      attivo: function () { return !inPausa; },
      /* dove il gioco ha disegnato qualcosa da toccare (la barra, le
         finestre), il dito tocca e basta: niente levetta. Con una
         finestra aperta, tutto lo schermo è la finestra */
      ui: function (x, y) {
        if (G.uiAperta() || ui.mappa || ui.aiuto || morteInfo) return true;
        for (var i = 0; i < hot.length; i++) {
          var h = hot[i];
          if (x >= h.x - 4 && x < h.x + h.w + 4 && y >= h.y - 4 && y < h.y + h.h + 4) return true;
        }
        return false;
      },
      /* i tasti tondi attorno al pollice destro, sopra la barra */
      arco: true,
      muovi: { sinistra: "KeyA", destra: "KeyD", corsa: "ShiftLeft", salto: "Space", giu: "KeyS", lato: true },
      mira: {
        modo: "funzione",
        fn: function (x, y, on) {
          var prima = P.TOCCO.fuoco;
          P.TOCCO.fuoco = on; P.TOCCO.x = x; P.TOCCO.y = y;
          if (on && !prima) P.TOCCO.fuocoP = true;
        },
        tap: function (x, y) {
          /* un tocco breve: prima l'interfaccia, poi E */
          P.mouse.x = x; P.mouse.y = y; P.mouse.sinP = true;
          toccoBreve = true;
        }
      },
      /* niente ruota delle armi: la barra in fondo si tocca */
      tasti: [
        { id: "usa", icona: "◉", nome: "usa", tasto: "KeyE", classe: "grande", pos: function () { return [14, sopraBarra() + 6]; } },
        { id: "zaino", icona: "▦", nome: "zaino", tasto: "KeyI", pos: function () { return [86, sopraBarra()]; } },
        { id: "fondo", icona: "◧", nome: "fondo", tasto: "KeyZ", pos: function () { return [78, sopraBarra() + 58]; } },
        { id: "mappa", icona: "◎", nome: "mappa", tasto: "KeyM", pos: function () { return [20, sopraBarra() + 76]; } },
        /* il salto ha il suo tasto (lo scatto in su della levetta resta), e il crafting */
        { id: "salto", icona: "⤒", nome: "salta", tasto: "Space", classe: "grande", pos: function () { return [150, sopraBarra() + 6]; } },
        { id: "lavoro", icona: "⚒", nome: "crea", tasto: "KeyC", pos: function () { return [142, sopraBarra() + 74]; } }
      ]
    });
  }
  var toccoBreve = false;

  /* ============================================================
     IL VETRO — lo stesso tubo del museo e delle terre
     ============================================================ */
  var M = root.MUSEO || {};
  var VETRO = { on: false, provato: false, tex: null };
  function vetroAccendi() {
    if (VETRO.provato) return VETRO.on;
    VETRO.provato = true;
    if (!vetroCv || !M.GL || !M.FX) return false;
    if (query("vetro") === "0") return false;
    try {
      if (!M.GL.init(vetroCv)) return false;
      if (!M.FX.init()) return false;
      VETRO.tex = M.GL.fromCanvas(cv);
      if (!VETRO.tex) return false;
    } catch (e) { return false; }
    VETRO.on = true;
    return true;
  }
  function vetroDisegna(t) {
    if (!vetroAccendi()) return;
    try {
      M.GL.resize(cv.width, cv.height);
      M.GL.upload(VETRO.tex, cv);
      M.FX.composite(VETRO.tex, { time: t, damage: 0.38, scan: 1, grain: 0.03, vig: 0.32, desat: 0.12, zoom: 0 });
      doc.body.classList.add("vetro");
    } catch (e) {
      VETRO.on = false;
      doc.body.classList.remove("vetro");
    }
  }

  /* ============================================================
     IL CICLO
     ============================================================ */
  var prima = 0, liqT = 0, salvaT = 0;
  /* le misure (per le prove: PIANETA.G.misure nella console).
     fot  quanto costa un fotogramma, in ms (media che scivola)
     max  il fotogramma peggiore degli ultimi secondi
     salti quante volte il mondo è dovuto nascere di colpo */
  var misure = G.misure = {
    fot: 0, max: 0, lavoro: 0, assicura: 0, salti: 0, salva: 0,
    ora: (root.performance && root.performance.now) ? function () { return root.performance.now(); } : function () { return Date.now(); }
  };
  function ciclo(ora) {
    root.requestAnimationFrame(ciclo);
    var dt = prima ? Math.min(0.05, (ora - prima) / 1000) : 0.016;
    prima = ora;
    var t = ora / 1000;
    var f0 = misure.ora();
    try { fotogramma(dt, t); } catch (e) { if (root.console) console.error("[pianeta]", e); }
    var fd = misure.ora() - f0;
    misure.fot = misure.fot * 0.95 + fd * 0.05;
    misure.max = Math.max(misure.max * 0.995, fd);
    P.azzeraFotogramma();
    P.TOCCO.fuocoP = false;
  }

  function fotogramma(dt, t) {
    var vw = VW / zoom, vh = VH / zoom;
    var pr = P.premuto, m = P.mouse;

    /* le finestre */
    if (pr.zaino) { if (ui.zaino) chiudiTutto(); else { ui.armeria = false; ui.zaino = true; } }
    /* M: la mappa qui, poi il giro intero, poi chiusa */
    if (pr.mappa && !ui.linea) ui.mappa = (ui.mappa + 1) % 3;
    if (pr.aiuto) ui.aiuto = !ui.aiuto;
    if (ui.armeria && pr.usa) { ui.armeria = false; pr.usa = false; }
    /* C: il crafting con le mani (o lo chiude) */
    if (pr.lavoro) { if (ui.banco) ui.banco = null; else if (!G.uiAperta()) G.apriBanco("mani"); }
    if (ui.banco && pr.usa) { ui.banco = null; pr.usa = false; }
    if (ui.banco && ui.banco.tipo !== "mani" && (Math.abs(u.dxPx(C.x, ui.banco.tx * TS)) > 7 * TS || D[W.fg(ui.banco.tx, ui.banco.ty)] == null || !D[W.fg(ui.banco.tx, ui.banco.ty)].usa)) ui.banco = null;
    if (ui.cassa && pr.usa) { chiudiTutto(); pr.usa = false; }
    /* la cassa si chiude se ci si allontana */
    if (ui.cassa && Math.abs(u.dxPx(C.x, ui.cassa.tx * TS)) > 7 * TS) chiudiTutto();
    if (ui.armeria && !BE.mercanteVicino(C.x, C.y)) ui.armeria = false;

    /* dove punta il mouse, nel mondo */
    var mira;
    if (P.TOCCO_ATTIVO && (P.TOCCO.fuoco || P.TOCCO.x || P.TOCCO.y)) {
      var lx = P.TOCCO.x, ly = P.TOCCO.y, ln = Math.sqrt(lx * lx + ly * ly) || 1;
      mira = { x: u.giraPx(C.x + lx / ln * 4.2 * TS), y: C.y - 26 + ly / ln * 4.2 * TS };
    } else mira = { x: u.giraPx(cam.x + m.x / zoom), y: cam.y + m.y / zoom };
    P.mira = mira;

    interfaccia();
    if (toccoBreve) {
      toccoBreve = false;
      if (!m.sopraUI && m.sinP) { m.sinP = false; pr.usa = true; }
    }

    if (!inPausa && !sipario) {
      P.tempo += dt;
      stato.ora += dt / CI.GIORNO;
      CI.meteo(stato.ora, stato.giorno, W.seme);
      if (stato.ora >= 1) { stato.ora -= 1; stato.giorno++; G.dici("giorno " + stato.giorno); }
      W.LUCE.dinamiche.length = 0;
      /* alla porta aperta del treno, E fa salire (metro.js) */
      if (MT && pr.usa && MT.sali()) pr.usa = false;
      if (!(MT && MT.dentro)) C.passo(dt, mira);
      BE.passo(dt, CI.notte(stato.ora));
      if (W.passoCadute) W.passoCadute(dt);
      /* la città dove si è (o la più vicina): la gente, la settimana e
         l'assedio vivono lì */
      if (W.cittaDi) { var cq = W.cittaDi(Math.floor(C.x / TS), 600); if (cq) W.citta = W.cittaQui = cq; }
      if (P.RG) P.RG.passo(dt, CI.notte(stato.ora));
      if (P.AS) P.AS.passo(dt, stato);
      if (P.SE) P.SE.passo(dt, stato);
      if (P.PG) P.PG.passo(dt, stato);
      if (P.GE) P.GE.passo(dt, stato);
      if (MT) MT.passo(dt);
      if (!(MT && MT.dentro)) scopri(Math.floor(C.x / TS), Math.floor(C.y / TS), vw);
      liqT += dt;
      if (liqT > 0.05) { liqT = 0; W.LQ.passo(2500); }
      salvaT += dt;
      if (salvaT > 30) { salvaT = 0; salva(); }
    }

    /* il mondo grande nasce mentre si gioca: prima, se serve, quello
       che sta per entrare in vista (non dovrebbe mai servire: il lavoro
       di fondo va avanti dalla regione più vicina); poi un pezzo del
       resto, pochi millisecondi per fotogramma */
    var tx = Math.floor(C.x / TS);
    var tl0 = misure.ora();
    if (W.assicura(Math.floor((cam.x + vw / 2) / TS), Math.ceil(vw / TS / 2) + 60)) misure.salti++;
    var tl1 = misure.ora();
    if (W.nate() < W.BIOMI.length) W.lavora(tx, P.TOCCO_ATTIVO ? 2 : 3);
    misure.lavoro = Math.max(misure.lavoro * 0.98, misure.ora() - tl1);
    misure.assicura = Math.max(misure.assicura * 0.98, tl1 - tl0);

    /* il bioma nuovo si annuncia, in alto al centro */
    var bio = W.bioma(tx);
    if (bio !== biomaQui) {
      if (biomaQui !== null && !(titolo && titolo.nome)) titolo = { t: 0, sotto: W.biomaNome(tx) };
      biomaQui = bio;
    }
    var sotto = Math.floor(C.y / TS) > W.alto[u.giraT(tx)] + 12;
    P.ambiente(bio, CI.notte(stato.ora), sotto);

    /* la camera: segue il coniglio, guarda un po' verso il mouse */
    var guardaX = P.TOCCO_ATTIVO ? 0 : u.fra(u.dxPx(C.x, mira.x) * 0.18, -90, 90);
    var guardaY = P.TOCCO_ATTIVO ? 0 : u.fra((mira.y - C.y) * 0.15, -60, 60);
    var tx2 = C.x - vw / 2 + guardaX, ty2 = C.y - 30 - vh / 2 + guardaY;
    var dxc = u.dxPx(cam.x, tx2);
    if (Math.abs(dxc) > vw * 2) cam.x = tx2; else cam.x += dxc * Math.min(1, dt * 7);
    cam.y += (ty2 - cam.y) * Math.min(1, dt * 7);
    cam.x = u.giraPx(cam.x);
    cam.y = u.fra(cam.y, -vh * 0.5, LH * TS - vh);
    var sx = 0, sy = 0;
    if (scossa > 0) { sx = (Math.random() - 0.5) * scossa; sy = (Math.random() - 0.5) * scossa; scossa = Math.max(0, scossa - dt * 30); }
    var camX = u.giraPx(cam.x + sx), camY = cam.y + sy;

    /* la luce: si calcola sul pezzo visibile, più un margine */
    var sole = CI.sole(stato.ora);
    var mg = 14;
    W.LUCE.calcola(Math.floor(camX / TS) - mg, Math.floor(camY / TS) - mg, Math.ceil(vw / TS) + mg * 2 + 1, Math.ceil(vh / TS) + mg * 2 + 1, sole);

    /* ---- il disegno ---- */
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    CI.disegna(ctx, camX, camY, VW, VH, stato.ora, t, zoom, !stato.ragnoVinto && !BE.boss());
    if (P.AS) P.AS.disegnaLontano(ctx, camX, camY, VW, VH, t, zoom);
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, 0, 0);
    /* la fossa dei binari e il treno: dietro i blocchi, davanti al cielo */
    if (MT) MT.disegnaDietro(ctx, camX, camY, vw, vh, t);
    if (P.RG) P.RG.disegnaDietro(ctx, camX, camY, vw, vh, t);
    B.disegna(ctx, camX, camY, vw, vh);
    B.disegnaAlberi(ctx, camX, camY, vw, vh);
    if (W.disegnaCadute) W.disegnaCadute(ctx, camX, camY, vw, vh);
    /* la gomma: il quadrato che si sta cancellando */
    if (C.gomma && C.gomma.n) {
      var GX = u.dxPx(camX, (C.gomma.tx - 1) * TS), GY = (C.gomma.ty - 1) * TS - camY, gk = Math.min(1, C.gomma.k);
      ctx.save();
      ctx.fillStyle = "rgba(242,232,224," + (0.12 + gk * 0.45) + ")";
      ctx.fillRect(GX, GY + 3 * TS * (1 - gk), 3 * TS, 3 * TS * gk);
      ctx.setLineDash([4, 3]); ctx.lineDashOffset = -t * 20;
      ctx.strokeStyle = "rgba(232,168,176,0.9)"; ctx.lineWidth = 1.5; ctx.strokeRect(GX + 0.5, GY + 0.5, 3 * TS - 1, 3 * TS - 1);
      ctx.restore();
    }
    if (C.scavo) {
      var X = u.dxPx(camX, C.scavo.tx * TS), Y = C.scavo.ty * TS - camY;
      if (C.scavo.duro) { ctx.strokeStyle = "rgba(255,60,40,0.7)"; ctx.lineWidth = 1.5; ctx.strokeRect(X + 1, Y + 1, TS - 2, TS - 2); }
      else B.crepa(ctx, X, Y, C.scavo.k);
    }
    if (P.RG) P.RG.disegnaMezzo(ctx, camX, camY, vw, vh, t);
    if (MT) MT.disegnaMezzo(ctx, camX, camY, vw, vh, t);
    if (P.AS) P.AS.disegnaMezzo(ctx, camX, camY, vw, vh, t);
    BE.disegna(ctx, camX, camY, vw, vh, t);
    if (P.GE) P.GE.disegna(ctx, camX, camY, vw, vh, t);
    if (P.SE) P.SE.disegna(ctx, camX, camY, vw, vh, t);
    if (!(MT && MT.dentro)) C.disegna(ctx, camX, camY, t, dt);
    W.LQ.disegna(ctx, camX, camY, vw, vh, t);
    /* la pioggia: dove non c'è un tetto sopra */
    if (bio !== "ghiaccio" && bio !== "televisori") CI.pioggia(ctx, camX, camY, vw, vh, dt, tettoPx);
    W.LUCE.disegna(ctx, camX, camY, CI.notteK > 0.5);
    /* gli aloni delle luci: si sommano sopra il buio */
    aloni(ctx, camX, camY, vw, vh, t);
    if (P.RG) P.RG.disegnaSopra(ctx, camX, camY, vw, vh, t);
    if (P.AS) P.AS.disegnaSopra(ctx, camX, camY, vw, vh, t);
    if (P.GE) P.GE.disegnaSopra(ctx, camX, camY, vw, vh, t);
    if (P.SE) P.SE.disegnaSopra(ctx, camX, camY, vw, vh, t);
    if (P.PG) P.PG.disegnaSopra(ctx, camX, camY, vw, vh, t);
    if (MT) MT.disegnaSopra(ctx, camX, camY, vw, vh, t);
    BE.disegnaSopra(ctx, camX, camY, vw, vh, t);
    /* il riquadro del blocco che si punta */
    disegnaMirino(ctx, camX, camY, mira);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    CI.cenere(ctx, VW, VH, dt, bio, CI.sotto, 0.006);
    disegnaHUD(ctx, t, dt);

    /* il sipario d'inchiostro (alla metro) */
    if (sipario) {
      sipario.t += dt;
      var sd = sipario.lento ? 1.6 : 0.6;
      ctx.fillStyle = "rgba(4,3,4," + Math.min(1, sipario.t / sd) + ")";
      ctx.fillRect(0, 0, VW, VH);
      if (sipario.t > sd + 0.1 && !sipario.via) {
        sipario.via = true;
        if (sipario.fn) { sipario.fn(); sipario = null; entrata = 0; }
        else root.location.href = sipario.dove;
      }
    }
    if (entrata < 1) {
      entrata += dt / 1.2;
      ctx.fillStyle = "rgba(4,3,4," + Math.max(0, 1 - entrata) + ")";
      ctx.fillRect(0, 0, VW, VH);
    }
    vetroDisegna(t);
  }
  var entrata = 0;

  function aloni(c, camX, camY, vw, vh, t) {
    var x0 = Math.floor(camX / TS) - 2, x1 = Math.floor((camX + vw) / TS) + 2;
    var y0 = Math.max(0, Math.floor(camY / TS) - 2), y1 = Math.min(LH - 1, Math.floor((camY + vh) / TS) + 2);
    c.save();
    c.globalCompositeOperation = "lighter";
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
      var id = W.fg(x, y);
      var d = D[id];
      if (!d || !d.luce || d.luce < 0.3) continue;
      var X = u.dxPx(camX, x * TS + TS / 2), Y = y * TS + TS / 2 - camY;
      var trem = id === 24 ? 0.85 + Math.sin(t * 13 + x) * 0.1 + Math.sin(t * 7.3 + y) * 0.05 : 1;
      /* i neon della metro: uno su sette sfarfalla, e a volte si spegne */
      if (id === 48 && u.hash(x * 3.1 + y) < 0.15) {
        var fl = Math.sin(t * 31 + x) * Math.sin(t * 7.7 + y * 2);
        trem = fl > 0.55 ? 0.12 : (u.hash(Math.floor(t * 9) + x) < 0.12 ? 0.3 : 1);
      }
      /* le insegne di Lucidus City: si accendono piano, e ogni tanto
         una perde il gas per un attimo */
      var insegna = d.stile === "insegna";
      if (insegna) trem = Math.sin(t * (2.4 + u.hash(x * 1.7 + y) * 3.1)) > -0.9 ? 0.9 + Math.sin(t * 3 + x) * 0.1 : 0.15;
      var r = (id === 25 ? 120 : id === 24 ? 70 : id === 48 ? 95 : insegna ? 80 : 50) * trem;
      var g = c.createRadialGradient(X, Y, 1, X, Y, r);
      g.addColorStop(0, "rgba(" + d.lrgb + "," + (0.22 * trem) + ")");
      g.addColorStop(1, "rgba(" + d.lrgb + ",0)");
      c.fillStyle = g;
      c.fillRect(X - r, Y - r, r * 2, r * 2);
    }
    c.restore();
  }

  function disegnaMirino(c, camX, camY, mira) {
    if (P.mouse.sopraUI || C.morto > 0) return;
    var mano = O.inMano();
    var d = mano && mano.id !== "arma" ? O.def[mano.id] : null;
    if (!d || (d.tipo !== "piccone" && d.tipo !== "blocco")) {
      if (!P.TOCCO_ATTIVO && P.mouse.mosso) {
        /* il mirino d'inchiostro, come nelle terre */
        var X0 = u.dxPx(camX, mira.x), Y0 = mira.y - camY;
        c.strokeStyle = "rgba(235,228,209,0.75)"; c.lineWidth = 1.2;
        c.beginPath(); c.arc(X0, Y0, 6, 0, 6.3); c.stroke();
        c.fillStyle = "#c4211c"; c.fillRect(X0 - 1, Y0 - 1, 2, 2);
      }
      return;
    }
    var tx = Math.floor(mira.x / TS), ty = Math.floor(mira.y / TS);
    var X = u.dxPx(camX, tx * TS), Y = ty * TS - camY;
    var dx = u.dxPx(C.x, tx * TS + TS / 2) / TS, dy = (ty * TS + TS / 2 - (C.y - 25)) / TS;
    var lontano = Math.sqrt(dx * dx + dy * dy) > (d.portata || 6.2);
    c.strokeStyle = lontano ? "rgba(235,228,209,0.18)" : (C.strato || P.mouse.des ? "rgba(224,160,112,0.8)" : "rgba(235,228,209,0.75)");
    c.lineWidth = 1.2;
    c.strokeRect(X + 0.5, Y + 0.5, TS - 1, TS - 1);
    if (d.tipo === "blocco" && !lontano) {
      c.globalAlpha = 0.35;
      B.icona(c, d.blocco, X, Y, TS);
      c.globalAlpha = 1;
    }
  }

  /* ============================================================
     L'AVVIO
     ============================================================ */
  B.cuoci();
  var daStazione = query("da") === "stazione" || query("da") === "treno";
  var caricato = query("nuovo") === "1" ? false : carica();
  if (!caricato) nuovoPianeta(query("seme") ? +query("seme") : null, true);
  else if (daStazione) {
    /* chi torna dalle terre ricompare in banchina */
    var s = W.luoghi.stazione;
    C.posa(s.x - 3, s.y - 1);
    C.dir = 1;
  }
  /* chi arriva col treno dal museo scende dalla porta buona */
  if (query("da") === "treno" && MT) MT.arrivo();
  if (!caricato || daStazione) titolo = { t: 0, nome: "IL PIANETA", sotto: W.biomaNome(Math.floor(C.x / TS)) };
  biomaQui = W.bioma(Math.floor(C.x / TS));
  cam.x = C.x - VW / zoom / 2; cam.y = C.y - VH / zoom / 2;
  montaMenu();
  montaTocco();
  salva();

  /* il suono: il simbolo in alto */
  var bs = doc.getElementById("suono");
  if (bs) {
    var dip = function () { bs.className = P.suonoAcceso() ? "" : "spento"; bs.setAttribute("aria-pressed", P.suonoAcceso() ? "true" : "false"); };
    bs.addEventListener("click", function (e) { e.preventDefault(); P.suonoInterruttore(); dip(); });
    setInterval(dip, 500);
    dip();
  }

  root.requestAnimationFrame(ciclo);
  G.pronto = true;
})(typeof window !== "undefined" ? window : globalThis);
