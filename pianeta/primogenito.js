/* ============================================================
   IL PIANETA — GABRIELE, IL BAMBINO OMBRA (primogenito.js)

   Il primogenito dello Scrittore. Nato da un fulmine su una carcassa,
   sporco d'inchiostro ancora caldo, con la fame che gli lacera lo
   stomaco da quando ha aperto gli occhi. Il coniglio, per lui, è il
   fratello codardo, il messaggero di Madama Morte con la bottiglia.

   Gira per tutto il pianeta (non solo in città, non solo di notte) e
   mangia. Anche quando non lo vedi: da qualche parte, ogni tanto,
   qualcuno non torna a casa. Ogni volta che mangia, ogni giorno che
   passa, ogni volta che ti prende, è più grande:

     · all'inizio è un bambino d'ombra, lento: lo colpisci e scappi;
     · poi le braccia si allungano, e dalla schiena escono le ali;
     · alla fine è l'arcangelo: le ali nere piene d'occhi, l'aureola
       rotta, vola, e tira piume d'inchiostro.

   In città, quando c'è lui, la gente scappa (gente.js chiede
   PG.pericolo). Se tu sei lontano o nascosto, va a prendere loro.

   Si può uccidere (nel pianeta si uccide tutto): ha una vita, e quando
   la finisci muore. Ma lo Scrittore non smette di scrivere: tre giorni
   dopo ne arriva un altro, più piccolo.

   Lo stato sta nel salvataggio: stato.primogenito.
   ============================================================ */
(function (root) {
  "use strict";

  var P = root.PIANETA;
  var u = P.u, W = P.W, TS = P.TS, BE = P.BE, FX = P.FX;
  var PG = P.PG = {};

  var INK = "#030204", RAME = "#d08a4a", ORO = "#e8be5a";

  var FRASI_CACCIA = ["Fratello.", "Hai ancora la bottiglia di Madama Morte?", "Ho fame. Da quando sono nato.",
    "Mi hai scritto tu?", "Il sole qui è finto. Lo so.", "Le mie mani restano bianche.", "Coniglio codardo.",
    "Non mi chiuderete in una bottiglia.", "Gioca con me.", "Lo Scrittore voleva un amico. Eccomi.",
    "Corri. Mi piace quando corri.", "Ogni pagina che giri, io cresco."];
  var FRASI_ANGELO = ["Non avere paura.", "Sono Gabriele. Porto un annuncio.", "L'annuncio è questo: ho fame.",
    "Ho ali, adesso. Lo Scrittore non le aveva scritte.", "Guardami negli occhi. In tutti.", "Ave, fratello.",
    "Sono sceso. Non risalgo senza di te.", "Benedetto chi è già stato mangiato."];
  var FRASI_TORNA = ["Fratello…", "Mi hai cancellato.", "Lo Scrittore ne scriverà un altro.",
    "L'inchiostro finisce. Anche il mio.", "Ricordati di me, fratello."];
  var VIANDANTI = ["un viandante", "una viandante", "un pescatore", "una mendicante", "un pellegrino", "una sposa senza sposo", "un postino"];

  var e = null;        /* lui, quando c'è: un corpo dentro BE.tutti */
  var st = null;       /* stato.primogenito */
  var battito = 0, ronzio = 0;

  function nuovo(stato) {
    /* chi aveva già incontrato il bambino ombra (la bozza di prima) se lo ritrova cresciuto */
    var prima = stato.ombra && stato.ombra.cresce ? Math.min(6, stato.ombra.cresce) : 0;
    return { cresce: prima, t: 75, giorno: stato.giorno, visto: 0, mangiati: 0, battuto: 0, presoTe: 0, fame: 150 };
  }
  function scegli(L) { return L[Math.floor(Math.random() * L.length)]; }
  function fra(v, a, b) { return v < a ? a : v > b ? b : v; }
  function dici(t) { if (P.G && P.G.dici) P.G.dici(t); }

  /* ---- quanto è cresciuto ------------------------------------
     g (cresce) sale col tempo, con ogni persona mangiata e ogni volta
     che ti prende. Da g dipende tutto. */
  function forma(g) { return fra((g - 3.5) / 6, 0, 1); }            /* 0 bambino … 1 arcangelo */
  function scala(g) { return 1 + Math.min(4.2, g * 0.26); }
  function resistenza(g) { return Math.round(45 * Math.pow(1 + g * 0.55, 1.35)); }
  function danno(g) { return Math.min(95, Math.round(9 + g * 4.2)); }
  function velocita(g) { return Math.min(380, 140 + g * 17); }          /* il coniglio corre a 300 */
  function presa(g) { return 14 + scala(g) * 9 + forma(g) * 18; }
  function pasto(g) { return Math.max(4, 13 - g * 0.7) + Math.random() * 5; }   /* più è grande, più mangia in fretta */
  function ali(k) { return fra((k - 0.25) / 0.6, 0, 1); }
  function vola(k) { return fra((k - 0.7) / 0.3, 0, 1); }
  function nome() { return st && forma(st.cresce) >= 1 ? "Gabriele, l'arcangelo" : "Gabriele, il bambino ombra"; }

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
  function nomeCitta() { var c = W.citta; return c && c.b ? c.b.nome.split(",")[0] : "città"; }

  /* ============================================================
     LA SPECIE: un corpo fra le bestie, così le armi lo colpiscono
     (e il nome sotto il cursore lo dice). Pensa e si disegna qui.
     ============================================================ */
  BE.SPECIE.primogenito = {
    nome: "Gabriele, il bambino ombra", vita: 999999, danno: 0, w: 10, h: 46, vel: 0, kb: 0, giro: 9999,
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

  /* lo batti: muore. Ma lo Scrittore non smette di scrivere: fra tre
     giorni ne arriva un altro, più piccolo di com'era lui */
  function battuto(b) {
    var k = forma(st.cresce);
    st.battuto++;
    st.cresce = Math.max(0, st.cresce * 0.5);
    st.t = 3 * (P.CI && P.CI.GIORNO || 720);
    st.fame = st.t + 120;
    FX.sangue && FX.sangue(b.x, b.y - b.h * 0.5, 16);
    FX.fumo(b.x, b.y - b.h * 0.5, 18, INK);
    FX.fumo(b.x, b.y - b.h * 0.2, 10, "#140c18");
    for (var j = 0; j < 3; j++) P.nota(140 - j * 30, 60, 0.9, 0.05, "sawtooth", j * 0.12, 0.01);
    FX.parla(b, scegli(FRASI_TORNA), 3);
    var dono = 2 + Math.floor(Math.random() * 4) + Math.floor(st.cresce);
    BE.cadi(b.x, b.y - 20, { id: "osso", n: dono });
    if (Math.random() < 0.35) BE.cadi(b.x, b.y - 20, { id: "occhio", n: 1 });
    if (k >= 1) {
      /* l'arcangelo lascia quello che lasciava il ragno: le armi grandi, il filo, le penne */
      var O = P.O;
      if (O && O.arma) { BE.cadi(b.x - 30, b.y - 40, O.arma("falce", 4, 2)); BE.cadi(b.x + 30, b.y - 40, O.arma("sputatela", 4, 2)); }
      BE.cadi(b.x, b.y - 40, { id: "cuore di cera", n: 3 });
      BE.cadi(b.x, b.y - 40, { id: "occhio", n: 12 });
      BE.cadi(b.x, b.y - 40, { id: "rampino", n: 1 });
      st.arcangelo = 0; st.alato = 0;
      if (P.G.scossa) P.G.scossa(14);
      dici("l'arcangelo è caduto. Le piume si sciolgono come inchiostro. Fra tre giorni lo Scrittore ne scrive un altro.");
    } else {
      dici(st.battuto === 1 ? "Gabriele è morto. Fra tre giorni lo Scrittore ne scrive un altro."
        : "Gabriele ucciso, per la " + st.battuto + "ª volta. Fra tre giorni ne arriva un altro.");
    }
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

  /* ---- ha mangiato: cresce, e a certe soglie cambia ---- */
  function haMangiato(quanto) {
    st.cresce += quanto; st.mangiati++;
    controllaForma();
  }
  function controllaForma() {
    var k = forma(st.cresce), vicino = e && e.alfa > 0.3 && Math.abs(u.dxPx(e.x, P.C.x)) < 50 * TS;
    if (k >= 0.4 && !st.alato) {
      st.alato = 1;
      if (vicino) { dici("dalla schiena di Gabriele escono due ali nere. Piene di occhi."); if (P.G.scossa) P.G.scossa(6); }
      else st.annuncioAli = 1;
    }
    if (k >= 1 && !st.arcangelo) {
      st.arcangelo = 1;
      if (vicino) trasforma(e);
      else st.annuncio = 1;
    }
  }
  /* il momento: luce, un colpo di vento, l'aureola si accende */
  function trasforma(b) {
    b.lampo = 1.6;
    if (P.G.scossa) P.G.scossa(16);
    FX.fumo(b.x, b.y - 40, 24, INK);
    if (FX.scintille) FX.scintille(b.x, b.y - b.h, ORO, 24);
    for (var j = 0; j < 4; j++) P.nota(220 + j * 110, 440 + j * 220, 1.6, 0.05, "sine", j * 0.18, 0.4);
    P.soffio(2.4, 600, 3, 0.12, "bandpass");
    FX.parla(b, "Non avere paura.", 4);
    dici("Gabriele si è trasformato. Adesso è un arcangelo.");
  }

  /* ============================================================
     DOVE APPARE: chino su qualcuno, un po' più in là di te
     ============================================================ */
  function nomeDi(p) { return p.nome + (p.cognome ? " " + p.cognome : ""); }
  function preda(me) {
    /* in città: una persona vera, in strada, lontana quanto basta */
    if (P.GE && P.GE.corpi && W.citta && W.citta.pronta) {
      var best = null, bd = 0;
      P.GE.corpi().forEach(function (c) {
        if (!c.p || c.morto || (P.SE && P.SE.preso && P.SE.preso(c.p.id))) return;
        if (c.pal != null && c.pal >= 0) return;
        var d = Math.abs(u.dxPx(me.x, c.x)) / TS;
        if (d < 18 || d > 50) return;
        var v = Math.random() * 10 - Math.abs(d - 28);
        if (!best || v > bd) { best = c; bd = v; }
      });
      if (best) {
        togliCorpo(best);
        return { x: best.x, p: best.p, faccia: best.p.faccia || {}, nome: nomeDi(best.p) };
      }
    }
    /* altrove: qualcuno che passava */
    var lato = Math.random() < 0.5 ? -1 : 1;
    var COL = ["#3a3434", "#4a3a2a", "#2a3440", "#5a2a24", "#3a4430", "#6a6050"];
    return {
      x: u.giraPx(me.x + lato * (22 + Math.random() * 14) * TS), p: null, nome: scegli(VIANDANTI),
      faccia: { cappotto: scegli(COL), pelle: scegli(["#d8c4a8", "#c8a888", "#a07858", "#e8d4bc"]), capelli: scegli(["#2a2018", "#6a4a2a", "#a8a098", "#1a1414"]) }
    };
  }
  /* chi viene preso perde il corpo: resta solo quello che lui mangia */
  function togliCorpo(c) {
    var cc = P.GE && P.GE.corpi ? P.GE.corpi() : [], i = cc.indexOf(c);
    if (i >= 0) cc.splice(i, 1);
  }
  function appare(me) {
    var q = preda(me);
    var g = st.cresce, s = scala(g);
    var tx = Math.floor(q.x / TS);
    e = BE.nasce("primogenito", q.x, terraY(tx), {});
    e.stato = "mangia"; e.t = 0; e.alfa = 0; e.preda = q; e.passo = 0;
    e.res = e.resMax = resistenza(g);
    e.s2 = s; misure(e, forma(g));
    e.voce = 3; e.pasto = pasto(g); e.colpi = 0; e.attacco = 0; e.perso = 0; e.piume = 3; e.tPreda = 0;
    e.annunciato = false;
  }
  function misure(b, k) {
    b.w = 7 * b.s2 + k * 12;
    b.hov = vola(k) * 18 * b.s2;
    b.h = 44 * b.s2 * (1 + k * 0.12) + b.hov;
  }

  /* ---- la fame, quando non lo vedi: da qualche parte mangia ---- */
  function mangiaLontano(dt) {
    st.fame = (st.fame == null ? 150 : st.fame) - dt;
    if (st.fame > 0) return;
    st.fame = Math.max(45, 170 - st.cresce * 9) * (0.7 + Math.random() * 0.6);
    var chi = null;
    if (P.GE && P.GE.tutti && W.citta && W.citta.pronta && Math.random() < 0.6) {
      var corpi = P.GE.corpi ? P.GE.corpi() : [];
      var cand = P.GE.tutti().filter(function (p) {
        if (P.SE && P.SE.preso && P.SE.preso(p.id)) return false;
        for (var i = 0; i < corpi.length; i++) if (corpi[i].p === p) return false;   /* non sotto i tuoi occhi */
        return true;
      });
      if (cand.length) chi = scegli(cand);
    }
    if (chi && P.SE && P.SE.portaVia) {
      P.SE.portaVia(chi.id);
      dici("a " + nomeCitta() + " manca " + nomeDi(chi) + ". L'ha mangiato Gabriele.");
    } else if (Math.random() < 0.5) {
      dici("da qualche parte nel pianeta Gabriele ha mangiato " + scegli(VIANDANTI) + ".");
    }
    haMangiato(0.3);
  }

  /* ============================================================
     IL PASSO
     ============================================================ */
  PG.passo = function (dt, stato) {
    if (!stato) return;
    if (!stato.primogenito) stato.primogenito = nuovo(stato);
    st = stato.primogenito;
    BE.SPECIE.primogenito.nome = nome();
    var me = P.C;
    /* cresce coi giorni */
    if (st.giorno !== stato.giorno) { st.cresce += 0.45 * Math.max(0, stato.giorno - st.giorno); st.giorno = stato.giorno; controllaForma(); }
    if (e && (e.morto || BE.tutti.indexOf(e) < 0)) e = null;

    if (!e) {
      /* lontano da te mangia lo stesso (da morto no: battuto() sposta la fame) */
      mangiaLontano(dt);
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

  /* la persona più vicina a lui, in città (chi scappa, chi no) */
  function personaVicina(b, R) {
    if (!P.GE || !P.GE.corpi) return null;
    var best = null, bd = R;
    P.GE.corpi().forEach(function (c) {
      if (!c.p || c.morto || c.posa === "dorme") return;
      var d = Math.abs(u.dxPx(b.x, c.x));
      if (Math.abs(c.y - b.y) > 4 * TS + b.hov) return;
      if (d < bd) { bd = d; best = c; }
    });
    return best;
  }
  function prendi(b, c) {
    togliCorpo(c);
    FX.parla(c, scegli(["no!", "aiuto!", "lasciami!", "mamma!"]), 1.5);
    FX.sangue && FX.sangue(c.x, c.y - 30, 6);
    b.stato = "mangia"; b.t = 0; b.pasto = pasto(st.cresce);
    b.preda = { x: c.x, p: c.p, faccia: c.p.faccia || {}, nome: nomeDi(c.p) };
    b.x = u.giraPx(c.x - (u.dxPx(c.x, b.x) >= 0 ? -1 : 1) * 16);
    if (Math.abs(u.dxPx(b.x, P.C.x)) < 45 * TS) dici("Gabriele ha preso " + b.preda.nome + ".");
    P.nota(180, 60, 0.6, 0.06, "sawtooth", 0, 0.02);
  }

  function pensa(b, dt, me) {
    var g = st.cresce, s = scala(g), k = forma(g);
    /* il corpo cresce mentre lo guardi */
    b.s2 += (s - b.s2) * Math.min(1, dt * 0.8);
    misure(b, k);
    b.vita = 999999;
    if (b.ferito > 0) b.ferito -= dt;
    if (b.colpi > 0) b.colpi -= dt;
    if (b.lampo > 0) b.lampo -= dt;
    b.t += dt;
    /* l'aureola fa luce */
    if (k > 0.4 && b.alfa > 0.2) W.LUCE.dinamiche.push({ x: b.x, y: b.y - b.h - 6, v: 0.35 + 0.5 * (k - 0.4) + (b.lampo > 0 ? 0.6 : 0) });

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
      var chiN = b.preda ? b.preda.nome : "qualcuno";
      if (st.annuncio) { st.annuncio = 0; st.annuncioAli = 0; b.lampo = 1.2; dici("Gabriele è tornato. Non è più un bambino: è un arcangelo, chino su " + chiN + "."); }
      else if (st.annuncioAli) { st.annuncioAli = 0; dici("Gabriele è tornato. Gli sono spuntate le ali. Sta mangiando " + chiN + "."); }
      else if (st.visto === 1) dici("laggiù c'è un bambino nero come l'inchiostro, chino su " + chiN + ". È Gabriele. Non avvicinarti.");
      else dici(scegli(["è tornato Gabriele. Sta mangiando " + chiN + ".", "Gabriele, chino su " + chiN + ". È più grande dell'ultima volta.", "di nuovo lui. Mangia " + chiN + "."]));
    }

    /* ---- mangia ---- */
    if (b.stato === "mangia") {
      b.dir = b.preda ? (u.dxPx(b.x, b.preda.x) >= 0 ? 1 : -1) : b.dir;
      b.y += (terraY(Math.floor(b.x / TS)) - b.y) * Math.min(1, dt * 6);
      var corre = Math.abs(me.vx) > 240;
      if (me.morto <= 0 && !me.nascosto && (dist < 8 + k * 6 || (corre && dist < 15))) { sveglia(b); return; }
      if (dist < 30) {
        if ((b.t * 1.7 | 0) !== ((b.t - dt) * 1.7 | 0)) P.soffio(0.12, 240, 1, 0.06 * (1 - dist / 30), "lowpass");
      }
      if (b.t > b.pasto) {
        /* ha finito */
        if (b.preda && b.preda.p && P.SE && P.SE.portaVia) P.SE.portaVia(b.preda.p.id);
        if (dist < 45 && b.preda) dici("Gabriele ha finito " + b.preda.nome + ". Adesso è più grande.");
        b.preda = null;
        haMangiato(0.4);
        /* ha ancora fame: se c'è qualcun altro vicino, va da lui */
        b.stato = "caccia"; b.t = 0;
        if (dist >= 26 && !personaVicina(b, 30 * TS)) vaVia(b, 0.5);
      }
      return;
    }

    /* ---- si gira, ti guarda ---- */
    if (b.stato === "guarda") {
      b.dir = dx >= 0 ? 1 : -1;
      if (b.t > 1.1 - k * 0.5) {
        b.stato = "caccia"; b.t = 0; b.preda = null;
        if (st.visto <= 1 && !st.spiegato) { st.spiegato = 1; dici("Gabriele, il primogenito dello Scrittore. Si può uccidere, ma è forte: se no si scappa."); }
      }
      return;
    }

    /* ---- caccia: te, o chi gli capita sotto ---- */
    if (me.morto > 0) { vaVia(b, 0.6); return; }
    var nasc = me.nascosto || sottoTerra(me);
    if (nasc) b.perso += dt; else b.perso = Math.max(0, b.perso - dt * 2);

    /* la gente: se sei lontano o nascosto, o se ce n'è una a portata, prende lei */
    b.tPreda -= dt;
    if (b.tPreda <= 0) {
      b.tPreda = 0.25;
      var vicina = personaVicina(b, (nasc || dist > 18 ? 34 : 8) * TS);
      b.mira = vicina;
      if (vicina && Math.abs(u.dxPx(b.x, vicina.x)) < presa(g) + 6 && (nasc || dist > 5)) { prendi(b, vicina); return; }
    }
    if (b.mira && (b.mira.morto || (P.GE.corpi().indexOf(b.mira) < 0))) b.mira = null;
    if (!b.mira && b.perso > 9) { dici("Gabriele ti ha perso. Per adesso."); vaVia(b, 0.7); return; }

    var bx = b.mira ? b.mira.x : me.x, bdx = u.dxPx(b.x, bx), bad = Math.abs(bdx);
    var vel = velocita(g) * (b.mira ? 0.85 : me.nascosto ? 0.3 : 1) * (b.colpi > 0 ? 0.25 : 1);
    if (bad > 3) {
      b.dir = bdx > 0 ? 1 : -1;
      var passo = Math.min(bad, vel * dt);
      b.x = u.giraPx(b.x + b.dir * passo);
      b.passo += passo;
    }
    /* è inchiostro: passa nei muri; cammina sul pavimento (o vola), ma se sei vicino sale da te */
    var vicinoTe = !b.mira && ad < 6 * TS && !me.nascosto;
    var ty = vicinoTe ? me.y : terraY(Math.floor(b.x / TS));
    b.y += (ty - b.y) * Math.min(1, dt * (vicinoTe ? 5 : 7));

    /* parla */
    b.voce -= dt;
    if (b.voce <= 0 && dist < 30) { b.voce = 6 + Math.random() * 6; FX.parla(b, scegli(k >= 1 ? FRASI_ANGELO : FRASI_CACCIA), 3); }

    /* l'arcangelo tira le piume, da lontano */
    if (k > 0.6 && !b.mira && !me.nascosto) {
      b.piume -= dt;
      if (b.piume <= 0 && dist > 5 && dist < 28) {
        b.piume = 2.8 - k * 1.2 + Math.random();
        var hx = b.x, hy = b.y - b.h * 0.7, a0 = Math.atan2((me.y - 24) - hy, u.dxPx(hx, me.x));
        var n = k >= 1 ? 5 : 3;
        for (var j = 0; j < n; j++) {
          var a = a0 + (j - (n - 1) / 2) * 0.13;
          P.PR.spara({ x: hx, y: hy, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, grav: 0, tipo: "piuma", danno: Math.round(danno(g) * 0.3), amico: false, vita: 2.4 });
        }
        P.soffio(0.35, 900, 2, 0.08, "bandpass");
      }
    }

    /* ti prende */
    b.attacco -= dt;
    var dy = (me.y - 20) - (b.y - b.h * 0.5);
    if (!b.mira && !me.nascosto && b.attacco <= 0 && ad < presa(g) && Math.abs(dy) < b.h * 0.6 + 30) {
      b.attacco = 1.3 - k * 0.5;
      var dn = danno(g);
      st.cresce += 0.15;
      if (P.G.scossa) P.G.scossa(6 + k * 8);
      P.nota(70, 45, 0.5, 0.08, "sawtooth", 0, 0.01);
      me.ferisci(dn, b.x, 420 + k * 300, "primogenito");
      if (me.morto > 0) { st.presoTe++; st.cresce += 0.6; FX.parla(b, "Fratello.", 3); vaVia(b, 0.5); controllaForma(); }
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

  /* L'ALA: dalla spalla sale e si apre verso l'esterno, poi le penne
     lunghe pendono dal bordo di sotto. Gli occhi d'oro sulle penne si
     aprono quando l'ala è grande. lato: -1 dietro, 1 davanti */
  function ala(c, sx, sy, L, lato, apre, giro, t, occhi, scuro) {
    c.save();
    c.translate(sx, sy); c.scale(lato, 1); c.rotate(giro);
    var tipX = L * 0.92, tipY = -L * 0.78 * apre;
    var n = 8, i, q, bx, by, fx, fy;
    c.fillStyle = scuro ? "#0c0910" : INK;
    c.beginPath();
    c.moveTo(0, 2);
    c.quadraticCurveTo(L * 0.18, -L * 0.85 * apre, tipX, tipY);
    /* le remiganti: dalla punta verso la spalla, sempre più corte */
    for (i = 0; i <= n; i++) {
      q = i / n;
      bx = tipX + (L * 0.1 - tipX) * q; by = tipY + (L * 0.28 - tipY) * q;
      var lun = L * (0.42 - 0.24 * q) * (0.6 + 0.4 * apre);
      fx = bx + lun * 0.25; fy = by + lun;
      c.lineTo(fx, fy);
      c.lineTo(bx - L * 0.05, by + lun * 0.35);
    }
    c.lineTo(0, L * 0.18);
    c.closePath(); c.fill();
    /* le righe fra le penne, appena visibili */
    c.strokeStyle = "rgba(120,105,140,0.35)"; c.lineWidth = 0.6 / Math.max(1, L / 30);
    for (i = 1; i < n; i++) {
      q = i / n;
      bx = tipX + (L * 0.1 - tipX) * q; by = tipY + (L * 0.28 - tipY) * q;
      c.beginPath(); c.moveTo(bx * 0.55, by * 0.55 - L * 0.08); c.lineTo(bx + L * 0.04, by + L * (0.4 - 0.22 * q) * 0.8); c.stroke();
    }
    if (occhi > 0.05) {
      c.globalAlpha *= occhi;
      for (i = 0; i < 6; i++) {
        q = (i + 0.5) / 6;
        var ox = tipX * (0.3 + 0.6 * q) + (i % 2) * L * 0.06, oy = tipY * (0.45 + 0.4 * q) + L * 0.18 + (i % 2) * L * 0.08;
        var blink = Math.sin(t * 1.3 + i * 1.9 + lato) > 0.93 ? 0.15 : 1, r = 1 + L * 0.014;
        c.fillStyle = ORO; c.beginPath(); c.ellipse(ox, oy, r * 1.5, r * blink, -0.3, 0, 6.3); c.fill();
        c.fillStyle = INK; c.beginPath(); c.ellipse(ox, oy, r * 0.35, r * 0.8 * blink, 0, 0, 6.3); c.fill();
      }
    }
    c.restore();
  }
  /* l'aureola: un anello d'oro, rotto da una parte */
  function aureola(c, x, y, k, t, lampo) {
    var a = fra((k - 0.4) / 0.6, 0, 1);
    if (a <= 0) return;
    c.save();
    c.globalAlpha *= a;
    c.shadowColor = ORO; c.shadowBlur = 10 + (lampo > 0 ? 20 : 0);
    c.strokeStyle = ORO; c.lineWidth = 1.5;
    var r = 6 + 3 * a, rot = Math.sin(t * 0.7) * 0.15;
    c.beginPath(); c.ellipse(x, y + Math.sin(t * 1.6) * 0.8, r, r * 0.3, rot, 0.4, Math.PI * 2 - 0.35); c.stroke();
    c.restore();
  }

  function sagoma(c, b, X, Y, t) {
    var g = st.cresce, k = forma(g), s = b.s2 || 1, A = ali(k), V = vola(k);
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
    /* il lampo della trasformazione */
    if (b.lampo > 0) {
      var lk = Math.min(1, b.lampo);
      var gl = c.createRadialGradient(X, Y - 50 * s, 2, X, Y - 50 * s, 160 * s * lk + 40);
      gl.addColorStop(0, "rgba(255,236,180," + 0.55 * lk + ")"); gl.addColorStop(1, "rgba(255,236,180,0)");
      c.fillStyle = gl; c.fillRect(X - 400, Y - 500, 800, 700);
    }

    /* la pozza d'inchiostro sotto chi mangia */
    if (mangia && b.preda) {
      var pz = Math.min(1, b.t / (b.pasto || 15));
      c.fillStyle = INK; c.beginPath(); c.ellipse(X + b.dir * 14 * s, Y, (10 + 20 * pz) * s, 2.5 * s, 0, 0, 6.3); c.fill();
      vittima(c, X + b.dir * 18 * s, Y, b.preda, pz);
    }

    var hov = mangia ? 0 : V * (16 + Math.sin(t * 2.1) * 4) * s;
    c.translate(X + trem, Y - hov);
    c.scale((b.dir || 1) * s, s);
    c.shadowColor = "rgba(225,215,235,0.32)"; c.shadowBlur = 6;
    c.fillStyle = INK; c.strokeStyle = INK; c.lineCap = "round"; c.lineJoin = "round";

    var i;
    if (mangia) {
      /* accucciato, di spalle, la testa che affonda e risale; le ali
         chiuse sopra la preda come una tenda */
      var bob = Math.sin(t * 5) * 1.4;
      if (A > 0.05) {
        /* le ali chiuse sopra la preda come una tenda */
        ala(c, -2, -14, 12 + 26 * A, -1, 0.45, 0.25 + Math.sin(t * 1.4) * 0.04, t, A, true);
        ala(c, 1, -15, 12 + 28 * A, 1, 0.5, 0.55 + Math.sin(t * 1.4) * 0.04, t, A, false);
      }
      c.beginPath(); c.ellipse(-2, -6, 9, 5, 0, 0, 6.3); c.fill();
      c.beginPath(); c.ellipse(2, -13, 7, 8, 0.5, 0, 6.3); c.fill();
      c.beginPath(); c.arc(9 + bob * 0.4, -12 + bob, 6.5, 0, 6.3); c.fill();
      aureola(c, 9 + bob * 0.4, -21 + bob, k, t, b.lampo);
      c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(5, -14); c.quadraticCurveTo(12, -10, 15 + bob, -2); c.stroke();
      c.beginPath(); c.moveTo(3, -13); c.quadraticCurveTo(8, -6, 11 - bob, -1); c.stroke();
      c.restore();
      return;
    }

    /* ---- in piedi: il bambino che diventa arcangelo ---- */
    var sw = corre && V < 0.5 ? Math.sin(fase) : Math.sin(t * 1.2) * 0.15;
    var hip = -14 * (1 + k * 0.25);
    /* le ali, dietro: battono piano, più in fretta quando caccia */
    if (A > 0.02) {
      /* aperte ai due lati, battono piano (più in fretta quando caccia) */
      var batti = Math.sin(t * (corre ? 4.5 : 2.0)) * (0.06 + 0.16 * V);
      var L = 12 + 36 * A;
      ala(c, -1, hip - 9, L * 0.95, -1, 0.55 + 0.45 * A, -batti, t, A * 0.85, true);
      ala(c, 1, hip - 10, L, 1, 0.55 + 0.45 * A, -batti, t, A, false);
    }
    /* la veste lunga: cresce e copre le gambe */
    if (k > 0.3) {
      var vk = fra((k - 0.3) / 0.5, 0, 1);
      c.globalAlpha *= vk;
      c.beginPath(); c.moveTo(-5, hip); c.lineTo(5, hip);
      var fondo = 2 + V * 6;
      for (i = 4; i >= -4; i--) c.lineTo(i * 2 * (1 + V * 0.4), fondo + Math.sin(t * 3 + i) * 1.6 + (i % 2 ? 2 : 0));
      c.closePath(); c.fill();
      c.globalAlpha = Math.max(0, b.alfa);
    }
    /* le gambe del bambino: spariscono sotto la veste */
    c.lineWidth = 2.6;
    if (k < 0.8) {
      c.globalAlpha *= 1 - k * 1.2;
      c.beginPath(); c.moveTo(-1.5, hip); c.lineTo(-1.5 + sw * 5, 0); c.stroke();
      c.beginPath(); c.moveTo(1.5, hip); c.lineTo(1.5 - sw * 5, 0); c.stroke();
      c.globalAlpha = Math.max(0, b.alfa);
    }
    /* il busto: si raddrizza, l'arcangelo sta dritto */
    c.save();
    c.translate(0, hip);
    c.rotate((corre && V < 0.5 ? 0.18 : 0.05) * (1 - k * 0.6));
    c.beginPath(); c.moveTo(-4.5, 1); c.lineTo(-5 - k, -13); c.quadraticCurveTo(0, -16, 5 + k, -13); c.lineTo(4.5, 1); c.closePath(); c.fill();
    /* le braccia: troppo lunghe; l'arcangelo ne alza una */
    var lb = 12 + Math.min(g, 10) * 1.4 + k * 6;
    c.lineWidth = 2.4;
    var mx = 6 + sw * 6 + (corre ? 6 : 0), my = -11 + lb;
    if (k >= 0.85) { mx = 10 + Math.sin(t * 1.5) * 1.5; my = -11 - lb * 0.55; }
    c.beginPath(); c.moveTo(3.5, -11); c.quadraticCurveTo(8 + sw * 3, -11 + (my + 11) * 0.45, mx, my); c.stroke();
    c.beginPath(); c.moveTo(-3.5, -11); c.quadraticCurveTo(-8 - sw * 3, -11 + lb * 0.45, -5 - sw * 6, -11 + lb); c.stroke();
    /* le dita, lunghe, bianche: «le sue mani restano immacolate» */
    c.strokeStyle = "rgba(240,232,220," + (0.55 + 0.4 * k) + ")"; c.lineWidth = 0.8 + k * 0.6;
    c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + 2, my + (k >= 0.85 ? -3 : 3)); c.stroke();
    c.beginPath(); c.moveTo(-5 - sw * 6, -11 + lb); c.lineTo(-6 - sw * 6, -8 + lb); c.stroke();
    c.strokeStyle = INK;
    /* la testa */
    c.beginPath(); c.arc(0.5, -20, 6.8, 0, 6.3); c.fill();
    c.restore();

    /* gli occhi: due riflessi di rame nel bambino, d'oro nell'arcangelo */
    c.shadowBlur = 0;
    c.save();
    c.translate(0, hip);
    c.rotate((corre && V < 0.5 ? 0.18 : 0.05) * (1 - k * 0.6));
    var aperti = b.stato === "guarda" || corre ? 1 : 0.4;
    c.fillStyle = k > 0.5 ? ORO : RAME;
    if (k > 0.5) { c.shadowColor = ORO; c.shadowBlur = 6 * k; }
    c.beginPath(); c.ellipse(3.4, -21, 1.3, 1.5 * aperti, 0, 0, 6.3); c.fill();
    c.beginPath(); c.ellipse(-0.6, -21, 1.1, 1.3 * aperti, 0, 0, 6.3); c.fill();
    c.shadowBlur = 0;
    aureola(c, 0.5, -30, k, t, b.lampo);
    c.restore();

    /* l'inchiostro che cola */
    c.fillStyle = INK;
    for (i = -1; i <= 1; i++) { var gk = (t * 0.6 + i * 0.33) % 1; c.beginPath(); c.ellipse(i * 4, hip + 2 + gk * (-hip - 2 + V * 10), 0.9, 1.6, 0, 0, 6.3); c.fill(); }
    c.restore();
  }

  PG.disegnaSopra = function (c, camX, camY, vw, vh, t) {
    if (!e || !st || e.alfa <= 0) return;
    var X = u.dxPx(camX, e.x), Y = e.y - camY, m = 120 * (e.s2 || 1) + 80;
    if (X < -m || X > vw + m || Y < -m * 1.5 || Y > vh + m) return;
    sagoma(c, e, X, Y, t);
    /* quanto manca a ucciderlo: una riga d'inchiostro, solo se l'hai colpito */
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

  /* per la gente (gente.js): da dove scappare, e quanto lontano */
  PG.pericolo = function () {
    if (!e || !st || e.stato === "va" || e.alfa < 0.3) return null;
    var k = forma(st.cresce);
    return { x: e.x, y: e.y, r: (22 + 14 * k + (e.stato === "mangia" ? 0 : 10)) * TS, chi: "Gabriele" };
  };
  /* per le prove nel browser e per il pannello degli eventi */
  PG.lui = function () { return e; };
  PG.stato = function () { return st; };
  PG.forma = function () { return st ? forma(st.cresce) : 0; };
  PG.chiama = function () { if (st) st.t = 0; };
  PG.cresci = function (n) { if (st) { st.cresce += n || 1; controllaForma(); } };
  PG.mangiaOra = function () { if (st) { st.fame = 0; } };
})(typeof window !== "undefined" ? window : globalThis);
