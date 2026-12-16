/* ============================================================
   IL PIANETA — IL GIOCO (gioco.js)
   Il ciclo, la camera, il disegno, e tutto quello che si tocca:
   la barra in basso, lo zaino (I), le casse, l'armeria, la mappa (M),
   l'aiuto (H), il menu rosso (Esc), la morte, il salvataggio.

   Il salvataggio sta nel browser (localStorage, «pianeta:v2»): il seme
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
  var u = P.u, B = P.B, D = B.def, W = P.W, O = P.O, C = P.C, BE = P.BE, CI = P.CI;
  var TS = P.TS, LW = P.LW, LH = P.LH;
  var doc = root.document;

  var cv = doc.getElementById("tela");
  var ctx = cv.getContext("2d");
  var vetroCv = doc.getElementById("vetro");
  var G = P.G = {};

  var VW = 1280, VH = 720, dpr = 1, zoom = 1;
  var cam = { x: 0, y: 0 };
  var stato = { ora: 0.32, giorno: 1, ragnoVinto: false, visti: {}, nuovo: true };
  var CHIAVE = "pianeta:v2";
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
    zoom = Math.max(0.8, Math.min(VH / (32 * TS), VW / (20 * TS)));
    B.scala(zoom * dpr);
  }
  misura();
  root.addEventListener("resize", misura);
  P.montaMouse(cv);

  /* ============================================================
     IL SALVATAGGIO
     ============================================================ */
  function salva() {
    try {
      var o = {
        mondo: W.esporta(),
        c: { x: C.x, y: C.y, vita: C.vita, vitaMax: C.vitaMax, en: C.en, enMax: C.enMax, casa: C.casa },
        zaino: O.zaino, sel: O.sel, stato: stato
      };
      root.localStorage.setItem(CHIAVE, JSON.stringify(o));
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
      C.x = o.c.x; C.y = o.c.y; C.vita = o.c.vita > 0 ? o.c.vita : o.c.vitaMax; C.vitaMax = o.c.vitaMax; C.en = o.c.en; C.enMax = o.c.enMax; C.casa = o.c.casa || null;
      for (var i = 0; i < 40; i++) O.zaino[i] = o.zaino[i] || null;
      O.sel = o.sel || 0;
      if (o.stato) { stato = o.stato; stato.nuovo = false; stato.visti = stato.visti || {}; }
      return true;
    } catch (e) {
      if (root.console) console.warn("[pianeta] salvataggio rotto, si ricomincia", e);
      return false;
    }
  }
  function nuovoPianeta(seme) {
    W.genera(seme || (Math.floor(Math.random() * 900000) + 1000));
    B.svuota();
    O.kit();
    C.vita = C.vitaMax = 100; C.en = C.enMax = 100; C.casa = null;
    stato = { ora: 0.32, giorno: 1, ragnoVinto: false, visti: {}, nuovo: true };
    BE.svuota();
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
    var nome = O.nome(it), n = it.n || 1;
    /* la stessa cosa raccolta di fila si somma: +5 cenere, non cinque righe */
    for (var q = raccolti.length - 1; q >= 0; q--) {
      var r0 = raccolti[q];
      if (r0.nome === nome && !it.rar && r0.t < 2.5) {
        r0.n += n; r0.t = 0; r0.testo = "+" + r0.n + " " + nome;
        return;
      }
    }
    raccolti.push({ t: 0, nome: nome, n: n, testo: "+" + (n > 1 ? n + " " : "") + nome, rar: it.rar });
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
  G.morte = function (chi, perse) { morteInfo = { t: 0, perse: perse }; titolo = null; chiudiTutto(); };
  G.rinato = function () { morteInfo = null; };

  /* ============================================================
     LE FINESTRE: zaino, cassa, armeria, mappa, aiuto
     ============================================================ */
  var ui = { zaino: false, cassa: null, armeria: false, mappa: false, aiuto: false };
  var inMano = null; /* quello che si sta spostando col mouse nello zaino */
  G.uiAperta = function () { return ui.zaino || !!ui.cassa || ui.armeria; };
  G.rotellaPresa = function () { return ui.armeria && offerteScroll.attivo; };
  function chiudiTutto() {
    if (inMano) { if (O.aggiungi(inMano) > 0) BE.cadi(C.x, C.y - 30, inMano); inMano = null; }
    ui.zaino = false; ui.cassa = null; ui.armeria = false;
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
  G.apriArmeria = function () {
    if (offerteGiorno !== stato.giorno) { offerte = O.offerte(stato.giorno); offerteGiorno = stato.giorno; }
    ui.armeria = true; ui.zaino = false; ui.cassa = null;
    P.snd("porta");
  };
  G.vaiStazione = function () {
    salva();
    P.snd("inchiostro");
    sipario = { t: 0, dove: "../terre/index.html?zona=stazione" };
  };
  var sipario = null;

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
    O.icona(c, it, x + 3, y + 3, s - 6, t);
    if (it.id === "arma" && it.rar) {
      c.fillStyle = O.COL_RAR[it.rar]; c.fillRect(x + 2, y + s - 4, s - 4, 2);
    }
    if (it.n > 1) {
      c.font = "bold 11px " + FONT; c.textAlign = "right";
      c.fillStyle = "#000"; c.fillText(it.n, x + s - 2, y + s - 3);
      c.fillStyle = "#efe6d0"; c.fillText(it.n, x + s - 3, y + s - 4);
      c.textAlign = "left";
    }
  }

  function barra(c, x, y, w, h, k, col, nome, val) {
    c.fillStyle = "rgba(10,8,8,0.7)"; c.fillRect(x, y, w, h);
    c.fillStyle = col; c.fillRect(x + 1, y + 1, (w - 2) * u.fra(k, 0, 1), h - 2);
    c.strokeStyle = "rgba(235,228,209,0.25)"; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    c.font = "10px " + FONT; c.fillStyle = "rgba(235,228,209,0.75)";
    c.fillText(nome.toUpperCase(), x, y - 4);
    c.textAlign = "right"; c.fillText(val, x + w, y - 4); c.textAlign = "left";
  }

  var tooltip = null;
  function disegnaHUD(c, t, dt) {
    hot.length = 0;
    tooltip = null;
    var m = P.mouse;
    var tocco = !!P.TOCCO_ATTIVO;
    /* ---- la barra in basso ---- */
    var s = Math.round(Math.min(46, (VW - 40) / 10.5));
    var x0 = Math.round(VW / 2 - (s * 10 + 4 * 9) / 2), y0 = VH - s - (tocco ? 150 : 14);
    /* il telefono in piedi: due file da cinque, a sinistra, sopra le
       due aree da trascinare e lontano dalla colonna dei tasti */
    var dueFile = tocco && VH > VW;
    if (dueFile) {
      s = Math.round(Math.min(38, (VW - 140) / 5 - 4));
      x0 = 12; y0 = VH - 190 - s * 2 - 4;
    }
    for (var i = 0; i < 10; i++) {
      var x = dueFile ? x0 + (i % 5) * (s + 4) : x0 + i * (s + 4);
      var y1 = dueFile && i >= 5 ? y0 + s + 4 : y0;
      casella(c, x, y1, s, O.zaino[i], i === O.sel, t);
      c.font = "9px " + FONT; c.fillStyle = "rgba(235,228,209,0.4)"; c.fillText(String((i + 1) % 10), x + 3, y1 + 10);
      zona(x, y1, s, s, cliccaCasella, { lista: O.zaino, i: i, barra: true });
    }
    /* il nome di quello che hai in mano */
    var mano = O.inMano();
    if (mano) {
      c.font = "13px " + FONT; c.textAlign = "center";
      c.fillStyle = mano.id === "arma" ? O.COL_RAR[mano.rar] : "rgba(235,228,209,0.85)";
      if (dueFile) { c.textAlign = "left"; c.fillText(O.nome(mano), x0, y0 - 10); }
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
    c.fillText((CI.notte(stato.ora) ? "☾ " : "◉ ") + ("0" + ore).slice(-2) + ":" + ("0" + min).slice(-2) + " · giorno " + stato.giorno, ox, 26 + oy);
    c.fillText(prof > 3 ? "profondità " + prof : W.biomaNome(tx), ox, 42 + oy);
    if (C.strato) { c.fillStyle = "#e0a070"; c.fillText("Z · si lavora nel muro di fondo", ox, 58 + oy); }
    c.textAlign = "left";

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

    /* ---- quello che si può usare (E) ---- */
    if (C.usaVicino && !G.uiAperta() && C.morto <= 0) {
      var q = C.usaVicino, nome = "", qx, qy;
      if (q.npc) { nome = "E · l'armeria"; qx = (u.dxPx(cam.x, BE.armaiolo.x)) * zoom; qy = (BE.armaiolo.y - 76 - cam.y) * zoom; }
      else {
        var dd = D[q.id];
        nome = dd.usa === "cassa" ? "E · apri" : dd.usa === "porta" ? (q.id === 28 ? "E · apri la porta" : "E · chiudi la porta") : dd.usa === "metro" ? "E · scendi alla metro" : dd.usa === "altare" ? (BE.boss() ? "" : "E · sveglia il ragno") : "";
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
      c.fillText(a.testo, VW / 2, 130 + k * 20);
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
      c.fillText(r.testo, 18, VH - (tocco ? 220 : 90) - (raccolti.length - k) * 16);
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
          c.fillText("E M A N U E L E   B A C C I G A L U P I   ·   P R E S E N T A", VW / 2, VH * 0.3);
          c.font = "bold " + Math.round(Math.min(78, VW / 11)) + "px " + FONT;
          c.fillStyle = "rgba(255,0,90,0.35)"; c.fillText(titolo.nome, VW / 2 - 3, VH * 0.3 + 70);
          c.fillStyle = "rgba(0,190,255,0.3)"; c.fillText(titolo.nome, VW / 2 + 3, VH * 0.3 + 70);
          c.fillStyle = "#efe6d0"; c.fillText(titolo.nome, VW / 2, VH * 0.3 + 70);
          c.font = "16px " + FONT; c.fillStyle = "rgba(235,228,209,0.85)";
          c.fillText(titolo.sotto.toUpperCase().split("").join(" "), VW / 2, VH * 0.3 + 110);
        } else {
          c.font = "15px " + FONT; c.fillStyle = "rgba(235,228,209,0.85)";
          c.fillText(titolo.sotto.toUpperCase().split("").join(" "), VW / 2, 110);
          c.strokeStyle = "rgba(196,33,28,0.6)"; c.beginPath(); c.moveTo(VW / 2 - 120, 122); c.lineTo(VW / 2 + 120, 122); c.stroke();
        }
        c.restore();
      }
    }

    /* ---- il tutorial, e l'avviso d'uscita ---- */
    disegnaTutorial(c, t, dt, tocco);
    if (uscita) disegnaUscita(c, t, dt, tocco);

    /* ---- le finestre ---- */
    if (ui.zaino) disegnaZaino(c, t);
    if (ui.armeria) disegnaArmeria(c, t);
    if (ui.mappa) disegnaMappa(c, t);
    if (ui.aiuto) disegnaAiuto(c);

    /* la cosa presa col mouse segue il mouse */
    if (inMano) casellaVolante(c, m.x - 20, m.y - 20, 40, inMano, t);
    if (tooltip && !inMano) {
      var it = tooltip.it;
      var n1 = O.nome(it), n2 = O.descrivi(it);
      c.font = "13px " + FONT;
      var ww = Math.max(c.measureText(n1).width, c.measureText(n2).width) + 18;
      var tx0 = Math.min(VW - ww - 6, m.x + 16), ty0 = Math.min(VH - 50, m.y + 14);
      c.fillStyle = "rgba(10,8,8,0.92)"; c.fillRect(tx0, ty0, ww, n2 ? 42 : 24);
      c.strokeStyle = "rgba(196,33,28,0.6)"; c.strokeRect(tx0 + 0.5, ty0 + 0.5, ww - 1, (n2 ? 42 : 24) - 1);
      c.fillStyle = it.id === "arma" ? O.COL_RAR[it.rar] : "#efe6d0"; c.fillText(n1, tx0 + 9, ty0 + 16);
      if (n2) { c.font = "11px " + FONT; c.fillStyle = "rgba(235,228,209,0.65)"; c.fillText(n2, tx0 + 9, ty0 + 33); }
    }

    /* ---- la morte ---- */
    if (morteInfo) {
      morteInfo.t += dt;
      var mk = Math.min(1, morteInfo.t * 1.5);
      c.fillStyle = "rgba(40,0,2," + (0.55 * mk) + ")"; c.fillRect(0, 0, VW, VH);
      c.textAlign = "center"; c.globalAlpha = mk;
      c.font = "bold 44px " + FONT; c.fillStyle = "#e9dfcb"; c.fillText("SEI MORTO", VW / 2, VH * 0.42);
      c.font = "14px " + FONT; c.fillStyle = "rgba(235,228,209,0.75)";
      c.fillText(morteInfo.perse ? "le ossa che avevi addosso sono rimaste per terra: " + morteInfo.perse : "ti svegli dove ti sei svegliato la prima volta", VW / 2, VH * 0.42 + 34);
      c.globalAlpha = 1; c.textAlign = "left";
    }
  }

  /* ============================================================
     L'AVVISO D'USCITA — si sale dalla metro, e prima di mettere il
     naso fuori un cartello dice dove si va e come si fa
     ============================================================ */
  var uscita = null;
  function tasto(c, x, y, testo, h) {
    c.font = "bold 12px " + FONT;
    var w = Math.max(h, c.measureText(testo).width + 14);
    c.fillStyle = "rgba(235,228,209,0.10)"; c.fillRect(x, y, w, h);
    c.strokeStyle = "rgba(235,228,209,0.55)"; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    c.fillStyle = "rgba(235,228,209,0.18)"; c.fillRect(x + 1, y + h - 3, w - 2, 2);
    c.fillStyle = "#efe6d0"; c.textAlign = "center"; c.fillText(testo, x + w / 2, y + h / 2 + 4);
    c.textAlign = "left";
    return w;
  }
  function disegnaUscita(c, t, dt, tocco) {
    if (!uscita.t) doc.documentElement.classList.add("pn-avviso");
    uscita.t += dt;
    var a = Math.min(1, uscita.t * 2.2);
    if (uscita.via) { uscita.via += dt; a = Math.max(0, 1 - uscita.via / 0.45); if (a <= 0) { uscita = null; doc.documentElement.classList.remove("pn-avviso"); titolo = { t: 0, nome: "IL PIANETA", sotto: W.biomaNome(Math.floor(C.x / TS)) }; tutorialParte(); return; } }
    c.save();
    c.globalAlpha = a;
    c.fillStyle = "rgba(4,3,4,0.78)"; c.fillRect(0, 0, VW, VH);
    var righe = tocco ? [
      [["◐"], "a sinistra: trascina per camminare, in su salta"],
      [["◑"], "a destra: trascina per mirare e scavare"],
      [["USA"], "porte, casse, armeria, la metro"],
      [["ZAINO"], "quello che hai addosso"],
      [["MAPPA"], "dove sei"],
      [["FONDO"], "lavora il muro di fondo"],
      [["1–0"], "tocca la barra per scegliere"],
      [["≡"], "il bottone rosso: menu e comandi"]
    ] : [
      [["A", "D"], "cammina  ·  SHIFT corre"],
      [["SPAZIO"], "salta (tienilo per saltare più in alto)"],
      [["CLIC"], "scava, posa, colpisce"],
      [["DESTRO"], "il muro di fondo  ·  Z scambia lo strato"],
      [["1–0"], "scegli cosa tenere in mano (anche la rotella)"],
      [["E"], "usa: porte, casse, armeria, la metro"],
      [["I", "M", "Q"], "zaino  ·  mappa  ·  butta"],
      [["G", "H"], "rampino  ·  aiuto"],
      [["ESC"], "il menu, coi comandi e il salvataggio"]
    ];
    /* schermi bassi (telefono in orizzontale): due colonne, niente frasi */
    var stretto = VH < 470, due = stretto && VW >= 560;
    var nr = due ? Math.ceil(righe.length / 2) : righe.length;
    var rh = stretto ? 25 : 26, fs = stretto ? 11.5 : 13;
    var alto = (stretto ? 26 + 30 + 16 : 40 + 40 + 22 + 24 + 36 + 30) + nr * rh + (stretto ? 46 : 52);
    var w = Math.min(VW - 20, due ? 720 : 640), h = Math.min(VH - 16, alto);
    var x0 = Math.round(VW / 2 - w / 2), y0 = Math.round(VH / 2 - h / 2 + (1 - a) * 12);
    /* il cartello: carta scura, il filo rosso, gli angoli ribattuti */
    c.fillStyle = "rgba(0,0,0,0.6)"; c.fillRect(x0 + 6, y0 + 8, w, h);
    var gr = c.createLinearGradient(0, y0, 0, y0 + h);
    gr.addColorStop(0, "#1b1716"); gr.addColorStop(1, "#110e0e");
    c.fillStyle = gr; c.fillRect(x0, y0, w, h);
    c.strokeStyle = "rgba(196,33,28,0.85)"; c.lineWidth = 1.5; c.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
    c.strokeStyle = "rgba(235,228,209,0.12)"; c.strokeRect(x0 + 6.5, y0 + 6.5, w - 13, h - 13);
    c.fillStyle = "#c4211c";
    [[x0, y0], [x0 + w - 6, y0], [x0, y0 + h - 6], [x0 + w - 6, y0 + h - 6]].forEach(function (q) { c.fillRect(q[0], q[1], 6, 6); });
    c.textAlign = "center";
    var cx = VW / 2, y = y0 + (stretto ? 24 : 40);
    c.font = (stretto ? 10 : 11) + "px " + FONT; c.fillStyle = "rgba(235,228,209,0.5)";
    c.fillText("L A   M E T R O   ·   L I N E A   8   ·   U S C I T A", cx, y);
    y += stretto ? 30 : 40;
    var big = Math.min(stretto ? 26 : 34, (w - 40) / 16);
    c.font = "bold " + Math.round(big) + "px " + FONT;
    /* il titolo trema appena, come il vetro */
    c.fillStyle = "rgba(196,33,28,0.7)"; c.fillText("STAI PER USCIRE NEL MONDO", cx - 1.5, y);
    c.fillStyle = "rgba(80,160,170,0.5)"; c.fillText("STAI PER USCIRE NEL MONDO", cx + 1.5, y);
    c.fillStyle = "#efe6d0"; c.fillText("STAI PER USCIRE NEL MONDO", cx, y);
    y += stretto ? 14 : 22;
    c.strokeStyle = "rgba(196,33,28,0.75)"; c.lineWidth = 1; c.beginPath(); c.moveTo(cx - 150, y); c.lineTo(cx + 150, y); c.stroke();
    if (stretto) y += 30;
    else {
      y += 24;
      c.font = "13px " + FONT; c.fillStyle = "rgba(235,228,209,0.72)";
      c.fillText("di sopra c'è il pianeta. tutto si scava, tutto si costruisce.", cx, y); y += 18;
      c.fillText("di giorno è cenere; di notte escono i morti con la lampada.", cx, y); y += 36;
    }
    c.textAlign = "left";
    var colW = due ? (w - 40) / 2 : w;
    for (var i = 0; i < righe.length; i++) {
      var col = due ? (i < nr ? 0 : 1) : 0, rr = due ? i % nr : i;
      var bx = due ? x0 + 22 + col * colW : x0 + Math.max(24, w * 0.16);
      var yy = y + rr * rh, xx = bx;
      for (var k = 0; k < righe[i][0].length; k++) xx += tasto(c, xx, yy - 15, righe[i][0][k], 21) + 5;
      c.font = fs + "px " + FONT; c.fillStyle = "rgba(235,228,209,0.82)";
      var tx = due ? Math.max(bx + 62, xx + 8) : Math.max(bx + 140, xx + 12);
      c.fillText(righe[i][1], tx, yy);
    }
    c.textAlign = "center";
    var lamp = 0.55 + 0.45 * Math.sin(t * 4);
    c.font = "bold 14px " + FONT; c.fillStyle = "rgba(239,230,208," + lamp + ")";
    c.fillText(tocco ? "▸  tocca per uscire" : "▸  premi E per uscire", cx, y0 + h - (stretto ? 18 : 28));
    c.textAlign = "left";
    c.restore();
  }

  /* ============================================================
     IL TUTORIAL — pochi passi, uno alla volta, in alto a sinistra.
     Ognuno si chiude da solo quando lo si fa. Si ricorda di essere
     stato fatto (localStorage «pianeta:tutorial»).
     ============================================================ */
  var TUT_CHIAVE = "pianeta:tutorial";
  var tut = null, eventi = {};
  G.evento = function (n) { eventi[n] = (eventi[n] || 0) + 1; };
  G.inTutorial = function () { return !!(tut || uscita); };
  var PASSI = [
    { id: "cammina", t: "cammina", d: "A  D  (o le frecce) · le scale salgono a sinistra", dt: "trascina nella metà sinistra dello schermo",
      fatto: function (q) { q.strada = (q.strada || 0) + Math.min(40, Math.abs(C.x - q.x0)); q.x0 = C.x; return q.strada > 5 * TS; } },
    { id: "salta", t: "salta", d: "SPAZIO · tienilo per saltare più in alto", dt: "trascina il dito in su",
      fatto: function () { return eventi.salto > 0; } },
    { id: "scava", t: "scava", d: "col piccone (1) tieni premuto il clic su un blocco: si apre largo", dt: "col piccone, trascina a destra verso un blocco",
      fatto: function () { return eventi.scava > 1; } },
    { id: "posa", t: "costruisci", d: "prendi le assi (5) e clicca dove vuoi posarle", dt: "tocca le assi (5) e mira dove posarle",
      fatto: function () { return eventi.posa > 0; } },
    { id: "zaino", t: "lo zaino", d: "I apre lo zaino · E apre le casse", dt: "tocca ZAINO",
      fatto: function () { return eventi.zaino > 0; } },
    { id: "colpo", t: "difenditi", d: "prendi le forbici (2) o la fionda (3) e clicca", dt: "scegli le forbici (2) e mira",
      fatto: function () { return eventi.colpo > 0; } },
    { id: "fine", t: "il resto lo trovi da solo", d: "i funghi fanno saltare · l'armeria è in città · Esc: menu", dt: "i funghi fanno saltare · l'armeria è in città",
      fatto: function (q) { return q.t > 7; } }
  ];
  function tutorialParte() {
    var fatto = false;
    try { fatto = root.localStorage.getItem(TUT_CHIAVE) === "1"; } catch (e) { }
    if (fatto || tut) return;
    tut = { i: 0, t: 0, ok: 0, x0: C.x };
  }
  function disegnaTutorial(c, t, dt, tocco) {
    if (!tut || uscita) return;
    if (ui.zaino) G.evento("zaino");
    var q = PASSI[tut.i];
    tut.t += dt;
    if (!tut.ok && q.fatto(tut)) { tut.ok = 0.001; P.snd("raccogli", 0.8); }
    if (tut.ok) {
      tut.ok += dt;
      if (tut.ok > 0.9) {
        tut.i++; tut.t = 0; tut.ok = 0; tut.x0 = C.x;
        if (tut.i >= PASSI.length) { tut = null; try { root.localStorage.setItem(TUT_CHIAVE, "1"); } catch (e) { } return; }
        q = PASSI[tut.i];
      }
    }
    var a = Math.min(1, tut.t * 3) * (tut.ok ? Math.max(0, 1 - (tut.ok - 0.5) * 2.5) : 1);
    /* la scheda si allarga col testo, e va a capo se lo schermo è stretto */
    var testo = tocco ? q.dt : q.d, maxW = Math.min(460, VW - 36);
    c.font = "12px " + FONT;
    var righe = [], parole = testo.split(" "), riga = "";
    for (var pi = 0; pi < parole.length; pi++) {
      var prova = riga ? riga + " " + parole[pi] : parole[pi];
      if (riga && c.measureText(prova).width > maxW - 28) { righe.push(riga); riga = parole[pi]; } else riga = prova;
    }
    righe.push(riga);
    var larga = 0;
    for (var ri = 0; ri < righe.length; ri++) larga = Math.max(larga, c.measureText(righe[ri]).width);
    var x0 = 18, y0 = 84, w = Math.min(maxW, Math.max(260, larga + 30)), h = 42 + righe.length * 16;
    c.save();
    c.globalAlpha = a;
    c.fillStyle = "rgba(10,8,9,0.82)"; c.fillRect(x0, y0, w, h);
    c.fillStyle = tut.ok ? "#4f8a52" : "#c4211c"; c.fillRect(x0, y0, 3, h);
    c.strokeStyle = "rgba(235,228,209,0.15)"; c.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
    c.font = "10px " + FONT; c.fillStyle = "rgba(235,228,209,0.45)";
    c.fillText("PRIMI PASSI  " + (tut.i + 1) + " / " + PASSI.length, x0 + 14, y0 + 16);
    c.font = "bold 15px " + FONT; c.fillStyle = tut.ok ? "#9ad49c" : "#efe6d0";
    c.fillText((tut.ok ? "✓ " : "") + q.t, x0 + 14, y0 + 35);
    c.font = "12px " + FONT; c.fillStyle = "rgba(235,228,209,0.75)";
    for (var rj = 0; rj < righe.length; rj++) c.fillText(righe[rj], x0 + 14, y0 + 51 + rj * 16);
    /* salta il tutorial */
    c.font = "10px " + FONT; c.fillStyle = "rgba(235,228,209,0.4)"; c.textAlign = "right";
    c.fillText("salta ✕", x0 + w - 10, y0 + 16);
    c.textAlign = "left";
    c.restore();
    zona(x0 + w - 60, y0, 60, 22, function () { tut = null; try { root.localStorage.setItem(TUT_CHIAVE, "1"); } catch (e) { } });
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
    c.fillText(ui.cassa ? "clic: sposta fra zaino e cassa · I o Esc: chiude" : "clic: prendi e posa · destro: metà · fuori dallo zaino: butta · I o Esc: chiude", x0, y0 + h + 8);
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
        var tx = cx - MW / 2 + x, ty = cy - MH / 2 + y, i = (y * MW + x) * 4;
        var id = W.fg(tx, ty), lq = W.liq(tx, ty), rgb;
        if (ty < 0) rgb = [30, 28, 34];
        else if (id) rgb = colMappa(id);
        else if (lq) rgb = W.liqT(tx, ty) === 2 ? [220, 215, 200] : W.liqT(tx, ty) === 3 ? [110, 10, 14] : [20, 26, 36];
        else if (W.bg(tx, ty)) { var b = colMappa(W.bg(tx, ty)); rgb = [b[0] * 0.35, b[1] * 0.35, b[2] * 0.35]; }
        else rgb = [52, 48, 46];
        d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255;
      }
      mc.putImageData(img, 0, 0);
    }
    var sc = 2, w = MW * sc, h = MH * sc, x0 = Math.round(VW / 2 - w / 2), y0 = Math.round(VH / 2 - h / 2);
    pannello(c, x0 - 12, y0 - 34, w + 24, h + 76, "MAPPA");
    c.imageSmoothingEnabled = false;
    c.drawImage(mappaCv, x0, y0, w, h);
    c.imageSmoothingEnabled = true;
    c.fillStyle = "#ff3b30"; c.fillRect(x0 + w / 2 - 3, y0 + h / 2 - 6, 6, 6);
    /* i posti con un nome */
    c.font = "11px " + FONT;
    for (var k in W.luoghi) {
      var L = W.luoghi[k];
      if (k === "risveglio") continue;
      var lx = u.dxT(cx, L.x), ly = L.y - cy;
      if (Math.abs(lx) < MW / 2 && Math.abs(ly) < MH / 2) {
        c.fillStyle = "#ffd070"; c.fillRect(x0 + w / 2 + lx * sc - 2, y0 + h / 2 + ly * sc - 2, 5, 5);
        c.fillStyle = "#efe6d0"; c.fillText(L.nome, x0 + w / 2 + lx * sc + 6, y0 + h / 2 + ly * sc + 4);
      }
    }
    /* il giro intero: una striscia coi biomi, e dove sei */
    var sy = y0 + h + 12, sw = w;
    W.BIOMI.forEach(function (b) {
      var bx = x0 + b.x0 / LW * sw, bw = b.w / LW * sw;
      c.fillStyle = { mare: "#1c2830", spiaggia: "#6a665c", bosco: "#6a1612", rovine: "#8a7a5a", citta: "#a8a090", fabbriche: "#5a5e4a", piana: "#8a7448" }[b.id];
      c.fillRect(bx, sy, bw - 1, 10);
      c.fillStyle = "rgba(235,228,209,0.6)"; c.fillText(b.nome.replace(/^(il|la|le) /, "").split(" ")[0], bx + 2, sy + 24);
    });
    c.fillStyle = "#ff3b30"; c.fillRect(x0 + u.giraT(cx) / LW * sw - 1, sy - 3, 3, 16);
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
      ["E", "apre casse e porte, parla, scende alla metro"],
      ["I", "lo zaino"],
      ["Q", "butta quello che hai in mano"],
      ["M", "la mappa"],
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
              ["clic", "piccone: scava largo · blocco: costruisce · arma: colpisce"], ["tasto destro", "lo stesso, nel muro di fondo"],
              ["Z", "inverte davanti e fondo"], ["1…0, rotella", "la barra"], ["E", "casse, porte, armeria, metro, altare"],
              ["I", "zaino"], ["Q", "butta"], ["M", "mappa"], ["G", "rampino"], ["H", "aiuto"], ["R", "radio"], ["Esc", "questo menu"]].map(function (r) { return "<kbd>" + r[0] + "</kbd><span>" + r[1] + "</span>"; }).join("") +
              "</div><h3>il pianeta</h3><p>Gira su sé stesso: chi cammina sempre dritto torna dove è partito. Sette posti in fila: il mare nero, la spiaggia di cenere, il bosco rosso, le rovine, la città di marmo, le fabbriche Latte Materno, la piana. Sotto, la roccia ha vene d'ossa, di ferro e d'occhi. All'armeria in città le ossa diventano armi.</p>" +
              "<p>Il piccone apre tre blocchi per tre; quelli di ferro e d'occhio vanno più svelti e più larghi. I funghi rossi ti lanciano in alto. Le colonne stanno sul fondo: ci passi davanti.</p>" +
              "<p>Nel mare e nei laghi di latte e sangue nuotano anguille e meduse. Chi muore va nel bosco: lì c'è lei, e ti chiede se vuoi rincarnarti.</p>" +
              "<p>Il ragno grande come il sole dorme sopra il nido, nel bosco. L'altare lo sveglia.</p>" +
              '<div class="mr-mete"><button class="mr-meta" id="pn-tut">rifai i primi passi<small>il tutorial, da capo</small></button></div>';
            el.querySelector("#pn-tut").addEventListener("click", function () {
              try { root.localStorage.removeItem(TUT_CHIAVE); } catch (e) { }
              tut = null; tutorialParte(); menu.chiudi();
            });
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
    if (ui.mappa || ui.aiuto || G.uiAperta()) { chiudiTutto(); ui.mappa = ui.aiuto = false; e.preventDefault(); return; }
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
      armi: {
        voci: function () {
          var v = [];
          for (var i = 0; i < 10; i++) {
            var it = O.zaino[i];
            v.push({ nome: it ? O.nome(it) : "vuoto", icona: it ? (it.id === "arma" ? "✦" : it.id.charAt(0)) : "·", tasto: "Digit" + ((i + 1) % 10) });
          }
          return v;
        },
        corrente: function () { return O.sel; }
      },
      tasti: [
        { id: "usa", icona: "◦", nome: "usa", tasto: "KeyE" },
        { id: "zaino", icona: "▦", nome: "zaino", tasto: "KeyI" },
        { id: "fondo", icona: "◧", nome: "fondo", tasto: "KeyZ" },
        { id: "mappa", icona: "◎", nome: "mappa", tasto: "KeyM" }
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
  function ciclo(ora) {
    root.requestAnimationFrame(ciclo);
    var dt = prima ? Math.min(0.05, (ora - prima) / 1000) : 0.016;
    prima = ora;
    var t = ora / 1000;
    try { fotogramma(dt, t); } catch (e) { if (root.console) console.error("[pianeta]", e); }
    P.azzeraFotogramma();
    P.TOCCO.fuocoP = false;
  }

  function fotogramma(dt, t) {
    var vw = VW / zoom, vh = VH / zoom;
    var pr = P.premuto, m = P.mouse;

    /* da morti: il bosco della rincarnazione, e il pianeta aspetta */
    if (P.BOSCO && P.BOSCO.attivo) {
      if (!inPausa) P.BOSCO.passo(dt, VW, VH);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      P.BOSCO.disegna(ctx, VW, VH, t, dt);
      vetroDisegna(t);
      return;
    }

    /* le finestre */
    if (pr.zaino) { if (ui.zaino) chiudiTutto(); else { ui.armeria = false; ui.zaino = true; } }
    if (pr.mappa) ui.mappa = !ui.mappa;
    if (pr.aiuto) ui.aiuto = !ui.aiuto;
    if (ui.armeria && pr.usa) { ui.armeria = false; pr.usa = false; }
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

    if (uscita && !uscita.via) {
      if (pr.usa || pr.invio || pr.salto || (m.sinP && !m.sopraUI) || (P.TOCCO && P.TOCCO.fuocoP)) {
        uscita.via = 0.001; m.sinP = false; pr.usa = pr.salto = false; P.snd("porta");
      }
    }
    if (!inPausa && !sipario && !(uscita && !uscita.via)) {
      P.tempo += dt;
      stato.ora += dt / CI.GIORNO;
      if (stato.ora >= 1) { stato.ora -= 1; stato.giorno++; G.dici("giorno " + stato.giorno); }
      W.LUCE.dinamiche.length = 0;
      C.passo(dt, mira);
      BE.passo(dt, CI.notte(stato.ora));
      liqT += dt;
      if (liqT > 0.05) { liqT = 0; W.LQ.passo(2500); }
      salvaT += dt;
      if (salvaT > 30) { salvaT = 0; salva(); }
    }

    /* il bioma nuovo si annuncia, in alto al centro */
    var tx = Math.floor(C.x / TS);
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
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, 0, 0);
    B.disegna(ctx, camX, camY, vw, vh);
    if (C.scavo) {
      var X = u.dxPx(camX, C.scavo.tx * TS), Y = C.scavo.ty * TS - camY;
      if (C.scavo.duro) { ctx.strokeStyle = "rgba(255,60,40,0.7)"; ctx.lineWidth = 1.5; ctx.strokeRect(X + 1, Y + 1, TS - 2, TS - 2); }
      else {
        B.crepa(ctx, X, Y, C.scavo.k);
        /* il margine del piccone: la crepa si allarga anche intorno, più leggera */
        var rr = C.scavo.r || 0;
        if (rr) {
          ctx.globalAlpha = 0.55;
          for (var oy = -rr; oy <= rr; oy++) for (var ox = -rr; ox <= rr; ox++) {
            if ((!ox && !oy) || (rr > 1 && ox * ox + oy * oy > rr * rr + 1)) continue;
            var nid = C.scavo.s ? W.bg(C.scavo.tx + ox, C.scavo.ty + oy) : W.fg(C.scavo.tx + ox, C.scavo.ty + oy);
            if (nid && B.solido(nid)) B.crepa(ctx, X + ox * TS, Y + oy * TS, C.scavo.k * 0.85);
          }
          ctx.globalAlpha = 1;
        }
      }
    }
    BE.disegna(ctx, camX, camY, vw, vh, t);
    C.disegna(ctx, camX, camY, t, dt);
    W.LQ.disegna(ctx, camX, camY, vw, vh, t);
    W.LUCE.disegna(ctx, camX, camY, CI.notteK > 0.5);
    /* gli aloni delle luci: si sommano sopra il buio */
    aloni(ctx, camX, camY, vw, vh, t);
    BE.disegnaSopra(ctx, camX, camY, vw, vh, t);
    /* il riquadro del blocco che si punta */
    disegnaMirino(ctx, camX, camY, mira);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    CI.cenere(ctx, VW, VH, dt, bio, CI.sotto, 0.006);
    disegnaHUD(ctx, t, dt);

    /* il sipario d'inchiostro (alla metro) */
    if (sipario) {
      sipario.t += dt;
      ctx.fillStyle = "rgba(4,3,4," + Math.min(1, sipario.t / 0.6) + ")";
      ctx.fillRect(0, 0, VW, VH);
      if (sipario.t > 0.7 && !sipario.via) { sipario.via = true; root.location.href = sipario.dove; }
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
      var r = (id === 25 ? 120 : id === 24 ? 70 : 50) * trem;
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
  var daStazione = query("da") === "stazione";
  var caricato = query("nuovo") === "1" ? false : carica();
  if (!caricato) nuovoPianeta(query("seme") ? +query("seme") : null);
  else if (daStazione) {
    /* chi torna dal treno ricompare nella banchina murata */
    var s = W.luoghi.stazione;
    C.posa(s.x - 2, s.y - 1);
    C.dir = -1;
  }
  if (!caricato || daStazione) titolo = { t: 0, nome: "IL PIANETA", sotto: W.biomaNome(Math.floor(C.x / TS)) };
  /* chi sale dalla metro (o arriva la prima volta) legge il cartello */
  if ((daStazione || !caricato) && query("avviso") !== "0") { uscita = { t: 0, via: 0 }; titolo = null; }
  else tutorialParte();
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
