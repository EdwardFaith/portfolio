/* ============================================================
   IL PIANETA — I COMANDI DEL TELEFONO (tocco.js)

   Come nei giochi a blocchi da telefono, e niente file di tasti:

     · sinistra: la levetta. Nasce sotto il pollice, lo segue; fino in
       fondo si corre, in giù si scende, in su si salgono le scale
     · destra in basso: IL DISCO, con dentro quello che hai in mano.
       Trascini verso dove vuoi e lo usi lì, finché tieni: il piccone
       trova da solo il primo blocco da rompere in quella direzione, il
       blocco si posa in fondo dove può stare, l'arma colpisce di là.
       Tenuto fermo, sceglie lui: il nemico più vicino, o davanti a te
     · l'angolo: SALTA (più lo tieni, più sali)
     · il mondo si tocca: un dito su un blocco lo scava, su un mostro lo
       colpisce, su una porta la apre
     · USA compare solo quando c'è qualcosa da usare, e dice cosa
     · zaino, crea, mappa: tre icone piccole sotto il menu
     · con una finestra aperta spariscono tutti, resta la ✕; il dito
       trascina gli elenchi e tocca le cose

   P.TC.mira(C)      dove si punta, in pixel di mondo (gioco.js)
   P.TC.passo(dt)    a ogni fotogramma, prima del mondo
   ============================================================ */
(function (root) {
  "use strict";

  var P = root.PIANETA, u = P.u, W = P.W, D = P.B.def, TS = P.TS;
  var TC = P.TC = { on: false };
  P.TOCCO = { fuoco: false, fuocoP: false };

  function dito() {
    function mq(q) { try { return root.matchMedia ? root.matchMedia(q).matches : null; } catch (e) { return null; } }
    if (/[?&]touch=1\b/.test(root.location.search)) return true;
    if (mq("(pointer: fine)")) return false;
    if (mq("(pointer: coarse)")) return true;
    return ("ontouchstart" in root) || (root.navigator.maxTouchPoints > 0);
  }

  function ic(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + "</svg>"; }
  var IC = {
    salta: ic('<path d="m5 13 7-7 7 7"/><path d="m5 19 7-7 7 7"/>'),
    zaino: ic('<path d="M6 9a6 6 0 0 1 12 0v11H6z"/><path d="M9.5 5.5V4a2.5 2.5 0 0 1 5 0v1.5M9 13h6v4H9z"/>'),
    crea: ic('<path d="m13.5 6.5 4 4M3.5 20.5l9-9"/><path d="M11 4.6 14.4 3l6.6 6.6-1.6 3.4-2-2-2.4.4-2.4-2.4.4-2.4z"/>'),
    mappa: ic('<path d="m3 6 6-2.5 6 2.5 6-2.5v14.5L15 20.5 9 18l-6 2.5z"/><path d="M9 3.5V18M15 6v14.5"/>'),
    fondo: ic('<path d="M8 8h12v12H8z"/><path d="M16 8V4H4v12h4" stroke-dasharray="2.4 2.6"/>'),
    usa: ic('<path d="M9 11.5V4.8a1.6 1.6 0 0 1 3.2 0v5.4l5 .9c1.3.3 2 1.2 1.8 2.5l-.7 4c-.4 2-1.8 3.4-4 3.4h-2.2c-1.5 0-2.6-.6-3.5-1.8L4.8 14.4c-.9-1.5.9-2.9 2.1-1.7z"/>'),
    chiudi: ic('<path d="M5 5l14 14M19 5 5 19"/>')
  };

  var CSS = '' +
    '#pt{position:fixed;inset:0;z-index:25;pointer-events:none;color:#efe6d0;font:600 11px Inconsolata,Consolas,monospace;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;--s:1;--alza:0px}' +
    '#pt button{all:unset;box-sizing:border-box;position:absolute;pointer-events:auto;touch-action:none;display:grid;place-items:center;border-radius:50%;color:#efe6d0;background:radial-gradient(circle at 50% 36%,rgba(44,36,32,.42),rgba(8,6,6,.62) 74%);box-shadow:inset 0 0 0 1.4px rgba(235,228,209,.42),0 2px 8px rgba(0,0,0,.4);transition:transform .08s,background .1s,opacity .2s}' +
    '#pt button[hidden],#pt [hidden]{display:none!important}' +
    '#pt button svg{width:46%;height:46%;filter:drop-shadow(0 1px 2px #000);pointer-events:none}' +
    '#pt button.giu{transform:scale(.93);background:radial-gradient(circle at 50% 36%,#ff7a56,#a8150f 78%)}' +
    '#pt .salta{right:calc(12px + env(safe-area-inset-right,0px));bottom:calc(14px + var(--alza) + env(safe-area-inset-bottom,0px));width:calc(66px*var(--s));height:calc(66px*var(--s))}' +
    /* il disco */
    '#pt .disco{position:absolute;right:calc(12px + 66px*var(--s) + 14px + env(safe-area-inset-right,0px));bottom:calc(16px + var(--alza) + env(safe-area-inset-bottom,0px));width:calc(112px*var(--s));height:calc(112px*var(--s));border-radius:50%;pointer-events:auto;touch-action:none;background:radial-gradient(circle,rgba(8,6,6,.18) 40%,rgba(8,6,6,.56) 100%);box-shadow:inset 0 0 0 1.6px rgba(255,150,126,.55),inset 0 0 20px rgba(0,0,0,.4),0 0 18px rgba(150,16,10,.22)}' +
    '#pt .disco::before{content:"";position:absolute;inset:9%;border-radius:50%;border:1px dashed rgba(235,228,209,.26)}' +
    '#pt .disco b{position:absolute;left:50%;top:50%;width:calc(58px*var(--s));height:calc(58px*var(--s));margin:calc(-29px*var(--s)) 0 0 calc(-29px*var(--s));border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 42% 34%,rgba(196,52,40,.82),rgba(94,10,8,.88));box-shadow:inset 0 0 0 1.6px rgba(255,214,196,.75),0 4px 12px rgba(0,0,0,.5);will-change:transform}' +
    '#pt .disco b canvas{width:calc(36px*var(--s));height:calc(36px*var(--s));pointer-events:none}' +
    '#pt .disco.att{box-shadow:inset 0 0 0 2px rgba(255,170,140,.95),0 0 22px rgba(255,70,40,.42)}#pt .disco.att b{background:radial-gradient(circle at 42% 34%,#ff8a62,#b01a12)}' +
    '#pt .disco u{position:absolute;left:50%;top:50%;width:0;height:calc(56px*var(--s));transform-origin:0 0;opacity:0}#pt .disco u::after{content:"";position:absolute;left:-7px;bottom:-3px;border:7px solid transparent;border-top:9px solid #ffb39a}#pt .disco.dritto u{opacity:1}' +
    '#pt .fondo{right:calc(12px + 66px*var(--s) + 14px + 92px*var(--s) + env(safe-area-inset-right,0px));bottom:calc(16px + 96px*var(--s) + var(--alza) + env(safe-area-inset-bottom,0px));width:calc(40px*var(--s));height:calc(40px*var(--s))}#pt .fondo.on{color:#ffc796;box-shadow:inset 0 0 0 1.8px #e0a070,0 0 12px rgba(224,160,112,.4)}' +
    '#pt .col{position:absolute;right:calc(14px + env(safe-area-inset-right,0px));top:calc(62px + env(safe-area-inset-top,0px));display:flex;flex-direction:column;gap:7px}#pt .col button{position:relative;width:38px;height:38px;border-radius:9px;opacity:.88}#pt.piedi .col{top:calc(112px + env(safe-area-inset-top,0px))}' +
    /* USA */
    '#pt .usa{right:calc(14px + env(safe-area-inset-right,0px));bottom:calc(16px + 126px*var(--s) + var(--alza) + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:8px;max-width:58vw;min-height:calc(44px*var(--s));padding:4px 16px 4px 7px;border-radius:26px;font:600 13px/1.15 Inconsolata,Consolas,monospace;color:#1a1210;background:linear-gradient(90deg,#f3e2b8,#e6c98c);box-shadow:0 0 0 1.5px rgba(40,20,10,.65),0 0 20px rgba(255,206,120,.42);animation:ptUsa .2s cubic-bezier(.2,1.5,.4,1)}#pt .usa svg{width:32px;height:32px;padding:5px;box-sizing:border-box;border-radius:50%;background:rgba(120,30,14,.2);filter:none;flex:none}#pt .usa.giu{background:#ffb27a}' +
    '@keyframes ptUsa{from{opacity:0;transform:translateX(10px) scale(.94)}}' +
    /* la levetta */
    '#pt .lev{position:absolute;left:0;top:0;width:calc(122px*var(--s));height:calc(122px*var(--s));margin:calc(-61px*var(--s)) 0 0 calc(-61px*var(--s));border-radius:50%;opacity:.42;transition:opacity .25s;background:radial-gradient(circle,rgba(8,6,6,.12) 34%,rgba(8,6,6,.5) 100%);box-shadow:inset 0 0 0 1.4px rgba(235,228,209,.45),inset 0 0 20px rgba(0,0,0,.35)}#pt .lev.su{opacity:1}#pt .lev.corre{box-shadow:inset 0 0 0 2px rgba(255,120,96,.9),inset 0 0 20px rgba(120,10,8,.4)}' +
    '#pt .lev i{position:absolute;left:50%;top:50%;width:calc(52px*var(--s));height:calc(52px*var(--s));margin:calc(-26px*var(--s)) 0 0 calc(-26px*var(--s));border-radius:50%;background:radial-gradient(circle at 40% 32%,rgba(255,250,236,.92),rgba(206,194,170,.78) 58%,rgba(120,110,94,.82));box-shadow:0 4px 12px rgba(0,0,0,.5)}' +
    '#pt .lev::before,#pt .lev::after{content:"";position:absolute;top:50%;margin-top:-7px;border:7px solid transparent;opacity:.6}#pt .lev::before{left:3px;border-right-color:#efe6d0}#pt .lev::after{right:3px;border-left-color:#efe6d0}' +
    '#pt .x{right:calc(14px + env(safe-area-inset-right,0px));top:calc(62px + env(safe-area-inset-top,0px));width:52px;height:52px;background:radial-gradient(circle at 50% 36%,#e0473a,#7a0d0a)}' +
    '@media(prefers-reduced-motion:reduce){#pt *{transition:none!important;animation:none!important}}';

  /* ---- la vista: la dà gioco.js ---- */
  function vista() { return P.vista ? P.vista() : { cam: { x: 0, y: 0 }, zoom: 1, VW: root.innerWidth, VH: root.innerHeight }; }
  function mano() { return P.O.inMano(); }
  function def(it) { return it && it.id !== "arma" ? P.O.def[it.id] : null; }
  function vibra(n) { try { if (root.navigator.vibrate) root.navigator.vibrate(n); } catch (e) { } }

  var radice, lev, pomo, disco, perno, freccia, tela, usaB, usaT, xB, salta, fondoB, col;
  var S = 1, base = { x: 90, y: 280 }, casa = { x: 90, y: 280 }, RAG = 46, ultimoIt = null, icT = 0;
  var dita = {};                     /* pointerId → { tipo, x, y, x0, y0, t0, mosso } */
  var disc = { on: false, x: 0, y: 0, m: 0, da: 0 }, mondo = null, scatto = 0, autoT = 0, autoM = null, dirU = { x: 1, y: 0 };

  function crea(cls, html, tag) { var e = root.document.createElement(tag || "button"); if (!tag) e.type = "button"; e.className = cls; e.innerHTML = html || ""; radice.appendChild(e); return e; }
  function premi(b, giu, su) {
    b.addEventListener("pointerdown", function (e) { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (er) { } b.classList.add("giu"); b._d = e.pointerId; vibra(6); P.accendiSuono(); giu(); });
    function via(e) { if (b._d !== e.pointerId) return; b._d = null; b.classList.remove("giu"); if (su) su(); }
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) { b.addEventListener(t, via); });
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }
  function tasto(n, on) { if (on && !P.giu[n]) P.premuto[n] = true; P.giu[n] = on; }

  function misura() {
    var v = vista(), H = v.VH, L = v.VW, piedi = H > L * 1.05;
    S = Math.max(0.84, Math.min(1.2, piedi ? L / 400 : H / 380)); RAG = 46 * S;
    var alza = P.G && P.G.sopraBarra ? P.G.sopraBarra() : 14;
    radice.style.setProperty("--s", S.toFixed(3)); radice.style.setProperty("--alza", Math.max(0, alza - 14) + "px"); radice.classList.toggle("piedi", piedi);
    casa = { x: 92 * S, y: H - Math.max(88 * S, alza + 62 * S) }; if (!haTipo("lev")) posaLev(casa.x, casa.y);
  }
  function haTipo(t) { for (var k in dita) if (dita[k].tipo === t) return true; return false; }
  function posaLev(x, y) { base.x = x; base.y = y; lev.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)"; }

  /* ============================================================
     LE DITA SUL MONDO
     ============================================================ */
  function finestra() { return P.G.uiAperta() || P.G.pannelloAperto(); }
  function giuTela(e) {
    if (e.pointerType === "mouse") return;
    e.preventDefault(); P.accendiSuono();
    var x = e.clientX, y = e.clientY, v = vista(), d = { tipo: "", x: x, y: y, x0: x, y0: y, t0: e.timeStamp, mosso: false };
    try { P.tela.setPointerCapture(e.pointerId); } catch (er) { }
    dita[e.pointerId] = d;
    if (finestra()) { d.tipo = "ui"; P.mouse.x = x; P.mouse.y = y; return; }
    if (P.G.sopra(x, y)) { d.tipo = "caldo"; P.mouse.x = x; P.mouse.y = y; P.mouse.sinP = true; vibra(5); return; }   /* la barra: subito */
    if (P.fermo()) return;
    if (x < v.VW * 0.4 && y > v.VH * 0.3 && !haTipo("lev")) {
      d.tipo = "lev"; lev.classList.add("su"); var vic = Math.hypot(x - casa.x, y - casa.y) < RAG * 0.5; posaLev(vic ? casa.x : x, vic ? casa.y : y); muoviLev(d); return;
    }
    if (!haTipo("mondo")) { d.tipo = "mondo"; mondo = d; }
  }
  function muoviTela(e) {
    var d = dita[e.pointerId]; if (!d) return;
    if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 9) d.mosso = true;
    if (d.tipo === "ui") {   /* un elenco si trascina: una riga ogni ventisei pixel */
      d.sc = (d.sc || 0) + (d.y - e.clientY); while (d.mosso && Math.abs(d.sc) > 26) { P.mouse.rot += d.sc > 0 ? 1 : -1; d.sc -= d.sc > 0 ? 26 : -26; d.scorso = true; }
      P.mouse.x = e.clientX; P.mouse.y = e.clientY;
    }
    d.x = e.clientX; d.y = e.clientY;
    if (d.tipo === "lev") muoviLev(d);
  }
  function suTela(e) {
    var d = dita[e.pointerId]; if (!d) return; delete dita[e.pointerId];
    if (d.tipo === "lev") { lev.classList.remove("su", "corre"); pomo.style.transform = ""; posaLev(casa.x, casa.y); ["sx", "dx", "su", "giu", "corsa"].forEach(function (n) { P.giu[n] = false; }); return; }
    if (d.tipo === "ui") { if (e.type === "pointerup" && !d.scorso) { P.mouse.x = d.x; P.mouse.y = d.y; P.mouse.sinP = true; } else { P.mouse.x = P.mouse.y = -99; } return; }
    if (d.tipo === "caldo") { P.mouse.x = P.mouse.y = -99; return; }
    if (d.tipo === "mondo") {
      mondo = null;
      if (e.type === "pointerup" && !d.mosso && e.timeStamp - d.t0 < 260) {
        /* un tocco: se lì c'è una cosa da usare la usa, se no un colpo solo */
        TC.punto = mondoDi(d.x, d.y); TC.puntoT = 0.3;
        if (usabileLi(TC.punto)) P.premuto.usa = true; else { scatto = 0.16; P.TOCCO.fuocoP = true; }
      }
    }
  }
  function muoviLev(d) {
    var dx = d.x - base.x, dy = d.y - base.y, m = Math.hypot(dx, dy);
    if (m > RAG * 1.5) { var k = 1 - RAG * 1.5 / m; posaLev(base.x + dx * k, base.y + dy * k); dx = d.x - base.x; dy = d.y - base.y; m = Math.hypot(dx, dy); }
    var q = m > RAG ? RAG / m : 1; pomo.style.transform = "translate(" + (dx * q).toFixed(1) + "px," + (dy * q).toFixed(1) + "px)";
    var x = dx * q / RAG, y = dy * q / RAG, corre = Math.abs(x) > 0.84;
    P.giu.sx = x < -0.26; P.giu.dx = x > 0.26; P.giu.su = y < -0.52; P.giu.giu = y > 0.6; P.giu.corsa = corre; lev.classList.toggle("corre", corre);
  }

  /* ---- il disco ---- */
  function discoGiu(e) {
    e.preventDefault(); e.stopPropagation(); P.accendiSuono(); if (disc.id != null) return;
    disc.id = e.pointerId; try { disco.setPointerCapture(e.pointerId); } catch (er) { }
    var r = disco.getBoundingClientRect(); disc.cx = r.left + r.width / 2; disc.cy = r.top + r.height / 2; disc.R = r.width * 0.42; disc.on = true; disc.da = 0; autoM = null; autoT = 0; P.TOCCO.fuocoP = true; disco.classList.add("att"); vibra(6); discoVai(e);
  }
  function discoVai(e) {
    if (disc.id !== e.pointerId) return; var dx = e.clientX - disc.cx, dy = e.clientY - disc.cy, m = Math.hypot(dx, dy), k = m > disc.R ? disc.R / m : 1;
    perno.style.transform = "translate(" + (dx * k).toFixed(1) + "px," + (dy * k).toFixed(1) + "px)"; disc.m = Math.min(1, m / disc.R); disc.dritto = disc.m > 0.3;
    if (disc.dritto) { disc.x = dx / m; disc.y = dy / m; dirU = { x: disc.x, y: disc.y }; freccia.style.transform = "rotate(" + (Math.atan2(dy, dx) * 57.2958 - 90).toFixed(1) + "deg)"; }
    disco.classList.toggle("dritto", disc.dritto);
  }
  function discoSu(e) { if (disc.id !== e.pointerId) return; disc.id = null; disc.on = false; if (disc.da < 0.12) { scatto = Math.max(scatto, 0.12); if (disc.dritto) { TC.punto = furba(P.C, disc.x, disc.y, disc.m); TC.puntoT = 0.2; } } disc.dritto = false; perno.style.transform = ""; disco.classList.remove("att", "dritto"); }

  /* ============================================================
     LA MIRA FURBA
     ============================================================ */
  function mondoDi(x, y) { var v = vista(); return { x: u.giraPx(v.cam.x + x / v.zoom), y: v.cam.y + y / v.zoom }; }
  function D_(id) { return D[id] || null; }
  function pieno(tx, ty) { return P.C.strato ? !!W.bg(tx, ty) : !!W.fg(tx, ty); }
  function solido(tx, ty) { var id = W.fg(tx, ty); return id && P.B.solido(id); }
  /* il primo blocco da rompere in una direzione. Andando di lato si guardano le tre altezze del coniglio: la
     galleria viene alta quanto lui, e ci passa */
  function primoBlocco(C, dx, dy, reach) {
    var alt = Math.abs(dy) < 0.5 ? [-30, -10] : [-20], best = null, bd = 1e9;
    for (var a = 0; a < alt.length; a++) for (var r = 0.5; r <= reach; r += 0.3) {
      var px = C.x + dx * r * TS, py = C.y + alt[a] + dy * r * TS, tx = Math.floor(u.giraPx(px) / TS), ty = Math.floor(py / TS);
      if (!pieno(tx, ty)) continue; var b = D_(P.C.strato ? W.bg(tx, ty) : W.fg(tx, ty)); if (b && b.liv >= 99) break;
      if (r + a * 0.01 < bd) { bd = r + a * 0.01; best = { x: u.giraPx(tx * TS + TS / 2), y: ty * TS + TS / 2 }; } break;
    }
    return best;
  }
  /* dove posare un blocco: il posto vuoto piu' lontano, nella direzione, che ha qualcosa a cui attaccarsi */
  function primoPosto(C, dx, dy, reach) {
    var best = null, oy = C.y - 14; for (var r = 0.8; r <= reach; r += 0.35) {
      var tx = Math.floor(u.giraPx(C.x + dx * r * TS) / TS), ty = Math.floor((oy + dy * r * TS) / TS); if (pieno(tx, ty)) break;
      if (W.bg(tx, ty) || solido(tx - 1, ty) || solido(tx + 1, ty) || solido(tx, ty + 1) || solido(tx, ty - 1)) { best = { x: u.giraPx(tx * TS + TS / 2), y: ty * TS + TS / 2 }; if (r > 1.2 && !W.bg(tx, ty)) break; }
    } return best;
  }
  function nemico(C, R) {
    var best = null, bd = R * TS; (P.BE.tutti || []).forEach(function (e) {
      if (e.vita <= 0 || e.morto || !e.s || e.s.amico || (e.s.innocuo && e.specie !== "primogenito") || (e.s.neutro && !(e.rabbia > 0)) || e.piange) return;
      var dx = u.dxPx(C.x, e.x), dy = (e.y - (e.h || 30) * 0.5) - (C.y - 20), d = Math.sqrt(dx * dx + dy * dy); if (d < bd) { bd = d; best = { x: e.x, y: e.y - (e.h || 30) * 0.5 }; }
    }); return best;
  }
  function portata(it) { var d = def(it); if (d) return d.tipo === "piccone" ? d.portata - 0.2 : d.tipo === "blocco" ? 5.8 : 12; var f = it && P.O.FORME[it.forma]; return f && (f.tipo === "mischia" || f.tipo === "affondo") ? (f.portata || 3) + 1.5 : 18; }
  function furba(C, dx, dy, m) {
    var it = mano(), d = def(it), R = portata(it), p = null;
    if (d && d.tipo === "piccone") p = primoBlocco(C, dx, dy, R);
    else if (d && d.tipo === "blocco") p = primoPosto(C, dx, dy, Math.max(1.6, R * Math.max(0.45, m)));
    if (p) return p; var L = d && (d.tipo === "piccone" || d.tipo === "blocco") ? Math.min(3, R) : 5; return { x: u.giraPx(C.x + dx * L * TS), y: C.y - 24 + dy * L * TS };
  }
  /* tenuto fermo: il nemico piu' vicino; se no davanti, dalla parte dove guarda */
  function automatica(C) {
    var it = mano(), d = def(it), q = C.dir || 1; if (!d || d.tipo === "lancio") { var n = it ? nemico(C, portata(it)) : null; if (n) return n; return { x: u.giraPx(C.x + q * 5 * TS), y: C.y - 22 }; }
    if (d.tipo === "piccone") return primoBlocco(C, q, 0, portata(it)) || primoBlocco(C, q * 0.6, 0.8, portata(it)) || { x: u.giraPx(C.x + q * 2 * TS), y: C.y - 12 };
    if (d.tipo === "blocco") { var a = primoPosto(C, q * 0.92, 0.38, 4); return a || primoPosto(C, q, 0, 4) || { x: u.giraPx(C.x + q * 2 * TS), y: C.y + 8 }; }
    return { x: u.giraPx(C.x + q * 4 * TS), y: C.y - 22 };
  }
  TC.mira = function (C) {
    if (mondo && (mondo.mosso || mondo.tiene)) {
      var p = mondoDi(mondo.x, mondo.y), it = mano(), d = def(it), dx = u.dxPx(C.x, p.x), dy = p.y - (C.y - 20), L = Math.sqrt(dx * dx + dy * dy) || 1; C.dir = dx >= 0 ? 1 : -1;
      if (d && (d.tipo === "piccone" || d.tipo === "blocco") && L > portata(it) * TS) return furba(C, dx / L, dy / L, 1);   /* troppo lontano: si lavora da quella parte */
      return p;
    }
    if (disc.on && disc.dritto) { C.dir = disc.x >= 0 ? 1 : -1; return furba(C, disc.x, disc.y, disc.m); }
    if (disc.on || scatto > 0) { if (TC.puntoT > 0) return TC.punto; if (!autoM || autoT <= 0) { autoT = 0.12; autoM = automatica(C); } return autoM; }
    if (TC.puntoT > 0) return TC.punto;
    return { x: u.giraPx(C.x + (C.dir || 1) * 2.2 * TS), y: C.y - 14 };
  };
  /* c'e' qualcosa da usare proprio li'? (una porta, una cassa, uno che parla) */
  function usabileLi(p) {
    var C = P.C, q = C.usaVicino, tx = Math.floor(p.x / TS), ty = Math.floor(p.y / TS), id = W.fg(tx, ty), b = D_(id), dx = u.dxPx(C.x, p.x) / TS, dy = (p.y - C.y) / TS;
    if (b && b.usa && Math.sqrt(dx * dx + dy * dy) < 4.4) return true; if (!q) return false;
    var qx = q.npc === "gente" && P.GE && P.GE.chi(q.gid) ? P.GE.chi(q.gid).x : q.npc === "armaiolo" ? P.BE.armaiolo.x : q.px != null ? q.px : q.tx != null ? q.tx * TS + TS / 2 : null; return qx != null && Math.abs(u.dxPx(qx, p.x)) < 1.6 * TS && Math.abs(p.y - C.y + 24) < 4 * TS;
  }

  /* ============================================================
     A OGNI FOTOGRAMMA
     ============================================================ */
  TC.passo = function (dt) {
    if (!TC.on) return; var C = P.C, via = P.fermo() || C.morto > 0, fin = finestra();
    if (TC.puntoT > 0) TC.puntoT -= dt; autoT -= dt;
    if (mondo && !mondo.tiene && performance.now() - mondo.t0 > 170) { mondo.tiene = true; P.TOCCO.fuocoP = true; vibra(5); }
    if (disc.on) disc.da += dt; var usa = (disc.on || (mondo && (mondo.tiene || mondo.mosso)) || scatto > 0) && !fin && !via; if (scatto > 0) scatto -= dt; P.TOCCO.fuoco = !!usa; if (!usa && !scatto) P.TOCCO.fuocoP = P.TOCCO.fuocoP && !fin;
    /* cosa si vede */
    var gioca = !fin && !via; if (TC._g !== gioca) { TC._g = gioca; [lev, disco, salta, col].forEach(function (e) { e.hidden = !gioca; }); if (!gioca) { P.giu.salto = P.giu.sx = P.giu.dx = P.giu.su = P.giu.giu = P.giu.corsa = false; } } var xv = !fin || P.fermo(); if (xB.hidden !== xv) xB.hidden = xv;
    var it = mano(), d = def(it), lav = gioca && !!d && (d.tipo === "piccone" || d.tipo === "blocco"); if (fondoB.hidden === lav) fondoB.hidden = !lav; fondoB.classList.toggle("on", !!C.strato);
    var et = gioca && P.G.usaNome ? P.G.usaNome : ""; if (usaT._t !== et) { usaT._t = et; usaT.textContent = et; usaB.hidden = !et; }
    if ((icT -= dt) <= 0) { icT = 0.25; var f = it ? it.id + (it.forma || "") + (it.rar || 0) : ""; if (f !== ultimoIt) { ultimoIt = f; var c = tela.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 108, 108); if (it) { c.setTransform(3, 0, 0, 3, 0, 0); P.O.icona(c, it, 0, 0, 36, 0); } } misuraSeServe(); }
  };
  var firma = ""; function misuraSeServe() { var v = vista(), f = v.VW + "x" + v.VH; if (f !== firma) { firma = f; misura(); } }

  /* ============================================================
     SI MONTA
     ============================================================ */
  TC.monta = function (telaGioco) {
    if (!dito()) return false; TC.on = true; P.TOCCO_ATTIVO = true; P.tela = telaGioco; var doc = root.document;
    doc.documentElement.classList.add("ct-pianeta"); var st = doc.createElement("style"); st.textContent = CSS; doc.head.appendChild(st);
    radice = doc.createElement("div"); radice.id = "pt"; doc.body.appendChild(radice);
    lev = crea("lev", "<i></i>", "div"); pomo = lev.firstChild;
    disco = crea("disco", '<u></u><b><canvas width="108" height="108"></canvas></b>', "div"); freccia = disco.firstChild; perno = disco.lastChild; tela = perno.firstChild;
    salta = crea("salta", IC.salta); salta.setAttribute("aria-label", "salta"); premi(salta, function () { tasto("salto", true); }, function () { P.giu.salto = false; });
    fondoB = crea("fondo", IC.fondo); fondoB.setAttribute("aria-label", "lavora nel muro di fondo"); premi(fondoB, function () { P.premuto.strato = true; });
    usaB = crea("usa", IC.usa + "<span></span>"); usaT = usaB.lastChild; usaB.hidden = true; premi(usaB, function () { P.premuto.usa = true; });
    col = crea("col", "", "div");[["zaino", "lo zaino", "zaino"], ["crea", "crea", "lavoro"], ["mappa", "la mappa", "mappa"]].forEach(function (q) { var b = doc.createElement("button"); b.type = "button"; b.innerHTML = IC[q[0]]; b.setAttribute("aria-label", q[1]); col.appendChild(b); premi(b, function () { P.premuto[q[2]] = true; }); });
    xB = crea("x", IC.chiudi); xB.setAttribute("aria-label", "chiudi"); xB.hidden = true; premi(xB, function () { P.G.chiudiFinestre(); });
    disco.addEventListener("pointerdown", discoGiu); disco.addEventListener("pointermove", discoVai); ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) { disco.addEventListener(t, discoSu); });
    telaGioco.addEventListener("pointerdown", giuTela); telaGioco.addEventListener("pointermove", muoviTela); ["pointerup", "pointercancel"].forEach(function (t) { telaGioco.addEventListener(t, suTela); });
    /* i finti eventi del mouse che il browser manda dopo un tocco: qui il dito basta a se stesso */
    ["touchstart", "touchend"].forEach(function (t) { telaGioco.addEventListener(t, function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false }); });
    function molla() { for (var k in dita) suTela({ pointerId: +k, type: "pointercancel" }); disc.on = false; disc.id = null; P.giu.salto = false; perno.style.transform = ""; disco.classList.remove("att", "dritto"); }
    root.addEventListener("blur", molla); doc.addEventListener("visibilitychange", function () { if (doc.hidden) molla(); });
    misura(); return true;
  };
})(typeof window !== "undefined" ? window : globalThis);
