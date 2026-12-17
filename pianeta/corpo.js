/* ============================================================
   IL PIANETA — IL CORPO (corpo.js)
   Il coniglio del museo (museo/player.js: lo stesso corpo, la stessa
   animazione), con una fisica nuova: a blocchi.

     A D / ← →    cammina          SHIFT   corre
     SPAZIO / W   salta (tenuto: più in alto)
     S            scende dalle passerelle; giù per le scale a pioli
     W S          su e giù per le scale a pioli, e nell'acqua
     clic         usa quello che hai in mano, verso il mouse
                  (piccone: scava · blocco: costruisce · arma: colpisce)
     tasto destro lo stesso, ma nel muro di fondo (piccone e blocchi)
     E            apre, chiude, parla, scende alla metro
     Q            butta per terra quello che hai in mano
     1…0, rotella sceglie dalla barra

   Il corpo è un rettangolo di 14 × 34 pixel di mondo: passa in un
   buco largo un blocco e alto due. Sale da solo un gradino di un
   blocco. Le passerelle si attraversano da sotto. I funghi rossi
   rimbalzano. Le ragnatele tengono. I rovi pungono. Chi cade da
   troppo in alto si fa male.
   ============================================================ */
(function (root) {
  "use strict";

  var P = root.PIANETA;
  var u = P.u, B = P.B, D = B.def, W = P.W, O = P.O;
  var TS = P.TS, LH = P.LH;

  var HW = 7, HH = 34;
  var GRAV = 1650, SALTO = 575, PASSO = 175, CORSA = 300, CADUTA = 980;
  var COYOTE = 0.1, BUFFER = 0.13;

  var C = P.C = {
    x: 150 * TS, y: 100 * TS, vx: 0, vy: 0, aria: true, dir: 1,
    vita: 100, vitaMax: 100, en: 100, enMax: 100, enAttesa: 0,
    inv: 0, morto: 0, coyote: 0, buffer: 0, salto: false,
    scala: false, nuota: false, strato: 0,
    scavo: null, colpo: null, cad: 0, carica: 0,
    rampino: null, casa: null, cadutaDa: 0, spine: 0,
    lento: 0, mirino: { x: 0, y: 0 }, usaVicino: null,
    passoT: 0, fermo: 0
  };

  /* ============================================================
     LE COLLISIONI
     ============================================================ */
  function tileSolido(tx, ty) {
    return B.solido(W.fg(tx, ty));
  }
  /* un rettangolo (in pixel) tocca qualcosa di solido? */
  function tocca(x, y, conPiatti, piedePrima) {
    var x0 = Math.floor((x - HW) / TS), x1 = Math.floor((x + HW - 0.01) / TS);
    var y0 = Math.floor((y - HH) / TS), y1 = Math.floor((y - 0.01) / TS);
    for (var ty = y0; ty <= y1; ty++) {
      for (var tx = x0; tx <= x1; tx++) {
        var id = W.fg(tx, ty);
        if (B.solido(id)) return true;
        if (conPiatti && B.piatto(id) && piedePrima <= ty * TS + 0.5 && y > ty * TS) return true;
      }
    }
    return false;
  }
  C.tocca = tocca;

  function nelTile(px, py) { return W.fg(Math.floor(px / TS), Math.floor(py / TS)); }

  /* ============================================================
     IL PASSO
     ============================================================ */
  C.passo = function (dt, mira) {
    var g = P.giu, pr = P.premuto, m = P.mouse;
    C.mirino = mira;
    if (C.inv > 0) C.inv -= dt;
    if (C.cad > 0) C.cad -= dt;
    if (C.morto > 0) {
      C.morto -= dt;
      if (C.morto <= 0) rinasci();
      return;
    }

    /* nell'armadio: fermi, al buio, si guarda dalla fessura. Si esce
       con E, o muovendosi, o se l'armadio non c'è più */
    if (C.nascosto) {
      var na = C.nascosto, idA = W.fg(na.tx, na.ty);
      C.vx = 0; C.vy = 0;
      C.usaVicino = { tx: na.tx, ty: na.ty, id: idA };
      if (!D[idA] || D[idA].usa !== na.tipo || pr.usa || pr.salto || g.sx || g.dx) {
        if (na.tipo === "botola") C.y = na.ty * TS;
        C.nascosto = null; P.snd && P.snd("porta");
        if (pr.usa) pr.usa = false;
      }
      return;
    }

    /* l'energia torna, se non la si usa per un attimo */
    if (C.enAttesa > 0) C.enAttesa -= dt;
    else C.en = Math.min(C.enMax, C.en + 26 * dt);
    /* la vita torna pianissimo, da sola */
    C.vita = Math.min(C.vitaMax, C.vita + 0.6 * dt);

    var bloccato = P.fermo() || (P.G && P.G.uiAperta && P.G.uiAperta());
    var sx = !bloccato && g.sx, dx = !bloccato && g.dx;
    var su = !bloccato && g.su, giu = !bloccato && g.giu;
    var saltoGiu = !bloccato && (g.salto);
    var saltoP = !bloccato && (pr.salto || (pr.su && !C.scala && !C.nuota && !scalaQui()));

    /* dove si è: acqua, scala, tela, spine */
    var midT = nelTile(C.x, C.y - HH * 0.5);
    var liqMezzo = W.liq(Math.floor(C.x / TS), Math.floor((C.y - HH * 0.45) / TS));
    var eraNuota = C.nuota;
    C.nuota = liqMezzo >= 3;
    /* lo spruzzo, entrando e uscendo; sotto, le bolle */
    if (C.nuota !== eraNuota && Math.abs(C.vy) > 90 && P.FX && P.FX.spruzzo) {
      var tl = W.liqT(Math.floor(C.x / TS), Math.floor((C.y - HH * 0.45) / TS)) || 4;
      var cl = W.LQ.COLORI && W.LQ.COLORI[tl] ? W.LQ.COLORI[tl].su : [120, 170, 210];
      P.FX.spruzzo(C.x, C.y - HH * 0.45, "rgb(" + cl.join(",") + ")", 10 + Math.min(14, Math.abs(C.vy) / 40));
      P.snd("nuoto", 0.8);
    }
    if (W.liq(Math.floor(C.x / TS), Math.floor((C.y - HH * 0.9) / TS)) >= 6) {
      C.bolleT = (C.bolleT || 0) + dt;
      if (C.bolleT > 0.55 && P.FX && P.FX.bolla) { C.bolleT = 0; P.FX.bolla(C.x + C.dir * 6, C.y - HH * 0.85); }
    }
    var inTela = false, inSpine = false;
    for (var k = 0; k < 3; k++) {
      var id = nelTile(C.x, C.y - 4 - k * 18);
      if (D[id] && D[id].tela) inTela = true;
      if (D[id] && D[id].spine) inSpine = true;
    }
    if (inSpine) {
      C.spine -= dt;
      if (C.spine <= 0) { C.spine = 0.5; C.ferisci(5, C.x - C.dir * 10, 80, "rovi"); }
    }

    /* la scala a pioli: su e giù la si prende */
    if (scalaQui() && (su || giu) && !C.rampino) C.scala = true;
    if (!scalaQui()) C.scala = false;

    /* ---- orizzontale ---- */
    var corre = !bloccato && g.corsa;
    var max = (corre ? CORSA : PASSO) * (C.nuota ? 0.6 : 1) * (inTela ? 0.35 : 1) * (C.lento > 0 ? 0.5 : 1);
    var want = (dx ? 1 : 0) - (sx ? 1 : 0);
    var accel = C.aria ? 1250 : 2100;
    if (want) {
      if (want * C.vx < max) {
        C.vx += want * accel * dt;
        if (want * C.vx > max) C.vx = want * max;
      } else {
        /* più veloce del passo (un colpo, un rimbalzo): si rallenta piano */
        C.vx -= Math.sign(C.vx) * Math.min(Math.abs(C.vx) - max, 900 * dt);
      }
      C.fermo = 0;
    } else {
      var att = C.aria ? 3 : 14;
      C.vx -= C.vx * Math.min(1, att * dt);
      if (Math.abs(C.vx) < 4) C.vx = 0;
      C.fermo += dt;
    }
    if (C.lento > 0) C.lento -= dt;

    /* ---- verticale ---- */
    if (pr.salto || (saltoP && !C.scala)) C.buffer = BUFFER;
    if (C.buffer > 0) C.buffer -= dt;
    if (!C.aria) C.coyote = COYOTE; else if (C.coyote > 0) C.coyote -= dt;

    if (C.scala) {
      C.vy = su ? -150 : giu ? 150 : 0;
      C.vx *= 0.8;
      if (pr.salto) { C.scala = false; C.vy = -SALTO * 0.8; C.salto = true; }
    } else if (C.nuota) {
      C.vy += GRAV * 0.28 * dt;
      if (saltoGiu || su) C.vy -= 1150 * dt;
      if (giu) C.vy += 500 * dt;
      C.vy = u.fra(C.vy, -230, 150);
      if (pr.salto && liqMezzo < 6 && !C.aria) C.vy = -SALTO * 0.8;
      if (pr.salto) P.snd("nuoto");
      C.buffer = 0;
    } else {
      /* il salto: buffer e coyote, e alto quanto lo si tiene */
      if (C.buffer > 0 && C.coyote > 0 && !(giu && sopraPiatto())) {
        C.vy = -SALTO;
        C.aria = true; C.coyote = 0; C.buffer = 0; C.salto = true;
        P.snd("salto");
        C.cadutaDa = C.y;
      }
      if (C.salto && !saltoGiu && C.vy < -180) { C.vy *= 0.5; C.salto = false; }
      var gr = GRAV;
      /* l'ombrello aperto: si plana */
      var mano = O.inMano();
      if (mano && mano.id === "arma" && O.FORME[mano.forma].plana && saltoGiu && C.vy > 0) {
        C.vy = Math.min(C.vy, 90);
        gr = GRAV * 0.25;
      }
      C.vy += gr * dt * (inTela ? 0.25 : 1);
      if (inTela) C.vy = Math.min(C.vy, 60);
      if (C.vy > CADUTA) C.vy = CADUTA;
    }

    /* si scende da una passerella: giù + salto, o giù tenuto */
    C.scendi = giu && (pr.salto || g.salto || C.giuT > 0.25);
    C.giuT = giu ? (C.giuT || 0) + dt : 0;

    rampinoPasso(dt, bloccato);
    muovi(dt);

    /* il fungo rosso rimbalza */
    if (!C.aria && C.vyPrima > 380) {
      var sotto = nelTile(C.x, C.y - 2);
      if (D[sotto] && D[sotto].molla) {
        C.vy = -Math.max(780, C.vyPrima * 0.9); C.aria = true; C.salto = false;
        P.snd("salto", 1.4);
      }
    }

    /* il passo si sente */
    if (!C.aria && Math.abs(C.vx) > 30) {
      C.passoT += dt * Math.abs(C.vx) / 70;
      if (C.passoT > 1) { C.passoT = 0; P.snd("passo"); }
    }

    if (!bloccato) azioni(dt, mira);
    else { C.scavo = null; }

    /* la luce che il coniglio si porta dietro */
    var luce = 0.66;
    if (mano2() && (mano2().id === "lumino" || mano2().id === "lampada")) luce = 0.95;
    if (mano2() && mano2().id === "arma" && mano2().forma === "lampadina") luce = 0.8;
    W.LUCE.dinamiche.push({ x: C.x, y: C.y - HH * 0.6, v: luce });
  };
  function mano2() { return O.inMano(); }

  function scalaQui() {
    var a = nelTile(C.x, C.y - 6), b = nelTile(C.x, C.y - HH * 0.6);
    return !!((D[a] && D[a].scala) || (D[b] && D[b].scala));
  }
  function sopraPiatto() {
    return B.piatto(nelTile(C.x - HW + 1, C.y + 2)) || B.piatto(nelTile(C.x + HW - 1, C.y + 2));
  }

  /* il movimento vero: prima x, poi y, a passi corti */
  function muovi(dt) {
    var dxT = C.vx * dt, dyT = C.vy * dt;
    var n = Math.max(1, Math.ceil(Math.max(Math.abs(dxT), Math.abs(dyT)) / 6));
    var sx = dxT / n, sy = dyT / n;
    var eraAria = C.aria;
    C.vyPrima = C.vy;
    var aTerra = false;
    for (var i = 0; i < n; i++) {
      /* x */
      if (sx) {
        var nx = C.x + sx;
        if (!tocca(nx, C.y, false)) C.x = nx;
        else {
          /* un gradino di un blocco si sale da soli */
          var gradino = (!C.aria || C.scala) && !tocca(nx, C.y - TS - 1, false) && !tocca(C.x, C.y - TS - 1, false);
          if (gradino) { C.y -= TS; C.x = nx; C.salitoT = 0.08; }
          else { C.vx = 0; sx = 0; }
        }
      }
      /* y */
      if (sy) {
        var ny = C.y + sy;
        var piatti = sy > 0 && !C.scendi && !C.scala;
        if (!tocca(C.x, ny, piatti, C.y)) C.y = ny;
        else {
          if (sy > 0) {
            /* si appoggia esattamente sul bordo del blocco */
            C.y = Math.floor(ny / TS) * TS;
            if (tocca(C.x, C.y, piatti, C.y)) C.y = Math.floor(C.y / TS) * TS - 0.001;
            aTerra = true;
          } else {
            C.y = Math.ceil((ny - HH) / TS) * TS + HH;
          }
          C.vy = 0; sy = 0;
        }
      }
    }
    /* si è per terra? un pixel sotto c'è qualcosa */
    if (!aTerra) aTerra = C.vy >= 0 && tocca(C.x, C.y + 1, !C.scendi, C.y);
    C.aria = !aTerra && !C.scala;
    if (aTerra && eraAria) {
      var v = C.vyPrima;
      if (v > 220) P.snd("atterra", Math.min(1.5, v / 600));
      /* chi cade da troppo in alto si fa male */
      if (v > 900 && !C.nuota) C.ferisci(Math.round((v - 900) * 0.12 + 6), null, 0, "caduta");
      C.salto = false;
    }
    if (C.y > LH * TS + 200) C.y = LH * TS - 60;
    if (C.y < -400) { C.y = -400; C.vy = 0; }
    C.x = u.giraPx(C.x);
  }

  /* ============================================================
     LE AZIONI
     ============================================================ */
  function distT(px, py) {
    var dx = u.dxPx(C.x, px) / TS, dy = (py - (C.y - HH * 0.55)) / TS;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function azioni(dt, mira) {
    var pr = P.premuto, m = P.mouse;
    var mano = O.inMano();

    /* la barra: numeri e rotella */
    for (var s = 1; s <= 10; s++) if (pr["s" + s]) { O.sel = s - 1; C.scavo = null; C.carica = 0; }
    if (m.rot && !(P.G && P.G.rotellaPresa && P.G.rotellaPresa())) { O.sel = (O.sel + (m.rot > 0 ? 1 : -1) + 10) % 10; C.carica = 0; }
    if (pr.strato) { C.strato = C.strato ? 0 : 1; P.G && P.G.dici && P.G.dici(C.strato ? "il muro di fondo" : "davanti"); }

    var sin = m.sin && !m.sopraUI, des = m.des && !m.sopraUI;
    if (P.TOCCO && P.TOCCO.fuoco) sin = true;
    /* lo strato: col tasto destro si lavora nel fondo (o Z inverte) */
    var strato = des ? 1 : 0;
    if (C.strato) strato = 1 - strato;
    var usa = sin || des;

    /* da che parte guarda: verso il mouse quando si usa qualcosa */
    var dxm = u.dxPx(C.x, mira.x);
    if (usa || (C.colpo && C.colpo.t < C.colpo.dur)) C.dir = dxm >= 0 ? 1 : -1;
    else if (Math.abs(C.vx) > 20) C.dir = C.vx > 0 ? 1 : -1;

    /* E: quello che c'è vicino */
    C.usaVicino = cercaUsabile(mira);
    if (pr.usa) usaQualcosa(C.usaVicino);

    /* Q: buttare */
    if (pr.butta && mano) {
      var via = mano.id === "arma" ? mano : { id: mano.id, n: 1 };
      if (P.BE) P.BE.cadi(C.x + C.dir * 20, C.y - 30, via, C.dir * 180, -160);
      if (mano.id === "arma") O.zaino[O.sel] = null; else O.consuma(O.sel);
    }

    if (C.colpo) { C.colpo.t += dt; if (C.colpo.t > C.colpo.dur) C.colpo = null; }

    if (!mano) { C.scavo = null; return; }
    var d = mano.id === "arma" ? null : O.def[mano.id];

    if (d && d.tipo === "piccone") {
      if (usa) scava(dt, mira, d, strato); else C.scavo = null;
      return;
    }
    C.scavo = null;
    if (d && d.tipo === "blocco") {
      if (usa) costruisci(mira, mano, d, strato);
      return;
    }
    if (d && (d.tipo === "cura" || d.tipo === "cresci")) {
      if ((m.sinP || (P.TOCCO && P.TOCCO.fuocoP)) && C.cad <= 0) mangia(mano, d);
      return;
    }
    if (d && d.tipo === "lancio") {
      if (sin && C.cad <= 0) lancia(mano, d, mira);
      return;
    }
    if (d && d.tipo === "rampino") {
      if (m.sinP || (P.TOCCO && P.TOCCO.fuocoP)) {
        if (C.rampino) C.rampino = null;
        else lanciaRampino(mira);
      }
      return;
    }
    if (mano.id === "arma") {
      arma(dt, mano, mira, sin, des);
      /* la gomma, oltre a colpire, cancella: tre blocchi per tre */
      if (mano.forma === "gomma") gomma(dt, mira, sin, strato, mano); else C.gomma = null;
    } else C.gomma = null;
  }

  /* ---- LA GOMMA: tenendo premuto si strofina un quadrato di tre per
     tre dove punta la mira. Quando la gomma ha finito, il quadrato è
     cancellato: i blocchi (come il piccone, e quello che lasciano
     cade), e le bestie che c'erano dentro. Le più grosse no: a quelle
     la gomma fa solo tanto male. Più l'arma è forte, più duro e più
     in fretta cancella ---- */
  function gomma(dt, mira, tieni, strato, a) {
    if (!tieni) { C.gomma = null; return; }
    var tx = Math.floor(u.giraPx(mira.x) / TS), ty = Math.floor(mira.y / TS);
    if (distT(tx * TS + TS / 2, ty * TS + TS / 2) > 5.6) { C.gomma = null; return; }
    var pot = Math.min(3, a.liv || 1), vel = 1.1 + (a.liv || 1) * 0.35 + (a.rar || 0) * 0.3;
    if (!C.gomma || C.gomma.tx !== tx || C.gomma.ty !== ty || C.gomma.s !== strato) C.gomma = { tx: tx, ty: ty, s: strato, k: 0 };
    var dur = 0, celle = [], dx, dy;
    for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) {
      var id = strato ? W.bg(tx + dx, ty + dy) : W.fg(tx + dx, ty + dy);
      if (!id) continue;
      var bd = D[id];
      if (bd.liv > pot || bd.liv >= 99 || bd.usa === "metro" || bd.usa === "altare") continue;
      dur = Math.max(dur, bd.dur * (strato ? 0.6 : 1));
      celle.push([tx + dx, ty + dy, id]);
    }
    var X0 = (tx - 1) * TS, Y0 = (ty - 1) * TS, dentro = [];
    if (P.BE && !strato) P.BE.tutti.forEach(function (e) {
      if (e.vita <= 0) return;   /* la gomma cancella anche gli amici: qui si cancella tutto */
      if (u.dxPx(e.x, X0 + 3 * TS) > -e.w && u.dxPx(e.x, X0) < e.w && Y0 < e.y && Y0 + 3 * TS > e.y - e.h) dentro.push(e);
    });
    C.gomma.n = celle.length + dentro.length;
    if (!C.gomma.n) { C.gomma.k = 0; return; }
    if (dentro.length) dur = Math.max(dur, 0.45);
    C.gomma.k += dt / (Math.max(0.12, dur) / vel);
    C.gommaT = (C.gommaT || 0) + dt;
    if (C.gommaT > 0.09) {
      C.gommaT = 0;
      P.snd("scava", 0.6);
      if (P.FX) P.FX.polvere(X0 + Math.random() * 3 * TS, Y0 + Math.random() * 3 * TS, Math.random() < 0.5 ? "#e8a8b0" : "#f2e8e0", 2);
    }
    if (C.gomma.k < 1) return;
    /* cancellato */
    celle.forEach(function (q) {
      if ((strato ? W.bg(q[0], q[1]) : W.fg(q[0], q[1])) !== q[2]) return;
      var giu = W.togli(q[0], q[1], strato);
      giu.forEach(function (it) { if (P.BE) P.BE.cadi(q[0] * TS + TS / 2, q[1] * TS + TS / 2, it); });
      if (P.FX) P.FX.polvere(q[0] * TS + TS / 2, q[1] * TS + TS / 2, "#e8a8b0", 3);
    });
    dentro.forEach(function (e) {
      if (e.s.boss || e.s.pesante) P.BE.ferisci(e, (a.danno || 5) * 6, C.x, 200, false, { forte: true });
      else {
        if (P.FX) { P.FX.polvere(e.x, e.y - e.h / 2, "#f2e8e0", 14); P.FX.numero(e.x, e.y - e.h - 6, "cancellato", "#e8a8b0"); }
        P.BE.ferisci(e, e.vita + 1, C.x, 0, true);
      }
    });
    P.snd("rompi");
    if (P.BE && P.BE.rumore) P.BE.rumore(tx * TS, ty * TS);
    C.gomma = null;
  }

  /* ---- scavare ---- */
  function scava(dt, mira, d, strato) {
    var tx = Math.floor(u.giraPx(mira.x) / TS), ty = Math.floor(mira.y / TS);
    if (distT(tx * TS + TS / 2, ty * TS + TS / 2) > d.portata) { C.scavo = null; return; }
    var id = strato ? W.bg(tx, ty) : W.fg(tx, ty);
    if (!id) {
      /* niente davanti: col clic si prova il fondo, come una mano che tasta */
      C.scavo = null; return;
    }
    var bd = D[id];
    if (bd.liv > d.pot) {
      if (P.premuto.salto !== true && Math.random() < dt * 3) P.snd("no", 0.5);
      C.scavo = { tx: tx, ty: ty, s: strato, k: 0, duro: true };
      return;
    }
    if (!C.scavo || C.scavo.tx !== tx || C.scavo.ty !== ty || C.scavo.s !== strato) C.scavo = { tx: tx, ty: ty, s: strato, k: 0 };
    var dur = Math.max(0.05, bd.dur * (strato ? 0.6 : 1)) / d.vel;
    C.scavo.k += dt / dur;
    C.scavoT = (C.scavoT || 0) + dt;
    if (C.scavoT > 0.16) { C.scavoT = 0; P.snd("scava"); if (P.FX) P.FX.polvere(tx * TS + TS / 2, ty * TS + TS / 2, bd.c1 || "#777", 2); }
    if (C.scavo.k >= 1) {
      var cadute = W.togli(tx, ty, strato);
      P.snd("rompi");
      if (P.FX) P.FX.polvere(tx * TS + TS / 2, ty * TS + TS / 2, bd.c1 || "#888", 8);
      cadute.forEach(function (it) { if (P.BE) P.BE.cadi(tx * TS + TS / 2, ty * TS + TS / 2, it); });
      C.scavo = null;
      if (P.BE && P.BE.rumore) P.BE.rumore(tx * TS, ty * TS);
    }
  }

  /* ---- costruire ---- */
  var ultimoPosa = 0;
  function costruisci(mira, mano, d, strato) {
    var ora = P.tempo || 0;
    if (ora - ultimoPosa < 0.09) return;
    var tx = Math.floor(u.giraPx(mira.x) / TS), ty = Math.floor(mira.y / TS);
    if (distT(tx * TS + TS / 2, ty * TS + TS / 2) > 6.2) return;
    var id = d.blocco;
    if (strato === 0 && B.solido(id)) {
      /* non ci si mura dentro (né si mura una bestia) */
      var X0 = tx * TS, Y0 = ty * TS;
      if (u.dxPx(C.x, X0 + TS) > -HW && u.dxPx(C.x, X0) < HW && Y0 < C.y && Y0 + TS > C.y - HH) return;
      if (P.BE && P.BE.occupato && P.BE.occupato(X0, Y0)) return;
    }
    var ok;
    if (id === 28 && strato === 0) ok = W.mettiPorta(tx, ty);
    else ok = W.metti(tx, ty, id, strato);
    if (ok) {
      O.consuma(O.sel);
      ultimoPosa = ora;
      P.snd("posa");
    }
  }

  function mangia(mano, d) {
    if (d.tipo === "cura") {
      if (C.vita >= C.vitaMax) { P.snd("no"); return; }
      C.vita = Math.min(C.vitaMax, C.vita + d.cura);
      P.G && P.G.dici && P.G.dici("+" + d.cura + " vita");
    } else {
      if (d.vita) { C.vitaMax += d.vita; C.vita += d.vita; P.G && P.G.dici && P.G.dici("la vita cresce: " + C.vitaMax); }
      if (d.energia) { C.enMax += d.energia; C.en += d.energia; P.G && P.G.dici && P.G.dici("l'energia cresce: " + C.enMax); }
    }
    P.snd("cura");
    O.consuma(O.sel);
    C.cad = 0.35;
  }

  function mano0() { return { x: C.x + C.dir * 6, y: C.y - HH * 0.55 }; }

  function lancia(mano, d, mira) {
    var h = mano0();
    var ang = Math.atan2(mira.y - h.y, u.dxPx(h.x, mira.x));
    var v = d.proj === "bomba" ? 560 : 820;
    if (P.PR) P.PR.spara({
      x: h.x, y: h.y, vx: Math.cos(ang) * v + C.vx * 0.3, vy: Math.sin(ang) * v,
      grav: d.proj === "bomba" ? 900 : 500, tipo: d.proj, danno: d.danno, amico: true,
      esplode: d.proj === "bomba" ? 3 : 0, vita: d.proj === "bomba" ? 1.6 : 2, rimbalza: d.proj === "bomba" ? 0.4 : 0
    });
    P.snd("fionda");
    O.consuma(O.sel);
    C.cad = d.proj === "bomba" ? 0.5 : 0.18;
  }

  /* ---- le armi ---- */
  function arma(dt, a, mira, sin, des) {
    var f = O.FORME[a.forma];
    var h = mano0();
    var ang = Math.atan2(mira.y - h.y, u.dxPx(h.x, mira.x));
    C.angolo = ang;
    var mal = a.mal;

    /* l'ombrello col destro fa da scudo */
    C.scudo = !!(f.scudo && des);

    if (f.tipo === "carica") {
      if (sin) { C.carica = Math.min(1, C.carica + dt / f.carica); return; }
      if (C.carica > 0.08 && C.cad <= 0) {
        if (!spendi(f.en)) { C.carica = 0; return; }
        var k = C.carica;
        sparaColpo(a, f, h, ang, f.vel * (0.55 + 0.45 * k), a.danno * (0.5 + k * 1.6));
        C.cad = a.cad; C.carica = 0;
      }
      return;
    }
    if (!sin || C.cad > 0) return;

    if (f.tipo === "mischia" || f.tipo === "affondo") {
      C.cad = a.cad;
      var dur = Math.max(0.12, a.cad * 0.85);
      C.colpo = { t: 0, dur: dur, ang: ang, forma: a.forma, rar: a.rar, affondo: f.tipo === "affondo", lato: (C.colpoLato = -(C.colpoLato || 1)) };
      P.snd(f.suono);
      var portata = f.portata * (mal === "torna" ? 1.35 : 1);
      var danno = a.danno * (mal === "ride" && Math.random() < 0.18 ? 3 : 1);
      if (P.BE) {
        var colpiti = P.BE.colpisciArco(h.x, h.y, portata + 14, ang, f.arco, danno, f.kb, { mal: mal, beve: f.beve, arma: a });
        if (colpiti && f.beve) C.vita = Math.min(C.vitaMax, C.vita + danno * f.beve * colpiti);
        if (colpiti && mal === "beve") C.vita = Math.min(C.vitaMax, C.vita + danno * 0.1 * colpiti);
      }
      /* la gomma e lo scudo cancellano i colpi che arrivano */
      if (P.PR && (f.cancella || f.scudo)) P.PR.cancella(h.x, h.y, portata + 10, ang, f.arco);
      /* le forbici tagliano le tele, la mazza rompe il vetro */
      if (f.tela || f.rompe) {
        for (var r = 0.5; r <= portata / TS + 0.5; r += 0.5) {
          var px = h.x + Math.cos(ang) * r * TS, py = h.y + Math.sin(ang) * r * TS;
          var tx = Math.floor(u.giraPx(px) / TS), ty = Math.floor(py / TS), id = W.fg(tx, ty);
          if ((f.tela && D[id] && D[id].tela) || (f.rompe && (id === 14 || id === 30 || id === 23))) {
            W.togli(tx, ty, 0).forEach(function (it) { P.BE && P.BE.cadi(tx * TS + 10, ty * TS + 10, it); });
            P.snd("rompi", 0.6);
          }
        }
      }
      return;
    }
    if (f.tipo === "tiro") {
      if (!spendi(f.en)) return;
      C.cad = a.cad;
      var n = f.raffica || 1;
      for (var q = 0; q < n; q++) {
        (function (q) {
          var fai = function () {
            var hh = mano0();
            var an = Math.atan2(C.mirino.y - hh.y, u.dxPx(hh.x, C.mirino.x)) + (Math.random() - 0.5) * 2 * (f.sparsa || 0);
            sparaColpo(a, f, hh, an, f.vel, a.danno);
          };
          if (q === 0) fai(); else setTimeout(fai, q * 70);
        })(q);
      }
      return;
    }
    if (f.tipo === "fulmine") {
      if (!spendi(f.en)) return;
      C.cad = a.cad;
      P.snd(f.suono);
      if (P.BE) P.BE.fulmine(h.x, h.y, ang, f.portata, a.danno, f.catena, mal);
      return;
    }
    if (f.tipo === "fiamma") {
      if (!spendi(f.en)) return;
      C.cad = a.cad;
      P.snd(f.suono, 0.7);
      if (P.PR) P.PR.spara({
        x: h.x + Math.cos(ang) * 14, y: h.y + Math.sin(ang) * 14,
        vx: Math.cos(ang + (Math.random() - 0.5) * 0.3) * 380 + C.vx * 0.5, vy: Math.sin(ang + (Math.random() - 0.5) * 0.3) * 380,
        grav: -120, tipo: "fiamma", danno: a.danno, amico: true, vita: 0.32, brucia: 1, attraversa: 1, mal: mal
      });
    }
  }
  function spendi(en) {
    if (C.en < en) { if (C.cad <= 0) { P.snd("no", 0.6); C.cad = 0.25; } return false; }
    C.en -= en; C.enAttesa = 0.7;
    return true;
  }
  function sparaColpo(a, f, h, ang, vel, danno) {
    if (!P.PR) return;
    P.snd(f.suono);
    P.PR.spara({
      x: h.x + Math.cos(ang) * 16, y: h.y + Math.sin(ang) * 16,
      vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel, grav: f.grav,
      tipo: f.proj, danno: danno * (a.mal === "ride" && Math.random() < 0.18 ? 3 : 1), amico: true,
      esplode: f.esplode || 0, acqua: f.acqua, rallenta: f.rallenta, mal: a.mal,
      rimbalza: a.mal === "torna" ? 0.75 : 0, rimbalzi: a.mal === "torna" ? 3 : 0, vita: 2.2
    });
  }

  /* ---- il rampino: il filo di ragno ---- */
  function lanciaRampino(mira) {
    var h = mano0();
    var ang = Math.atan2(mira.y - h.y, u.dxPx(h.x, mira.x));
    C.rampino = { x: h.x, y: h.y, vx: Math.cos(ang) * 1100, vy: Math.sin(ang) * 1100, preso: false, L: 0, t: 0 };
    P.snd("rampino");
  }
  function rampinoPasso(dt, bloccato) {
    var r = C.rampino;
    if (!r) return;
    var h = { x: C.x, y: C.y - HH * 0.6 };
    if (!r.preso) {
      r.t += dt;
      var n = 4;
      for (var i = 0; i < n; i++) {
        r.x += r.vx * dt / n; r.y += r.vy * dt / n;
        var tx = Math.floor(u.giraPx(r.x) / TS), ty = Math.floor(r.y / TS);
        if (B.solido(W.fg(tx, ty)) || B.piatto(W.fg(tx, ty))) {
          r.preso = true;
          var dx = u.dxPx(h.x, r.x), dy = r.y - h.y;
          r.L = Math.sqrt(dx * dx + dy * dy);
          P.snd("aggancia");
          break;
        }
      }
      var dd = Math.sqrt(Math.pow(u.dxPx(h.x, r.x), 2) + Math.pow(r.y - h.y, 2));
      if (dd > 15 * TS || r.t > 0.6) C.rampino = null;
      return;
    }
    /* agganciato: il filo si accorcia tenendo il clic (o su), e il
       coniglio ci dondola sotto come un pendolo */
    var g = P.giu;
    if (!bloccato && (P.mouse.sin || g.su || (P.TOCCO && P.TOCCO.fuoco))) r.L = Math.max(28, r.L - 420 * dt);
    if (!bloccato && g.giu) r.L = Math.min(15 * TS, r.L + 260 * dt);
    if (P.premuto.salto) {
      C.rampino = null;
      C.vy = Math.min(C.vy, -SALTO * 0.75);
      C.salto = true;
      return;
    }
    if (!B.solido(W.fg(Math.floor(u.giraPx(r.x) / TS), Math.floor(r.y / TS))) && !B.piatto(W.fg(Math.floor(u.giraPx(r.x) / TS), Math.floor(r.y / TS)))) {
      C.rampino = null; return;
    }
    var dx2 = u.dxPx(r.x, h.x), dy2 = h.y - r.y;
    var dist = Math.sqrt(dx2 * dx2 + dy2 * dy2) || 1;
    if (dist > r.L) {
      var nx = dx2 / dist, ny = dy2 / dist;
      /* la velocità che allontana dal gancio si toglie */
      var vr = C.vx * nx + C.vy * ny;
      if (vr > 0) { C.vx -= vr * nx; C.vy -= vr * ny; }
      /* e si tira verso il gancio quanto manca */
      var tira = (dist - r.L) * 9;
      C.vx -= nx * tira * dt * 60 * 0.1;
      C.vy -= ny * tira * dt * 60 * 0.1;
      C.salto = false;
    }
  }

  /* ---- E ---- */
  function cercaUsabile(mira) {
    /* prima quello sotto il mouse, se è vicino; poi quello intorno */
    var mtx = Math.floor(u.giraPx(mira.x) / TS), mty = Math.floor(mira.y / TS);
    var id = W.fg(mtx, mty);
    if (D[id] && D[id].usa && distT(mtx * TS + 10, mty * TS + 10) < 4) return { tx: mtx, ty: mty, id: id };
    if (P.BE && P.BE.mercanteVicino && P.BE.mercanteVicino(C.x, C.y)) return { npc: "armaiolo" };
    /* il giorno delle porte le assi vengono prima delle chiacchiere */
    if (P.SE && P.SE.usabile) { var su0 = P.SE.usabile(C.x, C.y, "assi"); if (su0) return su0; }
    if (P.GE && P.GE.vicino) { var gid = P.GE.vicino(C.x, C.y); if (gid != null) return { npc: "gente", gid: gid }; }
    if (P.SE && P.SE.usabile) { var su = P.SE.usabile(C.x, C.y); if (su) return su; }
    var cx = Math.floor(C.x / TS), cy = Math.floor((C.y - 10) / TS);
    for (var r = 0; r <= 2; r++) {
      for (var dy = -2; dy <= 1; dy++) {
        for (var s = -1; s <= 1; s += 2) {
          var tx = cx + r * s;
          var i2 = W.fg(tx, cy + dy);
          if (D[i2] && D[i2].usa) return { tx: tx, ty: cy + dy, id: i2 };
        }
      }
    }
    return null;
  }
  function usaQualcosa(q) {
    if (!q) return;
    if (q.npc === "armaiolo") { P.G && P.G.apriArmeria && P.G.apriArmeria(); return; }
    if (q.npc === "gente") { P.GE && P.GE.parla(q.gid); return; }
    if (q.npc === "settimana") { P.SE.usa(q); return; }
    var d = D[q.id];
    if (d.usa === "porta") {
      /* non si chiude una porta su sé stessi */
      if (q.id === 29) {
        var X0 = q.tx * TS;
        if (u.dxPx(C.x, X0 + TS) > -HW && u.dxPx(C.x, X0) < HW) return;
      }
      W.porta(q.tx, q.ty); P.snd("porta");
    } else if (d.usa === "cassa") {
      P.G && P.G.apriCassa && P.G.apriCassa(q.tx, q.ty);
    } else if (d.usa === "metro") {
      P.G && P.G.vaiStazione && P.G.vaiStazione();
    } else if (d.usa === "altare") {
      P.BE && P.BE.svegliaRagno && P.BE.svegliaRagno(q.tx, q.ty);
    } else if (d.usa === "ascensore") {
      P.G && P.G.apriAscensore && P.G.apriAscensore(q.tx, q.ty);
    } else if (d.usa === "armadio") {
      /* dentro: ci si mette davanti al pezzo di sotto, e non ci si vede più */
      var tyA = q.id === 63 ? q.ty + 1 : q.ty;
      C.nascosto = { tx: q.tx, ty: tyA, tipo: "armadio" };
      C.x = q.tx * TS + TS / 2; C.y = (tyA + 1) * TS; C.vx = 0; C.vy = 0;
      P.snd("porta");
      if (P.SE && P.SE.nascosto) P.SE.nascosto("armadio", q.tx, tyA);
    } else if (d.usa === "letto") {
      /* sotto il letto: pancia a terra, si vede solo il pavimento */
      C.nascosto = { tx: q.tx, ty: q.ty, tipo: "letto" };
      C.x = q.tx * TS + TS / 2; C.y = (q.ty + 1) * TS; C.vx = 0; C.vy = 0;
      P.snd("passo");
      if (P.SE && P.SE.nascosto) P.SE.nascosto("letto", q.tx, q.ty);
    } else if (d.usa === "botola") {
      /* giù nella botola: si chiude sopra la testa */
      C.nascosto = { tx: q.tx, ty: q.ty, tipo: "botola" };
      C.x = q.tx * TS + TS / 2; C.y = (q.ty + 1) * TS; C.vx = 0; C.vy = 0;
      P.snd("porta");
      if (P.SE && P.SE.nascosto) P.SE.nascosto("botola", q.tx, q.ty);
    } else if (P.RG && P.RG.usa) {
      /* le cose delle regioni: la radio, la campana (regioni.js) */
      P.RG.usa(d.usa, q);
    }
  }

  /* ============================================================
     IL DOLORE E LA MORTE
     ============================================================ */
  C.ferisci = function (danno, daX, kb, chi) {
    if (C.morto > 0 || C.inv > 0 || danno <= 0) return false;
    /* l'ombrello aperto davanti para quello che arriva da davanti */
    if (C.scudo && daX != null && Math.sign(u.dxPx(C.x, daX)) === C.dir) { danno *= 0.25; P.snd("colpito", 0.5); }
    C.vita -= danno;
    C.inv = 0.55;
    if (daX != null && kb) {
      var s = u.dxPx(daX, C.x) >= 0 ? 1 : -1;
      C.vx = s * kb; C.vy = Math.min(C.vy, -kb * 0.6); C.aria = true;
    }
    P.snd("ferito");
    if (P.FX) P.FX.sangue(C.x, C.y - HH * 0.6, 6);
    if (P.G && P.G.scossa) P.G.scossa(Math.min(10, 3 + danno * 0.3));
    if (C.vita <= 0) muori(chi);
    return true;
  };
  function muori(chi) {
    C.vita = 0;
    C.morto = 3;
    C.rampino = null;
    C.colpo = null;
    P.snd("muore");
    /* si perde un terzo delle ossa: restano per terra dove si è morti */
    var ossa = O.conta("osso"), perse = Math.floor(ossa / 3);
    if (perse > 0) { O.togli("osso", perse); if (P.BE) P.BE.cadi(C.x, C.y - 20, { id: "osso", n: perse }, 0, -200); }
    P.G && P.G.morte && P.G.morte(chi, perse);
  }
  function rinasci() {
    var c = C.casa || W.luoghi.risveglio;
    if (W.assicura) W.assicura(c.x);
    C.x = c.x * TS + TS / 2; C.y = c.y * TS + TS;
    /* se il posto è murato si sale finché c'è aria */
    var k = 0;
    while (tocca(C.x, C.y, false) && k++ < 200) C.y -= TS;
    C.vx = C.vy = 0; C.vita = C.vitaMax; C.en = C.enMax; C.inv = 2;
    C.morto = 0;
    P.G && P.G.rinato && P.G.rinato();
  }
  C.rinasci = rinasci;

  /* mettere il coniglio in un punto (in blocchi), sul primo appoggio */
  C.posa = function (tx, ty) {
    /* il mondo grande nasce a pezzi: dove si arriva deve esserci già */
    if (W.assicura) W.assicura(tx);
    C.x = tx * TS + TS / 2; C.y = ty * TS;
    var k = 0;
    while (!tocca(C.x, C.y + 1, true, C.y) && k++ < 300) C.y += TS / 2;
    k = 0;
    while (tocca(C.x, C.y, false) && k++ < 300) C.y -= TS / 2;
    C.vx = C.vy = 0;
  };

  /* ============================================================
     IL DISEGNO
     ============================================================ */
  var coniglio = null;
  C.disegna = function (c, camX, camY, t, dt) {
    var R = root.MUSEO && root.MUSEO.RABBIT;
    var X = u.dxPx(camX, C.x), Y = C.y - camY;
    /* nell'armadio: solo due occhi nella fessura fra le ante */
    if (C.nascosto) {
      var bl = (t % 4.2) < 0.12;
      c.fillStyle = "rgba(236,229,212,0.9)";
      var oy = C.nascosto.tipo === "armadio" ? -31 : -4;
      if (!bl) { c.fillRect(Math.round(X) - 3, Math.round(Y) + oy, 2, 2); c.fillRect(Math.round(X) + 1, Math.round(Y) + oy, 2, 2); }
      return;
    }
    /* il filo del rampino */
    if (C.rampino) {
      var rx = u.dxPx(camX, C.rampino.x), ry = C.rampino.y - camY;
      c.strokeStyle = "rgba(235,232,222,0.8)"; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(X, Y - HH * 0.6); c.lineTo(rx, ry); c.stroke();
      c.fillStyle = "#8a8478"; c.fillRect(rx - 2.5, ry - 2.5, 5, 5);
    }
    if (C.morto > 0) {
      /* il coniglio non c'è: c'è una macchia che si scioglie */
      var k = Math.min(1, (3 - C.morto) / 1.2);
      c.fillStyle = "rgba(120,10,12," + (0.7 * (1 - k * 0.5)) + ")";
      c.beginPath(); c.ellipse(X, Y - 2, 14 + k * 20, 4 + k * 2, 0, 0, 6.3); c.fill();
      return;
    }
    var lampeggia = C.inv > 0 && C.inv < 1.6 && Math.floor(t * 18) % 2 === 0;
    var mano = O.inMano();
    var dietro = C.colpo && Math.cos(C.colpo.ang) * C.dir < 0;
    if (dietro) disegnaInMano(c, X, Y, t, mano);
    if (R && R.draw) {
      if (!coniglio) {
        R.make(0);
        coniglio = R.get();
        try { R.shape(); } catch (e) { }
      }
      R.adopt(coniglio);
      coniglio.scale = 0.42;
      coniglio.dir = C.dir;
      coniglio.ground = !C.aria || C.scala;
      coniglio.hop = C.aria && !C.scala ? Math.min(1, Math.abs(C.vy) / 880 + 0.35) : 0;
      coniglio.idle = C.fermo;
      coniglio.speed = Math.abs(C.vx) * 2.9 + (C.scala && Math.abs(C.vy) > 1 ? 300 : 0);
      try { R.anima(dt); } catch (e) { }
      coniglio.x = X; coniglio.y = Y + (C.salitoT > 0 ? 0 : 0);
      if (!lampeggia) {
        try { R.draw(c, null, t); } catch (e) { riserva(c, X, Y); }
      }
    } else if (!lampeggia) riserva(c, X, Y);
    if (!dietro) disegnaInMano(c, X, Y, t, mano);
    if (C.salitoT > 0) C.salitoT -= dt;
  };
  function riserva(c, X, Y) {
    c.fillStyle = "#dcd5c6";
    c.beginPath(); c.ellipse(X, Y - 16, 12, 14, 0, 0, 6.3); c.fill();
    c.beginPath(); c.arc(X + C.dir * 8, Y - 34, 8, 0, 6.3); c.fill();
    c.fillRect(X + C.dir * 4 - 2, Y - 54, 4, 16); c.fillRect(X + C.dir * 9 - 2, Y - 52, 4, 14);
  }

  function disegnaInMano(c, X, Y, t, mano) {
    if (!mano) return;
    var hx = X + C.dir * 7, hy = Y - HH * 0.5;
    c.save();
    c.translate(hx, hy);
    if (mano.id === "arma") {
      var f = O.FORME[mano.forma];
      var ang = C.angolo != null ? C.angolo : (C.dir > 0 ? 0 : Math.PI);
      if (C.colpo) {
        var k = C.colpo.t / C.colpo.dur, e = 1 - Math.pow(1 - Math.min(1, k), 3);
        if (C.colpo.affondo) {
          ang = C.colpo.ang;
          c.rotate(ang);
          c.translate(Math.sin(e * Math.PI) * 22 - 6, 0);
          O.disegnaArma(c, mano.forma, mano.rar, 1, t);
        } else {
          var arco = f.arco, lato = C.colpo.lato * (Math.cos(C.colpo.ang) >= 0 ? 1 : -1);
          ang = C.colpo.ang - lato * arco / 2 + lato * arco * e;
          c.rotate(ang);
          O.disegnaArma(c, mano.forma, mano.rar, 1, t);
          /* la scia del colpo */
          c.rotate(-ang);
          c.strokeStyle = mano.rar === 2 ? "rgba(255,60,40,0.35)" : "rgba(240,236,226,0.28)";
          c.lineWidth = 6;
          c.beginPath();
          var a0 = C.colpo.ang - lato * arco / 2, a1 = ang;
          c.arc(0, 0, f.portata * 0.8, Math.min(a0, a1), Math.max(a0, a1));
          c.stroke();
        }
      } else if (f.tipo === "mischia" || f.tipo === "affondo") {
        /* a riposo la lama sta giù, davanti */
        var riposo = C.dir > 0 ? 0.9 : Math.PI - 0.9;
        if (f.scudo && C.scudo) riposo = C.dir > 0 ? -0.3 : Math.PI + 0.3;
        if (f.plana && C.aria && P.giu.salto && C.vy > 0) riposo = -Math.PI / 2;
        c.rotate(riposo);
        if (Math.cos(riposo) < 0) c.scale(1, -1);
        O.disegnaArma(c, mano.forma, mano.rar, 0.9, t);
      } else {
        c.rotate(ang);
        if (Math.cos(ang) < 0) c.scale(1, -1);
        if (f.tipo === "carica" && C.carica > 0) {
          c.strokeStyle = "rgba(230,220,200," + (0.4 + C.carica * 0.5) + ")"; c.lineWidth = 1.5;
          c.beginPath(); c.moveTo(-4 - C.carica * 8, 0); c.lineTo(22, 0); c.stroke();
        }
        O.disegnaArma(c, mano.forma, mano.rar, 1, t);
        if (f.tipo === "fiamma" && P.mouse.sin) {
          /* niente: la fiamma la fanno i colpi */
        }
      }
    } else {
      var d = O.def[mano.id];
      if (d && d.tipo === "piccone") {
        var sw = C.scavo && !C.scavo.duro ? Math.sin(t * 22) * 0.9 : 0;
        var a2 = C.dir > 0 ? -0.5 + sw : Math.PI + 0.5 - sw;
        c.rotate(a2);
        if (C.dir < 0) c.scale(1, -1);
        c.strokeStyle = "#4a3020"; c.lineWidth = 2.6;
        c.beginPath(); c.moveTo(-2, 0); c.lineTo(20, 0); c.stroke();
        c.strokeStyle = mano.id === "piccone" ? "#9a9488" : mano.id === "piccone di ferro" ? "#c46a2e" : "#6fc08a";
        c.lineWidth = 3;
        c.beginPath(); c.moveTo(14, -9); c.quadraticCurveTo(22, -3, 19, 9); c.stroke();
      } else {
        c.translate(C.dir * 3, -2);
        O.icona(c, mano, -8, -8, 16, t);
      }
    }
    c.restore();
  }
})(typeof window !== "undefined" ? window : globalThis);
