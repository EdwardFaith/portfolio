/* ============================================================
   IL PIANETA — IL PRIMOGENITO DELLO SCRITTORE (primogenito.js)

   Gabriele. Nato da un fulmine su una carcassa, sporco d'inchiostro
   ancora caldo, con la fame che gli lacera lo stomaco da quando ha
   aperto gli occhi. Il diabolico Gabriele: il bambino coi riflessi di
   rame negli occhi che, quando smette di fingere, si spezza la schiena
   all'indietro e mette otto zampe e sei occhi gialli. Il coniglio, per
   lui, è il fratello codardo, il messaggero di Madama Morte con la
   bottiglia.

   Qui è una sagoma nera, minima. Gira per tutto il pianeta (non solo
   in città, non solo di notte) e lo trovi chino sulle persone, a
   mangiarle. Ogni volta che mangia, ogni giorno che passa, ogni volta
   che lo batti, torna più grosso e più forte:

     · all'inizio è un bambino d'ombra, lento: lo colpisci e scappi;
     · poi si allunga, le braccia diventano troppo lunghe;
     · alla fine è il ragno: otto zampe, sei occhi, più veloce di te.

   Si può uccidere (nel pianeta si uccide tutto): ha una vita, e quando
   la finisci muore. Ma lo Scrittore non smette di scrivere: tre giorni
   dopo ne arriva un altro, più piccolo. Finché è vivo cresce, e a una
   certa conviene scappare (lontano, sotto terra, in metro, nascosti).

   Lo stato sta nel salvataggio: stato.primogenito.
   ============================================================ */
(function (root) {
  "use strict";

  var P = root.PIANETA;
  var u = P.u, W = P.W, TS = P.TS, BE = P.BE, FX = P.FX;
  var PG = P.PG = {};

  var NOME = "il primogenito dello Scrittore";
  var INK = "#030204", RAME = "#d08a4a", GIALLO = "#f2d040";

  var FRASI_CACCIA = ["Fratello.", "Hai ancora la bottiglia di Madama Morte?", "Ho fame. Da quando sono nato.",
    "Mi hai scritto tu?", "Il sole qui è finto. Lo so.", "Le mie mani restano bianche.", "Coniglio codardo.",
    "Non mi chiuderete in una bottiglia.", "Gioca con me.", "Lo Scrittore voleva un amico. Eccomi.",
    "Corri. Mi piace quando corri.", "Ogni pagina che giri, io cresco."];
  var FRASI_TORNA = ["Fratello…", "Mi hai cancellato.", "Lo Scrittore ne scriverà un altro.",
    "L'inchiostro finisce. Anche il mio.", "Ricordati di me, fratello."];
  var VIANDANTI = ["un viandante", "una viandante", "un pescatore", "una mendicante", "un pellegrino", "una sposa senza sposo", "un postino"];

  var e = null;        /* lui, quando c'è: un corpo dentro BE.tutti */
  var st = null;       /* stato.primogenito */
  var battito = 0, ronzio = 0;

  function nuovo(stato) {
    /* chi aveva già incontrato il bambino ombra (la bozza di prima) se lo ritrova cresciuto */
    var prima = stato.ombra && stato.ombra.cresce ? Math.min(6, stato.ombra.cresce) : 0;
    return { cresce: prima, t: 75, giorno: stato.giorno, visto: 0, mangiati: 0, battuto: 0, presoTe: 0 };
  }
  function scegli(L) { return L[Math.floor(Math.random() * L.length)]; }
  function fra(v, a, b) { return v < a ? a : v > b ? b : v; }
  function dici(t) { if (P.G && P.G.dici) P.G.dici(t); }

  /* ---- quanto è cresciuto ------------------------------------
     g (cresce) sale col tempo, con ogni persona mangiata, ogni volta
     che lo batti e ogni volta che ti prende. Da g dipende tutto. */
  function forma(g) { return fra((g - 3.5) / 6, 0, 1); }            /* 0 bambino … 1 ragno */
  function scala(g) { return 1 + Math.min(4.2, g * 0.26); }
  function resistenza(g) { return Math.round(45 * Math.pow(1 + g * 0.55, 1.35)); }
  function danno(g) { return Math.min(95, Math.round(9 + g * 4.2)); }
  function velocita(g) { return Math.min(380, 140 + g * 17); }          /* il coniglio corre a 300 */
  function presa(g) { return 14 + scala(g) * 9 + forma(g) * 18; }

  /* ---- dove sta il pavimento -------------------------------- */
  function terraY(tx) {
    var gx = u.giraT(tx), C = W.citta;
    if (C && C.pronta) {
      var k = gx - C.x0;
      if (k >= 0 && k < C.b.w && C.edificio && C.edificio[k] >= 0) return C.pal[C.edificio[k]].h * TS;
    }
    return W.alto[gx] * TS;
  }
  function inMetro() { return !!(P.MT && P.MT.dentro); }
  function sottoTerra(me) { return me.y > (W.alto[u.giraT(Math.floor(me.x / TS))] + 12) * TS; }

  /* ============================================================
     LA SPECIE: un corpo fra le bestie, così le armi lo colpiscono
     (e il nome sotto il cursore lo dice). Pensa e si disegna qui.
     ============================================================ */
  BE.SPECIE.primogenito = {
    nome: NOME, vita: 999999, danno: 0, w: 10, h: 46, vel: 0, kb: 0, giro: 9999,
    innocuo: 1, resta: 1, senzaBarra: 1, pesante: 1, cadono: [],
    pensa: function () { }, disegna: function () { },
    ferito: function (b, d, o) { colpito(b, d, o); return false; }
  };

  function colpito(b, d, o) {
    if (b !== e || b.va || !st) return;
    d = Math.max(1, d || 1);
    b.res -= d;
    b.ferito = 0.15; b.colpi = 0.35;
    FX.numero(b.x, b.y - b.h - 8, d, "#b8a8d8");
    FX.fumo(b.x, b.y - b.h * 0.5, 2, INK);
    P.snd("colpito", 0.7);
    var sx = u.dxPx(P.C.x, b.x) >= 0 ? 1 : -1;
    b.x = u.giraPx(b.x + sx * Math.max(2, 18 - forma(st.cresce) * 14));
    if (b.stato === "mangia" || b.stato === "va") sveglia(b);
    if (b.res <= 0) battuto(b);
  }

  /* lo batti: muore. Nel pianeta si uccide tutto, anche lui. Ma lo
     Scrittore non smette di scrivere: fra tre giorni ne arriva un altro,
     più piccolo di com'era lui */
  function battuto(b) {
    st.battuto++;
    st.cresce = Math.max(0, st.cresce * 0.5);
    st.t = 3 * (P.CI && P.CI.GIORNO || 720);
    FX.sangue && FX.sangue(b.x, b.y - b.h * 0.5, 16);
    FX.fumo(b.x, b.y - b.h * 0.5, 18, INK);
    FX.fumo(b.x, b.y - b.h * 0.2, 10, "#140c18");
    for (var k = 0; k < 3; k++) P.nota(140 - k * 30, 60, 0.9, 0.05, "sawtooth", k * 0.12, 0.01);
    FX.parla(b, scegli(FRASI_TORNA), 3);
    var dono = 2 + Math.floor(Math.random() * 4) + Math.floor(st.cresce);
    BE.cadi(b.x, b.y - 20, { id: "osso", n: dono });
    if (Math.random() < 0.35) BE.cadi(b.x, b.y - 20, { id: "occhio", n: 1 });
    dici(st.battuto === 1 ? "il primogenito dello Scrittore è morto. Fra tre giorni ne arriva un altro."
      : "ucciso, per la " + st.battuto + "ª volta. Fra tre giorni lo Scrittore ne scrive un altro.");
    vaVia(b, 2.2);
  }
  function vaVia(b, vel) { b.va = vel || 0.8; b.stato = "va"; }
  function sveglia(b) {
    if (b.stato === "caccia") return;
    b.va = 0;
    if (b.preda && b.preda.p && P.SE && P.SE.portaVia) P.SE.portaVia(b.preda.p.id);
    b.stato = "guarda"; b.t = 0;
    P.nota(98, 62, 1.4, 0.07, "sawtooth", 0, 0.05);
    if (P.G.scossa) P.G.scossa(4);
  }

  /* ============================================================
     DOVE APPARE: chino su qualcuno, un po' più in là di te
     ============================================================ */
  function preda(me) {
    /* in città: una persona vera, in strada, lontana quanto basta */
    if (P.GE && P.GE.corpi && W.citta && W.citta.pronta) {
      var best = null, bd = 0;
      P.GE.corpi().forEach(function (c) {
        if (!c.p || (P.SE && P.SE.preso && P.SE.preso(c.p.id))) return;
        if (c.pal != null && c.pal >= 0) return;
        var d = Math.abs(u.dxPx(me.x, c.x)) / TS;
        if (d < 18 || d > 50) return;
        var v = Math.random() * 10 - Math.abs(d - 28);
        if (!best || v > bd) { best = c; bd = v; }
      });
      if (best) return { x: best.x, p: best.p, faccia: best.p.faccia || {}, nome: best.p.nome + (best.p.cognome ? " " + best.p.cognome : "") };
    }
    /* altrove: qualcuno che passava */
    var lato = Math.random() < 0.5 ? -1 : 1;
    var COL = ["#3a3434", "#4a3a2a", "#2a3440", "#5a2a24", "#3a4430", "#6a6050"];
    return {
      x: u.giraPx(me.x + lato * (22 + Math.random() * 14) * TS), p: null, nome: scegli(VIANDANTI),
      faccia: { cappotto: scegli(COL), pelle: scegli(["#d8c4a8", "#c8a888", "#a07858", "#e8d4bc"]), capelli: scegli(["#2a2018", "#6a4a2a", "#a8a098", "#1a1414"]) }
    };
  }
  function appare(me) {
    var q = preda(me);
    var g = st.cresce, s = scala(g);
    var tx = Math.floor(q.x / TS);
    e = BE.nasce("primogenito", q.x, terraY(tx), {});
    e.stato = "mangia"; e.t = 0; e.alfa = 0; e.preda = q; e.passo = 0;
    e.res = e.resMax = resistenza(g);
    e.s2 = s; e.w = 7 * s + forma(g) * 14; e.h = 44 * s * (1 - forma(g) * 0.25);
    e.voce = 3; e.pasto = 13 + Math.random() * 8; e.colpi = 0; e.attacco = 0; e.perso = 0;
    e.annunciato = false;
  }

  /* ============================================================
     IL PASSO
     ============================================================ */
  PG.passo = function (dt, stato) {
    if (!stato) return;
    if (!stato.primogenito) stato.primogenito = nuovo(stato);
    st = stato.primogenito;
    var me = P.C;
    /* cresce coi giorni */
    if (st.giorno !== stato.giorno) { st.cresce += 0.45 * Math.max(0, stato.giorno - st.giorno); st.giorno = stato.giorno; }
    if (e && (e.morto || BE.tutti.indexOf(e) < 0)) e = null;

    if (!e) {
      if (inMetro() || me.morto > 0) return;
      /* la notte delle porte, in città, c'è già lui (settimana.js) */
      if (P.SE && P.SE.caccia && P.SE.caccia() && W.citta && W.citta.pronta) return;
      st.t -= dt;
      if (st.t > 0) return;
      if (sottoTerra(me)) { st.t = 15; return; }
      appare(me);
      var giorno = !P.CI.notte(stato.ora);
      st.t = Math.max(40, 190 - st.cresce * 12) * (giorno ? 1.35 : 1) * (0.7 + Math.random() * 0.6);
      return;
    }
    pensa(e, dt, me);
  };

  function pensa(b, dt, me) {
    var g = st.cresce, s = scala(g), k = forma(g);
    /* il corpo cresce mentre lo guardi */
    b.s2 += (s - b.s2) * Math.min(1, dt * 0.8);
    b.w = 7 * b.s2 + k * 14; b.h = 44 * b.s2 * (1 - k * 0.25);
    b.vita = 999999;
    if (b.ferito > 0) b.ferito -= dt;
    if (b.colpi > 0) b.colpi -= dt;
    b.t += dt;

    var dx = u.dxPx(b.x, me.x), ad = Math.abs(dx), dist = ad / TS;

    /* se ne va: sbiadisce, poi sparisce dal mondo */
    if (b.stato === "va") {
      b.alfa -= dt * (b.va || 0.8);
      if (b.preda && !b.preda.p && b.alfa < 0.5) b.preda = null;
      if (b.alfa <= 0) { b.morto = true; b.vita = 0; e = null; }
      return;
    }
    b.alfa = Math.min(1, b.alfa + dt * 0.7);

    /* lontanissimo, in metro: ti perde */
    if (dist > 70 || inMetro()) { vaVia(b, 3); return; }

    if (!b.annunciato && dist < 42) {
      b.annunciato = true;
      st.visto++;
      if (st.visto === 1) dici("laggiù c'è qualcuno chino su " + b.preda.nome + ". È nero come l'inchiostro. Non avvicinarti.");
      else dici(scegli(["è tornato. Sta mangiando " + b.preda.nome + ".", "il primogenito, chino su " + b.preda.nome + ". È più grande dell'ultima volta.", "di nuovo lui. Mangia " + b.preda.nome + "."]));
    }

    /* ---- mangia ---- */
    if (b.stato === "mangia") {
      b.dir = b.preda ? (u.dxPx(b.x, b.preda.x) >= 0 ? 1 : -1) : b.dir;
      var corre = Math.abs(me.vx) > 240;
      if (me.morto <= 0 && !me.nascosto && (dist < 8 + k * 6 || (corre && dist < 15))) { sveglia(b); return; }
      if (dist < 30) {
        if ((b.t * 1.7 | 0) !== ((b.t - dt) * 1.7 | 0)) P.soffio(0.12, 240, 1, 0.06 * (1 - dist / 30), "lowpass");
      }
      if (b.t > b.pasto) {
        /* ha finito */
        st.cresce += 0.4; st.mangiati++;
        if (b.preda && b.preda.p && P.SE && P.SE.portaVia) P.SE.portaVia(b.preda.p.id);
        if (dist < 45) dici("ha finito " + b.preda.nome + ". Adesso è più grande.");
        b.preda = null;
        if (dist < 26) sveglia(b); else vaVia(b, 0.5);
      }
      return;
    }

    /* ---- si gira, ti guarda ---- */
    if (b.stato === "guarda") {
      b.dir = dx >= 0 ? 1 : -1;
      if (b.t > 1.1 - k * 0.5) {
        b.stato = "caccia"; b.t = 0; b.preda = null;
        if (st.visto <= 1 && !st.spiegato) { st.spiegato = 1; dici("il primogenito dello Scrittore. Non si uccide: si colpisce finché si scioglie, oppure si scappa."); }
      }
      return;
    }

    /* ---- caccia ---- */
    if (me.morto > 0) { vaVia(b, 0.6); return; }
    /* nascosto, o sotto terra: ti cerca un po', poi se ne va */
    if (me.nascosto || sottoTerra(me)) b.perso += dt; else b.perso = Math.max(0, b.perso - dt * 2);
    if (b.perso > 9) { dici("ti ha perso. Per adesso."); vaVia(b, 0.7); return; }

    var vel = velocita(g) * (me.nascosto ? 0.3 : 1) * (b.colpi > 0 ? 0.25 : 1);
    if (ad > 3) {
      b.dir = dx > 0 ? 1 : -1;
      var passo = Math.min(ad, vel * dt);
      b.x = u.giraPx(b.x + b.dir * passo);
      b.passo += passo;
    }
    /* è inchiostro: passa nei muri; cammina sul pavimento, ma se sei vicino sale da te */
    var ty = ad < 6 * TS && !me.nascosto ? me.y : terraY(Math.floor(b.x / TS));
    b.y += (ty - b.y) * Math.min(1, dt * (ad < 6 * TS ? 5 : 7));

    /* parla */
    b.voce -= dt;
    if (b.voce <= 0 && dist < 30) { b.voce = 6 + Math.random() * 6; FX.parla(b, scegli(FRASI_CACCIA), 3); }

    /* ti prende */
    b.attacco -= dt;
    var dy = (me.y - 20) - (b.y - b.h * 0.5);
    if (!me.nascosto && b.attacco <= 0 && ad < presa(g) && Math.abs(dy) < b.h * 0.6 + 30) {
      b.attacco = 1.3 - k * 0.5;
      var dn = danno(g);
      st.cresce += 0.15;
      if (P.G.scossa) P.G.scossa(6 + k * 8);
      P.nota(70, 45, 0.5, 0.08, "sawtooth", 0, 0.01);
      me.ferisci(dn, b.x, 420 + k * 300, "primogenito");
      if (me.morto > 0) { st.presoTe++; st.cresce += 0.6; FX.parla(b, "Fratello.", 3); vaVia(b, 0.5); }
    }
  }

  /* ============================================================
     IL DISEGNO: sopra il buio (una sagoma nera, con un filo di luce
     intorno, se no di notte non si vedrebbe)
     ============================================================ */
  function vittima(c, X, Y, q, mangiata) {
    var F = q.faccia || {};
    c.save(); c.translate(X, Y);
    c.globalAlpha *= 1 - mangiata * 0.6;
    c.fillStyle = "#121012"; c.fillRect(-26, -5, 14, 4);
    c.fillStyle = F.cappotto || "#3a3434"; c.fillRect(-14, -8, 22 * (1 - mangiata * 0.5), 8);
    c.fillStyle = F.pelle || "#d8c4a8"; c.beginPath(); c.arc(12 - mangiata * 6, -5, 5, 0, 6.3); c.fill();
    c.fillStyle = F.capelli || "#2a2018"; c.beginPath(); c.arc(13.5 - mangiata * 6, -6, 5, Math.PI * 1.1, Math.PI * 2.2); c.fill();
    c.restore();
  }

  /* la gamba di ragno: anca, ginocchio alto, punta a terra */
  function zampa(c, ax, ay, px, py, alto) {
    var kx = (ax + px) / 2, ky = Math.min(ay, py) - alto;
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(kx, ky); c.lineTo(px, py); c.stroke();
  }

  function sagoma(c, b, X, Y, t) {
    var g = st.cresce, k = forma(g), s = b.s2 || 1;
    var mangia = b.stato === "mangia" || (b.stato === "va" && b.preda);
    var corre = b.stato === "caccia";
    var fase = b.passo * 0.09;
    var trem = (b.colpi > 0 ? 2.5 : 0.6) * (Math.random() - 0.5);

    c.save();
    c.globalAlpha = Math.max(0, b.alfa);
    /* il buio che si porta dietro: mangia la luce */
    var R = 60 * s + k * 50;
    var gb = c.createRadialGradient(X, Y - 25 * s, 4, X, Y - 25 * s, R);
    gb.addColorStop(0, "rgba(0,0,0,0.55)"); gb.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = gb; c.fillRect(X - R, Y - 25 * s - R, R * 2, R * 2);

    /* la pozza d'inchiostro sotto chi mangia */
    if (mangia && b.preda) {
      var pz = Math.min(1, b.t / (b.pasto || 15));
      c.fillStyle = INK; c.beginPath(); c.ellipse(X + b.dir * 14 * s, Y, (10 + 20 * pz) * s, 2.5 * s, 0, 0, 6.3); c.fill();
      vittima(c, X + b.dir * 18 * s, Y, b.preda, pz);
    }

    c.translate(X + trem, Y);
    c.scale((b.dir || 1) * s, s);
    c.shadowColor = "rgba(225,215,235,0.32)"; c.shadowBlur = 6;
    c.fillStyle = INK; c.strokeStyle = INK; c.lineCap = "round"; c.lineJoin = "round";

    var i, a;
    if (mangia) {
      /* accucciato, di spalle, la testa che affonda e risale */
      var bob = Math.sin(t * 5) * 1.4;
      if (k > 0.05) {
        c.lineWidth = 1.6 + k;
        for (i = 0; i < 4; i++) {
          var lx = -10 + i * 6;
          zampa(c, lx * 0.5, -10, lx - 8 * k, 0, 8 + 10 * k);
          zampa(c, lx * 0.5, -10, lx + 12 * k, 0, 8 + 10 * k);
        }
      }
      c.beginPath(); c.ellipse(-2, -6, 9 + k * 6, 5 + k * 2, 0, 0, 6.3); c.fill();
      c.beginPath(); c.ellipse(2, -13, 7, 8, 0.5, 0, 6.3); c.fill();
      c.beginPath(); c.arc(9 + bob * 0.4, -12 + bob, 6.5, 0, 6.3); c.fill();
      c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(5, -14); c.quadraticCurveTo(12, -10, 15 + bob, -2); c.stroke();
      c.beginPath(); c.moveTo(3, -13); c.quadraticCurveTo(8, -6, 11 - bob, -1); c.stroke();
      c.restore();
      return;
    }

    /* ---- in piedi: il bambino che diventa ragno ---- */
    var sw = corre ? Math.sin(fase) : Math.sin(t * 1.2) * 0.15;
    /* le otto zampe escono dal ventre e dalla schiena */
    if (k > 0.02) {
      c.lineWidth = 1.4 + k * 1.6;
      for (i = 0; i < 8; i++) {
        var lato = i < 4 ? -1 : 1, j = i % 4;
        var ph = fase * 1.6 + i * 1.3;
        var lift = corre ? Math.max(0, Math.sin(ph)) * 5 : 0;
        var ax = lato * 2 + (j - 1.5) * 1.5, ay = -16 - j * 2;
        var px = lato * (10 + j * 6) * (0.4 + k * 0.9) + (corre ? Math.cos(ph) * 4 : 0);
        zampa(c, ax, ay, px, -lift, (10 + j * 3) * k + 4);
      }
      /* l'addome di chitina, dietro */
      c.beginPath(); c.ellipse(-8 * k, -18, 6 + 9 * k, 5 + 5 * k, -0.25, 0, 6.3); c.fill();
    }
    /* le gambe del bambino: si accorciano quando arriva il ragno */
    var hip = -14 * (1 - k * 0.45);
    c.lineWidth = 2.6;
    if (k < 0.85) {
      c.globalAlpha *= 1 - k * 0.9;
      c.beginPath(); c.moveTo(-1.5, hip); c.lineTo(-1.5 + sw * 5, 0); c.stroke();
      c.beginPath(); c.moveTo(1.5, hip); c.lineTo(1.5 - sw * 5, 0); c.stroke();
      c.globalAlpha = Math.max(0, b.alfa);
    }
    /* il busto: la schiena si spezza all'indietro con la forma */
    c.save();
    c.translate(0, hip);
    c.rotate(-k * 0.45 + (corre ? 0.18 : 0));
    c.beginPath(); c.moveTo(-4.5, 1); c.lineTo(-5, -13); c.quadraticCurveTo(0, -16, 5, -13); c.lineTo(4.5, 1); c.closePath(); c.fill();
    /* le braccia: troppo lunghe, e sempre di più */
    var lb = 12 + g * 1.6 + k * 8;
    c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(3.5, -11); c.quadraticCurveTo(8 + sw * 3, -11 + lb * 0.45, 6 + sw * 6 + (corre ? 6 : 0), -11 + lb); c.stroke();
    c.beginPath(); c.moveTo(-3.5, -11); c.quadraticCurveTo(-8 - sw * 3, -11 + lb * 0.45, -5 - sw * 6, -11 + lb); c.stroke();
    /* le dita, lunghe, bianche dentro: «le sue mani restano immacolate» */
    c.strokeStyle = "rgba(240,232,220,0.55)"; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(6 + sw * 6 + (corre ? 6 : 0), -11 + lb); c.lineTo(8 + sw * 6 + (corre ? 6 : 0), -8 + lb); c.stroke();
    c.strokeStyle = INK;
    /* la testa */
    c.beginPath(); c.arc(0.5, -20, 6.8, 0, 6.3); c.fill();
    c.restore();

    /* gli occhi: due riflessi di rame nel bambino, sei punti gialli nel ragno */
    c.shadowBlur = 0;
    c.save();
    c.translate(0, hip);
    c.rotate(-k * 0.45 + (corre ? 0.18 : 0));
    var aperti = b.stato === "guarda" || corre ? 1 : 0.4;
    if (k < 0.5) {
      c.fillStyle = RAME; c.globalAlpha *= 1 - k * 1.6;
      c.beginPath(); c.ellipse(3.4, -21, 1.3, 1.5 * aperti, 0, 0, 6.3); c.fill();
      c.beginPath(); c.ellipse(-0.6, -21, 1.1, 1.3 * aperti, 0, 0, 6.3); c.fill();
      c.globalAlpha = Math.max(0, b.alfa);
    }
    if (k > 0.3) {
      c.fillStyle = GIALLO; c.globalAlpha *= Math.min(1, (k - 0.3) * 2.5);
      var occhi = [[4, -22], [0.5, -23], [-3, -22], [3, -19], [-0.5, -18.5], [5.5, -19.5]];
      for (i = 0; i < 6; i++) { a = occhi[i]; c.beginPath(); c.arc(a[0], a[1], 0.95 * aperti + 0.25, 0, 6.3); c.fill(); }
      c.globalAlpha = Math.max(0, b.alfa);
    }
    c.restore();

    /* l'inchiostro che cola */
    c.fillStyle = INK;
    for (i = -1; i <= 1; i++) { var gk = (t * 0.6 + i * 0.33) % 1; c.beginPath(); c.ellipse(i * 4, hip + 2 + gk * (-hip - 2), 0.9, 1.6, 0, 0, 6.3); c.fill(); }
    c.restore();
  }

  PG.disegnaSopra = function (c, camX, camY, vw, vh, t) {
    if (!e || !st || e.alfa <= 0) return;
    var X = u.dxPx(camX, e.x), Y = e.y - camY, m = 120 * (e.s2 || 1) + 80;
    if (X < -m || X > vw + m || Y < -m * 1.5 || Y > vh + m) return;
    sagoma(c, e, X, Y, t);
    /* quanto manca a scioglierlo: una riga d'inchiostro, solo se l'hai colpito */
    if (e.res < e.resMax && e.stato !== "va") {
      var bw = Math.min(90, 30 + e.resMax * 0.08), by = Y - e.h - 16;
      c.fillStyle = "rgba(0,0,0,0.7)"; c.fillRect(X - bw / 2, by, bw, 4);
      c.fillStyle = "#8a78b8"; c.fillRect(X - bw / 2, by, bw * Math.max(0, e.res / e.resMax), 4);
    }
  };

  /* il bordo dello schermo che si stringe, e il cuore */
  PG.disegnaHUD = function (c, VW, VH, dt) {
    if (!e || !st || e.stato === "va" || P.C.morto > 0) return;
    var d = Math.abs(u.dxPx(e.x, P.C.x)) / TS;
    var caccia = e.stato === "caccia" || e.stato === "guarda";
    var lim = caccia ? 34 : 18;
    if (d < lim) {
      var k = (1 - d / lim) * (caccia ? 1 : 0.5);
      var gr = c.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * (0.55 - 0.25 * k), VW / 2, VH / 2, Math.max(VW, VH) * 0.75);
      gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0," + (0.7 * k) + ")");
      c.fillStyle = gr; c.fillRect(0, 0, VW, VH);
    }
    if (caccia && d < 45) {
      battito -= dt;
      if (battito <= 0) { battito = 0.34 + 0.8 * (d / 45); P.nota(62, 48, 0.16, 0.05 + 0.12 * (1 - d / 45), "sine", 0, 0.005); }
      ronzio -= dt;
      if (ronzio <= 0) { ronzio = 2.4; P.soffio(2.2, 90 + forma(st.cresce) * 60, 2, 0.02 + 0.04 * (1 - d / 45), "lowpass"); }
    }
  };

  /* per le prove nel browser */
  PG.lui = function () { return e; };
  PG.stato = function () { return st; };
  PG.chiama = function () { if (st) st.t = 0; };
  PG.cresci = function (n) { if (st) st.cresce += n || 1; };
})(typeof window !== "undefined" ? window : globalThis);
