/* ============================================================
   LE TERRE — L'INQUIETUDINE (inquietudine.js)
   Uno strato sopra le zone, che le zone non sanno di avere.
   Si carica subito dopo mondo.js: prende T.registra e ogni zona
   che si registra dopo ha addosso tre cose in più.

   · IL FERMO — ogni tanto il mondo si ferma per meno di un secondo.
     Il colore si rovescia, gli omini restano a meta' passo, e in
     cielo si apre un occhio che ti guarda. Poi riparte, come se
     niente fosse.
   · CHI E' RIMASTO — figure che non fanno parte del corteo: stanno
     ferme, e se ti avvicini e premi E parlano. Ognuna ha la sua
     faccia sbagliata (un televisore, un orologio, niente).
   · GLI OCCHI PERSI — in alcune zone c'e' qualcuno che ha perso gli
     occhi. Sono per terra, mezzi sepolti, e ti guardano. Trovali
     tutti e riportaglieli: lui ti dice qualcosa, e ti da' inchiostro.

   Gli occhi trovati si ricordano (localStorage, «terre/occhi»).
   ============================================================ */
(function (root) {
  "use strict";
  var M = root.MUSEO || (root.MUSEO = {});
  var T = M.TERRE;
  if (!T || T.__inquieto) return;
  T.__inquieto = true;

  function t2(it, en) { return (T.u && T.u.t2) ? T.u.t2(it, en) : it; }
  function S() { return M.STATO; }
  /* il quaderno degli occhi: una pagina sua (il quaderno del museo tiene solo le armi) */
  var CHIAVE = "terre/occhi", presi = {};
  try { presi = JSON.parse(root.localStorage.getItem(CHIAVE) || "{}") || {}; } catch (e) { presi = {}; }
  function trovato(id) { return !!presi[id]; }
  function trova(id) { presi[id] = 1; try { root.localStorage.setItem(CHIAVE, JSON.stringify(presi)); } catch (e) { } }
  var calmo = !!(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* ============================================================
     LE ZONE: chi c'e', e dove sono gli occhi
     ============================================================ */
  var CONF = {
    spiaggia: {
      gente: [
        { x: 1250, tipo: "bambino", nome: t2("il bambino di cenere", "the ash child"), occhi: true,
          chiede: [
            t2("«ho perso gli occhi. sono tre. sono nella sabbia, e mi guardano da li'.»", "«I lost my eyes. There are three. They're in the sand, and they look at me from there.»"),
            t2("«non li calpestare. vedono anche quando li calpesti.»", "«Don't step on them. They see even when you step on them.»")
          ],
          grazie: t2("«adesso vedo il mare. non e' nero. e' pieno.»", "«Now I see the sea. It isn't black. It's full.»"),
          dopo: [
            t2("«la torre la faccio piu' alta ogni volta che passi.»", "«I build the tower taller every time you pass.»"),
            t2("«il treno non torna. torna chi lo aspetta.»", "«The train doesn't come back. Whoever waits for it does.»")
          ] },
        { x: 2350, tipo: "tv", nome: t2("la donna col televisore", "the woman with the television"),
          frasi: [
            t2("«sul mio canale ci sei tu. da dietro.»", "«You're on my channel. From behind.»"),
            t2("«non cambiare canale. l'ultimo che l'ha fatto e' ancora dentro.»", "«Don't change the channel. The last one who did is still inside.»"),
            t2("«il segnale viene dal mare. il mare non ha antenne.»", "«The signal comes from the sea. The sea has no antennas.»"),
            t2("«quando si spegne tutto, io resto accesa.»", "«When everything goes off, I stay on.»")
          ] },
        { x: 3350, tipo: "orologio", nome: t2("l'uomo che conta all'indietro", "the man who counts backwards"),
          frasi: [
            t2("«sono le tre e trentatre. lo sono da parecchio.»", "«It's three thirty-three. It has been for a while.»"),
            t2("«il tempo qui torna indietro solo quando non guardi.»", "«Time here goes back only when you don't look.»"),
            t2("«hai sentito? il mondo si e' fermato. succede. non dirlo a nessuno.»", "«Did you feel it? The world stopped. It happens. Don't tell anyone.»")
          ] }
      ],
      occhi: [1780, 2920, 3820]
    },
    stazione: {
      gente: [
        { x: 560, tipo: "doppia", nome: t2("la donna che aspetta", "the waiting woman"),
          frasi: [
            t2("«aspetto da prima che costruissero i binari.»", "«I've been waiting since before they built the tracks.»"),
            t2("«la mia ombra se n'e' andata col treno delle sei. io no.»", "«My shadow left on the six o'clock train. I didn't.»"),
            t2("«non guardare la mia ombra. lei guarda te.»", "«Don't look at my shadow. It looks at you.»")
          ] },
        { x: 1480, tipo: "capo", nome: t2("il capostazione", "the stationmaster"), occhi: true,
          chiede: [
            t2("«senza occhi non posso fischiare la partenza. sono tre, sulla banchina.»", "«Without eyes I can't whistle the departure. There are three, on the platform.»"),
            t2("«uno l'ha preso un treno. no. e' sotto la panchina.»", "«A train took one. No. It's under the bench.»")
          ],
          grazie: t2("«adesso vedo l'orario. tutti i treni vanno nello stesso posto. il tuo anche.»", "«Now I can see the timetable. Every train goes to the same place. Yours too.»"),
          dopo: [
            t2("«il prossimo treno e' gia' passato.»", "«The next train has already left.»"),
            t2("«biglietto? no. qui si paga uscendo.»", "«Ticket? No. Here you pay on the way out.»")
          ] }
      ],
      occhi: [300, 1260, 1720]
    }
  };

  /* ============================================================
     IL FERMO — uguale per tutte le zone (non dentro le case, non in 3D)
     ============================================================ */
  var fermo = { t: 0, prossimo: 9 + Math.random() * 6, dur: 0 };
  function passoFermo(dt) {
    if (calmo) return false;
    if (fermo.dur > 0) {
      fermo.dur -= dt;
      return fermo.dur > 0;
    }
    fermo.t += dt;
    if (fermo.t > fermo.prossimo) {
      fermo.t = 0; fermo.prossimo = 9 + Math.random() * 8;
      fermo.dur = 0.55 + Math.random() * 0.35; fermo.max = fermo.dur;
      try { T.suono("rimbombo", 0.5); } catch (e) { }
      if (root.navigator && root.navigator.vibrate) { try { root.navigator.vibrate(30); } catch (e) { } }
      return true;
    }
    return false;
  }
  function disegnaFermo(c) {
    if (fermo.dur <= 0) return;
    var W = T.W(), H = T.H(), p = 1 - fermo.dur / fermo.max;
    c.save();
    /* il lampo al rovescio, subito */
    if (p < 0.18) {
      c.globalCompositeOperation = "difference";
      c.fillStyle = "rgba(255,255,255,0.9)";
      c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = "source-over";
    } else {
      c.fillStyle = "rgba(8,0,2,0.28)";
      c.fillRect(0, 0, W, H);
    }
    /* l'occhio in cielo: si apre e si richiude */
    var ap = Math.sin(Math.min(1, p) * Math.PI);
    var ex = W * 0.5, ey = H * 0.2, ew = Math.min(W * 0.46, 520), eh = ew * 0.36 * ap;
    if (eh > 1) {
      c.fillStyle = "rgba(236,226,214,0.92)";
      c.beginPath();
      c.moveTo(ex - ew / 2, ey);
      c.quadraticCurveTo(ex, ey - eh * 1.3, ex + ew / 2, ey);
      c.quadraticCurveTo(ex, ey + eh * 1.3, ex - ew / 2, ey);
      c.fill();
      /* la pupilla guarda il coniglio */
      var gx = (T.g.x - T.cam.x) / W - 0.5;
      var ir = Math.min(eh * 0.95, ew * 0.16);
      c.fillStyle = "#6e0f12";
      c.beginPath(); c.arc(ex + gx * ew * 0.4, ey + eh * 0.12, ir, 0, 6.3); c.fill();
      c.fillStyle = "#050303";
      c.beginPath(); c.arc(ex + gx * ew * 0.4, ey + eh * 0.12, ir * 0.48, 0, 6.3); c.fill();
      /* le vene */
      c.strokeStyle = "rgba(160,20,24,0.5)"; c.lineWidth = 1.2;
      for (var i = 0; i < 9; i++) {
        var a = (i / 9) * 6.28;
        c.beginPath();
        c.moveTo(ex + Math.cos(a) * ew * 0.46, ey + Math.sin(a) * eh * 0.8);
        c.lineTo(ex + Math.cos(a) * ew * 0.22, ey + Math.sin(a) * eh * 0.4);
        c.stroke();
      }
    }
    /* righe storte di segnale */
    for (var k = 0; k < 5; k++) {
      c.fillStyle = Math.random() < 0.5 ? "rgba(255,40,30,0.22)" : "rgba(60,255,140,0.14)";
      c.fillRect(0, Math.random() * H, W, 1 + Math.random() * 4);
    }
    c.restore();
  }

  /* ============================================================
     LE FIGURE
     ============================================================ */
  function corpo(c, x, y, h, col) {
    c.fillStyle = col || "#060405";
    c.beginPath();
    c.moveTo(x - h * 0.13, y);
    c.lineTo(x - h * 0.1, y - h * 0.62);
    c.quadraticCurveTo(x, y - h * 0.72, x + h * 0.1, y - h * 0.62);
    c.lineTo(x + h * 0.13, y);
    c.closePath();
    c.fill();
    /* il collo, troppo lungo */
    c.fillRect(x - h * 0.025, y - h * 0.8, h * 0.05, h * 0.2);
  }
  function figura(c, g, sx, y, t, vicino) {
    var h = g.tipo === "bambino" ? 110 : 190;
    var sw = Math.sin(t * 0.9 + g.x) * 2;
    c.save();
    /* l'ombra lunga, sempre dalla parte sbagliata */
    c.fillStyle = "rgba(0,0,0,0.32)";
    c.beginPath(); c.ellipse(sx - 40, y + 2, 70, 6, 0, 0, 6.3); c.fill();

    if (g.tipo === "doppia") {
      /* la sua ombra in piedi accanto a lei, che fa un'altra cosa */
      c.globalAlpha = 0.55;
      corpo(c, sx + 70 + Math.sin(t * 0.7) * 16, y, h * 1.06, "#000");
      c.beginPath(); c.arc(sx + 70 + Math.sin(t * 0.7) * 16, y - h * 0.86, h * 0.085, 0, 6.3); c.fill();
      c.fillStyle = "rgba(255,40,40,0.9)";
      c.fillRect(sx + 64 + Math.sin(t * 0.7) * 16, y - h * 0.87, 3, 2);
      c.fillRect(sx + 73 + Math.sin(t * 0.7) * 16, y - h * 0.87, 3, 2);
      c.globalAlpha = 1;
    }
    corpo(c, sx + sw * 0.3, y, h);
    var hx = sx + sw, hy = y - h * 0.86;

    if (g.tipo === "tv") {
      var tw = h * 0.3, th = h * 0.22;
      c.fillStyle = "#14100f";
      c.fillRect(hx - tw / 2, hy - th / 2, tw, th);
      c.fillStyle = "#cfd6cf";
      c.fillRect(hx - tw / 2 + 4, hy - th / 2 + 4, tw - 8, th - 8);
      /* neve, e in mezzo un occhio */
      for (var n = 0; n < 40; n++) {
        c.fillStyle = Math.random() < 0.5 ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.6)";
        c.fillRect(hx - tw / 2 + 4 + Math.random() * (tw - 8), hy - th / 2 + 4 + Math.random() * (th - 8), 2, 1);
      }
      var bl = (t * 0.4 + g.x) % 1 > 0.94 ? 0.1 : 1;
      c.fillStyle = "#101010";
      c.beginPath(); c.ellipse(hx, hy, tw * 0.22, th * 0.2 * bl, 0, 0, 6.3); c.fill();
      c.fillStyle = "#b11a18";
      c.beginPath(); c.arc(hx + ((T.g.x > g.x) ? 3 : -3), hy, th * 0.1 * bl, 0, 6.3); c.fill();
      c.strokeStyle = "#14100f"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(hx - 6, hy - th / 2); c.lineTo(hx - 14, hy - th / 2 - 14); c.moveTo(hx + 6, hy - th / 2); c.lineTo(hx + 16, hy - th / 2 - 12); c.stroke();
    } else if (g.tipo === "orologio") {
      var r = h * 0.12;
      c.fillStyle = "#e9e2d2";
      c.beginPath(); c.arc(hx, hy, r, 0, 6.3); c.fill();
      c.strokeStyle = "#0a0808"; c.lineWidth = 2; c.stroke();
      for (var q = 0; q < 12; q++) {
        var aq = q / 12 * 6.28;
        c.fillStyle = "#0a0808";
        c.fillRect(hx + Math.cos(aq) * r * 0.8 - 1, hy + Math.sin(aq) * r * 0.8 - 1, 2, 2);
      }
      /* le lancette girano all'indietro */
      var a1 = -t * 1.7, a2 = -t * 0.14;
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + Math.cos(a1) * r * 0.8, hy + Math.sin(a1) * r * 0.8); c.stroke();
      c.lineWidth = 3;
      c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + Math.cos(a2) * r * 0.5, hy + Math.sin(a2) * r * 0.5); c.stroke();
      c.fillStyle = "#a3161a";
      c.beginPath(); c.arc(hx, hy, 2.4, 0, 6.3); c.fill();
    } else if (g.tipo === "capo") {
      /* il berretto, e sotto niente faccia: solo le orbite */
      var rc = h * 0.09;
      c.fillStyle = "#0b0909";
      c.beginPath(); c.arc(hx, hy, rc, 0, 6.3); c.fill();
      c.fillStyle = "#1b1612";
      c.fillRect(hx - rc * 1.2, hy - rc * 1.35, rc * 2.4, rc * 0.6);
      c.fillRect(hx - rc * 1.5, hy - rc * 0.8, rc * 3, rc * 0.2);
      c.fillStyle = "#b8962e";
      c.fillRect(hx - 3, hy - rc * 1.2, 6, 4);
      orbite(c, g, hx, hy + 2, rc, t);
      /* il fischietto appeso */
      c.strokeStyle = "rgba(200,190,170,0.4)"; c.lineWidth = 1;
      c.beginPath(); c.moveTo(hx, y - h * 0.62); c.lineTo(hx + 8, y - h * 0.45); c.stroke();
    } else if (g.tipo === "bambino") {
      var rb = h * 0.13;
      c.fillStyle = "#ece6da";
      c.beginPath(); c.ellipse(hx, hy, rb * 0.85, rb, 0, 0, 6.3); c.fill();
      orbite(c, g, hx, hy - 2, rb * 0.8, t);
      /* la bocca che sussurra */
      var bo = 1 + Math.sin(t * 7) * 0.6;
      c.fillStyle = "#2a0d0e";
      c.beginPath(); c.ellipse(hx, hy + rb * 0.45, 3, 1.4 * bo, 0, 0, 6.3); c.fill();
      /* la torre di cenere: piu' alta ogni volta che parli con lui */
      var piani = 3 + Math.min(9, g._parlato || 0);
      for (var pi = 0; pi < piani; pi++) {
        var pw = 30 - pi * 1.2, px = sx + 50, py = y - pi * 14;
        c.fillStyle = pi % 2 ? "#4a443c" : "#3c3731";
        c.fillRect(px - pw / 2, py - 14, pw, 14);
        c.fillStyle = "rgba(255,200,120," + (0.25 + 0.2 * Math.sin(t * 3 + pi)).toFixed(3) + ")";
        c.fillRect(px - 6, py - 10, 3, 4); c.fillRect(px + 3, py - 10, 3, 4);
      }
    } else {
      c.beginPath(); c.arc(hx, hy, h * 0.085, 0, 6.3); c.fill();
    }

    /* E: si puo' parlare */
    if (vicino) {
      c.fillStyle = "rgba(240,232,216," + (0.55 + 0.25 * Math.sin(t * 4)).toFixed(3) + ")";
      c.font = "600 11px Inconsolata, Consolas, monospace";
      c.textAlign = "center";
      c.fillText(String(g.nome).toUpperCase(), sx, y - h - 26);
    }
    c.restore();
  }
  /* due buchi neri; se gli occhi sono tornati, due occhi */
  function orbite(c, g, x, y, r, t) {
    var resi = g.occhi && trovato(chiaveReso(g));
    var dx = r * 0.38;
    if (resi) {
      var lk = T.g.x > g.x ? 1.5 : -1.5;
      c.fillStyle = "#f2ece0";
      c.beginPath(); c.ellipse(x - dx, y, r * 0.24, r * 0.17, 0, 0, 6.3); c.ellipse(x + dx, y, r * 0.24, r * 0.17, 0, 0, 6.3); c.fill();
      c.fillStyle = "#1f5a3a";
      c.beginPath(); c.arc(x - dx + lk, y, r * 0.12, 0, 6.3); c.arc(x + dx + lk, y, r * 0.12, 0, 6.3); c.fill();
      c.fillStyle = "#000";
      c.beginPath(); c.arc(x - dx + lk, y, r * 0.05, 0, 6.3); c.arc(x + dx + lk, y, r * 0.05, 0, 6.3); c.fill();
    } else {
      c.fillStyle = "#000";
      c.beginPath(); c.ellipse(x - dx, y, r * 0.2, r * 0.26, 0, 0, 6.3); c.ellipse(x + dx, y, r * 0.2, r * 0.26, 0, 0, 6.3); c.fill();
      /* cola qualcosa */
      c.fillStyle = "rgba(20,0,0,0.85)";
      c.fillRect(x - dx - 1, y, 2, r * 0.5 + Math.sin(t * 2) * 2);
      c.fillRect(x + dx - 1, y, 2, r * 0.42 + Math.cos(t * 2.3) * 2);
    }
  }

  /* ---- gli occhi persi: per terra, mezzi sepolti, e guardano ---- */
  function chiaveOcchio(z, i) { return "occhi/" + z + "/" + i; }
  function chiaveReso(g) { return "occhi/" + g._zona + "/reso"; }
  function quantiOcchi(z) {
    var cf = CONF[z], n = 0;
    if (!cf || !cf.occhi) return 0;
    for (var i = 0; i < cf.occhi.length; i++) if (trovato(chiaveOcchio(z, i))) n++;
    return n;
  }
  function occhioTerra(c, sx, y, t, i) {
    var bl = (t * 0.33 + i * 0.37) % 1 > 0.95 ? 0.15 : 1;
    var lk = Math.max(-3, Math.min(3, (T.g.x - (sx + T.cam.x)) / 60));
    c.save();
    c.fillStyle = "rgba(0,0,0,0.4)";
    c.beginPath(); c.ellipse(sx, y + 2, 16, 4, 0, 0, 6.3); c.fill();
    c.fillStyle = "#efe8dc";
    c.beginPath(); c.ellipse(sx, y - 4, 13, 7 * bl, 0, 0, 6.3); c.fill();
    if (bl > 0.5) {
      c.fillStyle = "#2b6b45";
      c.beginPath(); c.arc(sx + lk, y - 4, 4.6, 0, 6.3); c.fill();
      c.fillStyle = "#000";
      c.beginPath(); c.arc(sx + lk, y - 4, 2, 0, 6.3); c.fill();
      c.fillStyle = "rgba(255,255,255,0.8)";
      c.fillRect(sx + lk + 1, y - 7, 1.5, 1.5);
    }
    /* un filo rosso che va sotto terra */
    c.strokeStyle = "rgba(150,16,20,0.75)"; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(sx + 12, y - 3); c.quadraticCurveTo(sx + 20, y + 2, sx + 26, y + 1); c.stroke();
    /* un alone, per trovarlo nel buio */
    var g = c.createRadialGradient(sx, y - 4, 2, sx, y - 4, 46);
    g.addColorStop(0, "rgba(255,240,210," + (0.16 + 0.08 * Math.sin(t * 3 + i)).toFixed(3) + ")");
    g.addColorStop(1, "rgba(255,240,210,0)");
    c.fillStyle = g;
    c.beginPath(); c.arc(sx, y - 4, 46, 0, 6.3); c.fill();
    c.restore();
  }

  /* il contatore: compare quando serve */
  var conta = { t: 0, z: null };
  function disegnaConta(c) {
    if (conta.t <= 0 || !conta.z) return;
    var cf = CONF[conta.z], W = T.W();
    if (!cf || !cf.occhi) return;
    var n = quantiOcchi(conta.z), tot = cf.occhi.length;
    var a = Math.min(1, conta.t * 2);
    c.save();
    c.globalAlpha = a;
    c.fillStyle = "rgba(8,6,6,0.7)";
    c.fillRect(W / 2 - 70, 54, 140, 30);
    c.strokeStyle = "rgba(240,232,216,0.35)"; c.lineWidth = 1;
    c.strokeRect(W / 2 - 70, 54, 140, 30);
    c.fillStyle = "#efe8dc";
    c.font = "700 13px Inconsolata, Consolas, monospace";
    c.textAlign = "center";
    c.fillText("◉ " + t2("OCCHI", "EYES") + " " + n + "/" + tot, W / 2, 74);
    c.restore();
  }

  /* ============================================================
     L'INNESTO: ogni zona registrata dopo questo file
     ============================================================ */
  var registraVero = T.registra;
  T.registra = function (id, mod) {
    var m = registraVero.call(T, id, mod);
    if (!mod || mod.treD) return m;
    var cf = CONF[id];
    if (cf && cf.gente) cf.gente.forEach(function (g) { g._zona = id; });
    var vicino = null;

    var upd = mod.update, drw = mod.draw, act = mod.act, sop = mod.sopra, ini = mod.init;
    mod.init = function (opt) {
      fermo.dur = 0; fermo.t = 0;
      vicino = null; conta.t = 0;
      return ini ? ini.apply(mod, arguments) : undefined;
    };
    mod.update = function (dt, t) {
      if (conta.t > 0) conta.t -= dt;
      /* il fermo: per un attimo la zona non va avanti */
      var fermi = !mod.senzaConiglio && passoFermo(dt);
      if (!fermi && upd) upd.call(mod, dt, t);
      if (!cf) return;
      vicino = null;
      if (cf.gente) {
        for (var i = 0; i < cf.gente.length; i++) {
          if (Math.abs(T.g.x - cf.gente[i].x) < 110) { vicino = cf.gente[i]; break; }
        }
        if (vicino) T.punta(true);
      }
      /* gli occhi si raccolgono passandoci sopra */
      if (cf.occhi) {
        for (var k = 0; k < cf.occhi.length; k++) {
          var ch = chiaveOcchio(id, k);
          if (trovato(ch)) continue;
          if (Math.abs(T.g.x - cf.occhi[k]) < 46 && !T.g.aria) {
            trova(ch);
            conta.z = id; conta.t = 3.2;
            try { T.suono("presa", 0.6); } catch (e) { }
            var n = quantiOcchi(id);
            if (n >= cf.occhi.length) T.parla(t2("hai tutti gli occhi. qualcuno li sta aspettando.", "you have all the eyes. someone is waiting for them."), 3.2);
            else T.parla(t2("un occhio. ti guarda anche dalla tasca.", "an eye. it watches you even from your pocket."), 2.4);
          }
        }
      }
    };
    mod.draw = function (t, dt) {
      if (drw) drw.call(mod, t, dt);
      if (!cf) return;
      var c = T.ctx(), W = T.W(), y = mod.fondo ? mod.fondo(t) : T.H() * 0.8;
      /* il pavimento SOTTO LA FIGURA, non sotto il coniglio: fondo() è la
         quota dei piedi del coniglio, e sulle scale della stazione sale
         con lui. Chi sta fermo in fondo alla banchina si alzava insieme,
         e restava a mezz'aria. Le zone che hanno un pavimento storto
         danno fondoA(x); le altre sono piatte, e va bene fondo() */
      var yA = function (x) { return mod.fondoA ? mod.fondoA(x) : y; };
      if (cf.occhi) {
        for (var k = 0; k < cf.occhi.length; k++) {
          if (trovato(chiaveOcchio(id, k))) continue;
          var ox = cf.occhi[k] - T.cam.x;
          if (ox > -60 && ox < W + 60) occhioTerra(c, ox, yA(cf.occhi[k]), t, k);
        }
      }
      if (cf.gente) {
        for (var i = 0; i < cf.gente.length; i++) {
          var g = cf.gente[i], sx = g.x - T.cam.x;
          if (sx < -200 || sx > W + 200) continue;
          figura(c, g, sx, yA(g.x), t, vicino === g);
        }
      }
    };
    mod.act = function () {
      if (vicino) { parla(vicino, id); return; }
      if (act) return act.apply(mod, arguments);
    };
    mod.sopra = function (t, dt) {
      if (sop) sop.call(mod, t, dt);
      var c = T.ctx();
      disegnaFermo(c);
      disegnaConta(c);
    };
    return m;
  };

  function parla(g, z) {
    var frase;
    g._parlato = (g._parlato || 0) + 1;
    if (g.occhi) {
      var cf = CONF[z], n = quantiOcchi(z), tot = cf.occhi.length;
      if (trovato(chiaveReso(g))) frase = g.dopo[g._parlato % g.dopo.length];
      else if (n >= tot) {
        trova(chiaveReso(g));
        frase = g.grazie;
        try { if (S() && S().daiInchiostro) S().daiInchiostro(6); } catch (e) { }
        try { T.suono("tempio", 0.5); } catch (e) { }
        setTimeout(function () { T.parla(t2("+6 inchiostro", "+6 ink"), 2); }, 4200);
      } else {
        frase = g.chiede[g._parlato % g.chiede.length];
        conta.z = z; conta.t = 3.6;
      }
    } else frase = g.frasi[g._parlato % g.frasi.length];
    T.parla(frase, 4.2, g.x);
  }
})(window);
