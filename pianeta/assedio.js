/* ============================================================
   IL PIANETA — L'ASSEDIO DI LUCIDUS CITY
   La città si difende da sola. Sotto la strada ci sono due bunker
   militari (citta.js li scava): ne escono i soldati, e quando suona
   la sirena anche i rinforzi e i carri armati. Sui tetti più alti
   girano le torrette.
   · I soldati non ti attaccano: sono della città. Ma se colpisci uno
     di loro (o una torretta, un carro, un operaio) si arrabbiano
     tutti, e ti sparano finché non si calmano.
   · Ogni tanto, se stai in città, suona la sirena: arriva il ragno
     colossale. Cammina su otto zampe, sfonda i palazzi, sputa acido,
     lascia figli. Gli sparano i soldati, le torrette, i carri, e da
     lontano, sull'orizzonte, i carri armati grandi.
   · Quando è finita escono gli operai: con le impalcature rimettono a
     posto, blocco per blocco, quello che il ragno (o una bomba) ha
     buttato giù. Se non sei lì, lavorano lo stesso.
   Sullo sfondo, lontane, camminano le lumache giganti.
   ============================================================ */
(function (root) {
  "use strict";
  var P = root.PIANETA;
  var u = P.u, B = P.B, W = P.W, TS = P.TS, D = B.def;
  var BE = P.BE, FX = P.FX, PR = P.PR, O = P.O, C = P.C;
  var AS = P.AS = {};
  var ST = null;          /* lo stato salvato: stato.assedio */
  var INK = "#0d0b0b";
  AS.registra = false;    /* vero mentre il ragno (o una bomba) rompe la città */

  function citta() { var c = W.citta; return c && c.pronta ? c : null; }
  function txC() { return Math.floor(C.x / TS); }
  /* quanto è lontana una colonna dal coniglio, in blocchi */
  function lontT(x) { return Math.abs(u.dxT(txC(), x)); }
  function inCitta(tx, margine) {
    var c = citta();
    if (!c) return false;
    var x = u.giraT(tx);
    return x >= c.x0 - margine && x < c.x1 + margine;
  }
  function vol(x, v) { var d = Math.abs(u.dxPx(x, C.x)) / TS; return v * Math.max(0, 1 - d / 55); }
  function suono(n, x, v) { var q = vol(x, v); if (q > 0.02) P.snd(n, q); }
  function dici(t) { if (P.G && P.G.dici) P.G.dici(t); }
  function scossa(x, k) { var q = vol(x, k); if (q > 0.5 && P.G && P.G.scossa) P.G.scossa(q); }
  function allarme() { return !!ST && (ST.fase === "sirena" || ST.fase === "attacco"); }
  AS.allarme = allarme;

  /* ============================================================
     CHI C'È: le unità della città e i mostri
     ============================================================ */
  /* i poliziotti del latte sono della città: i soldati non gli sparano */
  function ostile(e) { return e && !e.morto && e.vita > 0 && !e.s.amico && !e.s.neutro && e.specie !== "poliziotto"; }
  function centroY(e) { return e.specie === "colosso" ? e.cy : e.y - e.h / 2; }
  function trova(ruolo, idx) {
    for (var i = 0; i < BE.tutti.length; i++) {
      var e = BE.tutti[i];
      if (e.ruolo === ruolo && e.idx === idx && !e.morto && e.vita > 0) return e;
    }
    return null;
  }
  function conta(ruolo, idx) {
    var n = 0;
    for (var i = 0; i < BE.tutti.length; i++) {
      var e = BE.tutti[i];
      if (e.ruolo === ruolo && (idx == null || e.idx === idx) && !e.morto && e.vita > 0 && !e.vaVia) n++;
    }
    return n;
  }
  /* si vede da qui a lì? (i blocchi pieni fermano lo sguardo) */
  function vede(x0, y0, x1, y1) {
    var dx = u.dxPx(x0, x1), dy = y1 - y0, d = Math.sqrt(dx * dx + dy * dy), n = Math.ceil(d / 12);
    for (var k = 2; k < n - 1; k++) {
      var x = x0 + dx * k / n, y = y0 + dy * k / n;
      if (B.solido(W.fg(Math.floor(u.giraPx(x) / TS), Math.floor(y / TS)))) return false;
    }
    return true;
  }
  function arrabbiato(e) { return e.rabbia > 0; }
  /* il bersaglio: il mostro più vicino che si vede (il ragno colossale
     conta come più vicino: è lui il pericolo); il coniglio solo se
     la città ce l'ha con lui */
  function bersaglio(e, R, ox, oy, cieco) {
    if (arrabbiato(e) && C.morto <= 0 && !C.nascosto) {
      var dxp = u.dxPx(ox, C.x), dyp = (C.y - 26) - oy;
      if (dxp * dxp + dyp * dyp < R * R && (cieco || vede(ox, oy, C.x, C.y - 26))) return { player: true, x: C.x, y: C.y - 26 };
    }
    var best = null, bd = R * R;
    for (var i = 0; i < BE.tutti.length; i++) {
      var h = BE.tutti[i];
      if (!ostile(h)) continue;
      var hy = centroY(h), dx = u.dxPx(ox, h.x), dy = hy - oy, d2 = dx * dx + dy * dy;
      if (h.specie === "colosso") d2 *= 0.4;
      if (d2 >= bd) continue;
      if (!cieco && !vede(ox, oy, h.x, hy)) continue;
      bd = d2; best = h;
    }
    return best ? { e: best, x: best.x, y: centroY(best) } : null;
  }
  function aggiorna(b) {
    if (!b) return null;
    if (b.player) { if (C.morto > 0) return null; b.x = C.x; b.y = C.y - 26; return b; }
    if (!ostile(b.e)) return null;
    b.x = b.e.x; b.y = centroY(b.e);
    return b;
  }
  /* sparare: i colpi della città non toccano la città (bestie.js) */
  function spara(ox, oy, b, o) {
    var dx = u.dxPx(ox, b.x), dy = b.y - oy, d = Math.sqrt(dx * dx + dy * dy) || 1;
    var a = Math.atan2(dy, dx) + (Math.random() - 0.5) * (o.sparpaglia || 0.04) * 2;
    var v = o.vel, T = d / v;
    PR.spara({
      x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.grav ? o.grav * T * 0.5 : 0), grav: o.grav || 0,
      tipo: o.tipo, danno: o.danno, amico: !b.player, citta: 1, zitto: !!o.zitto, botto: o.botto, vita: Math.min(3, T + 0.4)
    });
    suono(o.suono || "sparo", ox, o.forte || 0.32);
  }

  /* ============================================================
     LA RABBIA: chi colpisce la città se la ritrova contro
     ============================================================ */
  function ferito(e, danno, o) {
    if (o.daCitta || o.citta) return true;
    provoca(e);
    return true;
  }
  function provoca(e) {
    if (!ST) return;
    var prima = ST.ira > 0;
    ST.ira = 45;
    for (var i = 0; i < BE.tutti.length; i++) {
      var q = BE.tutti[i];
      if (q.s.citta && !q.s.innocuo && Math.abs(u.dxPx(q.x, e.x)) < 55 * TS) { q.rabbia = 45; q.mira = null; q.tCerca = 0; }
    }
    if (!prima) dici("hai colpito la città: adesso i soldati sparano a te");
  }
  function muoreUnita(e) {
    FX.fumo(e.x, e.y - e.h / 2, e.specie === "carro" ? 14 : 5);
    if (e.specie === "torretta" || e.specie === "carro") {
      FX.botto(e.x, e.y - e.h / 2, 2);
      if (e.specie === "torretta" && ST) { ST.rotte[e.chiave] = 1; ST.ferite.push([u.giraT(Math.floor(e.x / TS)), Math.floor(e.y / TS), "torretta", e.chiave]); ST.calma = 0; }
    }
  }

  /* ============================================================
     IL SOLDATO
     ============================================================ */
  /* le voci dei soldati (una alla volta, non tutti insieme) */
  var tVoce = 0;
  var VOCI = {
    fuoco: ["fuoco!", "mirate agli occhi!", "tenete la linea!", "ricarico!", "copritemi!", "ancora!"],
    paura: ["indietro!", "è troppo grande!", "via, via!", "le zampe!", "si salvi chi può!"],
    ritirata: ["ritirata!", "sono ferito!", "al bunker!", "non ce la faccio!"],
    bloccato: ["di qui non si passa", "aggiriamo!", "tengo la posizione"]
  };
  function voce(e, tipo, p) {
    if (tVoce > P.tempo || Math.random() > (p == null ? 1 : p)) return;
    if (Math.abs(u.dxPx(e.x, C.x)) > 40 * TS) return;
    tVoce = P.tempo + 1.6 + Math.random() * 1.5;
    var L = VOCI[tipo];
    FX.parla(e, L[Math.floor(Math.random() * L.length)], 1.8);
  }
  /* bloccato contro un muro: prima si salta, poi (se si insegue
     qualcuno) si tiene la posizione e si spara da lì, se no si gira e
     si prova dall'altra parte */
  function sblocca(e, dt, vuole) {
    if (e.aggira > 0) { e.aggira -= dt; return e.aggiraDir; }
    if (e.tieni > 0) { e.tieni -= dt; return 0; }
    if (vuole && Math.abs(e.vx) < 12 && !e.aria) e.incaglio = (e.incaglio || 0) + dt; else e.incaglio = Math.max(0, (e.incaglio || 0) - dt * 2);
    if (e.incaglio > 0.35 && !e.aria) e.vy = -560;
    if (e.incaglio > 1.6) {
      e.incaglio = 0;
      if (e.mira) { e.tieni = 2.5 + Math.random() * 2; voce(e, "bloccato", 0.4); return 0; }
      e.aggira = 2 + Math.random() * 1.5; e.aggiraDir = -vuole; voce(e, "bloccato", 0.4);
      return e.aggiraDir;
    }
    return vuole;
  }
  function pensaSoldato(e, dt) {
    if (e.rabbia > 0) e.rabbia -= dt;
    e.cad = (e.cad || 0) - dt; e.lampo = Math.max(0, (e.lampo || 0) - dt); e.tCerca = (e.tCerca || 0) - dt;
    var ox = e.x, oy = e.y - 34, vuole = 0;
    /* ferito grave: ha paura, torna al bunker (e lì si cura) */
    if (!e.ritirata && e.vita < e.vitaMax * 0.3) { e.ritirata = 1; e.vaVia = e.casa; e.mira = null; voce(e, "ritirata"); }
    if (e.tCerca <= 0 && !e.ritirata) { e.tCerca = 0.3 + Math.random() * 0.15; e.mira = bersaglio(e, 26 * TS, ox, oy); }
    var b = e.mira = e.ritirata ? null : aggiorna(e.mira);
    /* troppo vicino alle zampe del ragno colossale: si scappa, poi si torna a sparare */
    var rc = AS.colosso;
    if (rc && !rc.morto && !e.ritirata && Math.abs(u.dxPx(e.x, rc.x)) < 8 * TS) {
      e.dir = u.dxPx(rc.x, e.x) >= 0 ? 1 : -1;
      voce(e, "paura", 0.5);
      e.vx += (e.dir * e.s.vel * 1.35 - e.vx) * Math.min(1, dt * 8);
      e.vx = sblocca(e, dt, e.dir) * Math.abs(e.vx);
      e.ang = b ? Math.atan2(b.y - oy, u.dxPx(e.x, b.x)) : (e.dir > 0 ? 0.15 : Math.PI - 0.15);
      BE.muovi(e, dt);
      e.passo = (e.passo || 0) + Math.abs(e.vx) * dt;
      return;
    }
    if (e.ruolo === "rinforzo" && !allarme() && !b && e.vaVia == null) e.vaVia = e.casa;
    if (b) {
      var dx = u.dxPx(e.x, b.x), ad = Math.abs(dx);
      e.dir = dx >= 0 ? 1 : -1;
      e.ang = Math.atan2(b.y - oy, dx);
      var lontano = b.e && b.e.specie === "colosso" ? 16 * TS : 12 * TS;
      if (ad > lontano) vuole = e.dir; else if (ad < 4 * TS) vuole = -e.dir;
      if (e.cad <= 0) {
        spara(ox + Math.cos(e.ang) * 16, oy + Math.sin(e.ang) * 16, b, { vel: 950, tipo: "tracciante", danno: b.player ? 6 : 6, sparpaglia: 0.05, zitto: !b.player });
        e.lampo = 0.06; e.raffica = (e.raffica || 0) + 1;
        if (e.raffica === 1) voce(e, "fuoco", 0.15);
        if (e.raffica >= 3) { e.raffica = 0; e.cad = 0.8 + Math.random() * 0.7; } else e.cad = 0.12;
      }
    } else {
      var casa = e.casa;
      /* col ragno in città i soldati gli vanno incontro */
      if (AS.colosso && !AS.colosso.morto && !e.vaVia && Math.abs(u.dxPx(e.x, AS.colosso.x)) < 70 * TS) {
        var lato = u.dxPx(AS.colosso.x, e.x) >= 0 ? 1 : -1;
        casa = AS.colosso.x + lato * 15 * TS;
      } else if (e.ruolo === "rinforzo" && allarme() && e.vaVia == null && inCitta(txC(), 0)) {
        /* suona la sirena: i rinforzi vengono dove sei tu, a difendere la strada */
        casa = C.x + (e.seme > 500 ? 1 : -1) * (5 + e.seme % 5) * TS;
      }
      if (e.vaVia != null) {
        var dv = u.dxPx(e.x, e.vaVia);
        if (Math.abs(dv) < 12) { FX.fumo(e.x, e.y - 20, 3); e.morto = true; return; }
        vuole = dv > 0 ? 1 : -1;
        if (e.ritirata) e.dir = vuole;
      } else {
        var dh = u.dxPx(e.x, casa);
        if (Math.abs(dh) > 5 * TS) vuole = dh > 0 ? 1 : -1;
        else {
          e.pausa = (e.pausa || 0) - dt;
          if (e.pausa <= 0) { e.pausa = 2 + Math.random() * 3; e.gira = Math.random() < 0.45 ? 0 : (Math.random() < 0.5 ? -1 : 1); }
          vuole = e.gira || 0;
        }
      }
      if (vuole) e.dir = vuole;
      e.ang = e.dir > 0 ? 0.15 : Math.PI - 0.15;
    }
    var vel = e.s.vel * (e.ritirata ? 1.15 : b ? 0.8 : vuole && Math.abs(u.dxPx(e.x, e.casa)) > 5 * TS ? 1 : 0.4);
    vuole = sblocca(e, dt, vuole);
    e.vx += (vuole * vel - e.vx) * Math.min(1, dt * 8);
    BE.muovi(e, dt);
    e.passo = (e.passo || 0) + Math.abs(e.vx) * dt;
  }

  /* ============================================================
     LA TORRETTA (sul tetto: non si muove, gira)
     ============================================================ */
  function pensaTorretta(e, dt) {
    if (e.rabbia > 0) e.rabbia -= dt;
    e.cad = (e.cad || 0) - dt; e.lampo = Math.max(0, (e.lampo || 0) - dt); e.tCerca = (e.tCerca || 0) - dt;
    e.vx = 0; e.vy = 0;
    var ox = e.x, oy = e.y - 18;
    if (e.tCerca <= 0) { e.tCerca = 0.35; e.mira = bersaglio(e, 34 * TS, ox, oy); }
    var b = e.mira = aggiorna(e.mira);
    var vuole = b ? Math.atan2(b.y - oy, u.dxPx(ox, b.x)) : -Math.PI / 2 + Math.sin(e.t * 0.45 + e.idx) * 1.1;
    var diff = Math.atan2(Math.sin(vuole - e.ang), Math.cos(vuole - e.ang));
    e.ang += u.fra(diff, -4 * dt, 4 * dt);
    if (b && Math.abs(diff) < 0.18 && e.cad <= 0) {
      e.canna = 1 - (e.canna || 0);
      var px = ox + Math.cos(e.ang) * 18, py = oy + Math.sin(e.ang) * 18 + (e.canna ? 2.5 : -2.5);
      spara(px, py, b, { vel: 1200, tipo: "tracciante", danno: b.player ? 5 : 7, sparpaglia: 0.03, zitto: !b.player, forte: 0.26 });
      e.cad = 0.17; e.lampo = 0.05;
    }
  }

  /* ============================================================
     IL CARRO ARMATO (esce dal bunker quando c'è l'allarme)
     ============================================================ */
  function pensaCarro(e, dt) {
    if (e.rabbia > 0) e.rabbia -= dt;
    e.cad = (e.cad || 1) - dt; e.rinculo = Math.max(0, (e.rinculo || 0) - dt * 3); e.tCerca = (e.tCerca || 0) - dt;
    var ox = e.x, oy = e.y - 30, vuole = 0;
    if (e.tCerca <= 0) { e.tCerca = 0.6; e.mira = bersaglio(e, 48 * TS, ox, oy, true); }
    var b = e.mira = aggiorna(e.mira);
    if (!allarme() && !b && e.vaVia == null) e.vaVia = e.casa;
    if (b) {
      var dx = u.dxPx(e.x, b.x), ad = Math.abs(dx);
      e.dir = dx >= 0 ? 1 : -1;
      if (ad > 24 * TS) vuole = e.dir; else if (ad < 10 * TS) vuole = -e.dir;
      var a = Math.atan2(b.y - oy, dx);
      /* la torretta non punta sotto l'orizzonte */
      if (a > 0.15 && a < Math.PI - 0.15) a = Math.cos(a) >= 0 ? 0.15 : Math.PI - 0.15;
      var dd = Math.atan2(Math.sin(a - e.ang), Math.cos(a - e.ang));
      e.ang += u.fra(dd, -1.5 * dt, 1.5 * dt);
      if (e.cad <= 0 && Math.abs(dd) < 0.12) {
        spara(ox + Math.cos(e.ang) * 44, oy + Math.sin(e.ang) * 44, b, { vel: 720, grav: 300, tipo: "granata", danno: b.player ? 18 : 45, botto: 2, suono: "boom", forte: 0.35, sparpaglia: 0.02 });
        FX.fumo(ox + Math.cos(e.ang) * 46, oy + Math.sin(e.ang) * 46, 4);
        e.cad = 2.4 + Math.random() * 0.8; e.rinculo = 1;
      }
    } else if (e.vaVia != null) {
      var dv = u.dxPx(e.x, e.vaVia);
      if (Math.abs(dv) < 16) { FX.fumo(e.x, e.y - 20, 8); e.morto = true; return; }
      vuole = dv > 0 ? 1 : -1; e.dir = vuole;
    } else if (AS.colosso && !AS.colosso.morto) {
      var dc = u.dxPx(e.x, AS.colosso.x);
      if (Math.abs(dc) > 22 * TS) { vuole = dc > 0 ? 1 : -1; e.dir = vuole; }
    }
    if (!b) { var a0 = e.dir > 0 ? -0.25 : -Math.PI + 0.25; e.ang += u.fra(Math.atan2(Math.sin(a0 - e.ang), Math.cos(a0 - e.ang)), -dt, dt); }
    e.vx += (vuole * e.s.vel - e.vx) * Math.min(1, dt * 3);
    BE.muovi(e, dt);
    e.passo = (e.passo || 0) + e.vx * dt;
    if (Math.abs(e.vx) > 10 && Math.random() < dt * 6) FX.polvere(e.x - e.dir * 30, e.y - 4, "#8a8070", 1);
  }

  /* ============================================================
     L'OPERAIO: rimette a posto la città
     ============================================================ */
  function sopraConiglio(x, y) {
    var X = x * TS, Y = y * TS;
    return Math.abs(u.dxPx(X + TS / 2, C.x)) < TS / 2 + 10 && Y < C.y && Y + TS > C.y - 48;
  }
  function riparaUno(f) {
    if (f[2] === "torretta") { delete ST.rotte[f[3]]; return true; }
    if (W.fg(f[0], f[1])) return true;          /* c'è già qualcosa: lo si lascia */
    if (sopraConiglio(f[0], f[1])) return false;
    /* non si mura nessuno: se c'è qualcuno (non un operaio) si aspetta */
    var X0 = f[0] * TS, Y0 = f[1] * TS;
    for (var i = 0; i < BE.tutti.length; i++) {
      var q = BE.tutti[i];
      if (q.specie === "operaio" || q.morto || q.vita <= 0 || q.specie === "colosso") continue;
      if (u.dxPx(q.x, X0 + TS) > -q.w && u.dxPx(q.x, X0) < q.w && Y0 < q.y && Y0 + TS > q.y - q.h) return false;
    }
    W.ripara(f[0], f[1], f[2]);
    return true;
  }
  /* il mostro più vicino all'operaio (l'operaio non è armato: scappa) */
  function minaccia(e, R) {
    var best = null, bd = R;
    for (var i = 0; i < BE.tutti.length; i++) {
      var h = BE.tutti[i];
      if (!ostile(h)) continue;
      var d = Math.abs(u.dxPx(e.x, h.x)) - (h.specie === "colosso" ? 6 * TS : 0);
      if (d < bd && Math.abs(centroY(h) - (e.y - 20)) < 8 * TS) { bd = d; best = h; }
    }
    return best;
  }
  function pensaOperaio(e, dt) {
    e.tLav = (e.tLav || 0) - dt;
    e.lavora = false;
    var vuole = 0;
    var mm = minaccia(e, 9 * TS);
    if (mm) {
      e.dir = u.dxPx(mm.x, e.x) >= 0 ? 1 : -1;
      if (!e.scappa) { e.scappa = 1; FX.parla(e, ["aiuto!", "un mostro!", "via!", "soldati!"][Math.floor(Math.random() * 4)], 1.6); }
      e.vx += (sblocca(e, dt, e.dir) * e.s.vel * 1.4 - e.vx) * Math.min(1, dt * 8);
      BE.muovi(e, dt);
      e.passo = (e.passo || 0) + Math.abs(e.vx) * dt;
      return;
    }
    e.scappa = 0;
    if (e.vaVia == null) {
      if (!ST || !ST.ferite.length || allarme()) e.vaVia = e.casa;
      else {
        /* il cantiere: il pezzo rotto più vicino */
        if (e.cantiere == null || e.tCant <= 0) {
          var best = null, bd = 1e9;
          for (var i = 0; i < ST.ferite.length; i++) {
            var d = Math.abs(u.dxPx(e.x, ST.ferite[i][0] * TS + TS / 2));
            if (d < bd) { bd = d; best = ST.ferite[i]; }
          }
          e.cantiere = best ? best[0] : null; e.tCant = 4;
        }
        e.tCant -= dt;
        if (e.cantiere != null) {
          var dx = u.dxPx(e.x, e.cantiere * TS + TS / 2 + (e.idx % 2 ? 30 : -30));
          /* bloccato da un muro (o fermo da un po') ma vicino: si lavora da qui, sull'impalcatura */
          if (Math.abs(e.vx) < 6) e.fermo = (e.fermo || 0) + dt; else e.fermo = 0;
          var bloccato = (e.fermo > 1.2 || e.muro) && Math.abs(dx) < 12 * TS;
          if (Math.abs(dx) > 1.5 * TS && !bloccato) { vuole = dx > 0 ? 1 : -1; e.dir = vuole; if (e.fermo > 0.6 && !e.aria) e.vy = -560; }
          else {
            e.lavora = true;
            e.dir = u.dxPx(e.x, e.cantiere * TS + TS / 2) >= 0 ? 1 : -1;
            if (e.tLav <= 0) {
              /* il più basso fra quelli vicini: si costruisce dal basso */
              var k = -1, ky = -1;
              for (i = 0; i < ST.ferite.length; i++) {
                var f = ST.ferite[i];
                if (Math.abs(u.dxT(f[0], e.cantiere)) <= 4 && f[1] > ky) { ky = f[1]; k = i; }
              }
              if (k < 0) { e.cantiere = null; e.fermo = 0; }
              else {
                var fz = ST.ferite[k];
                if (riparaUno(fz)) {
                  ST.ferite.splice(k, 1);
                  e.impY = Math.min(e.impY || 1e9, fz[1]);
                  var bx = fz[0] * TS + TS / 2, by = fz[1] * TS + TS / 2;
                  FX.scintille(bx, by, "#ffd890", 3);
                  suono("posa", bx, 0.5);
                  e.colpoT = 0.15;
                }
                e.tLav = fz[2] === "torretta" ? 3 : 0.3;
              }
            }
          }
        }
      }
    }
    if (!e.lavora) e.impY = null;
    if (e.vaVia != null) {
      var dv = u.dxPx(e.x, e.vaVia);
      if (Math.abs(dv) < 12) { FX.fumo(e.x, e.y - 20, 3); e.morto = true; return; }
      vuole = dv > 0 ? 1 : -1; e.dir = vuole;
    }
    if (!e.lavora) vuole = sblocca(e, dt, vuole);
    e.vx += (vuole * e.s.vel - e.vx) * Math.min(1, dt * 8);
    BE.muovi(e, dt);
    e.passo = (e.passo || 0) + Math.abs(e.vx) * dt;
  }

  /* la colonna di strada più vicina (fuori dai palazzi) */
  function strada(c, tx) {
    for (var d = 0; d < 40; d++) for (var s = -1; s <= 1; s += 2) {
      var x = u.giraT(tx + s * d), k = u.dxT(c.x0, x);
      if (k < 0 || k >= c.b.w || c.edificio[k] < 0) return x;
    }
    return tx;
  }
  /* il ragno colossale pesta chi non è scappato in tempo */
  function pesta(e) {
    if (!P.GE || !P.GE.corpi) return;
    var cc = P.GE.corpi();
    for (var i = cc.length - 1; i >= 0; i--) {
      var q = cc[i];
      /* in strada sotto le zampe, o dentro il palazzo che crolla */
      if (q.morto || Math.abs(u.dxPx(e.x, q.x)) > (q.pal >= 0 ? 2.5 : 3.5) * TS) continue;
      if (q.pal >= 0 && B.solido(W.fg(Math.floor(q.x / TS), Math.floor(q.y / TS))) && W.fg(Math.floor(q.x / TS), Math.floor(q.y / TS) - 3)) continue;
      cc.splice(i, 1);
      if (q.p && P.SE && P.SE.portaVia) P.SE.portaVia(q.p.id);
      FX.sangue(q.x, q.y - 20, 14);
      if (lontT(Math.floor(q.x / TS)) < 40 && q.p) dici((q.pal >= 0 ? "il palazzo è crollato su " : "il ragno colossale ha schiacciato ") + q.p.nome + (q.p.cognome ? " " + q.p.cognome : "") + ".");
    }
  }

  /* ============================================================
     IL RAGNO COLOSSALE
     ============================================================ */
  var L1 = 112, L2 = 132;
  function suolo(x, yDa, yMax) {
    var tx = Math.floor(u.giraPx(x) / TS);
    for (var ty = Math.floor(yDa / TS); ty < Math.floor(yDa / TS) + 30; ty++) {
      var id = W.fg(tx, ty);
      if (id && D[id].s === 1) return Math.min(ty * TS, yMax);
    }
    return yMax;
  }
  function nuoveGambe(e) {
    e.gambe = [];
    for (var i = 0; i < 8; i++) {
      var sd = i < 4 ? -1 : 1, r = i % 4, x = e.x + sd * (70 + r * 42);
      e.gambe.push({ sd: sd, r: r, gr: (r + (sd > 0 ? 1 : 0)) % 2, x: x, y: suolo(x, e.cy + 20, e.y), k: -1 });
    }
  }
  function passoGambe(e, dt) {
    var aria = [0, 0];
    e.gambe.forEach(function (g) { if (g.k >= 0) aria[g.gr]++; });
    e.gambe.forEach(function (g) {
      var mx = e.x + g.sd * (70 + g.r * 42) + (e.vx > 0 ? 1 : e.vx < 0 ? -1 : 0) * 34;
      if (g.k < 0) {
        if (Math.abs(u.dxPx(g.x, mx)) > 48 && !aria[1 - g.gr]) {
          g.k = 0; g.x0 = g.x; g.y0 = g.y; g.x1 = mx; g.y1 = suolo(mx, e.cy + 20, e.y); aria[g.gr]++;
        }
        return;
      }
      g.k += dt * 4.2;
      if (g.k >= 1) {
        g.k = -1; g.x = u.giraPx(g.x1); g.y = g.y1;
        pestata(e, g);
        return;
      }
      g.x = g.x0 + u.dxPx(g.x0, g.x1) * g.k;
      g.y = g.y0 + (g.y1 - g.y0) * g.k - Math.sin(g.k * Math.PI) * 46;
    });
  }
  /* la zampa giù: un buco, la polvere, e guai a chi c'era sotto */
  function pestata(e, g) {
    var tx = Math.floor(g.x / TS), ty = Math.floor((g.y + 2) / TS);
    if (Math.random() < 0.55) {
      AS.registra = true;
      rompi(tx, ty); if (Math.random() < 0.5) rompi(tx + (Math.random() < 0.5 ? -1 : 1), ty);
      AS.registra = false;
    }
    FX.polvere(g.x, g.y, "#9a9080", 6);
    suono("atterra", g.x, 0.9);
    scossa(g.x, 3);
    if (C.morto <= 0 && Math.abs(u.dxPx(g.x, C.x)) < 30 && Math.abs(g.y - C.y) < 40) C.ferisci(16, g.x, 320, "colosso");
    for (var i = 0; i < BE.tutti.length; i++) {
      var q = BE.tutti[i];
      if (q.s.citta && Math.abs(u.dxPx(g.x, q.x)) < q.w + 18 && Math.abs(g.y - q.y) < 40) BE.ferisci(q, 30, g.x, 260, false, { daCitta: 1 });
    }
  }
  /* rompere un blocco della città: va giù in macerie */
  var macerie = [];
  function rompi(x, y) {
    var id = W.fg(x, y);
    if (!id) return false;
    var d = D[id];
    if (d.liv >= 99 || id === 27 || (d.usa && d.usa !== "porta" && d.usa !== "armadio" && d.usa !== "letto")) return false;
    W.togli(x, y, 0);
    if (macerie.length < 260) macerie.push({ x: x * TS + TS / 2, y: y * TS + TS / 2, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 260, col: d.c1 || "#7a746a", r: 3 + Math.random() * 4, a: Math.random() * 6, va: (Math.random() - 0.5) * 12, t: 0 });
    return true;
  }
  function demolisci(e) {
    var cx = Math.floor(e.cx / TS), cy = Math.floor(e.cy / TS), rx = 5, ry = 4, n = 0;
    AS.registra = true;
    for (var dx = -rx; dx <= rx && n < 60; dx++) {
      var colpita = false;
      for (var dy = -ry; dy <= ry; dy++) {
        if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) > 1.05) continue;
        if (rompi(cx + dx, cy + dy)) { n++; colpita = true; }
      }
      /* a volte quello che stava sopra viene giù tutto */
      if (colpita && Math.random() < 0.35) {
        var vuoti = 0;
        for (var y = cy - ry - 1; y > cy - ry - 45 && vuoti < 3 && n < 60; y--) {
          if (rompi(cx + dx, y)) { n++; vuoti = 0; } else if (!W.fg(cx + dx, y)) vuoti++;
        }
      }
    }
    AS.registra = false;
    if (n) { suono("rompi", e.cx, 1); scossa(e.cx, Math.min(6, 1 + n * 0.15)); if (n > 6) FX.polvere(e.cx, e.cy + 40, "#8a8478", 6); }
  }
  var sputi = [];
  function sputa(e) {
    var hx = e.cx, hy = e.cy + 44, b = null;
    if (C.morto <= 0 && !C.nascosto && Math.abs(u.dxPx(e.x, C.x)) < 34 * TS && Math.random() < 0.6) b = { x: C.x, y: C.y - 26, player: true };
    else {
      var bd = 34 * TS;
      for (var i = 0; i < BE.tutti.length; i++) {
        var q = BE.tutti[i];
        if (!q.s.citta || q.vita <= 0 || q.s.innocuo) continue;
        var d = Math.abs(u.dxPx(hx, q.x));
        if (d < bd) { bd = d; b = { x: q.x, y: q.y - q.h / 2 }; }
      }
    }
    if (!b) return;
    var dx = u.dxPx(hx, b.x), dy = b.y - hy, d2 = Math.sqrt(dx * dx + dy * dy) || 1, v = 520, g = 500, T = d2 / v, a = Math.atan2(dy, dx);
    var vx = Math.cos(a) * v, vy = Math.sin(a) * v - g * T * 0.5;
    if (b.player) PR.spara({ x: hx, y: hy, vx: vx, vy: vy, grav: g, tipo: "acido", danno: 12, amico: false, vita: 3, rallenta: 1 });
    else sputi.push({ x: hx, y: hy, vx: vx, vy: vy, t: 0 });
    suono("acqua", hx, 1);
  }
  function pensaColosso(e, dt) {
    e.tVita = (e.tVita || 0) + dt;
    if (!e.gambe) nuoveGambe(e);
    var dP = u.dxPx(e.x, C.x), lontP = Math.abs(dP);
    if (e.tVita > 150 && !e.fugge) { e.fugge = true; e.dirX = dP > 0 ? -1 : 1; dici("il ragno colossale se ne va"); }
    var dir = e.dirX;
    if (!e.fugge && C.morto <= 0 && lontP < 24 * TS) dir = dP > 0 ? 1 : -1;
    e.sosta = (e.sosta == null ? -6 : e.sosta) - dt;
    if (e.sosta < -10) e.sosta = 3.5;
    var vel = e.sosta > 0 && !e.fugge ? 0 : e.s.vel * (e.lento > 0 ? 0.5 : 1) * (e.fugge ? 1.7 : 1);
    if (lontP < 6 * TS && !e.fugge) vel *= 0.35;
    e.vx = dir * vel;
    e.x = u.giraPx(e.x + e.vx * dt);
    var g = W.alto[u.giraT(Math.floor(e.x / TS))] * TS;
    e.y += (g - e.y) * Math.min(1, dt * 2);
    e.cx = e.x + Math.sin(e.t * 0.9) * 6;
    e.cy = e.y - 150 + Math.sin(e.t * 2.2) * 5 + (e.sosta > 0 ? 14 : 0);
    passoGambe(e, dt);
    e.tRompi = (e.tRompi || 0) - dt;
    if (e.tRompi <= 0) { e.tRompi = e.sosta > 0 ? 0.08 : 0.13; demolisci(e); pesta(e); }
    e.tSputo = (e.tSputo == null ? 2 : e.tSputo) - dt;
    if (e.tSputo <= 0) { e.tSputo = 2.4 + Math.random() * 1.2; sputa(e); }
    e.tFigli = (e.tFigli == null ? 6 : e.tFigli) - dt;
    if (e.tFigli <= 0) {
      e.tFigli = 9 + Math.random() * 4;
      var nf = 0;
      BE.tutti.forEach(function (q) { if (q.specie === "figlio" && q.vita > 0) nf++; });
      for (var k = 0; k < 2 && nf + k < 6; k++) BE.nasce("figlio", e.cx + (Math.random() - 0.5) * 80, e.cy + 60, { assalto: 1 });
    }
    e.tUrlo = (e.tUrlo == null ? 1 : e.tUrlo) - dt;
    if (e.tUrlo <= 0) { e.tUrlo = 6 + Math.random() * 4; suono("ragno", e.cx, 1.4); }
    W.LUCE.dinamiche.push({ x: e.cx, y: e.cy + 20, v: 0.8 });
    if (e.fugge && lontP > 46 * TS) { e.morto = true; e.vita = 0; finisci("fuggito"); }
  }
  function contattoColosso(e) {
    var dx = u.dxPx(e.cx, C.x) / 88, dy = ((C.y - 23) - (e.cy - 12)) / 78;
    return dx * dx + dy * dy < 1;
  }
  function muoreColosso(e) {
    for (var k = 0; k < 10; k++) FX.botto(e.cx + (Math.random() - 0.5) * 160, e.cy + (Math.random() - 0.5) * 100, 2);
    FX.sangue(e.cx, e.cy, 30);
    BE.cadi(e.cx - 40, e.cy, O.arma("cannone", 4, 2));
    BE.cadi(e.cx + 40, e.cy, O.arma(Math.random() < 0.5 ? "falce" : "sputatela", 4, 1));
    BE.cadi(e.cx, e.cy, { id: "seta", n: 30 });
    BE.cadi(e.cx, e.cy, { id: "occhio", n: 15 });
    BE.cadi(e.cx, e.cy, { id: "ferro", n: 20 });
    BE.cadi(e.cx, e.cy, { id: "cuore di cera", n: 2 });
    if (P.G && P.G.scossa) P.G.scossa(18);
    finisci("morto");
  }

  /* ============================================================
     LE SPECIE NUOVE
     ============================================================ */
  var S = BE.SPECIE;
  S.soldato = { nome: "soldato", vita: 70, danno: 10, w: 9, h: 46, vel: 110, kb: 200, giro: 600, neutro: 1, citta: 1,
    cadono: [["ferro", 1, 2, 0.4]], pensa: pensaSoldato, disegna: disegnaSoldato, ferito: ferito, muore: muoreUnita };
  S.torretta = { nome: "torretta della città", vita: 260, danno: 0, w: 13, h: 24, vel: 0, vola: 1, kb: 0, giro: 800, neutro: 1, citta: 1, pesante: 1, innocuo: 1,
    cadono: [["ferro", 2, 5, 1]], pensa: pensaTorretta, disegna: disegnaTorretta, ferito: ferito, muore: muoreUnita };
  S.carro = { nome: "carro armato", vita: 700, danno: 14, w: 36, h: 34, vel: 62, kb: 0, giro: 900, neutro: 1, citta: 1, pesante: 1,
    cadono: [["ferro", 6, 12, 1], ["lamiera", 3, 6, 1]], pensa: pensaCarro, disegna: disegnaCarro, ferito: ferito, muore: muoreUnita };
  S.operaio = { nome: "operaio", vita: 40, danno: 0, w: 9, h: 46, vel: 90, kb: 200, giro: 600, neutro: 1, citta: 1, innocuo: 1,
    cadono: [], pensa: pensaOperaio, disegna: disegnaOperaio, ferito: ferito, muore: muoreUnita };
  S.colosso = { nome: "il ragno colossale", vita: 6000, danno: 18, w: 80, h: 245, vel: 42, kb: 420, giro: 3000, pesante: 1, resta: 1, senzaBarra: 1,
    cadono: [], pensa: pensaColosso, disegna: disegnaColosso, contatto: contattoColosso, muore: muoreColosso };

  /* ============================================================
     CHI STA DI GUARDIA: le unità nascono vicino al coniglio
     ============================================================ */
  function esce(specie, bk, i, ruolo, casa, o) {
    var e = BE.nasce(specie, bk.x * TS + TS / 2, bk.y * TS, { ruolo: ruolo, idx: i, casa: casa, rabbia: ST.ira > 0 ? ST.ira : 0, ang: 0, dir: Math.random() < 0.5 ? -1 : 1 });
    if (o) for (var k in o) e[k] = o[k];
    FX.fumo(e.x, e.y - 10, 3);
    return e;
  }
  function presidio(c, dt) {
    AS.tPres = (AS.tPres || 0) - dt;
    if (AS.tPres > 0) return;
    AS.tPres = 1.1;
    c.torrette.forEach(function (tp, i) {
      var ch = c.b.id + i;
      if (ST.rotte[ch] || lontT(tp.x) > 80) return;
      if (!trova("torretta", i)) BE.nasce("torretta", tp.x * TS + TS / 2, tp.y * TS, { ruolo: "torretta", idx: i, chiave: ch, ang: -Math.PI / 2, rabbia: ST.ira > 0 ? ST.ira : 0 });
    });
    var usciti = false;
    c.bunker.forEach(function (bk, i) {
      if (lontT(bk.x) > 80) return;
      var casaPx = bk.x * TS + TS / 2;
      for (var k = conta("guardia", i); k < 2; k++) esce("soldato", bk, i, "guardia", casaPx + (k ? 4 : -4) * TS);
      if (allarme() && conta("rinforzo", i) < 4) { esce("soldato", bk, i, "rinforzo", casaPx); usciti = true; }
      if (ST.fase === "attacco" && !ST.carri[i] && lontT(bk.x) < 70) { ST.carri[i] = 1; esce("carro", bk, i, "carro", casaPx, { ang: -0.3 }); usciti = true; }
    });
    /* i bunker sono lontani: i rinforzi arrivano di corsa per la strada,
       dalla parte del bunker più vicino */
    if (allarme() && inCitta(txC(), 0)) {
      var bi = -1, bd = 1e9;
      c.bunker.forEach(function (bk, i) { var d = lontT(bk.x); if (d < bd) { bd = d; bi = i; } });
      if (bi >= 0 && bd > 70) {
        var lato = u.dxT(txC(), c.bunker[bi].x) >= 0 ? 1 : -1;
        var sx = strada(c, u.giraT(txC() + lato * 34)), dove = { x: sx, y: W.alto[sx] };
        if (conta("rinforzo") < 6) { esce("soldato", dove, bi, "rinforzo", sx * TS + TS / 2); usciti = true; }
        if (ST.fase === "attacco" && !ST.carri[bi]) { ST.carri[bi] = 1; esce("carro", dove, bi, "carro", sx * TS + TS / 2, { ang: -0.3 }); usciti = true; }
      }
    }
    if (usciti && !ST.annunciRinforzi) { ST.annunciRinforzi = 1; dici("arrivano i soldati"); }
  }

  /* ============================================================
     L'ASSALTO: la sirena, il ragno, la fine
     ============================================================ */
  function inizia() {
    ST.fase = "sirena"; ST.t = 0; ST.carri = {}; ST.annunciRinforzi = 0;
    ST.da = Math.random() < 0.5 ? -1 : 1;
    dici("la sirena! qualcosa di enorme viene verso " + citta().b.nome.split(",")[0]);
  }
  /* la città è arrabbiata: hai colpito i soldati, gli operai, la gente (la polizia ti attacca solo allora) */
  AS.ira = function () { return !!(ST && ST.ira > 0); };
  /* chi uccide la gente della città se la ritrova contro (tutto.js) */
  AS.provoca = function (x) { provoca({ x: x }); };
  AS.assalto = function () { if (ST && citta() && ST.fase === "pace") { inizia(); return true; } return false; };
  function arriva() {
    var x = C.x + ST.da * 42 * TS, tx = u.giraT(Math.floor(x / TS));
    var e = BE.nasce("colosso", x, W.alto[tx] * TS, { dirX: -ST.da, dir: -ST.da });
    e.cx = e.x; e.cy = e.y - 150;
    AS.colosso = e;
    ST.fase = "attacco"; ST.t = 0; ST.ondate = 0;
    dici("il ragno colossale attacca la città!");
    suono("ragno", x, 2);
  }
  function finisci(come) {
    if (!ST) return;
    AS.colosso = null;
    ST.fase = "pace"; ST.t = 0;
    ST.attesa = 600 + Math.random() * 480;
    if (come === "morto") dici("il ragno colossale è caduto: Lucidus City è salva");
    else if (come === "fuggito") dici("il ragno è sparito oltre la città");
  }
  function sirena(dt) {
    AS.tSirena = (AS.tSirena || 0) - dt;
    if (AS.tSirena > 0) return;
    AS.tSirena = 2.6;
    var c = citta(), v = 0;
    if (c) c.sirene.forEach(function (s) { v = Math.max(v, vol(s.x * TS, 0.07)); });
    v = Math.max(v, inCitta(txC(), 0) ? 0.03 : 0);
    if (v > 0.005 && P.nota) {
      P.nota(470, 900, 1.3, v, "sawtooth", 0, 0.35);
      P.nota(900, 470, 1.25, v, "sawtooth", 1.3, 0.05);
      P.nota(472, 905, 1.3, v * 0.6, "square", 0, 0.35);
      P.nota(905, 472, 1.25, v * 0.6, "square", 1.3, 0.05);
    }
  }
  /* i carri grandi sull'orizzonte: sparano al ragno da lontano */
  var tiriLontani = [];
  function artiglieria(dt) {
    var r = AS.colosso;
    if (!r || r.morto || Math.abs(u.dxPx(r.x, C.x)) > 40 * TS) return;
    AS.tArt = (AS.tArt == null ? 3 : AS.tArt) - dt;
    if (AS.tArt <= 0) {
      AS.tArt = 2 + Math.random() * 1.5;
      tiriLontani.push({ i: Math.floor(Math.random() * 3), t: 0, dx: (Math.random() - 0.5) * 150, dy: (Math.random() - 0.5) * 90 });
    }
  }

  /* ============================================================
     IL PASSO
     ============================================================ */
  AS.passo = function (dt, stato) {
    /* il bambino ombra è diventato il primogenito dello Scrittore: primogenito.js */
    var c = citta();
    if (!c || !c.bunker) return;
    ST = stato.assedio = stato.assedio || { attesa: 240, fase: "pace", ferite: [], rotte: {}, ira: 0, calma: 0, carri: {} };
    var tx = txC(), dentro = inCitta(tx, 0), vicino = inCitta(tx, 70), inMetro = !!(P.MT && P.MT.dentro);
    /* la rabbia passa */
    if (ST.ira > 0) {
      ST.ira -= dt * (dentro ? 1 : 3);
      if (ST.ira <= 0) {
        ST.ira = 0;
        BE.tutti.forEach(function (q) { if (q.s.citta) q.rabbia = 0; });
        if (vicino) dici("i soldati si sono calmati");
      }
    }
    if (vicino && !inMetro) presidio(c, dt);
    switch (ST.fase) {
      case "pace":
        if (dentro && !inMetro && C.morto <= 0) ST.attesa -= dt;
        if (ST.attesa <= 0) inizia();
        break;
      case "sirena":
        ST.t += dt;
        sirena(dt);
        if (ST.t > 10) arriva();
        break;
      case "attacco":
        ST.t += dt;
        sirena(dt);
        artiglieria(dt);
        if (!AS.colosso || AS.colosso.morto) { finisci("perso"); break; }
        /* i mostri che vengono dietro al ragno */
        AS.tOnda = (AS.tOnda == null ? 3 : AS.tOnda) - dt;
        if (AS.tOnda <= 0) {
          AS.tOnda = 6;
          var na = 0;
          BE.tutti.forEach(function (q) { if (q.assalto && q.vita > 0) na++; });
          if (na < 7) {
            var sp = ["cane", "ragno", "cane", "poliziotto", "morto"][Math.floor(Math.random() * 5)];
            /* nascono in strada, mai dentro un palazzo */
            var mt = strada(c, u.giraT(Math.floor((C.x + ST.da * 32 * TS) / TS)));
            BE.nasce(sp, mt * TS + TS / 2, W.alto[mt] * TS - 2, { assalto: 1 });
          }
        }
        /* troppo lontano: l'assalto finisce senza di te */
        if (Math.abs(u.dxPx(AS.colosso.x, C.x)) > 60 * TS || inMetro) { AS.colosso.morto = true; finisci("perso"); }
        break;
    }
    /* i mostri fanno male ai soldati (e agli operai) */
    for (var i = 0; i < BE.tutti.length; i++) {
      var h = BE.tutti[i];
      if (!ostile(h) || h.specie === "colosso") continue;
      h.cdC = (h.cdC || 0) - dt;
      if (h.cdC > 0) continue;
      for (var j = 0; j < BE.tutti.length; j++) {
        var q = BE.tutti[j];
        if (!q.s.citta || q.vita <= 0) continue;
        if (Math.abs(u.dxPx(h.x, q.x)) < h.w + q.w + 2 && h.y - h.h < q.y && h.y > q.y - q.h) {
          BE.ferisci(q, h.s.danno, h.x, 160, false, { daCitta: 1 });
          h.cdC = 0.9;
          break;
        }
      }
    }
    ricostruisci(dt, vicino, c);
    /* le macerie, gli sputi del ragno, i tiri lontani */
    for (i = macerie.length - 1; i >= 0; i--) {
      var m = macerie[i];
      m.t += dt; m.vy += 1500 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.a += m.va * dt;
      if (B.solido(W.fg(Math.floor(u.giraPx(m.x) / TS), Math.floor(m.y / TS)))) { m.y -= m.vy * dt; m.vy *= -0.25; m.vx *= 0.5; m.va *= 0.5; }
      if (m.t > 2.4) macerie.splice(i, 1);
    }
    for (i = sputi.length - 1; i >= 0; i--) {
      var p = sputi[i], fin = false;
      p.t += dt; p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (B.solido(W.fg(Math.floor(u.giraPx(p.x) / TS), Math.floor(p.y / TS))) || p.t > 3) fin = true;
      for (j = 0; j < BE.tutti.length && !fin; j++) {
        var q2 = BE.tutti[j];
        if (q2.s.citta && q2.vita > 0 && Math.abs(u.dxPx(p.x, q2.x)) < q2.w + 6 && p.y > q2.y - q2.h && p.y < q2.y + 4) {
          BE.ferisci(q2, 22, p.x, 200, false, { daCitta: 1 });
          fin = true;
        }
      }
      if (fin) { FX.spruzzo ? FX.spruzzo(p.x, p.y, "#8aff5a", 6) : FX.polvere(p.x, p.y, "#8aff5a", 5); sputi.splice(i, 1); }
    }
    for (i = tiriLontani.length - 1; i >= 0; i--) {
      var tl = tiriLontani[i];
      tl.t += dt;
      if (tl.t >= 0.55) {
        var r = AS.colosso;
        if (r && !r.morto) {
          FX.botto(r.cx + tl.dx, r.cy + tl.dy, 2);
          BE.ferisci(r, 25, null, 0, true, { citta: 1 });
        }
        tiriLontani.splice(i, 1);
      }
    }
  };

  /* ============================================================
     LA RICOSTRUZIONE
     ============================================================ */
  function ricostruisci(dt, vicino, c) {
    if (!ST.ferite.length) {
      if (ST.aperto && vicino) dici("la città è di nuovo in piedi");
      ST.aperto = 0; ST.annunciOperai = 0;
      return;
    }
    ST.aperto = 1;
    ST.calma = (ST.calma || 0) + dt;
    if (allarme() || ST.calma < 16) return;
    /* quello che è lontano dal coniglio si ripara da sé, un po' alla volta */
    var qui = vicino && !(P.MT && P.MT.dentro);
    AS.tBulk = (AS.tBulk || 0) + dt;
    if (AS.tBulk > 0.5) {
      AS.tBulk = 0;
      var fatti = 0;
      for (var k = ST.ferite.length - 1; k >= 0 && fatti < 25; k--) {
        var f = ST.ferite[k];
        if (qui && lontT(f[0]) < 90) continue;
        if (riparaUno(f)) { ST.ferite.splice(k, 1); fatti++; }
      }
    }
    if (!qui) return;
    /* quello vicino lo rifanno gli operai, che escono dal bunker più vicino */
    var vicine = 0, fx = null, bd2 = 1e9;
    for (k = 0; k < ST.ferite.length; k++) {
      var d0 = lontT(ST.ferite[k][0]);
      if (d0 < 90) { vicine++; if (d0 < bd2) { bd2 = d0; fx = ST.ferite[k][0]; } }
    }
    if (!vicine) return;
    AS.tOp = (AS.tOp || 0) - dt;
    if (AS.tOp > 0) return;
    AS.tOp = 1.8;
    var n = conta("operaio"), serve = Math.min(5, 1 + Math.ceil(vicine / 40));
    if (n >= serve) return;
    var bk = null, bd = 1e9;
    c.bunker.forEach(function (b) { var d = Math.abs(u.dxT(b.x, fx)); if (d < bd) { bd = d; bk = b; } });
    if (!bk || lontT(bk.x) > 100) {
      /* nessun bunker vicino: arrivano a piedi */
      var ax = fx + (Math.random() < 0.5 ? -24 : 24);
      bk = { x: ax, y: W.alto[u.giraT(ax)] };
    }
    esce("operaio", bk, n, "operaio", bk.x * TS + TS / 2);
    if (!ST.annunciOperai) { ST.annunciOperai = 1; dici("gli operai escono a ricostruire la città"); }
  }

  /* ---- chi rompe la città lo segna: si annota com'era ---- */
  function segna(x, y) {
    if (!ST) return;
    var c = citta();
    if (!c) return;
    var tx = u.giraT(x);
    if (tx < c.x0 || tx >= c.x1 || y > W.alto[tx] + 30) return;
    var id = W.fg(x, y);
    if (!id || !W.originale(x, y)) return;
    ST.ferite.push([tx, y, id]);
    /* la porta è alta tre: si segnano anche gli altri pezzi */
    if (id === 28 || id === 29) for (var dy = -2; dy <= 2; dy++) {
      if (dy && W.fg(x, y + dy) === id && W.originale(x, y + dy)) ST.ferite.push([tx, y + dy, id]);
    }
    ST.calma = 0;
  }
  var togli0 = W.togli;
  W.togli = function (x, y, strato) {
    if (AS.registra && !strato) segna(x, y);
    return togli0.apply(this, arguments);
  };
  var esplodi0 = W.esplodi;
  W.esplodi = function () {
    var prima = AS.registra;
    AS.registra = true;
    try { return esplodi0.apply(this, arguments); } finally { AS.registra = prima; }
  };

  /* ============================================================
     IL DISEGNO DELLE UNITÀ
     ============================================================ */
  function omino(c, e, X, Y, t, o) {
    var d = e.dir || 1, cam = Math.abs(e.vx) > 8 && !e.aria, f = (e.passo || 0) * 0.09;
    var gA = cam ? Math.sin(f) * 6 : 0;
    c.save(); c.translate(X, Y);
    c.lineCap = "round"; c.lineJoin = "round";
    /* le gambe e gli scarponi */
    c.strokeStyle = INK; c.lineWidth = 6;
    c.beginPath(); c.moveTo(-2, -20); c.lineTo(-2 + gA, -3); c.moveTo(2, -20); c.lineTo(2 - gA, -3); c.stroke();
    c.strokeStyle = o.pantaloni; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-2, -20); c.lineTo(-2 + gA, -3); c.moveTo(2, -20); c.lineTo(2 - gA, -3); c.stroke();
    c.fillStyle = "#16120e"; c.fillRect(-5 + gA, -4, 7, 4); c.fillRect(-2 - gA, -4, 7, 4);
    /* il busto */
    c.fillStyle = INK; c.fillRect(-7, -39, 14, 21);
    c.fillStyle = o.giacca; c.fillRect(-6, -38, 12, 19);
    if (o.giubbotto) {
      c.fillStyle = o.giubbotto; c.fillRect(-6, -36, 12, 13);
      if (o.strisce) { c.fillStyle = "#e8e8d0"; c.fillRect(-6, -31, 12, 2); c.fillRect(-6, -26, 12, 2); }
      else { c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(-4, -34, 3, 4); c.fillRect(1, -34, 3, 4); }
    }
    c.fillStyle = "#2a241c"; c.fillRect(-6, -21, 12, 2);
    /* la testa e l'elmetto */
    c.fillStyle = INK; c.beginPath(); c.arc(d * 1, -44, 6.2, 0, 6.3); c.fill();
    c.fillStyle = "#d6b49a"; c.beginPath(); c.arc(d * 1, -44, 5, 0, 6.3); c.fill();
    c.fillStyle = INK; c.fillRect(d * 3, -45, 2, 2);
    c.fillStyle = INK; c.beginPath(); c.arc(d * 0.5, -46, 7.4, Math.PI, 0); c.fill();
    c.fillStyle = o.casco; c.beginPath(); c.arc(d * 0.5, -46, 6.4, Math.PI, 0); c.fill();
    c.fillRect(d * 0.5 - 7.5, -46.5, 15, 2.2);
    c.fillStyle = "rgba(255,255,255,0.25)"; c.fillRect(d * 0.5 - 3, -51, 4, 1.5);
    c.restore();
  }
  function punto(c, X, Y, t, col) {
    if (Math.sin(t * 9) > -0.2) {
      c.font = "bold 13px monospace"; c.textAlign = "center";
      c.fillStyle = INK; c.fillText("!", X + 1, Y + 1); c.fillStyle = col; c.fillText("!", X, Y);
      c.textAlign = "left";
    }
  }
  function disegnaSoldato(c, e, X, Y, t) {
    omino(c, e, X, Y, t, { pantaloni: "#4a5232", giacca: "#5a6640", giubbotto: "#3e4628", casco: "#4c5634" });
    /* il fucile: segue la mira */
    var a = e.ang == null ? (e.dir > 0 ? 0 : Math.PI) : e.ang, sx = X, sy = Y - 33;
    c.save(); c.translate(sx, sy); c.rotate(a);
    var fl = Math.cos(a) < 0 ? -1 : 1;
    c.scale(1, fl);
    c.fillStyle = INK; c.fillRect(-4, -3, 26, 5.5);
    c.fillStyle = "#2a2a26"; c.fillRect(-3, -2, 24, 3.5);
    c.fillStyle = "#4a3a26"; c.fillRect(-6, -1, 6, 4);
    c.fillStyle = "#1a1a18"; c.fillRect(8, 1, 3, 5);
    /* il braccio */
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(10, 2); c.stroke();
    c.strokeStyle = "#5a6640"; c.lineWidth = 3.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(10, 2); c.stroke();
    if (e.lampo > 0) {
      c.fillStyle = "#fff4c0"; c.beginPath(); c.moveTo(22, -1); c.lineTo(32, -5); c.lineTo(29, 0); c.lineTo(34, 4); c.lineTo(22, 2); c.fill();
    }
    c.restore();
    if (e.rabbia > 0) punto(c, X, Y - 58, t, "#ff4a3a");
  }
  function disegnaOperaio(c, e, X, Y, t) {
    omino(c, e, X, Y, t, { pantaloni: "#3a4a6a", giacca: "#5a6a8a", giubbotto: "#e8761e", strisce: 1, casco: "#f2c21a" });
    /* il martello: batte quando lavora */
    var d = e.dir || 1, a = e.lavora ? -0.9 + Math.abs(Math.sin(t * 11)) * 1.5 : 0.9;
    c.save(); c.translate(X + d * 2, Y - 33); c.scale(d, 1); c.rotate(a);
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(12, 0); c.stroke();
    c.strokeStyle = "#5a6a8a"; c.lineWidth = 3.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(9, 0); c.stroke();
    c.fillStyle = "#6a4a2a"; c.fillRect(9, -1.5, 9, 3);
    c.fillStyle = INK; c.fillRect(16, -5.5, 6, 11);
    c.fillStyle = "#8a8a8a"; c.fillRect(17, -4.5, 4, 9);
    c.restore();
  }
  function disegnaTorretta(c, e, X, Y, t) {
    /* la base di cemento */
    c.fillStyle = INK; c.beginPath(); c.moveTo(X - 15, Y); c.lineTo(X - 10, Y - 13); c.lineTo(X + 10, Y - 13); c.lineTo(X + 15, Y); c.closePath(); c.fill();
    c.fillStyle = "#6a6c68"; c.beginPath(); c.moveTo(X - 13, Y - 1); c.lineTo(X - 9, Y - 12); c.lineTo(X + 9, Y - 12); c.lineTo(X + 13, Y - 1); c.closePath(); c.fill();
    c.fillStyle = "#e8c020"; for (var k = 0; k < 4; k++) c.fillRect(X - 11 + k * 6, Y - 4, 3, 3);
    /* la testa che gira, con le due canne */
    var a = e.ang == null ? -Math.PI / 2 : e.ang;
    c.save(); c.translate(X, Y - 17); c.rotate(a);
    var fl = Math.cos(a) < 0 ? -1 : 1; c.scale(1, fl);
    var r0 = e.lampo > 0 ? (e.canna ? 3 : 0) : 0, r1 = e.lampo > 0 ? (e.canna ? 0 : 3) : 0;
    c.fillStyle = INK; c.fillRect(4 - r0, -5, 18, 4); c.fillRect(4 - r1, 1, 18, 4);
    c.fillStyle = "#3a3c3a"; c.fillRect(5 - r0, -4, 16, 2); c.fillRect(5 - r1, 2, 16, 2);
    c.fillStyle = INK; c.beginPath(); c.ellipse(0, 0, 11, 8, 0, 0, 6.3); c.fill();
    c.fillStyle = "#566040"; c.beginPath(); c.ellipse(0, 0, 9.5, 6.5, 0, 0, 6.3); c.fill();
    c.fillStyle = "rgba(255,255,255,0.2)"; c.fillRect(-6, -5, 8, 2);
    if (e.lampo > 0) { c.fillStyle = "#fff4c0"; c.beginPath(); c.arc(24, e.canna ? 3 : -3, 4, 0, 6.3); c.fill(); }
    c.restore();
    /* la lucina: rossa se ce l'ha con te */
    c.fillStyle = e.rabbia > 0 ? (Math.sin(t * 10) > 0 ? "#ff3020" : "#600") : (Math.sin(t * 2 + e.idx) > 0.6 ? "#70ff90" : "#1a4020");
    c.beginPath(); c.arc(X, Y - 25, 2, 0, 6.3); c.fill();
    if (e.vita < e.vitaMax * 0.5 && Math.random() < 0.08) FX.fumo(e.x, e.y - 20, 1, "#2a2626");
  }
  function disegnaCarro(c, e, X, Y, t) {
    var d = e.dir || 1;
    c.save(); c.translate(X, Y);
    /* i cingoli */
    c.fillStyle = INK; c.beginPath(); c.moveTo(-40, -14); c.lineTo(40, -14); c.quadraticCurveTo(46, -7, 40, 0); c.lineTo(-40, 0); c.quadraticCurveTo(-46, -7, -40, -14); c.fill();
    c.fillStyle = "#2a2a24"; c.beginPath(); c.moveTo(-38, -12); c.lineTo(38, -12); c.quadraticCurveTo(43, -7, 38, -2); c.lineTo(-38, -2); c.quadraticCurveTo(-43, -7, -38, -12); c.fill();
    var giro = (e.passo || 0) / 6;
    for (var k = 0; k < 7; k++) {
      var wx = -33 + k * 11;
      c.fillStyle = "#4a4a40"; c.beginPath(); c.arc(wx, -7, 4.2, 0, 6.3); c.fill();
      c.strokeStyle = INK; c.lineWidth = 1; c.beginPath(); c.moveTo(wx, -7); c.lineTo(wx + Math.cos(giro + k) * 4, -7 + Math.sin(giro + k) * 4); c.stroke();
    }
    c.scale(d, 1);
    /* lo scafo */
    c.fillStyle = INK; c.beginPath(); c.moveTo(-42, -14); c.lineTo(-36, -27); c.lineTo(34, -27); c.lineTo(44, -14); c.closePath(); c.fill();
    c.fillStyle = "#5c6a3a"; c.beginPath(); c.moveTo(-40, -15); c.lineTo(-35, -26); c.lineTo(33, -26); c.lineTo(42, -15); c.closePath(); c.fill();
    c.fillStyle = "#46522a"; c.fillRect(-20, -24, 9, 5); c.fillRect(6, -22, 12, 4);
    c.fillStyle = "rgba(255,255,255,0.15)"; c.fillRect(-34, -25, 66, 2);
    c.restore();
    /* la torretta e il cannone (l'angolo è nel mondo) */
    var a = e.ang == null ? -0.3 : e.ang, rk = (e.rinculo || 0) * 6;
    c.save(); c.translate(X - d * 4, Y - 32); c.rotate(a);
    var fl = Math.cos(a) < 0 ? -1 : 1; c.scale(1, fl);
    c.fillStyle = INK; c.fillRect(10 - rk, -3.5, 36, 7);
    c.fillStyle = "#4a5630"; c.fillRect(11 - rk, -2.5, 34, 5);
    c.fillStyle = INK; c.fillRect(42 - rk, -4.5, 6, 9);
    c.restore();
    c.fillStyle = INK; c.beginPath(); c.ellipse(X - d * 4, Y - 31, 19, 9, 0, Math.PI, 0); c.fill(); c.fillRect(X - d * 4 - 19, Y - 31, 38, 4);
    c.fillStyle = "#66743f"; c.beginPath(); c.ellipse(X - d * 4, Y - 31, 17, 7.5, 0, Math.PI, 0); c.fill();
    c.fillStyle = "#3a4424"; c.fillRect(X - d * 4 - 4, Y - 41, 8, 3);
    if (e.rabbia > 0) punto(c, X, Y - 52, t, "#ff4a3a");
    if (e.vita < e.vitaMax * 0.4 && Math.random() < 0.15) FX.fumo(e.x, e.y - 30, 1, "#2a2626");
  }

  /* IL RAGNO COLOSSALE: di fronte, come se venisse verso di te */
  function ginocchio(hx, hy, fx, fy, sd) {
    var dx = fx - hx, dy = fy - hy, d = Math.min(Math.sqrt(dx * dx + dy * dy), L1 + L2 - 2), a = Math.atan2(dy, dx);
    var cb = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * Math.max(1, d)), b = Math.acos(u.fra(cb, -1, 1));
    var an = a - sd * b;
    return [hx + Math.cos(an) * L1, hy + Math.sin(an) * L1];
  }
  function segmento(c, x0, y0, x1, y1, w, col, spine) {
    c.strokeStyle = INK; c.lineWidth = w + 3.5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.strokeStyle = "rgba(255,230,200,0.18)"; c.lineWidth = w * 0.3; c.beginPath(); c.moveTo(x0, y0 - w * 0.2); c.lineTo(x1, y1 - w * 0.2); c.stroke();
    if (spine) {
      var lx = x1 - x0, ly = y1 - y0, l = Math.sqrt(lx * lx + ly * ly) || 1, nx = -ly / l, ny = lx / l;
      if (ny > 0) { nx = -nx; ny = -ny; }
      c.fillStyle = INK;
      for (var k = 0.2; k < 0.95; k += 0.22) {
        var px = x0 + lx * k, py = y0 + ly * k;
        c.beginPath(); c.moveTo(px - lx / l * 3, py - ly / l * 3); c.lineTo(px + nx * (w * 0.5 + 9), py + ny * (w * 0.5 + 9)); c.lineTo(px + lx / l * 3, py + ly / l * 3); c.fill();
      }
    }
  }
  function disegnaColosso(c, e, X, Y, t) {
    if (!e.gambe) return;
    c.globalAlpha = 1;
    var bx = X + u.dxPx(e.x, e.cx), by = Y + (e.cy - e.y);
    var ferito = e.ferito > 0;
    c.lineCap = "round"; c.lineJoin = "round";
    /* le zampe: prima quelle dietro (le più lontane dal centro) */
    var ordine = e.gambe.slice().sort(function (a, b) { return b.r - a.r; });
    ordine.forEach(function (g) {
      var hx = bx + g.sd * (24 + g.r * 9), hy = by + 6 + g.r * 5;
      var fx = X + u.dxPx(e.x, g.x), fy = Y + (g.y - e.y);
      var kn = ginocchio(hx, hy, fx, fy, g.sd);
      var col = g.r % 2 ? "#4a3a30" : "#5a4636";
      segmento(c, hx, hy, kn[0], kn[1], 13 - g.r, col, true);
      segmento(c, kn[0], kn[1], fx, fy, 10 - g.r * 0.8, col, true);
      c.fillStyle = INK; c.beginPath(); c.arc(kn[0], kn[1], 8, 0, 6.3); c.fill();
      c.fillStyle = "#6a5040"; c.beginPath(); c.arc(kn[0], kn[1], 5.5, 0, 6.3); c.fill();
      /* l'artiglio */
      c.fillStyle = "#2a1a14"; c.beginPath(); c.moveTo(fx - 4, fy - 8); c.lineTo(fx + g.sd * 3, fy + 3); c.lineTo(fx + 4, fy - 8); c.fill();
    });
    /* l'addome: grande, con le placche, le spine e i segni verdi */
    var ax = bx, ay = by - 34, arx = 82, ary = 62;
    c.fillStyle = INK;
    for (var k = 0; k < 15; k++) {
      var an = Math.PI + k / 14 * Math.PI, sx = ax + Math.cos(an) * arx * 0.92, sy = ay + Math.sin(an) * ary * 0.92;
      c.beginPath(); c.moveTo(sx + Math.cos(an + 1.57) * 7, sy + Math.sin(an + 1.57) * 7);
      c.lineTo(ax + Math.cos(an) * (arx + 22 + (k % 3) * 8), ay + Math.sin(an) * (ary + 22 + (k % 3) * 8));
      c.lineTo(sx - Math.cos(an + 1.57) * 7, sy - Math.sin(an + 1.57) * 7); c.fill();
    }
    c.beginPath(); c.ellipse(ax, ay, arx + 3, ary + 3, 0, 0, 6.3); c.fill();
    var ga = c.createRadialGradient(ax - 25, ay - 25, 8, ax, ay, arx);
    ga.addColorStop(0, ferito ? "#8a7460" : "#7a6450"); ga.addColorStop(1, ferito ? "#4a3a2e" : "#3a2c22");
    c.fillStyle = ga; c.beginPath(); c.ellipse(ax, ay, arx, ary, 0, 0, 6.3); c.fill();
    c.strokeStyle = "rgba(20,12,8,0.6)"; c.lineWidth = 2;
    for (k = 1; k < 4; k++) { c.beginPath(); c.ellipse(ax, ay + 10, arx * (1 - k * 0.2), ary * (1 - k * 0.22), 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }
    var lum = 0.45 + Math.sin(t * 3) * 0.3;
    c.strokeStyle = "rgba(120,255,120," + lum + ")"; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(ax - 30, ay - 20); c.lineTo(ax - 18, ay - 34); c.lineTo(ax - 6, ay - 22); c.moveTo(ax + 10, ay - 30); c.lineTo(ax + 26, ay - 18); c.lineTo(ax + 20, ay - 4);
    c.moveTo(ax - 40, ay + 6); c.quadraticCurveTo(ax - 28, ay + 16, ax - 14, ay + 4); c.stroke();
    /* il capo, davanti */
    var hx0 = bx, hy0 = by + 22;
    c.fillStyle = INK; c.beginPath(); c.ellipse(hx0, hy0, 52, 40, 0, 0, 6.3); c.fill();
    var gh = c.createRadialGradient(hx0 - 14, hy0 - 16, 4, hx0, hy0, 50);
    gh.addColorStop(0, ferito ? "#7a6452" : "#6a5442"); gh.addColorStop(1, ferito ? "#3e3026" : "#2e221a");
    c.fillStyle = gh; c.beginPath(); c.ellipse(hx0, hy0, 49, 37, 0, 0, 6.3); c.fill();
    /* gli occhi: otto, arancioni, che fanno luce */
    var occhi = [[-11, -8, 8], [11, -8, 8], [-26, -14, 5.5], [26, -14, 5.5], [-20, 4, 4.5], [20, 4, 4.5], [-6, -22, 4], [6, -22, 4]];
    occhi.forEach(function (o) {
      var gx = hx0 + o[0], gy = hy0 + o[1];
      var go = c.createRadialGradient(gx - o[2] * 0.3, gy - o[2] * 0.3, 0.5, gx, gy, o[2]);
      go.addColorStop(0, "#fff2b0"); go.addColorStop(0.45, "#ffb030"); go.addColorStop(1, "#a03810");
      c.fillStyle = INK; c.beginPath(); c.arc(gx, gy, o[2] + 1.8, 0, 6.3); c.fill();
      c.fillStyle = go; c.beginPath(); c.arc(gx, gy, o[2], 0, 6.3); c.fill();
      c.fillStyle = "rgba(255,255,255,0.8)"; c.beginPath(); c.arc(gx - o[2] * 0.35, gy - o[2] * 0.35, o[2] * 0.25, 0, 6.3); c.fill();
    });
    /* le zanne, con l'acido che cola */
    [-1, 1].forEach(function (s) {
      var fx = hx0 + s * 14, fy = hy0 + 28;
      c.fillStyle = INK; c.beginPath(); c.moveTo(fx - s * 9, fy - 6); c.quadraticCurveTo(fx + s * 10, fy + 10, fx + s * 2, fy + 30); c.quadraticCurveTo(fx - s * 2, fy + 12, fx - s * 12, fy + 2); c.fill();
      c.fillStyle = "#3a2418"; c.beginPath(); c.moveTo(fx - s * 7, fy - 4); c.quadraticCurveTo(fx + s * 7, fy + 9, fx + s * 2, fy + 26); c.quadraticCurveTo(fx - s * 1, fy + 11, fx - s * 9, fy + 2); c.fill();
      var goc = (t * 0.9 + (s > 0 ? 0.5 : 0)) % 1;
      c.fillStyle = "rgba(140,255,90,0.85)";
      c.beginPath(); c.ellipse(fx + s * 2, fy + 28 + goc * 30, 2.5, 3.5 + goc * 2, 0, 0, 6.3); c.fill();
      c.fillRect(fx + s * 2 - 1, fy + 24, 2, 4 + goc * 22);
    });
  }

  /* ============================================================
     IL DISEGNO NEL MONDO: le sirene, le impalcature, le macerie
     ============================================================ */
  AS.disegnaMezzo = function (c, camX, camY, vw, vh, t) {
    var ci = citta();
    if (!ci || !ci.sirene) return;
    var all = allarme(), i;
    ci.sirene.forEach(function (s) {
      var X = u.dxPx(camX, s.x * TS + TS / 2), Y = s.y * TS - camY, alt = s.tetto ? 70 : 118;
      if (X < -80 || X > vw + 80 || Y < -200 || Y > vh + 60) return;
      c.fillStyle = INK; c.fillRect(X - 3, Y - alt, 6, alt);
      c.fillStyle = "#5a5c5a"; c.fillRect(X - 2, Y - alt, 4, alt);
      for (var k = 12; k < alt; k += 14) { c.fillStyle = "#3a3c3a"; c.fillRect(X - 3, Y - k, 6, 2); }
      var ty = Y - alt;
      /* le due trombe */
      [-1, 1].forEach(function (d) {
        c.fillStyle = INK; c.beginPath(); c.moveTo(X + d * 3, ty - 4); c.lineTo(X + d * 18, ty - 11); c.lineTo(X + d * 18, ty + 5); c.lineTo(X + d * 3, ty + 1); c.fill();
        c.fillStyle = "#8a8c86"; c.beginPath(); c.moveTo(X + d * 4, ty - 3); c.lineTo(X + d * 17, ty - 9); c.lineTo(X + d * 17, ty + 3); c.lineTo(X + d * 4, ty); c.fill();
      });
      c.fillStyle = INK; c.beginPath(); c.arc(X, ty - 8, 6, 0, 6.3); c.fill();
      c.fillStyle = all ? (Math.sin(t * 12) > 0 ? "#ff2a1a" : "#a01008") : "#4a1010"; c.beginPath(); c.arc(X, ty - 8, 4.5, 0, 6.3); c.fill();
    });
    /* le impalcature degli operai al lavoro */
    for (i = 0; i < BE.tutti.length; i++) {
      var e = BE.tutti[i];
      if (e.specie !== "operaio" || !e.lavora || e.impY == null || e.cantiere == null) continue;
      var X0 = u.dxPx(camX, e.cantiere * TS + TS / 2), Yb = e.y - camY, Yt = e.impY * TS - camY - 6;
      if (Yt > Yb - 30) continue;
      c.strokeStyle = INK; c.lineWidth = 4;
      c.beginPath(); c.moveTo(X0 - 26, Yb); c.lineTo(X0 - 26, Yt); c.moveTo(X0 + 26, Yb); c.lineTo(X0 + 26, Yt); c.stroke();
      c.strokeStyle = "#a07a40"; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(X0 - 26, Yb); c.lineTo(X0 - 26, Yt); c.moveTo(X0 + 26, Yb); c.lineTo(X0 + 26, Yt); c.stroke();
      for (var py = Yb - 40; py > Yt; py -= 40) {
        c.fillStyle = INK; c.fillRect(X0 - 30, py - 2, 60, 5);
        c.fillStyle = "#c09050"; c.fillRect(X0 - 29, py - 1, 58, 3);
        c.strokeStyle = "rgba(160,120,64,0.7)"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(X0 - 26, py); c.lineTo(X0 + 26, py + 40 > Yb ? Yb : py + 40); c.stroke();
      }
    }
    /* le macerie che volano */
    for (i = 0; i < macerie.length; i++) {
      var m = macerie[i], MX = u.dxPx(camX, m.x), MY = m.y - camY;
      if (MX < -20 || MX > vw + 20 || MY < -20 || MY > vh + 20) continue;
      c.save(); c.translate(MX, MY); c.rotate(m.a);
      c.globalAlpha = Math.min(1, (2.4 - m.t) * 2);
      c.fillStyle = INK; c.fillRect(-m.r - 1, -m.r - 1, m.r * 2 + 2, m.r * 2 + 2);
      c.fillStyle = m.col; c.fillRect(-m.r, -m.r, m.r * 2, m.r * 2);
      c.restore();
    }
    /* gli sputi del ragno verso i soldati */
    for (i = 0; i < sputi.length; i++) {
      var p = sputi[i], SX = u.dxPx(camX, p.x), SY = p.y - camY;
      c.fillStyle = "rgba(150,255,90,0.35)"; c.beginPath(); c.arc(SX, SY, 9, 0, 6.3); c.fill();
      c.fillStyle = "#8aff5a"; c.beginPath(); c.arc(SX, SY, 5, 0, 6.3); c.fill();
    }
  };
  /* sopra il buio: il lampeggiante rosso delle sirene */
  AS.disegnaSopra = function (c, camX, camY, vw, vh, t) {
    var ci = citta();
    if (!ci || !ci.sirene || !allarme()) return;
    c.save(); c.globalCompositeOperation = "lighter";
    ci.sirene.forEach(function (s) {
      var X = u.dxPx(camX, s.x * TS + TS / 2), Y = s.y * TS - camY - (s.tetto ? 70 : 118) - 8;
      if (X < -300 || X > vw + 300 || Y < -300 || Y > vh + 300) return;
      var a = t * 5, L = 240;
      [a, a + Math.PI].forEach(function (an) {
        var g = c.createRadialGradient(X, Y, 2, X, Y, L);
        g.addColorStop(0, "rgba(255,40,20,0.4)"); g.addColorStop(1, "rgba(255,40,20,0)");
        c.fillStyle = g; c.beginPath(); c.moveTo(X, Y); c.arc(X, Y, L, an - 0.25, an + 0.25); c.closePath(); c.fill();
      });
      var g2 = c.createRadialGradient(X, Y, 1, X, Y, 30);
      g2.addColorStop(0, "rgba(255,60,30,0.8)"); g2.addColorStop(1, "rgba(255,40,20,0)");
      c.fillStyle = g2; c.beginPath(); c.arc(X, Y, 30, 0, 6.3); c.fill();
    });
    c.restore();
  };

  /* ============================================================
     LONTANO, SULL'ORIZZONTE: le lumache giganti e i carri grandi
     ============================================================ */
  function lumaca(c, x, y, s, d, notte, seme) {
    c.save(); c.translate(x, y); c.scale(s * d, s);
    var corpo = u.mix("#8a8a6a", "#2a2a30", notte), guscio = u.mix(seme % 2 ? "#a8805e" : "#9a7a8a", "#2e2834", notte), riga = u.mix("#5a3e2e", "#18141c", notte);
    /* la bava che luccica */
    c.fillStyle = "rgba(200,230,220," + (0.25 * (1 - notte * 0.5)) + ")"; c.fillRect(-190, -2, 120, 3);
    /* il corpo: lungo, basso, il collo che sale, le antenne */
    c.fillStyle = corpo;
    c.beginPath(); c.moveTo(-150, 0); c.quadraticCurveTo(-120, -22, -40, -24); c.lineTo(70, -26);
    c.quadraticCurveTo(110, -40, 118, -88); c.quadraticCurveTo(130, -104, 146, -92); c.quadraticCurveTo(150, -60, 140, -20); c.quadraticCurveTo(150, -4, 160, 0); c.closePath(); c.fill();
    c.strokeStyle = corpo; c.lineWidth = 5; c.lineCap = "round";
    var on = Math.sin(seme + Date.now() / 1400) * 4;
    c.beginPath(); c.moveTo(130, -96); c.quadraticCurveTo(128 + on, -130, 118 + on, -150); c.moveTo(140, -94); c.quadraticCurveTo(150 - on, -128, 158 - on, -146); c.stroke();
    c.fillStyle = corpo; c.beginPath(); c.arc(118 + on, -152, 6, 0, 6.3); c.arc(158 - on, -148, 6, 0, 6.3); c.fill();
    /* il guscio, la spirale, a volte una torre sopra */
    var gx = -10, gy = -92, R = 80;
    c.fillStyle = guscio; c.beginPath(); c.arc(gx, gy, R, 0, 6.3); c.fill();
    c.strokeStyle = riga; c.lineWidth = 5;
    c.beginPath();
    for (var k = 0; k <= 80; k++) {
      var th = k / 80 * Math.PI * 5.2, rr = R * (1 - th / (Math.PI * 5.6));
      var px = gx + Math.cos(th + 1) * rr, py = gy + Math.sin(th + 1) * rr * 0.95;
      if (!k) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.stroke();
    c.strokeStyle = "rgba(255,255,255," + (0.18 * (1 - notte)) + ")"; c.lineWidth = 3; c.beginPath(); c.arc(gx, gy, R - 6, Math.PI * 1.1, Math.PI * 1.5); c.stroke();
    if (seme % 3 === 0) {
      c.fillStyle = u.mix("#8a7a7a", "#221c24", notte);
      c.fillRect(gx - 22, gy - R - 40, 18, 46); c.fillRect(gx + 6, gy - R - 28, 14, 34);
      c.beginPath(); c.moveTo(gx - 26, gy - R - 40); c.lineTo(gx - 13, gy - R - 70); c.lineTo(gx, gy - R - 40); c.fill();
      c.beginPath(); c.moveTo(gx + 3, gy - R - 28); c.lineTo(gx + 13, gy - R - 52); c.lineTo(gx + 23, gy - R - 28); c.fill();
    }
    c.restore();
  }
  /* la collina lontana dove cammina la lumaca: non si sta nel vuoto */
  function collina(c, x, y, s, vh, notte, seme, col0) {
    var L = 420 * s + 120, col = col0 || u.mix(seme % 2 ? "#6e675a" : "#625c54", "#141418", notte);
    c.fillStyle = col;
    c.beginPath(); c.moveTo(x - L * 1.6, vh + 10);
    c.bezierCurveTo(x - L * 0.9, y + 60 * s, x - L * 0.5, y + 2, x - 160 * s, y + 1);
    c.lineTo(x + 170 * s, y + 1);
    c.bezierCurveTo(x + L * 0.5, y + 2, x + L * 0.9, y + 70 * s, x + L * 1.6, vh + 10);
    c.closePath(); c.fill();
    /* l'orlo chiaro in cima, e qualche sasso */
    c.strokeStyle = u.mix("#9a9282", "#22222a", notte); c.lineWidth = 2;
    c.beginPath(); c.moveTo(x - L * 0.55, y + 8); c.quadraticCurveTo(x, y - 1, x + L * 0.55, y + 8); c.stroke();
    c.fillStyle = u.mix("#4a4640", "#0e0e12", notte);
    for (var k = 0; k < 5; k++) { var sx = x + ((seme * 37 + k * 71) % 200 - 100) * s * 2.6; c.beginPath(); c.ellipse(sx, y + 4 + k * 3 * s, 10 * s + 3, 4 * s + 2, 0, Math.PI, 0); c.fill(); }
  }
  function carroLontano(c, x, y, s, d, notte, lampo) {
    c.save(); c.translate(x, y); c.scale(s * d, s);
    c.fillStyle = u.mix("#4a5236", "#1a1c1a", notte);
    c.beginPath(); c.moveTo(-40, 0); c.lineTo(-44, -10); c.lineTo(40, -10); c.lineTo(46, 0); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-36, -10); c.lineTo(-30, -20); c.lineTo(30, -20); c.lineTo(36, -10); c.fill();
    c.beginPath(); c.ellipse(-2, -20, 18, 9, 0, Math.PI, 0); c.fill();
    c.save(); c.translate(6, -24); c.rotate(-0.35); c.fillRect(0, -2.5, 48, 5); c.restore();
    if (lampo) { c.fillStyle = "rgba(255,230,150,0.9)"; c.beginPath(); c.arc(50, -41, 7, 0, 6.3); c.fill(); }
    c.restore();
  }
  /* le lumache camminano sulla fila di terra più lontana del cielo (cielo.js) */
  P.CI.sullaFila0 = function (c, base, col, alfa, notte) {
    if (alfa < 0.03) return;
    var vw = c.canvas.clientWidth || c.canvas.width, t = P.tempo || 0, zoom = AS.zoomUltimo || 1, cx = AS.cxUltimo;
    if (cx == null) return;
    var s0 = u.fra(vw / 1000, 0.55, 1) * 0.85;
    c.save(); c.globalAlpha = alfa * 0.9;
    /* strisciano piano: il punto da cui si guarda scivola indietro */
    var cl = u.giraPx(cx - t * 5), passo = 260, bs = Math.floor(cl / TS / passo) * passo;
    for (var k = -5; k <= 5; k++) {
      var wx = bs + k * passo + 60, seme = ((Math.floor(wx / passo) * 2654435761) >>> 0) % 7;
      /* una lumaca ogni tanto, non in ogni punto dell'orizzonte: solo uno
         dei sette semi ne ha una, e i posti sono larghi il doppio */
      if (seme !== 0) continue;
      var bio = W.bioma(u.giraT(wx));
      if (bio === "mare" || bio === "allagata") continue;
      var px = vw / 2 + u.dxPx(cl, wx * TS) * 0.06 * zoom;
      if (px < -260 || px > vw + 260) continue;
      var sl = s0 * (0.75 + (seme % 3) * 0.15), py = base + 2;
      collina(c, px, py, sl, base + 400, notte, seme, col);
      lumaca(c, px, py, sl, seme % 2 ? 1 : -1, notte, seme);
    }
    c.restore();
  };
  AS.disegnaLontano = function (c, camX, camY, vw, vh, t, zoom) {
    AS.zoomUltimo = zoom; AS.cxUltimo = camX + vw / 2 / zoom;
    var sotto = P.CI.sottoK || 0;
    if (sotto > 0.97 || !P.CI.basi) return;
    var orizz = P.CI.basi[0] - 30, s0 = u.fra(vw / 1000, 0.55, 1) * 0.85, notte = P.CI.notteK || 0;
    /* i carri grandi, durante l'assalto, sparano al ragno */
    var r = AS.colosso;
    if (!r || r.morto || !ST || ST.fase !== "attacco") return;
    var rx = u.dxPx(camX, r.cx) * zoom, ry = (r.cy - camY) * zoom;
    c.save(); c.globalAlpha = (1 - sotto) * 0.8;
    var posti = [0.1, 0.5, 0.9];
    posti.forEach(function (fx, i) {
      var X = vw * fx, d = rx > X ? 1 : -1, lam = tiriLontani.some(function (q) { return q.i === i && q.t < 0.08; });
      carroLontano(c, X, orizz + 8, s0 * 0.7, d, notte, lam);
    });
    c.restore();
    c.save(); c.globalCompositeOperation = "lighter";
    tiriLontani.forEach(function (q) {
      var X = vw * posti[q.i], Y = orizz - 22 * s0, k = Math.min(1, q.t / 0.55);
      var tx2 = rx + q.dx * zoom, ty2 = ry + q.dy * zoom;
      var hx = X + (tx2 - X) * k, hy = Y + (ty2 - Y) * k - Math.sin(k * Math.PI) * 60;
      var k0 = Math.max(0, k - 0.12), tx0 = X + (tx2 - X) * k0, ty0 = Y + (ty2 - Y) * k0 - Math.sin(k0 * Math.PI) * 60;
      c.strokeStyle = "rgba(255,190,90,0.9)"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(tx0, ty0); c.lineTo(hx, hy); c.stroke();
      c.fillStyle = "rgba(255,240,200,0.9)"; c.beginPath(); c.arc(hx, hy, 2.5, 0, 6.3); c.fill();
    });
    c.restore();
  };

  /* ============================================================
     IL QUADRO: la sirena, la vita del ragno, la rabbia, il cantiere
     ============================================================ */
  AS.disegnaHUD = function (c, VW, VH, t, FONT) {
    if (!ST || !citta()) return;
    var vicino = inCitta(txC(), 90);
    if (allarme() && vicino) {
      var k = 0.5 + 0.5 * Math.sin(t * 4);
      var g = c.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.35, VW / 2, VH / 2, Math.max(VW, VH) * 0.75);
      g.addColorStop(0, "rgba(255,0,0,0)"); g.addColorStop(1, "rgba(200,10,0," + (0.12 + k * 0.16) + ")");
      c.fillStyle = g; c.fillRect(0, 0, VW, VH);
    }
    c.textAlign = "center";
    if (ST.fase === "sirena" && vicino) {
      var testo = "⚠ SIRENA · QUALCOSA DI ENORME VIENE VERSO " + citta().b.nome.split(",")[0].toUpperCase();
      c.font = "bold 13px " + FONT;
      var w = Math.min(VW - 20, c.measureText(testo).width + 30);
      c.fillStyle = Math.sin(t * 6) > 0 ? "rgba(150,10,6,0.9)" : "rgba(60,4,2,0.9)";
      c.fillRect(VW / 2 - w / 2, 70, w, 26);
      c.fillStyle = "#ffe8d8";
      if (c.measureText(testo).width > VW - 40) c.font = "bold 10px " + FONT;
      c.fillText(testo, VW / 2, 87);
    }
    var r = AS.colosso;
    if (r && !r.morto && vicino) {
      var bw = Math.min(560, VW * 0.7), bx = VW / 2 - bw / 2, by = 104;
      c.font = "12px " + FONT; c.fillStyle = "#efe6d0";
      c.fillText("IL RAGNO COLOSSALE · ATTACCA LA CITTÀ", VW / 2, by - 6);
      c.fillStyle = INK; c.fillRect(bx - 3, by - 1, bw + 6, 12);
      c.fillStyle = "rgba(60,8,6,0.9)"; c.fillRect(bx, by + 1, bw, 8);
      c.fillStyle = "#c0181c"; c.fillRect(bx, by + 1, bw * Math.max(0, r.vita / r.vitaMax), 8);
      c.fillStyle = "rgba(255,255,255,0.25)"; c.fillRect(bx, by + 1, bw * Math.max(0, r.vita / r.vitaMax), 2);
    }
    c.font = "11px " + FONT;
    if (ST.ira > 0 && vicino) {
      c.fillStyle = Math.sin(t * 6) > 0 ? "#ff6a52" : "#c03a2a";
      c.fillText("i soldati ce l'hanno con te · " + Math.ceil(ST.ira) + "s", VW / 2, r && !r.morto ? 134 : 78);
    } else if (ST.ferite.length && ST.fase === "pace" && vicino && conta("operaio")) {
      c.fillStyle = "rgba(242,194,26,0.85)";
      c.fillText("gli operai ricostruiscono · mancano " + ST.ferite.length + " blocchi", VW / 2, 78);
    }
    c.textAlign = "left";
  };

  /* ============================================================
     IL BAMBINO OMBRA
     Il primo figlio dello Scrittore: una bozza mai finita, buttata
     via, che vive al buio. È l'uomo nero di queste terre. Esce solo
     di notte e solo dove non c'è luce; se lo guardi sta fermo, se gli
     giri le spalle si avvicina. Non si uccide: colpito si scioglie e
     torna. Ogni notte che passa, e ogni volta che ti prende, cresce.
     ============================================================ */
  var SUSSURRI = ["papà?", "mi hai scritto tu?", "lui non mi ha finito", "giochi con me?", "perché sei bianco e io no?",
    "le altre pagine hanno un finale", "ho fame di luce", "conto fino a dieci", "non guardarmi", "guardami"];
  function so() { var st = P.G.stato(); st.ombra = st.ombra || { cresce: 0, t: 45, visto: 0, giorno: st.giorno }; return st.ombra; }
  function passoOmbra(dt, stato) {
    var Om = so();
    if (Om.giorno !== stato.giorno) { Om.giorno = stato.giorno; Om.cresce += 0.35; }
    var b = AS.bambino;
    if (b && (b.morto || b.vita <= 0 || BE.tutti.indexOf(b) < 0)) b = AS.bambino = null;
    if (b) return;
    if (!P.CI.notte(stato.ora)) Om.tregua = 0;   /* ucciso: fino al giorno dopo non torna */
    if (Om.tregua) return;
    if (!P.CI.notte(stato.ora) || (P.MT && P.MT.dentro) || C.morto > 0) return;
    Om.t -= dt;
    if (Om.t > 0) return;
    Om.t = 60 + Math.random() * 80;
    var tx = txC();
    if (C.y > (W.alto[tx] + 14) * TS) { Om.t = 20; return; }
    var lato = Math.random() < 0.5 ? -1 : 1, x = C.x + lato * (20 + Math.random() * 8) * TS, bx = u.giraT(Math.floor(x / TS)), y = W.alto[bx] * TS;
    if (W.LUCE.a(x, y - 30) > 0.5) { if (Math.random() < 0.5) dici("da qualche parte un bambino piange. Non qui: qui c'è luce."); return; }
    b = AS.bambino = BE.nasce("bambino", x, y, {});
    b.scala = 1 + Math.min(4, Om.cresce * 0.35);
    b.h = 44 * b.scala; b.w = 7 * b.scala; b.fade = 0; b.tSus = 2;
    dici(Om.visto ? "il bambino ombra è tornato. È più grande dell'ultima volta." : "laggiù, nel buio, c'è un bambino fatto d'ombra. Non girargli le spalle.");
    Om.visto++;
  }
  function vaVia(e, testo) { if (!e.va) { e.va = 1; if (testo) dici(testo); } }
  function pensaBambino(e, dt) {
    var Om = so();
    e.vy = 0;
    if (e.va) {
      e.fade -= dt * 1.3; e.vx *= 0.9;
      if (e.fade <= 0) { e.morto = true; e.vita = 0; AS.bambino = null; }
      return;
    }
    e.fade = Math.min(1, e.fade + dt * 0.6);
    var luce = W.LUCE.a(e.x, e.y - Math.min(e.h * 0.5, 40));
    if (!P.CI.notte(P.G.stato().ora)) { vaVia(e, "arriva il giorno: il bambino ombra si scioglie"); return; }
    if (luce > 0.55) { vaVia(e, "la luce l'ha fatto sparire. Per adesso."); return; }
    var dx = u.dxPx(e.x, C.x), ad = Math.abs(dx);
    if (ad > 60 * TS || (P.MT && P.MT.dentro)) { e.morto = true; e.vita = 0; AS.bambino = null; return; }
    /* lo guardi? (il coniglio è girato verso di lui) */
    e.guardato = (C.dir || 1) * dx < 0;
    var vel = e.guardato ? 0 : 50 + 16 * e.scala;
    if (ad < 4 * TS) vel = 80 + 25 * e.scala;
    e.dir = dx > 0 ? 1 : -1;
    e.vx += (e.dir * vel - e.vx) * Math.min(1, dt * 4);
    /* è un'ombra: passa nei muri, cammina sulla strada */
    e.x = u.giraPx(e.x + e.vx * dt);
    var g = W.alto[u.giraT(Math.floor(e.x / TS))] * TS;
    e.y += (g - e.y) * Math.min(1, dt * 6);
    e.passo = (e.passo || 0) + Math.abs(e.vx) * dt;
    e.tSus -= dt;
    if (e.tSus <= 0 && ad < 32 * TS) { e.tSus = 8 + Math.random() * 6; FX.parla ? FX.parla(e, SUSSURRI[Math.floor(Math.random() * SUSSURRI.length)], 3) : null; P.nota && P.nota(880, 620, 0.9, 0.025, "sine", 0, 0.3); }
    /* ti prende */
    if (C.morto <= 0 && ad < e.w + 12 && C.y > e.y - e.h && C.y - 40 < e.y) {
      C.ferisci(Math.min(60, Math.round(16 * e.scala)), e.x, 520, "bambino");
      Om.cresce += 1;
      if (P.G.scossa) P.G.scossa(8);
      vaVia(e, "ti ha preso. Ride, e diventa più grande.");
    }
  }
  /* nel pianeta si uccide tutto: anche lui. Ogni colpo lo fa più piccolo,
     e quando la vita finisce muore davvero (per stanotte) */
  function feritoBambino(e) {
    e.guardato = true;
    return true;
  }
  function muoreBambino(e) {
    so().cresce = Math.max(0, so().cresce - 1); so().tregua = 1;
    AS.bambino = null;
    if (P.FX) { FX.fumo(e.x, e.y - e.h / 2, 22, "#050306"); FX.fumo(e.x, e.y - e.h, 10, "#140c18"); }
    dici("il bambino ombra è morto. Stanotte non torna.");
  }
  S.bambino = { nome: "il bambino ombra", vita: 700, danno: 0, w: 8, h: 44, vel: 60, kb: 0, giro: 999, innocuo: 1, resta: 1, pesante: 1, polvere: 1,
    cadono: [["osso", 4, 9, 1], ["occhio", 1, 2, 0.6]], pensa: pensaBambino, disegna: function () { }, ferito: feritoBambino, muore: muoreBambino };

  function disegnaBambino(c, camX, camY, vw, vh, t) {
    var e = AS.bambino;
    if (!e || e.morto || !(e.fade > 0)) return;
    var X = u.dxPx(camX, e.x), Y = e.y - camY, s = e.scala || 1;
    if (X < -300 || X > vw + 300) return;
    c.save();
    /* l'alone di buio intorno: mangia la luce */
    var gb = c.createRadialGradient(X, Y - 30 * s, 4, X, Y - 30 * s, 70 * s);
    gb.addColorStop(0, "rgba(0,0,0," + 0.55 * e.fade + ")"); gb.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = gb; c.fillRect(X - 80 * s, Y - 110 * s, 160 * s, 130 * s);
    c.globalAlpha = e.fade;
    c.translate(X, Y); c.scale(s * (e.dir || 1), s);
    var w = Math.sin(e.passo * 0.08) * 3, ond = t * 3;
    c.fillStyle = "#030204"; c.strokeStyle = "rgba(90,80,110,0.55)"; c.lineWidth = 1.2 / s;
    /* le gambe sottili */
    c.fillRect(-3 + w, -14, 2.2, 14); c.fillRect(1 - w, -14, 2.2, 14);
    /* il vestitino d'ombra, sfilacciato in basso */
    c.beginPath(); c.moveTo(-5, -30);
    c.lineTo(5, -30); c.lineTo(9, -12);
    for (var k = 4; k >= -4; k--) c.lineTo(k * 2.2, -12 + Math.sin(ond + k) * 2.5 + (k % 2 ? 3 : 0));
    c.lineTo(-9, -12); c.closePath(); c.fill(); c.stroke();
    /* le braccia lunghe, troppo lunghe: crescono con lui */
    var lb = 16 + s * 4;
    c.beginPath(); c.moveTo(-4, -28); c.quadraticCurveTo(-9, -28 + lb * 0.5, -7 + Math.sin(ond * 0.7) * 2, -28 + lb);
    c.moveTo(4, -28); c.quadraticCurveTo(9, -28 + lb * 0.5, 7 + Math.sin(ond * 0.7 + 1) * 2, -28 + lb);
    c.lineWidth = 2.2; c.strokeStyle = "#030204"; c.stroke();
    /* la testa grande, coi capelli che fumano */
    c.beginPath(); c.arc(0, -38, 10, 0, 6.3); c.fill();
    c.strokeStyle = "rgba(90,80,110,0.55)"; c.lineWidth = 1.2 / s; c.stroke();
    c.fillStyle = "#030204";
    for (k = 0; k < 6; k++) { var a = Math.PI + k / 5 * Math.PI, rr = 3 + Math.sin(ond + k * 1.7) * 1.5; c.beginPath(); c.arc(Math.cos(a) * 10, -38 + Math.sin(a) * 10 - 2, rr, 0, 6.3); c.fill(); }
    /* gli occhi: bianchi, aperti se lo guardi, sottili se no */
    c.fillStyle = "#f4f0e8";
    var oh = e.guardato ? 2.6 : 0.8;
    c.beginPath(); c.ellipse(3, -39, 1.9, oh, 0, 0, 6.3); c.ellipse(-3.5, -39, 1.9, oh, 0, 0, 6.3); c.fill();
    /* il sorriso, quando è vicino */
    if (Math.abs(u.dxPx(e.x, C.x)) < 8 * TS) { c.strokeStyle = "#f4f0e8"; c.lineWidth = 0.8; c.beginPath(); c.arc(0, -34, 4, 0.3, Math.PI - 0.3); c.stroke(); }
    /* l'inchiostro che cola */
    c.fillStyle = "#030204";
    for (k = -1; k <= 1; k++) { var gk = (t * 0.6 + k * 0.33) % 1; c.beginPath(); c.ellipse(k * 5, -10 + gk * 12, 1.2, 1.8, 0, 0, 6.3); c.fill(); }
    c.restore();
  }
})(typeof window !== "undefined" ? window : globalThis);
