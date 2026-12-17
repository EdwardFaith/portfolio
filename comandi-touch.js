/* =========================================================
   I COMANDI DEL TELEFONO — uno solo per tutto il sito.
   Niente file di tasti in fondo allo schermo: tre levette.

   · metà SINISTRA: dove appoggi il pollice compare la levetta del
     passo. Si trascina, e si cammina; la si spinge in fondo, e si
     corre; (nei giochi di lato) uno scatto in su è il salto.
   · metà DESTRA: dove appoggi il pollice compare la levetta della
     mira. Si trascina verso dove vuoi colpire, e finché la tieni
     si attacca in quella direzione.
   · la RUOTA DELLE ARMI: un cerchio piccolo sopra il pollice destro.
     Un tocco passa all'arma dopo; tenendolo e trascinando si apre la
     ruota con tutte le armi, e si lascia sopra quella che vuoi.
   · i TASTI: pochi, piccoli, sopra la mira (azione, scatto…). Alcuni
     compaiono solo quando servono.

   Un tocco breve e fermo non è una levetta: passa sotto, alla pagina
   (i menu, i bottoni, i dialoghi restano toccabili).

   Le levette parlano coi giochi in due modi:
   · coi TASTI: premono e lasciano i tasti veri (KeyboardEvent), così
     ogni gioco che sa usare la tastiera sa usare il telefono;
   · con le FUNZIONI: chi vuole la direzione esatta la riceve.

     ComandiTouch.monta({
       muovi: { su:'KeyW', giu:'KeyS', sinistra:'KeyA', destra:'KeyD',
                corsa:'ShiftLeft', salto:'Space', lato:false },
       mira:  { modo:'puntatore', bersaglio: () => canvas, raggio: 0.28 }
              | { modo:'funzione', fn: (x, y, giu) => {} },
       armi:  { voci: () => [{ nome:'gomma', icona:'▭', tasto:'Digit1' }],
                corrente: () => 0 },
       tasti: [{ id:'act', icona:'◦', nome:'usa', tasto:'KeyE', mostra: () => true }],
       attivo: () => true,  // false nei menu: allora tutto passa sotto
       ui: (x, y) => false, // true dove il gioco disegna da sé un pezzo
                            //   d'interfaccia: lì un dito è un tocco
       piccoli: false,      // true: tasti minuscoli, solo icone, in fila in alto
       tastiInBasso: false, // true: tasti in basso a destra, pillole con la scritta
       arco: false          // true: tasti tondi attorno al pollice destro; ogni
                            //   tasto ha pos:[destra,basso] (anche funzione),
                            //   classe:'grande', carica:()=>0..1 (attesa)
     });
   ========================================================= */
(function () {
  'use strict';
  if (window.ComandiTouch) return;

  /* conta il puntatore PRINCIPALE, non quello che lo schermo saprebbe fare:
     su Windows il touchpad (o un portatile col touchscreen) dice di avere
     dei «punti di tocco», ma c'è un mouse, quindi è un computer e le levette
     non devono comparire. Solo se il browser non sa dire che puntatore ha,
     si guarda ai punti di tocco (come museo/device.js). */
  function mq(q) { try { return window.matchMedia ? matchMedia(q) : null; } catch (e) { return null; } }
  var fino = mq('(pointer: fine)'), grosso = mq('(pointer: coarse)'), touch;
  if (fino && fino.matches) touch = false;
  else if (grosso && grosso.matches) touch = true;
  else if (fino || grosso) touch = false;
  else touch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  if (/[?&]touch=1\b/.test(location.search)) touch = true;   // per provarlo dal computer

  /* ---------------- i tasti finti ---------------- */
  var KEY = {
    Space: ' ', Enter: 'Enter', Escape: 'Escape', Tab: 'Tab', Backspace: 'Backspace',
    ShiftLeft: 'Shift', ShiftRight: 'Shift',
    ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight'
  };
  var KC = { Space: 32, Enter: 13, Escape: 27, Tab: 9, ShiftLeft: 16, ShiftRight: 16, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Backspace: 8 };
  function keyOf(code) {
    if (KEY[code]) return KEY[code];
    if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase();
    if (/^Digit\d$/.test(code)) return code.slice(5);
    return code;
  }
  function kcOf(code) {
    if (KC[code]) return KC[code];
    if (/^Key[A-Z]$/.test(code)) return code.charCodeAt(3);
    if (/^Digit\d$/.test(code)) return code.charCodeAt(5);
    return 0;
  }
  var giu = {};
  function tasto(code, on) {
    if (!code) return;
    if (!!giu[code] === !!on) return;
    giu[code] = !!on;
    var k = keyOf(code), ev;
    try {
      ev = new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, code: code, bubbles: true, cancelable: true });
      try { Object.defineProperty(ev, 'keyCode', { get: function () { return kcOf(code); } }); Object.defineProperty(ev, 'which', { get: function () { return kcOf(code); } }); } catch (e) { }
    } catch (e) { return; }
    (document.activeElement && document.activeElement !== document.body ? document.activeElement : window).dispatchEvent(ev);
    if (document.activeElement && document.activeElement !== document.body) {
      /* chi ascolta su window lo riceve comunque perché l'evento sale */
    }
  }
  function batti(code) { tasto(code, true); setTimeout(function () { tasto(code, false); }, 60); }
  function lasciaTutti() { for (var c in giu) if (giu[c]) tasto(c, false); }

  /* ---------------- il disegno ---------------- */
  var CSS = '' +
    '#ct{position:fixed;inset:0;z-index:2147483000;pointer-events:none;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;font-family:Inconsolata,ui-monospace,Menlo,monospace}' +
    '#ct.vivo{pointer-events:auto}' +
    '#ct .lv{position:absolute;width:132px;height:132px;margin:-66px 0 0 -66px;border-radius:50%;opacity:0;transform:scale(.6);transition:opacity .18s,transform .18s cubic-bezier(.2,1.4,.4,1);pointer-events:none}' +
    '#ct .lv.on{opacity:1;transform:scale(1)}' +
    '#ct .lv::before{content:"";position:absolute;inset:0;border-radius:50%;border:1.5px solid rgba(232,220,192,.55);background:radial-gradient(circle,rgba(20,16,12,.05) 40%,rgba(20,16,12,.38) 100%);box-shadow:0 0 22px rgba(196,33,28,.18),inset 0 0 18px rgba(0,0,0,.5)}' +
    '#ct .lv::after{content:"";position:absolute;inset:14px;border-radius:50%;border:1px dashed rgba(232,220,192,.22)}' +
    '#ct .lv i{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:radial-gradient(circle at 38% 34%,rgba(250,240,215,.95),rgba(190,176,146,.85) 55%,rgba(90,80,64,.9));box-shadow:0 4px 14px rgba(0,0,0,.6),0 0 0 2px rgba(20,16,12,.6)}' +
    '#ct .lv i::after{content:"";position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:#c4211c;box-shadow:0 0 8px #c4211c}' +
    '#ct .lv.mira::before{border-color:rgba(196,33,28,.7);box-shadow:0 0 26px rgba(196,33,28,.35),inset 0 0 18px rgba(0,0,0,.5)}' +
    '#ct .lv.mira i{background:radial-gradient(circle at 38% 34%,#f2c9b8,#c4211c 60%,#5a0e0b)}' +
    '#ct .lv.mira i::after{background:#fff2d8;box-shadow:0 0 10px #fff}' +
    '#ct .lv b{position:absolute;left:50%;top:50%;width:2px;height:70px;margin-left:-1px;transform-origin:50% 0;background:linear-gradient(rgba(196,33,28,.9),transparent);opacity:0;transition:opacity .1s}' +
    '#ct .lv.mira.tira b{opacity:1}' +
    '#ct .et{position:absolute;left:50%;top:100%;transform:translate(-50%,8px);font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:rgba(232,220,192,.7);white-space:nowrap;text-shadow:0 1px 2px #000}' +
    /* i fantasmi: dove stanno le levette quando non le tocchi (solo all'inizio) */
    '#ct .fan{position:absolute;bottom:calc(70px + env(safe-area-inset-bottom,0px));width:96px;height:96px;margin-left:-48px;border-radius:50%;border:1px dashed rgba(232,220,192,.28);display:flex;align-items:center;justify-content:center;text-align:center;font-size:9px;letter-spacing:.18em;color:rgba(232,220,192,.5);text-transform:uppercase;transition:opacity .6s;pointer-events:none;line-height:1.5}' +
    '#ct.usato .fan{opacity:0}' +
    '#ct .fan.s{left:22%}#ct .fan.d{left:74%}' +
    /* la ruota delle armi */
    '#ct .ru{position:absolute;right:calc(18px + env(safe-area-inset-right,0px));bottom:calc(178px + env(safe-area-inset-bottom,0px));width:58px;height:58px;border-radius:50%;pointer-events:auto;display:none;align-items:center;justify-content:center;border:1.5px solid rgba(232,220,192,.5);background:rgba(18,14,10,.55);color:#efe3c6;font-size:22px;box-shadow:0 0 16px rgba(0,0,0,.5);touch-action:none}' +
    '#ct .ru.c{display:flex}' +
    '#ct .ru small{position:absolute;top:100%;margin-top:4px;font-size:9px;letter-spacing:.16em;text-transform:uppercase;color:rgba(232,220,192,.75);white-space:nowrap;text-shadow:0 1px 2px #000}' +
    '#ct .ru.giu{border-color:#c4211c;box-shadow:0 0 22px rgba(196,33,28,.5)}' +
    '#ct .rv{position:absolute;width:0;height:0;pointer-events:none}' +
    '#ct .rv .v{position:absolute;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(18,14,10,.82);border:1px solid rgba(232,220,192,.35);color:#efe3c6;font-size:20px;opacity:0;transform:scale(.3);transition:all .16s cubic-bezier(.2,1.5,.4,1)}' +
    '#ct .rv.on .v{opacity:1;transform:scale(1)}' +
    '#ct .rv .v em{font-style:normal;font-size:8px;letter-spacing:.12em;text-transform:uppercase;margin-top:2px;color:rgba(232,220,192,.7)}' +
    '#ct .rv .v.sel{background:#c4211c;border-color:#ffd9c8;transform:scale(1.15);box-shadow:0 0 20px rgba(196,33,28,.8)}' +
    '#ct .rv .v.ora{border-color:#efe3c6}' +
    /* i tasti */
    '#ct .tz{position:absolute;right:calc(14px + env(safe-area-inset-right,0px));bottom:calc(256px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column-reverse;gap:9px;align-items:flex-end;pointer-events:none}' +
    '#ct .tz button{pointer-events:auto;touch-action:none;min-width:52px;height:52px;padding:0 12px;border-radius:26px;border:1.5px solid rgba(232,220,192,.45);background:rgba(18,14,10,.55);color:#efe3c6;font:15px/1 Inconsolata,ui-monospace,monospace;letter-spacing:.08em;display:flex;align-items:center;gap:8px;box-shadow:0 0 14px rgba(0,0,0,.5)}' +
    '#ct .tz button span{font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:rgba(232,220,192,.75)}' +
    '#ct .tz button.giu{background:#c4211c;border-color:#ffd9c8}' +
    '#ct .tz button[hidden]{display:none}' +
    '@media (max-height:420px){#ct .lv{width:112px;height:112px;margin:-56px 0 0 -56px}#ct .ru{bottom:calc(120px + env(safe-area-inset-bottom,0px))}#ct .tz{bottom:auto;top:calc(10px + env(safe-area-inset-top,0px));right:calc(86px + env(safe-area-inset-right,0px));flex-direction:row}#ct .tz button{height:42px;min-width:42px;padding:0 9px}#ct .tz button span{display:none}}' +
    /* PICCOLI (monta({ piccoli:true })): tasti minuscoli in fila in alto a
       destra, solo icone; ruota e levette più strette. Per i giochi dove
       lo schermo serve tutto (God Killer: la Fornace). */
    '#ct.piccoli .lv{width:104px;height:104px;margin:-52px 0 0 -52px}' +
    '#ct.piccoli .lv::after{inset:10px}' +
    '#ct.piccoli .lv i{width:40px;height:40px;margin:-20px 0 0 -20px}' +
    '#ct.piccoli .lv b{height:56px}' +
    '#ct.piccoli .fan{width:74px;height:74px;margin-left:-37px;font-size:8px;bottom:calc(36px + env(safe-area-inset-bottom,0px))}' +
    '#ct.piccoli .ru{width:36px;height:36px;font-size:15px;right:calc(10px + env(safe-area-inset-right,0px));bottom:calc(92px + env(safe-area-inset-bottom,0px));border-width:1px}' +
    '#ct.piccoli .ru small{font-size:7px;margin-top:2px;letter-spacing:.1em}' +
    '#ct.piccoli .rv .v{width:44px;height:44px;margin:-22px 0 0 -22px;font-size:16px}' +
    '#ct.piccoli .rv .v em{font-size:7px}' +
    '#ct.piccoli .tz{top:calc(6px + env(safe-area-inset-top,0px));bottom:auto;right:calc(10px + env(safe-area-inset-right,0px));flex-direction:row;gap:5px}' +
    '#ct.piccoli .tz button{height:28px;min-width:28px;padding:0 6px;border-radius:14px;border-width:1px;font-size:13px;gap:0;justify-content:center;box-shadow:0 0 8px rgba(0,0,0,.5)}' +
    '#ct.piccoli .tz button span{display:none}' +
    /* IN BASSO (monta({ tastiInBasso:true })): i tasti in basso a destra,
       piccole pillole con la scritta. Per le pagine che in alto a destra
       hanno già i loro bottoni (il museo 2D). */
    '#ct.basso .tz{top:auto;bottom:calc(16px + env(safe-area-inset-bottom,0px));right:calc(14px + env(safe-area-inset-right,0px));flex-direction:column-reverse;gap:6px}' +
    '#ct.basso .tz button{height:30px;min-width:30px;padding:0 10px;border-radius:15px;border-width:1px;font-size:13px;gap:6px}' +
    '#ct.basso .tz button span{display:inline;font-size:9px}' +
    /* AD ARCO (monta({ arco:true })): i tasti tondi attorno al pollice
       destro, in basso a destra, ognuno al suo posto (tasto.pos). Un
       tasto con «carica» mostra quanto manca (i poteri). */
    '#ct.arco .tz{position:absolute;top:auto;left:auto;right:0;bottom:0;width:0;height:0;display:block}' +
    '#ct.arco .tz button{position:absolute;width:46px;height:46px;min-width:0;padding:0;border-radius:50%;flex-direction:column;justify-content:center;gap:1px;font-size:18px;border-width:1.5px;overflow:hidden}' +
    '#ct.arco .tz button.grande{width:60px;height:60px;font-size:24px}' +
    '#ct.arco .tz button span{display:block;font-size:7px;letter-spacing:.08em;line-height:1}' +
    '#ct.arco .tz button::after{content:"";position:absolute;inset:0;border-radius:50%;pointer-events:none;background:conic-gradient(rgba(0,0,0,.72) calc(var(--cd,0) * 360deg),transparent 0)}' +
    '#ct.arco .tz button.pronto{border-color:#9affc8;box-shadow:0 0 12px rgba(154,255,200,.45)}';

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  var C = { touch: touch, tasto: tasto, batti: batti, lasciaTutti: lasciaTutti };
  window.ComandiTouch = C;

  C.monta = function (cfg) {
    cfg = cfg || {};
    if (!touch) return null;
    function avvia() {
      if (document.getElementById('ct')) return;
      var st = el('style'); st.textContent = CSS; document.head.appendChild(st);
      document.documentElement.classList.add('ct-attivo');
      var root = el('div'); root.id = 'ct';
      if (cfg.piccoli) root.classList.add('piccoli');
      if (cfg.tastiInBasso) root.classList.add('basso');
      if (cfg.arco) root.classList.add('arco');
      var lvS = el('div', 'lv', '<i></i>'), lvD = el('div', 'lv mira', '<b></b><i></i>');
      root.appendChild(lvS); root.appendChild(lvD);
      root.appendChild(el('div', 'fan s', 'tocca e<br>trascina<br>· muovi ·'));
      if (cfg.mira) root.appendChild(el('div', 'fan d', 'tocca e<br>trascina<br>· mira ·'));
      var ru = el('div', 'ru', '<span>✦</span><small></small>'), rv = el('div', 'rv');
      root.appendChild(rv); root.appendChild(ru);
      var tz = el('div', 'tz'); root.appendChild(tz);
      document.body.appendChild(root);

      var attivo = cfg.attivo || function () { return true; };
      var R = 52;   // corsa della manopola, in px

      /* ---- le dita ---- */
      var dita = {};   // pointerId -> { tipo, x0, y0, x, y, t0 }
      var mossaS = { x: 0, y: 0 }, saltoArmato = true;

      function posa(lv, x, y) { lv.style.left = x + 'px'; lv.style.top = y + 'px'; }
      function manopola(lv, dx, dy) {
        var m = Math.hypot(dx, dy), k = m > R ? R / m : 1;
        lv.querySelector('i').style.transform = 'translate(' + (dx * k) + 'px,' + (dy * k) + 'px)';
        var b = lv.querySelector('b');
        if (b) b.style.transform = 'rotate(' + (Math.atan2(dy, dx) * 180 / Math.PI - 90) + 'deg)';
        return { x: dx * k / R, y: dy * k / R, m: Math.min(1, m / R) };
      }

      /* il passo */
      function muovi(v) {
        var mv = cfg.muovi; if (!mv) return;
        mossaS = v;
        if (mv.fn) { mv.fn(v.x, v.y, v.m); }
        var soglia = 0.33;
        tasto(mv.sinistra, v.x < -soglia);
        tasto(mv.destra, v.x > soglia);
        if (!mv.lato) {
          tasto(mv.su, v.y < -soglia);
          tasto(mv.giu, v.y > soglia);
        } else if (mv.salto) {
          /* nei giochi di lato: in su è il salto, una volta per spinta */
          if (v.y < -0.62 && saltoArmato) { saltoArmato = false; batti(mv.salto); }
          if (v.y > -0.3) saltoArmato = true;
          if (mv.giu) tasto(mv.giu, v.y > 0.7);
        }
        if (mv.corsa) tasto(mv.corsa, v.m > 0.92);
      }

      /* la mira */
      var miraV = { x: 0, y: 0, on: false };
      function puntatore(tipo, x, y, btn) {
        var t = cfg.mira.bersaglio ? cfg.mira.bersaglio() : null;
        if (!t) return;
        var ev;
        try {
          ev = new PointerEvent(tipo, { clientX: x, clientY: y, button: btn || 0, buttons: tipo === 'pointerup' ? 0 : 1, pointerType: 'mouse', isPrimary: true, bubbles: true, cancelable: true, pointerId: 1 });
        } catch (e) { ev = new MouseEvent(tipo.replace('pointer', 'mouse'), { clientX: x, clientY: y, button: btn || 0, bubbles: true }); }
        t.dispatchEvent(ev);
        if (tipo !== 'pointermove') {
          try { t.dispatchEvent(new MouseEvent(tipo.replace('pointer', 'mouse'), { clientX: x, clientY: y, button: btn || 0, bubbles: true })); } catch (e) { }
        }
      }
      function centroMira() {
        if (cfg.mira.centro) { var c = cfg.mira.centro(); if (c) return c; }
        var t = cfg.mira.bersaglio && cfg.mira.bersaglio(), r = t ? t.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }
      function mira(v, on) {
        var mi = cfg.mira; if (!mi) return;
        var prima = miraV.on;
        miraV = { x: v.x, y: v.y, on: on };
        lvD.classList.toggle('tira', on && v.m > 0.25);
        if (mi.modo === 'funzione') { mi.fn(v.x, v.y, on && v.m > 0.25, v.m); return; }
        if (mi.modo === 'puntatore') {
          var c = centroMira(), m = Math.hypot(v.x, v.y) || 1;
          var rr = (mi.raggio || 0.28) * Math.min(innerWidth, innerHeight);
          var px = c.x + v.x / m * rr, py = c.y + v.y / m * rr;
          var spara = on && v.m > 0.25;
          puntatore('pointermove', px, py);
          if (spara && !mi._giu) { mi._giu = true; puntatore('pointerdown', px, py, 0); }
          if (!spara && mi._giu) { mi._giu = false; puntatore('pointerup', px, py, 0); }
          return;
        }
        if (mi.modo === 'tasti') {
          var spara2 = on && v.m > 0.25;
          tasto(mi.fuoco, spara2);
        }
        if (!on && prima) { /* niente */ }
      }

      /* il tocco che passa sotto: si toglie il velo un attimo, e si
         consegna il tocco a chi c'è davvero */
      function passaSotto(x, y) {
        root.classList.remove('vivo');
        var t = document.elementFromPoint(x, y);
        root.classList.add('vivo');
        if (!t) return;
        var o = { clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, pointerType: 'touch', isPrimary: true, pointerId: 99 };
        try { t.dispatchEvent(new PointerEvent('pointerdown', o)); } catch (e) { }
        try { t.dispatchEvent(new MouseEvent('mousedown', o)); } catch (e) { }
        try { t.dispatchEvent(new PointerEvent('pointerup', o)); } catch (e) { }
        try { t.dispatchEvent(new MouseEvent('mouseup', o)); } catch (e) { }
        if (typeof t.click === 'function') t.click(); else t.dispatchEvent(new MouseEvent('click', o));
        if (t.focus && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) t.focus();
        if (cfg.tocco) cfg.tocco(x, y);
      }

      /* sotto il dito c'è un tasto vero della pagina (il «?», «◀ corridoio»,
         il suono, la radio)? allora non è una levetta né un colpo: è un
         tocco per quel tasto, da qualunque lato dello schermo */
      function tastoSotto(x, y) {
        root.classList.remove('vivo');
        var t = document.elementFromPoint(x, y);
        root.classList.add('vivo');
        if (!t || root.contains(t)) return null;
        return t.closest('a[href], button, input, select, textarea, label, [role="button"]');
      }

      root.addEventListener('pointerdown', function (e) {
        if (e.target.closest('.ru, .tz button')) return;
        e.preventDefault(); e.stopPropagation();
        /* un tasto vero della pagina, o un pezzo d'interfaccia che il
           gioco disegna da sé sulla tela (cfg.ui: la barra degli oggetti,
           le finestre): è un tocco, non una levetta */
        var tb = tastoSotto(e.clientX, e.clientY) || (cfg.ui && cfg.ui(e.clientX, e.clientY));
        if (tb) {
          dita[e.pointerId] = { tipo: 'h', x0: e.clientX, y0: e.clientY, t0: performance.now(), mosso: false };
          try { root.setPointerCapture(e.pointerId); } catch (er) { }
          return;
        }
        var sx = !cfg.mira || e.clientX < (innerWidth || screen.width) * 0.46;
        var tipo = sx ? 's' : 'd';
        for (var id in dita) if (dita[id].tipo === tipo) return;   // una levetta per lato
        dita[e.pointerId] = { tipo: tipo, x0: e.clientX, y0: e.clientY, t0: performance.now(), mosso: false };
        try { root.setPointerCapture(e.pointerId); } catch (er) { }
        var lv = sx ? lvS : lvD;
        posa(lv, e.clientX, e.clientY); manopola(lv, 0, 0); lv.classList.add('on');
        root.classList.add('usato');
        if (!sx && cfg.mira && cfg.mira.subito) mira({ x: 0, y: 0, m: 0 }, true);
      });
      root.addEventListener('pointermove', function (e) {
        var d = dita[e.pointerId]; if (!d) return;
        e.preventDefault(); e.stopPropagation();
        var dx = e.clientX - d.x0, dy = e.clientY - d.y0;
        if (Math.hypot(dx, dy) > 10) d.mosso = true;
        if (d.tipo === 'h') return;
        if (d.tipo === 's') {
          /* la levetta segue il dito se il dito va oltre: non si perde mai il centro */
          var m = Math.hypot(dx, dy);
          if (m > R * 1.5) { d.x0 += dx * (1 - R * 1.5 / m); d.y0 += dy * (1 - R * 1.5 / m); posa(lvS, d.x0, d.y0); dx = e.clientX - d.x0; dy = e.clientY - d.y0; }
          muovi(manopola(lvS, dx, dy));
        } else {
          mira(manopola(lvD, dx, dy), true);
        }
      });
      function su(e) {
        var d = dita[e.pointerId]; if (!d) return;
        e.stopPropagation();
        delete dita[e.pointerId];
        if (d.tipo === 'h') {
          // il tasto si preme dove il dito si è posato (e se non è scivolato via)
          if (e.type === 'pointerup' && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 24) passaSotto(d.x0, d.y0);
          return;
        }
        if (d.tipo === 's') { lvS.classList.remove('on'); muovi({ x: 0, y: 0, m: 0 }); }
        else { lvD.classList.remove('on'); mira({ x: miraV.x, y: miraV.y, m: 0 }, false); }
        /* tocco breve e fermo: non era una levetta, era un tocco */
        if (e.type === 'pointerup' && !d.mosso && performance.now() - d.t0 < 280) {
          if (d.tipo === 'd' && cfg.mira && cfg.mira.tap) cfg.mira.tap(e.clientX, e.clientY);
          else passaSotto(e.clientX, e.clientY);
        }
      }
      root.addEventListener('pointerup', su);
      ['mousedown', 'mouseup', 'click', 'touchstart', 'touchend', 'contextmenu'].forEach(function (t) {
        root.addEventListener(t, function (e) { e.stopPropagation(); if (t === 'contextmenu') e.preventDefault(); }, { passive: t !== 'contextmenu' });
      });
      root.addEventListener('pointercancel', su);

      /* ---- la ruota delle armi ---- */
      var ruDito = null, ruSel = -1;
      function voci() { return (cfg.armi && cfg.armi.voci) ? (cfg.armi.voci() || []) : []; }
      function corrente() { return (cfg.armi && cfg.armi.corrente) ? cfg.armi.corrente() : -1; }
      function scegli(i) {
        var v = voci()[i]; if (!v) return;
        if (cfg.armi.scegli) cfg.armi.scegli(i, v); else if (v.tasto) batti(v.tasto);
      }
      function apriRuota() {
        var vv = voci(), r = ru.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        rv.style.left = cx + 'px'; rv.style.top = cy + 'px'; rv.innerHTML = '';
        var n = vv.length, cur = corrente();
        for (var i = 0; i < n; i++) {
          /* a ventaglio verso sinistra e in alto, lontano dal bordo */
          var a = Math.PI * (0.55 + (n === 1 ? 0.45 : 0.95 * i / (n - 1)));
          var d = 84 + (n > 5 ? 14 : 0);
          var b = el('div', 'v' + (i === cur ? ' ora' : ''), (vv[i].icona || '✦') + '<em>' + (vv[i].nome || '') + '</em>');
          b.style.left = (Math.cos(a) * d) + 'px'; b.style.top = (-Math.sin(a) * d) + 'px';
          b._a = a; rv.appendChild(b);
        }
        rv.classList.add('on');
      }
      ru.addEventListener('pointerdown', function (e) {
        e.preventDefault(); e.stopPropagation();
        ruDito = { id: e.pointerId, x0: e.clientX, y0: e.clientY, aperta: false };
        try { ru.setPointerCapture(e.pointerId); } catch (er) { }
        ru.classList.add('giu'); ruSel = -1;
        ruDito.timer = setTimeout(function () { if (ruDito && !ruDito.aperta) { ruDito.aperta = true; apriRuota(); } }, 220);
      });
      ru.addEventListener('pointermove', function (e) {
        if (!ruDito || e.pointerId !== ruDito.id) return;
        var dx = e.clientX - ruDito.x0, dy = e.clientY - ruDito.y0;
        if (!ruDito.aperta && Math.hypot(dx, dy) > 12) { ruDito.aperta = true; apriRuota(); }
        if (!ruDito.aperta) return;
        var bs = rv.querySelectorAll('.v'), best = -1, bd = 1e9;
        if (Math.hypot(dx, dy) > 26) {
          var a = Math.atan2(-dy, dx);
          for (var i = 0; i < bs.length; i++) {
            var da = Math.abs(Math.atan2(Math.sin(a - bs[i]._a), Math.cos(a - bs[i]._a)));
            if (da < bd) { bd = da; best = i; }
          }
        }
        ruSel = best;
        for (var j = 0; j < bs.length; j++) bs[j].classList.toggle('sel', j === best);
      });
      function ruSu(e) {
        if (!ruDito || e.pointerId !== ruDito.id) return;
        clearTimeout(ruDito.timer);
        var aperta = ruDito.aperta; ruDito = null;
        ru.classList.remove('giu'); rv.classList.remove('on');
        if (e.type === 'pointercancel') return;
        if (aperta) { if (ruSel >= 0) scegli(ruSel); }
        else {
          /* un tocco: l'arma dopo */
          var n = voci().length; if (!n) return;
          if (cfg.armi.gira) cfg.armi.gira(); else scegli(((corrente() < 0 ? -1 : corrente()) + 1) % n);
        }
        aggiorna(true);
      }
      ru.addEventListener('pointerup', ruSu);
      ru.addEventListener('pointercancel', ruSu);

      /* ---- i tasti ---- */
      var bottoni = (cfg.tasti || []).map(function (t) {
        var b = el('button', t.classe || '', (t.icona || '●') + (t.nome ? '<span>' + t.nome + '</span>' : ''));
        b.type = 'button';
        b.addEventListener('pointerdown', function (e) {
          e.preventDefault(); e.stopPropagation();
          b.classList.add('giu');
          if (t.fn) t.fn(true); else tasto(t.tasto, true);
        });
        function lascia(e) {
          if (!b.classList.contains('giu')) return;
          b.classList.remove('giu');
          if (t.fn) t.fn(false); else tasto(t.tasto, false);
        }
        b.addEventListener('pointerup', lascia); b.addEventListener('pointercancel', lascia); b.addEventListener('pointerleave', lascia);
        tz.appendChild(b);
        return { t: t, b: b };
      });

      /* ---- cosa si vede, adesso ---- */
      var ultimoAtt = null, ultimaArma = '';
      function aggiorna(forza) {
        var att = !!attivo();
        if (att !== ultimoAtt) {
          ultimoAtt = att;
          root.classList.toggle('vivo', att);
          root.style.display = att ? '' : 'none';
          if (!att) { dita = {}; lvS.classList.remove('on'); lvD.classList.remove('on'); muovi({ x: 0, y: 0, m: 0 }); mira({ x: 0, y: 0, m: 0 }, false); lasciaTutti(); }
        }
        if (!att) return;
        var vv = voci(), cur = corrente();
        ru.classList.toggle('c', vv.length > 0);
        var firma = vv.length + ':' + cur + ':' + (vv[cur] ? vv[cur].nome : '');
        if (forza || firma !== ultimaArma) {
          ultimaArma = firma;
          var v = vv[cur] || vv[0];
          ru.querySelector('span').textContent = v ? (v.icona || '✦') : '✦';
          ru.querySelector('small').textContent = v ? (v.nome || '') : '';
        }
        for (var i = 0; i < bottoni.length; i++) {
          var mo = bottoni[i].t.mostra ? !!bottoni[i].t.mostra() : true;
          bottoni[i].b.hidden = !mo;
          var tt = bottoni[i].t;
          if (mo && tt.pos) {
            var ps = typeof tt.pos === 'function' ? tt.pos() : tt.pos;
            if (ps) {
              bottoni[i].b.style.right = 'calc(' + ps[0] + 'px + env(safe-area-inset-right,0px))';
              bottoni[i].b.style.bottom = 'calc(' + ps[1] + 'px + env(safe-area-inset-bottom,0px))';
            }
          }
          if (mo && tt.carica) {
            var cd = Math.max(0, Math.min(1, tt.carica() || 0));
            bottoni[i].b.style.setProperty('--cd', cd.toFixed(3));
            bottoni[i].b.classList.toggle('pronto', cd <= 0);
          }
          if (bottoni[i].t.etichetta) {
            var et = bottoni[i].t.etichetta();
            var sp = bottoni[i].b.querySelector('span');
            if (sp && et != null && sp.textContent !== et) sp.textContent = et;
          }
        }
      }
      setInterval(aggiorna, 150);
      aggiorna(true);
      document.addEventListener('visibilitychange', function () { if (document.hidden) lasciaTutti(); });
      C.aggiorna = aggiorna;
      C.radice = root;
    }
    if (document.body) avvia(); else document.addEventListener('DOMContentLoaded', avvia);
    return C;
  };
})();
