/* ============================================================
   IL PIANETA — GABRIELE, IL BAMBINO OMBRA (primogenito.js)

   Il primogenito dello Scrittore. Nato da un fulmine su una carcassa,
   sporco d'inchiostro ancora caldo, con la fame che gli lacera lo
   stomaco da quando ha aperto gli occhi. Il coniglio, per lui, è il
   fratello codardo, il messaggero di Madama Morte con la bottiglia.

   DOVE SI INCONTRA. Mai all'inizio, mai in città: dal secondo giorno,
   e solo nelle terre brutte (ORRORE) dove non sei ancora passato. Prima
   lo senti: un bambino che piange. Poi lo vedi, seduto, le ginocchia al
   petto, in una pozza d'inchiostro. Nella pozza il suo riflesso non
   piange: sta in piedi e ti guarda.

     · da lontano piange. Se ti avvicini smette, di colpo;
     · se in quel momento torni indietro, ricomincia. Se resti, si gira
       la testa (solo la testa);
     · la prima volta ti guarda, e scappa nel buio a quattro
       zampe. Dalla seconda in poi viene da te. Se lo colpisci, subito.

   COME MUTA. Da quando l'hai visto cresce: ogni giorno di gioco, ogni
   persona che mangia (anche dove non lo vedi), ogni volta che ti prende.
   Piange sempre, ma ogni volta che lo ritrovi è un'altra cosa:

     0 un bambino d'ombra · 1 un occhio sulla schiena, che ti vede
     arrivare · 2 altre mani, che lo accarezzano; corre come un ragno
     · 3 le ali, chiuse come un bozzolo, piene d'occhi · 4 l'arcangelo:
     vola, l'aureola rotta, tira piume d'inchiostro

   NON CI SONO SCRITTE. Non parla, il gioco non dice chi e' ne' cosa
   fa: si sente, si vede, e si capisce. Il nome compare una volta sola,
   grande, quando e' completo e si alza (titoloBoss).
   SI MUOVE COME UN NASTRO ROVINATO: a fette, sfasato nei colori, e
   ogni tanto per un fotogramma e' gia' un'altra cosa (glitch).

   Se la caccia arriva in città la gente scappa (gente.js chiede
   PG.pericolo). Se tu sei nascosto, va a prendere loro.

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

  var VIANDANTI = ["un viandante", "una viandante", "un pescatore", "una mendicante", "un pellegrino", "una sposa senza sposo", "un postino"];

  /* le terre dove sta: quelle brutte, e solo dove non sei ancora passato */
  var ORRORE = { palude: 1, bosco: 1, capelli: 1, allagata: 1, lunapark: 1, fabbriche: 1, televisori: 1, balena: 1, antenne: 1, denti: 1 };
  var e = null;        /* lui, quando c'è: un corpo dentro BE.tutti */
  var st = null;       /* stato.primogenito */
  var battito = 0, ronzio = 0;

  function nuovo(stato) {
    /* chi aveva già incontrato il bambino ombra (la bozza di prima) se lo ritrova cresciuto */
    var prima = stato.ombra && stato.ombra.cresce ? Math.min(6, stato.ombra.cresce) : 0;
    return { v2: 1, cresce: prima, t: 30, giorno: stato.giorno, visto: 0, mangiati: 0, battuto: 0, presoTe: 0, fame: 300, detto: -1 };
  }
  function scegli(L) { return L[Math.floor(Math.random() * L.length)]; }
  function fra(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---- quanto è cresciuto ------------------------------------
     g (cresce) sale col tempo, con ogni persona mangiata e ogni volta
     che ti prende. Da g dipende tutto. */
  function forma(g) { return fra((g - 3.5) / 6, 0, 1); }            /* 0 bambino … 1 arcangelo */
  function bocca(g) { return fra((g - 1.1) / 1.1, 0, 1); }              /* l'occhio sulla schiena */
  function mani(g) { return fra((g - 2.6) / 1.8, 0, 1); }              /* le altre braccia, una alla volta */
  function stadio(g) { var k = forma(g); return k >= 1 ? 4 : ali(k) > 0.25 ? 3 : mani(g) > 0.2 ? 2 : bocca(g) > 0.2 ? 1 : 0; }
  function scala(g) { return 1.12 + Math.min(4.2, g * 0.24); }
  function resistenza(g) { return Math.round(45 * Math.pow(1 + g * 0.55, 1.35)); }
  function danno(g) { return Math.min(95, Math.round(9 + g * 4.2)); }
  function velocita(g) { return Math.min(380, 140 + g * 17); }          /* il coniglio corre a 300 */
  function presa(g) { return 14 + scala(g) * 11 + forma(g) * 18; }
  function pasto(g) { return Math.max(4, 13 - g * 0.7) + Math.random() * 5; }   /* più è grande, più mangia in fretta */
  function ali(k) { return fra((k - 0.25) / 0.6, 0, 1); }
  function vola(k) { return fra((k - 0.7) / 0.3, 0, 1); }
  function nome() { return st && forma(st.cresce) >= 1 ? "Gabriele" : "?"; }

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
    b.ferito = 0.15; b.colpi = 0.35; b.gl = Math.max(b.gl || 0, 0.9);
    FX.numero(b.x, b.y - b.h - 8, d, "#b8a8d8");
    FX.fumo(b.x, b.y - b.h * 0.5, 2, INK);
    P.snd("colpito", 0.7);
    var sx = u.dxPx(P.C.x, b.x) >= 0 ? 1 : -1;
    b.x = u.giraPx(b.x + sx * Math.max(2, 18 - forma(st.cresce) * 14));
    if (b.stato === "mangia" || b.stato === "va" || b.stato === "piange" || b.stato === "smette" || b.stato === "scappa") { b.piange = false; b.colpito = true; sveglia(b); }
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
    }
    vaVia(b, 2.2);
  }
  function vaVia(b, vel) { b.va = vel || 0.8; b.stato = "va"; }
  function sveglia(b) {
    if (b.stato === "caccia") return;
    b.va = 0; b.piange = false; b.zitto = false;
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
    var k = forma(st.cresce), b0 = e, vicino = e && e.alfa > 0.3 && Math.abs(u.dxPx(e.x, P.C.x)) < 50 * TS;
    if (k >= 0.4 && !st.alato) {
      st.alato = 1;
      if (vicino) { b0.gl = 1.6; if (P.G.scossa) P.G.scossa(6); }
    }
    if (k >= 1 && !st.arcangelo) {
      st.arcangelo = 1;
      if (vicino) trasforma(e);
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
    b.gl = 2.4; titoloBoss();
  }

  /* ============================================================
     DOVE APPARE: più in là di dove sei arrivato, nelle terre brutte
     ============================================================ */
  function nomeDi(p) { return p.nome + (p.cognome ? " " + p.cognome : ""); }
  /* la prima colonna mai vista, camminando di là: piana, all'asciutto,
     fuori dallo schermo. forza: basta che sia fuori dallo schermo */
  function posto(me, forza) {
    var cx = Math.floor(me.x / TS), S = P.G.scoperte && P.G.scoperte(), esplo = S && S.esplo, v = P.vista ? P.vista() : null, mezza = v ? Math.ceil(v.VW / v.zoom / TS / 2) + 3 : 30;
    var verso = Math.abs(me.vx) > 20 ? (me.vx > 0 ? 1 : -1) : (me.dir || 1);
    for (var giro = 0; giro < 2; giro++, verso = -verso) for (var d = mezza, ok = 0; d < mezza + 46; d++) {
      var tx = u.giraT(cx + verso * d), h = W.alto[tx];
      if (!forza && (!ORRORE[W.regione(tx).id] || !esplo || esplo[Math.floor(tx / 10)])) { ok = 0; continue; }
      if (forza && (d - mezza) > 12 && ok < 1) { return { x: tx * TS + TS / 2, dir: -verso }; }
      if (!h || Math.abs(W.alto[u.giraT(tx - 2)] - h) > 1 || Math.abs(W.alto[u.giraT(tx + 2)] - h) > 1 || W.liq(tx, h - 1) > 0) { ok = 0; continue; }
      if (++ok >= 3) return { x: u.giraT(tx - verso) * TS + TS / 2, dir: verso };
    }
    return null;
  }
  /* chi viene preso perde il corpo: resta solo quello che lui mangia */
  function togliCorpo(c) {
    var cc = P.GE && P.GE.corpi ? P.GE.corpi() : [], i = cc.indexOf(c);
    if (i >= 0) cc.splice(i, 1);
  }
  function appare(me, forza) {
    var q = posto(me, forza); if (!q) return false;
    var g = st.cresce;
    e = BE.nasce("primogenito", q.x, terraY(Math.floor(q.x / TS)), {});
    /* ti dà le spalle: arrivi sempre da dietro */
    e.stato = "piange"; e.piange = true; e.dir = q.dir; e.t = 0; e.alfa = 0; e.preda = null; e.passo = 0; e.pianto = 0; e.gira = 0; e.pozza = 0; e.riflesso = 0; e.sob = 0;
    e.res = e.resMax = resistenza(g);
    e.s2 = scala(g); misure(e, forma(g));
    e.voce = 3; e.pasto = pasto(g); e.colpi = 0; e.attacco = 0; e.perso = 0; e.piume = 3; e.tPreda = 0;
    e.annunciato = false;
    return true;
  }
  function misure(b, k) {
    b.w = 7 * b.s2 + k * 12;
    b.hov = vola(k) * 18 * b.s2;
    var giu = b.stato === "piange" || b.stato === "smette" ? 0.78 + 0.34 * (b.gira || 0) : ali(k) > 0.45 ? 1.12 + k * 0.2 : 0.66;   /* seduto, a quattro zampe, in piedi */
    b.h = 44 * b.s2 * giu + b.hov;
  }

  /* ---- la fame, quando non lo vedi: da qualche parte mangia ---- */
  function mangiaLontano(dt) {
    st.fame = (st.fame == null ? 150 : st.fame) - dt;
    if (st.fame > 0) return;
    st.fame = Math.max(150, 330 - st.cresce * 14) * (0.7 + Math.random() * 0.6);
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
    if (chi && P.SE && P.SE.portaVia) P.SE.portaVia(chi.id);
    haMangiato(0.2);
  }

  /* ============================================================
     IL PASSO
     ============================================================ */
  PG.passo = function (dt, stato) {
    if (!stato) return;
    if (!stato.primogenito) stato.primogenito = nuovo(stato);
    st = stato.primogenito;
    if (!st.v2) { st.v2 = 1; st.detto = -1; if (!st.visto) st.cresce = 0; }   /* i salvataggi di prima */
    BE.SPECIE.primogenito.nome = nome();
    var me = P.C;
    /* cresce coi giorni */
    if (st.giorno !== stato.giorno) { if (st.visto) st.cresce += 0.45 * Math.max(0, stato.giorno - st.giorno); st.giorno = stato.giorno; controllaForma(); }
    if (e && (e.morto || BE.tutti.indexOf(e) < 0)) e = null;

    if (!e) {
      if (st.forza && !inMetro() && !sottoTerra(me) && me.morto <= 0) { st.forza = 0; appare(me, true); return; }
      /* finché non l'hai visto non esiste. Poi, lontano da te, mangia lo stesso */
      if (st.visto) mangiaLontano(dt);
      if (inMetro() || me.morto > 0 || sottoTerra(me) || stato.giorno < 2) return;
      if (!ORRORE[W.regione(Math.floor(me.x / TS)).id]) return;
      st.t -= dt;
      if (st.t > 0) return;
      st.t = appare(me) ? Math.max(120, 330 - st.cresce * 16) * (0.8 + Math.random() * 0.5) : 4;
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
    FX.sangue && FX.sangue(c.x, c.y - 30, 6);
    b.stato = "mangia"; b.t = 0; b.pasto = pasto(st.cresce);
    b.preda = { x: c.x, p: c.p, faccia: c.p.faccia || {}, nome: nomeDi(c.p) };
    b.x = u.giraPx(c.x - (u.dxPx(c.x, b.x) >= 0 ? -1 : 1) * 16);
    P.nota(180, 60, 0.6, 0.06, "sawtooth", 0, 0.02);
  }

  /* ---- il pianto ------------------------------------------------
     da lontano singhiozza, e si sente prima di vederlo. A otto passi
     smette. Se ti fermi e torni indietro, ricomincia. Se no si gira */
  function voce(b, dist, k) {
    var v = Math.pow(fra(1 - dist / 64, 0, 1), 1.5) * 0.075, f = (1 - 0.34 * k) * (0.96 + Math.random() * 0.08), i;
    if (v < 0.002) return;
    for (i = 0; i < 3; i++) P.nota(700 * f + i * 30, 860 * f + i * 30, 0.13, v * 0.45, "sine", i * 0.37, 0.05);          /* tira su col naso */
    P.nota(640 * f, 410 * f, 1.25, v, "triangle", 1.15, 0.12); P.nota(652 * f, 402 * f, 1.3, v * 0.5, "sine", 1.17, 0.2);     /* il lamento */
    if (bocca(st.cresce) > 0.2) { P.nota(318 * f, 190 * f, 1.5, v * 0.7 * bocca(st.cresce), "sawtooth", 1.2, 0.3); }        /* l'altra voce, sotto */
    if (mani(st.cresce) > 0.3) P.nota(1290 * f, 1180 * f, 1.7, v * 0.22, "sine", 1.3, 0.5);
  }
  function piangi(b, dt, me, dist, k) {
    b.y += (terraY(Math.floor(b.x / TS)) - b.y) * Math.min(1, dt * 6);
    if (dist > 95 || inMetro()) { b.piange = false; vaVia(b, 3); st.t = Math.min(st.t, 40); return; }
    if (me.morto > 0) { if (b.stato === "smette") { b.stato = "piange"; b.pianto = 0; P.quiete = 1; } return; }
    if (!b.annunciato && dist < 26) {
      b.annunciato = true; st.visto++; b.gl = 0.8;
    }
    /* la pozza cresce; il riflesso si alza in piedi quando sei abbastanza vicino da vederlo */
    b.pozza = Math.min(1, (b.pozza || 0) + dt / 40);
    b.riflesso += ((dist < 21 ? fra((21 - dist) / 9, 0, 1) : 0) - b.riflesso) * Math.min(1, dt * 1.6);
    if (b.stato === "piange") {
      b.zitto = false; b.gira = Math.max(0, b.gira - dt * 2.5); b.pianto += dt;
      if (Math.floor(b.pianto / CICLO) !== Math.floor((b.pianto - dt) / CICLO) || b.pianto === dt) voce(b, dist, k);
      if (dist < 8.5 + k * 3 && !me.nascosto || (Math.abs(me.vx) > 240 && dist < 13)) { b.stato = "smette"; b.t = 0; b.zitto = true; P.quiete = 0.12; }
      return;
    }
    /* il silenzio. Poi si gira, a scatti */
    if (b.t < 1.5) {
      if (dist > 11.5 + k * 3) { b.stato = "piange"; b.t = 0; b.pianto = 0; P.quiete = 1; }
      return;
    }
    var g0 = Math.floor(b.gira * 7); b.gira = Math.min(1, b.gira + dt / (1.5 - k * 0.6));
    if (Math.floor(b.gira * 7) !== g0) { P.nota(1700 - g0 * 90, 260, 0.05, 0.07, "square", 0, 0.002); P.soffio(0.05, 2600, 2, 0.09, "bandpass"); b.gl = Math.max(b.gl || 0, 0.7); }   /* il collo */
    if (b.gira < 1) { b.fermoT = 0; return; }
    b.fermoT = (b.fermoT || 0) + dt;
    if (b.fermoT - dt === 0) { P.nota(98, 62, 1.8, 0.09, "sawtooth", 0, 0.05); P.nota(1240, 1180, 1.6, 0.03, "sine", 0, 0.3); if (P.G.scossa) P.G.scossa(5); b.gl = 1.3; }
    if (b.fermoT > 1.15) {
      P.quiete = 1; b.piange = false; b.zitto = false;
      if (st.visto <= 1 && !b.colpito) { b.stato = "scappa"; b.t = 0; b.dir = dx0(b, me) >= 0 ? -1 : 1; b.vaT = 0; st.cresce += 0.5; P.nota(620, 1500, 0.5, 0.07, "sawtooth", 0, 0.02); }
      else sveglia(b);
    }
  }
  function dx0(b, me) { return u.dxPx(b.x, me.x); }
  /* la prima volta: via nel buio, a quattro zampe, più veloce di quanto dovrebbe */
  function scappa(b, dt, me, dist) {
    b.vaT += dt; var v = Math.min(520, 120 + b.vaT * 700) * dt;
    b.x = u.giraPx(b.x + b.dir * v); b.passo += v;
    b.y += (terraY(Math.floor(b.x / TS)) - b.y) * Math.min(1, dt * 12);
    if ((b.t * 11 | 0) !== ((b.t - dt) * 11 | 0)) P.soffio(0.06, 700, 1, 0.09 * fra(1 - dist / 40, 0, 1), "lowpass");
    if (b.vaT > 1 && dist > 14) b.alfa -= dt * 1.7;
    if (b.alfa <= 0 || b.vaT > 4) { b.morto = true; b.vita = 0; e = null; }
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
    if (b.gl > 0) b.gl -= dt * 1.1;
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
    if (b.stato !== "scappa") b.alfa = Math.min(1, b.alfa + dt * 0.7);

    b.versoTe = dx * (b.dir || 1) >= 0 ? 1 : -1;
    if (b.stato === "piange" || b.stato === "smette") { piangi(b, dt, me, dist, k); return; }
    if (b.stato === "scappa") { scappa(b, dt, me, dist); return; }
    /* lontanissimo, in metro: ti perde */
    if (dist > 70 || inMetro()) { vaVia(b, 3); return; }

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
        if (dist < 45) b.gl = 1;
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
        if (forma(g) >= 1) titoloBoss();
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
    if (!b.mira && b.perso > 9) { b.gl = 1; vaVia(b, 0.7); return; }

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
      if (me.morto > 0) { st.presoTe++; st.cresce += 0.6; vaVia(b, 0.5); controllaForma(); }
    }
  }

  /* ============================================================
     IL DISEGNO: sopra il buio. Ritagliato nella carta come tutte le
     bestie del pianeta (bestie.js): tinte piatte, rettangoli, la testa
     tonda, gli occhi due quadratini. Niente bocca, mai: non sorride,
     non urla. Guarda e basta. Si muove a scatti, otto pose al secondo.
     ============================================================ */
  var N0 = "#08070b", N1 = "#121018", N2 = "#1f1b28", FILO = "#454054", PALLIDO = "#d6ccbb", CREMA = "#ece3d0", ROSSO = "#8a1414", PASSO = 8;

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

  /* i pezzi di carta: una striscia fra due punti, un ritaglio, un tondo */
  function striscia(c, ax, ay, bx, by, w, col) {
    var dx = bx - ax, dy = by - ay, l = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2, ex = dx / l * w * 0.22, ey = dy / l * w * 0.22;
    c.fillStyle = col; c.beginPath(); c.moveTo(ax + nx - ex, ay + ny - ey); c.lineTo(bx + nx + ex, by + ny + ey); c.lineTo(bx - nx + ex, by - ny + ey); c.lineTo(ax - nx - ex, ay - ny - ey); c.closePath(); c.fill();
  }
  function ritaglio(c, p, col) { c.fillStyle = col; c.beginPath(); c.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); }
  function tondo(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill(); }
  /* due strisce con la giuntura: quella più in alto delle due possibili, come nei ragni */
  function arto(c, ax, ay, bx, by, l1, l2, w, col) {
    var dx = bx - ax, dy = by - ay, d = Math.max(0.01, Math.min(l1 + l2 - 0.1, Math.sqrt(dx * dx + dy * dy))), a = Math.atan2(dy, dx), q = Math.acos(fra((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    var y1 = ay + Math.sin(a + q) * l1, y2 = ay + Math.sin(a - q) * l1, s = y1 < y2 ? 1 : -1, gx = ax + Math.cos(a + q * s) * l1, gy = s > 0 ? y1 : y2;
    striscia(c, ax, ay, gx, gy, w, col); striscia(c, gx, gy, bx, by, w * 0.82, col);
  }
  /* la mano: un quadrato pallido e quattro dita dritte, troppo lunghe */
  function mano(c, x, y, a, s) {
    c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.fillStyle = PALLIDO; c.fillRect(-0.6, -1.5, 2.6, 3);
    for (var i = 0; i < 4; i++) c.fillRect(1.9, -1.55 + i * 0.84, 3.1 + (i === 1 || i === 2 ? 1.1 : 0), 0.58);
    c.restore();
  }
  /* l'occhio: lo stesso dei frutti e degli alberi. gx: dove guarda (−1…1) */
  function occhio(c, x, y, r, apre, gx, t, seme) {
    if (apre < 0.04) { c.fillStyle = N2; c.fillRect(x - r * 1.2, y - 0.25, r * 2.4, 0.5); return; }
    c.save(); c.beginPath(); c.ellipse(x, y, r * 1.28, r * apre, 0, 0, 6.3); c.fillStyle = CREMA; c.fill(); c.clip();
    c.fillStyle = "#b5433c"; c.fillRect(x - r * 1.1 * gx - r * 0.35, y - r * 0.45, r * 0.55, r * 0.12); c.fillRect(x - r * 1.05 * gx - r * 0.3, y + r * 0.2, r * 0.5, r * 0.12);
    var ox = x + gx * r * 0.42; tondo(c, ox, y, r * 0.56, "#3c2412"); tondo(c, ox, y, r * 0.3, "#000"); c.fillStyle = "#fff"; c.fillRect(ox - r * 0.34, y - r * 0.34, r * 0.2, r * 0.2);
    c.restore();
  }
  /* LA FACCIA: nera e liscia. Due quadratini chiari, un po' troppo lontani e un po' troppo in basso, non dello stesso
     lato. Sotto, le due righe di quello che ha pianto, che gocciolano oltre il mento */
  function faccia(c, x, y, a, r, apre, t, k) {
    c.save(); c.translate(x, y); c.rotate(a);
    var ex = r * 0.47, ey = r * 0.14, L = r * 0.13, D = r * 0.105, col = k >= 0.5 ? "#f0d48a" : "#efe9dc", g = (t * 0.35) % 1;
    c.fillStyle = "#2c2736"; c.fillRect(-ex - 0.55, ey, 1.1, r * 0.98 - ey); c.fillRect(ex - 0.5, ey, 1, r * 0.78 - ey);
    c.fillRect(-ex - 0.55, r * 0.98, 1.1, 1 + g * 4.5); c.fillRect(-ex - 0.55, r * 0.98 + 3 + g * 11, 1.1, 1.6);
    if (apre > 0.02) { c.fillStyle = col; c.fillRect(-ex - L, ey - L * apre, L * 2, L * 2 * apre); c.fillRect(ex - D, ey - D * apre - 0.25, D * 2, D * 2 * apre); }
    c.restore();
  }
  /* l'ala: un ventaglio di strisce appuntite. a0…a1 gli angoli della prima e dell'ultima penna */
  function ala(c, x, y, L, a0, a1, n, occhi, gx, t, chiaro) {
    var i, w = L * 0.17;
    for (i = 0; i < n; i++) { var q = i / (n - 1), a = a0 + (a1 - a0) * q, l = L * (0.62 + 0.38 * Math.sin(Math.PI * (0.18 + q * 0.7))); c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = i % 2 ? N1 : chiaro ? N2 : N0; c.beginPath(); c.moveTo(0, -w * 0.3); c.lineTo(l - w, -w / 2); c.lineTo(l, 0); c.lineTo(l - w, w / 2); c.lineTo(0, w * 0.3); c.closePath(); c.fill(); c.restore(); }
    if (occhi > 0.02) for (i = 0; i < n; i += 1) { var q2 = i / (n - 1), a2 = a0 + (a1 - a0) * q2, l2 = L * (0.62 + 0.38 * Math.sin(Math.PI * (0.18 + q2 * 0.7))) * (i % 2 ? 0.52 : 0.74), chiude = Math.sin(t * 0.7 + i * 2.1) > 0.93 ? 0.03 : 1; occhio(c, x + Math.cos(a2) * l2, y + Math.sin(a2) * l2, w * (i % 3 === 1 ? 0.42 : 0.3), occhi * chiude, gx, t, i); }
  }
  /* l'aureola: un anello d'oro, rotto da una parte */
  function aureola(c, x, y, k, t, lampo) {
    var a = fra((k - 0.4) / 0.6, 0, 1); if (a <= 0 || Math.sin(t * 23) * Math.sin(t * 3.1) > 0.75) return;
    c.save(); c.globalAlpha *= a; c.shadowColor = ORO; c.shadowBlur = 5 + (lampo > 0 ? 20 : 0); c.strokeStyle = ORO; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, 9.5, 2.7, 0, 0.55, 5.75); c.stroke(); c.restore();
  }

  /* il singhiozzo: tre tirate di fiato corte, poi una lunga. −1 … 1 */
  var CICLO = 3.1;
  function singhiozzo(t) { var q = (t % CICLO) / CICLO; return q < 0.36 ? Math.abs(Math.sin(q / 0.36 * Math.PI * 3)) * 0.8 : q < 0.8 ? -Math.sin((q - 0.36) / 0.44 * Math.PI) : 0; }

  /* ---- 1. PIANGE: seduto, le ginocchia al petto, la testa giù. Di spalle a te ---- */
  function piangente(c, b, t, F, filo) {
    var z = b.zitto ? 0 : Math.round(singhiozzo(b.pianto || 0) * 3) / 3, g = Math.floor((b.gira || 0) * 7) / 7, i, K = filo || null;
    var hx = 7.6 - 8.1 * g, hy = -23 + z * 1.2 - 18 * g, ha = 0.55 * (1 - g) - 0.34 * g * (g < 1 ? 1 : 0.8);
    /* le altre mani, dietro: escono dalla schiena */
    if (F.mani > 0.05) for (i = 0; i < 4; i++) {
      var m = Math.min(1, F.mani * 4 - i); if (m <= 0) continue; var car = Math.sin(Math.floor(t * PASSO) / PASSO * 1.2 + i * 1.7), ax = -9 + i * 2.6, ay = -12 - i * 2.8;
      var bx = i < 2 ? hx - 5 + car * 3 + i * 3 : i === 2 ? 12 : -4 + car * 2, by = i < 2 ? hy - 7.6 + Math.abs(car) : i === 2 ? -18.6 : -24; bx = ax + (bx - ax) * m; by = ay + (by - ay) * m;
      arto(c, ax, ay, bx, by, 15 * m + 1, 13 * m + 1, 2.6, K || N2); if (!filo) mano(c, bx, by, i < 2 ? 0.75 + car * 0.25 : i === 2 ? 0.5 : 0.2, 1.05);
    }
    ritaglio(c, [-10, 0, -12.6, -9 - z * 0.4, -9.4, -18.5 + z * 0.6, -2.5, -24.4 + z, 4, -22 + z, 6, -14, 5, 0], K || N1);
    if (!filo) { c.fillStyle = N2; for (i = 0; i < 5; i++) { var q = i / 4; c.save(); c.translate(-11.4 + 8.4 * q * q * q, -5.5 - 17.4 * q + z * q); c.rotate(0.2 + 0.7 * q); c.fillRect(-1.1, -1, 2.2, 2); c.restore(); } }
    striscia(c, -4, -3.4, 9.6, -15.6, 6, K || N1); striscia(c, 9.6, -15.6, 8, -1.4, 5, K || N2); c.fillStyle = K || N0; c.fillRect(5.6, -2.6, 9, 2.6);
    /* l'occhio sulla schiena: si apre quando arrivi, e ti segue */
    if (!filo && F.occhio > 0.02) { c.save(); c.translate(-7.6, -12.6 + z * 0.5); c.rotate(-1.15); c.fillStyle = ROSSO; c.fillRect(-6.4 * F.occhio, -0.45, 12.8 * F.occhio, 0.9); occhio(c, 0, 0, 3.7 * F.occhio, Math.sin(t * 0.8) > 0.97 ? 0.05 : fra(0.12 + (b.riflesso || 0) * 0.95, 0, 1), Math.sin(t * 0.5) * 0.35, t, 0); c.restore(); }
    /* il collo: a pezzi, uno sopra l'altro, tanti quanti ne servono */
    if (g > 0) for (i = 0; i < 6; i++) { var u1 = i / 5; c.fillStyle = K || (i % 2 ? N2 : N1); c.fillRect(-2 + (hx + 1) * u1 * 0.6, -23 + (hy + 7 + 23) * u1 - 1.4, 4, 2.6); }
    tondo(c, hx, hy, 8.4, K || N0);
    /* il braccio stringe la gamba */
    striscia(c, 0, -19.5 + z, 7.4, -8.6, 3.6, K || N2); striscia(c, 7.4, -8.6, 13, -9.4, 3, K || N2);
    if (!filo) { mano(c, 12.4, -9.4, 1.35, 1); if (g > 0) faccia(c, hx, hy, ha, 8.4, fra(((b.gira || 0) - 0.55) / 0.12, 0, 1), t, F.k); }
    F.testa = [hx, hy];
  }

  /* ---- 2. A QUATTRO ZAMPE: le giunture sopra la schiena, la testa rovesciata ---- */
  function carponi(c, b, t, F, filo, A, giu) {
    var corre = b.stato === "caccia" || b.stato === "scappa", f = Math.floor(b.passo * 0.115 * 1.6) / 1.6, i, K = filo || null, molle = corre ? Math.abs(Math.sin(f)) * 1.6 : 0;
    var hx = -10, hy = -6 - 10 * A - molle, sx = 7, sy = -7 - 12 * A - molle * 0.6, L = 12 + 4 * F.lun, tx = 15, ty = sy - 3, ta = Math.PI * F.collo;
    if (giu) { tx = 14.5; ty = -7 + (Math.floor(t * 4) % 2) * 2; }
    var zampe = [[hx, hy, -14, 0], [sx, sy, 13, Math.PI], [hx + 2, hy + 1, -6, Math.PI], [sx - 2, sy + 1, 7, 0]]; for (i = 0; i < Math.round(F.mani * 4); i++) zampe.push([-5 + i * 3, (hy + sy) / 2 - 2, (i - 1.5) * 13, i * 1.7, 1]);
    zampe.forEach(function (p, j) { var fa = f + p[3], q = p[2] + (corre ? Math.cos(fa) * 8.5 : 0), su = corre ? Math.max(0, -Math.sin(fa)) * 5.5 : 0, l = p[4] ? L * 1.5 : L; arto(c, p[0], p[1], q, -1 - su, l, l, p[4] ? 2.6 : 3.4, K || (j % 2 ? N1 : N2)); if (!filo) mano(c, q, -1 - su, 0.15, 1); });
    striscia(c, hx, hy, sx, sy, 8.6, K || N1);
    if (!filo) { for (i = 0; i < 6; i++) { var q = i / 5; c.save(); c.translate(hx + (sx - hx) * q, hy + (sy - hy) * q - 4.4); c.rotate(-0.15); c.fillStyle = N2; c.fillRect(-1.1, -1.1, 2.2, 2.2); c.restore(); } if (F.occhio > 0.02) occhio(c, (hx + sx) / 2, (hy + sy) / 2 - 0.4, 3.4 * F.occhio, 1, Math.sin(t * 2) * 0.6, t, 0); }
    striscia(c, sx, sy, tx, ty, 4, K || N1); tondo(c, tx, ty, 8, K || N0); if (!filo && !giu) faccia(c, tx, ty, ta, 8, 1, t, F.k);
    F.testa = [tx, ty];
  }

  /* ---- 3. IN PIEDI, CON LE ALI: un cappotto lungo che non tocca terra ---- */
  function alato(c, b, t, F, filo) {
    var k = F.k, V = F.vola, hip = -19 - 5 * k, i, K = filo || null, lb = 17 + 9 * k, oy = Math.floor(t * 2) % 2 ? 0.4 : 0, sy = hip - 14 + oy, mx = 12, my = F.annuncia > 0.5 ? sy - lb * 0.62 : sy + lb * 0.86;
    striscia(c, -5, sy, -10, sy + lb * 0.5, 3.2, K || N2); striscia(c, -10, sy + lb * 0.5, -9, sy + lb, 2.7, K || N2);
    var fondo = 2 + V * 9, p = [-5.6, sy - 1.5, 5.6, sy - 1.5, 8, hip + 4]; for (i = 4; i >= -4; i--) p.push(i * 2.3, fondo + (i % 2 ? 5 : 0) + (Math.floor(t * 3 + i) % 2 ? 1 : 0)); p.push(-8, hip + 4); ritaglio(c, p, K || N1);
    if (!filo) { c.fillStyle = ROSSO; c.fillRect(-0.6, sy + 1, 1.2, -sy - 3); }
    striscia(c, 5, sy, 10, (sy + my) / 2 + 2, 3.2, K || N2); striscia(c, 10, (sy + my) / 2 + 2, mx, my, 2.7, K || N2);
    c.fillStyle = K || N2; c.fillRect(-2, sy - 6, 4, 6); tondo(c, 0.4, sy - 12, 7.6, K || N0);
    if (!filo) { mano(c, mx, my, F.annuncia > 0.5 ? -1.45 : 1.45, 1.25); mano(c, -9, sy + lb, 1.5, 1.25); faccia(c, 0.4, sy - 12, 0, 7.6, 1, t, k); }
    F.testa = [0.4, sy - 12];
  }

  /* ---- IL GLITCH -----------------------------------------------
     dodici volte al secondo si tira a sorte com'e' rovinato il nastro:
     fette spostate, i colori che si staccano, blocchi di rumore. E ogni
     tanto, per un fotogramma, e' in piedi e ti guarda */
  function caso(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function quanto(b, t) {
    var base = b.stato === "piange" ? 0.10 + 0.22 * (b.riflesso || 0) : b.stato === "smette" ? 0.16 : b.stato === "caccia" || b.stato === "scappa" ? 0.5 : 0.35;
    return fra(base + (b.gl || 0), 0, 1.5);
  }
  function sagoma(c, b, X, Y, t) {
    var q = Math.floor(t * 12), G = quanto(b, t), n = caso(q + b.x), F = null;
    if (n > 1 - 0.10 * G - 0.012) { F = { stato: b.stato, gira: b.gira, zitto: b.zitto, dir: b.dir, passo: b.passo }; if (b.stato === "piange") { b.stato = "smette"; b.zitto = true; b.gira = 1; } else if (b.stato === "caccia") b.dir = -(b.dir || 1); }   /* il fotogramma sbagliato */
    var salto = G > 0.3 && caso(q * 3 + 1) > 0.93 - 0.05 * G ? (caso(q * 7) - 0.5) * 46 * G : 0; X += salto;
    var strappo = caso(q * 5 + 2) < 0.16 + 0.62 * Math.min(1, G), s = b.s2 || 1, H = (b.h || 40) * 1.5 + 26 * s;
    if (!strappo) figura(c, b, X, Y, t, G, q);
    else {
      /* a fette: ognuna scivola per conto suo */
      var nf = 4 + Math.floor(caso(q * 11) * 4), y0 = Y - H, y = y0, alto = H + 34 * s;
      for (var i = 0; i < nf; i++) { var h = i === nf - 1 ? Y + 34 * s - y : alto / nf * (0.45 + caso(q * 13 + i) * 1.1), sx = caso(q * 17 + i) < 0.55 ? 0 : (caso(q * 19 + i) - 0.5) * (10 + 34 * G) * Math.sqrt(s); if (h <= 0) break; c.save(); c.beginPath(); c.rect(X - 620, i ? y : y - 600, 1240, (i ? h : h + 600) + (i === nf - 1 ? 600 : 0.4)); c.clip(); figura(c, b, X + sx, Y, t, G, q); c.restore(); y += h; }
    }
    /* blocchi di rumore: pezzi di lui rimasti dove non e' piu' */
    c.save(); var m = Math.floor(G * 7 + caso(q) * 2); for (var j = 0; j < m; j++) { c.globalAlpha = Math.max(0, b.alfa) * (0.25 + 0.6 * caso(q * 23 + j)); c.fillStyle = [N0, N0, N2, "#7c1b22", "#2c6d78", PALLIDO][Math.floor(caso(q * 29 + j) * 6)]; c.fillRect(X + (caso(q * 31 + j) - 0.5) * 76 * s, Y - caso(q * 37 + j) * H, (3 + caso(q * 41 + j) * 20) * s, (0.8 + caso(q * 43 + j) * 1.8) * s); } c.restore();
    if (F) { b.stato = F.stato; b.gira = F.gira; b.zitto = F.zitto; b.dir = F.dir; }
  }
  function figura(c, b, X, Y, t, G, q) {
    var g = st.cresce, k = forma(g), s = b.s2 || 1, F = { k: k, occhio: bocca(g), mani: mani(g), ali: ali(k), vola: vola(k), lun: Math.min(1, g / 5), collo: fra((g - 0.6) / 1.2, 0, 1), annuncia: fra((k - 0.7) / 0.3, 0, 1), testa: [0, -26] };
    var piange = b.stato === "piange" || b.stato === "smette", mangia = b.stato === "mangia" || (b.stato === "va" && b.preda), inPiedi = F.ali > 0.45 && !mangia && !piange;
    var trem = 0, i, dir = b.dir || 1;

    c.save();
    c.globalAlpha = Math.max(0, b.alfa);
    /* il buio che si porta dietro: mangia la luce */
    var R = (piange ? 78 : 60) * s + k * 50, gb = c.createRadialGradient(X, Y - 20 * s, 4, X, Y - 20 * s, R);
    gb.addColorStop(0, "rgba(0,0,0,0.5)"); gb.addColorStop(0.55, "rgba(0,0,0,0.3)"); gb.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = gb; c.fillRect(X - R, Y - 20 * s - R, R * 2, R * 2);
    if (b.lampo > 0) {   /* il lampo della trasformazione */
      var lk = Math.min(1, b.lampo), gl = c.createRadialGradient(X, Y - 50 * s, 2, X, Y - 50 * s, 160 * s * lk + 40);
      gl.addColorStop(0, "rgba(255,236,180," + 0.55 * lk + ")"); gl.addColorStop(1, "rgba(255,236,180,0)");
      c.fillStyle = gl; c.fillRect(X - 400, Y - 500, 800, 700);
    }

    /* la pozza: quello che ha pianto. Dentro, il riflesso non piange: sta in piedi, e ti guarda */
    if (piange) {
      var pz = b.pozza || 0, pw = Math.round((13 + 25 * pz) * s / 2) * 2, cx = X + 4 * s * dir;
      c.fillStyle = N0; c.fillRect(cx - pw, Y - 0.5, pw * 2, 3.2 * s); c.fillRect(cx - pw * 0.8, Y + 3 * s, pw * 1.5, 2.6 * s); c.fillRect(cx - pw * 0.45, Y + 5.4 * s, pw * 0.75, 2.4 * s);
      if (b.riflesso > 0.02) {
        c.save(); c.globalAlpha *= b.riflesso * 0.95; c.translate(X, Y + 1.5 * s); c.scale(s * 0.82, s * 0.62);
        var B = "#17141d", B2 = "#211d2a"; ritaglio(c, [-12, 0, 12, 0, 9, 47, -9, 47], "rgba(5,4,8,0.72)");
        c.fillStyle = B; c.fillRect(-4.2, 0, 3.4, 14); c.fillRect(0.8, 0, 3.4, 14); ritaglio(c, [-7, 12, 7, 12, 4.8, 30, -4.8, 30], B2); c.fillRect(-8.4, 5, 2.4, 24); c.fillRect(6, 5, 2.4, 24); tondo(c, 0, 38, 8.2, B);
        c.scale(1, -1); faccia(c, 0, -38, 0, 8.2, 1, t, 0); c.restore();
      }
      /* gli anelli dove cade una lacrima */
      if (!b.zitto) { c.strokeStyle = N2; c.lineWidth = 0.8 * s; for (i = 0; i < 2; i++) { var an = ((b.pianto || 0) * 0.8 + i * 0.5) % 1; c.globalAlpha = Math.max(0, b.alfa) * (1 - an); c.beginPath(); c.ellipse(X + 13 * s * dir, Y + 1.4 * s, (2 + an * 12) * s, (0.4 + an * 1.4) * s, 0, 0, 6.3); c.stroke(); } c.globalAlpha = Math.max(0, b.alfa); }
    }
    if (mangia && b.preda) {
      var pz2 = Math.min(1, b.t / (b.pasto || 15)); c.fillStyle = N0; c.fillRect(X + dir * 14 * s - (10 + 20 * pz2) * s, Y - 1, (20 + 40 * pz2) * s, 3 * s); vittima(c, X + dir * 18 * s, Y, b.preda, pz2);
    }

    c.translate(X + trem, Y - (inPiedi ? F.vola * (16 + Math.sin(t * 2.1) * 4) * s : 0)); c.scale(dir * s, s);
    function posa(filo) { if (piange) piangente(c, b, t, F, filo); else if (inPiedi) alato(c, b, t, F, filo); else carponi(c, b, t, F, filo, mangia ? 0.5 : b.stato === "guarda" ? Math.floor(fra(b.t / 0.5, 0, 1) * 4) / 4 : 1, mangia); }

    /* le ali dietro */
    var batti = Math.round(Math.sin(t * (b.stato === "caccia" ? 5 : 1.6)) * 3) / 3 * (0.05 + 0.13 * F.vola), L = 16 + 32 * F.ali, sg = (b.versoTe || 1) * 0.8;
    if (F.ali > 0.02) {
      if (piange) ala(c, -5, -20, L * 0.78, -2.5 + batti, -3.95, 6, F.ali, sg, t, 1);
      else if (inPiedi) { ala(c, -3, -33, L, -2.2 - batti, -3.55, 7, F.ali, sg, t, 1); ala(c, 3, -33, L, -0.95 + batti, 0.4, 7, F.ali, sg, t, 1); }
      else ala(c, -2, -20, L * 0.85, -2.7 + batti, -1.2 + batti, 6, F.ali, sg, t, 1);
    }
    /* di corsa lascia dietro la sua ombra */
    if (b.stato === "caccia" || b.stato === "scappa") for (i = P.TOCCO_ATTIVO ? 1 : 2; i > 0; i--) { c.save(); c.globalAlpha *= 0.2; c.translate(-i * 9, 0); posa(false); c.restore(); }
    c.save(); c.translate(-0.7, -0.7); posa(FILO); c.restore();   /* un filo di carta più chiara, se no sul nero non si vede */
    /* i colori che si staccano: un rosso di qua, un ciano di la' */
    var ab = (0.5 + 3.6 * G) * (0.4 + caso(q * 47) * 0.9); c.save(); c.globalAlpha *= Math.min(0.85, 0.3 + 0.5 * G); c.globalCompositeOperation = "lighter"; c.translate(-ab, 0); posa("#5a0f16"); c.translate(ab * 2, (caso(q * 53) - 0.5) * G); posa("#0f4048"); c.restore();
    posa(false);
    /* chiuse davanti, come una tenda: fra le penne, gli occhi */
    if (piange && F.ali > 0.02) ala(c, -6, -22, L * 0.62, 0.35 - 0.5 * (b.gira || 0) + batti * 0.4, 1.7 - 0.2 * (b.gira || 0), 5, F.ali, sg, t, 0);
    aureola(c, F.testa[0], F.testa[1] - 12.5, k, t, b.lampo);

    /* le lacrime: quadratini d'inchiostro. Da quando ha le altre mani, metà salgono invece di cadere */
    if (piange && !b.zitto) for (i = 0; i < 4; i++) { var gk = ((b.pianto || 0) * 0.62 + i * 0.27) % 1, su = F.mani > 0.5 && i % 2; c.globalAlpha = Math.max(0, b.alfa) * (su ? 1 - gk : 1); c.fillStyle = "#322c3e"; c.fillRect(su ? 2 + i * 1.5 : 12 + (i % 2) * 1.4, su ? -33 - gk * gk * 26 : -20 + gk * gk * 19, 1.3, 1.9); }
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

  /* IL NOME: solo quando e' completo, una volta per incontro. A fette anche lui */
  var titolo = 0, titoloT = 0;
  function titoloBoss() { if (e && e.titolo) return; if (e) e.titolo = 1; titolo = 4.6; titoloT = 0; P.nota(55, 41, 3.2, 0.13, "sawtooth", 0, 0.05); P.nota(1760, 1640, 2.4, 0.02, "sine", 0.1, 0.4); P.soffio(1.6, 400, 1, 0.12, "lowpass"); }
  function disegnaTitolo(c, VW, VH, dt) {
    if (titolo <= 0) return; titolo -= dt; titoloT += dt;
    var q = Math.floor(titoloT * 14), S = "GABRIELE", px = Math.min(110, VW * 0.13), k = Math.min(1, titoloT * 3) * Math.min(1, titolo * 1.6), y = VH * 0.36, rotto = titoloT < 0.7 || titolo < 0.7 ? 1 : caso(q * 3) > 0.8 ? 0.7 : 0.12, i;
    c.save(); c.textAlign = "center"; c.textBaseline = "middle"; c.font = "bold " + px + "px 'Courier New', Consolas, monospace"; c.globalAlpha = k; c.fillStyle = "rgba(0,0,0,0.55)"; c.fillRect(0, y - px * 0.72, VW, px * 1.44);
    for (i = 0; i < 7; i++) { var h = px * 1.3 / 7, yy = y - px * 0.65 + i * h, sx = (caso(q * 7 + i) - 0.5) * px * 1.5 * rotto * (caso(q * 11 + i) > 0.45 ? 1 : 0.1); c.save(); c.beginPath(); c.rect(0, yy, VW, h + 0.5); c.clip(); c.globalCompositeOperation = "lighter"; var d = 2 + 9 * rotto; c.fillStyle = "#a01620"; c.fillText(S, VW / 2 + sx - d, y); c.fillStyle = "#127080"; c.fillText(S, VW / 2 + sx + d, y); c.globalCompositeOperation = "source-over"; c.fillStyle = CREMA; c.fillText(S, VW / 2 + sx, y); c.restore(); }
    c.restore();
  }
  /* quanto trema il vetro dello schermo (gioco.js): piu' gli sei vicino */
  PG.disturbo = function () { if (!e || !st || e.alfa < 0.2) return 0; var d = Math.abs(u.dxPx(e.x, P.C.x)) / TS; return fra(1 - d / 26, 0, 1) * (e.stato === "piange" ? 0.35 : 0.8) + fra(e.gl || 0, 0, 1) * 0.5; };

  /* il bordo dello schermo che si stringe, e il cuore */
  PG.disegnaHUD = function (c, VW, VH, dt) {
    disegnaTitolo(c, VW, VH, dt);
    if (!e || !st || e.stato === "va" || P.C.morto > 0) return;
    var d = Math.abs(u.dxPx(e.x, P.C.x)) / TS;
    var caccia = e.stato === "caccia" || e.stato === "guarda";
    var lim = caccia ? 34 : e.stato === "smette" ? 26 : 18;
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
    if (!e || !st || e.stato === "va" || e.piange || e.alfa < 0.3) return null;
    var k = forma(st.cresce);
    return { x: e.x, y: e.y, r: (22 + 14 * k + (e.stato === "mangia" ? 0 : 10)) * TS, chi: "Gabriele" };
  };
  /* per le prove nel browser e per il pannello degli eventi */
  PG.lui = function () { return e; };
  PG.stato = function () { return st; };
  /* la camera si avvicina nel silenzio, e resta finché non si è girato */
  PG.primoPiano = function () { return e && e.stato === "smette" ? 1 : e && e.stato === "guarda" ? 0.6 : 0; };
  PG.forma = function () { return st ? forma(st.cresce) : 0; };
  PG.chiama = function () { if (st) { st.t = 0; st.forza = 1; } };
  PG.stadio = function () { return st ? stadio(st.cresce) : 0; };
  /* la prossima mutazione, subito (pannello degli eventi) */
  PG.muta = function () { if (!st) return 0; var q = stadio(st.cresce); for (var i = 0; i < 200 && stadio(st.cresce) === q && q < 4; i++) st.cresce += 0.1; st.cresce += q < 3 ? 0.7 : 0.1; if (!st.visto) st.visto = 1; if (e) { e.s2 = scala(st.cresce); e.res = e.resMax = resistenza(st.cresce); } controllaForma(); return stadio(st.cresce); };
  PG.cresci = function (n) { if (st) { st.cresce += n || 1; controllaForma(); } };
  PG.mangiaOra = function () { if (st) { st.fame = 0; } };
})(typeof window !== "undefined" ? window : globalThis);
