/* =========================================================
   GOD KILLER — l'avvio comune ai due giochi.
   · prima del gioco, la stringa di codice che spiega cos'è
     (../intro-codice.js);
   · sul telefono, le levette del sito (../comandi-touch.js):
     sinistra cammina, destra mira e spara, la ruota sceglie il
     potere, e tre tasti: scatto, usa, lancia.

     <script src="../godkiller-avvio.js" data-gioco="deicida"></script>
   ========================================================= */
(function () {
  'use strict';
  var me = document.currentScript;
  var gioco = (me && me.getAttribute('data-gioco')) || 'godkiller';
  var deicida = gioco === 'deicida';
  var dentroCabinato = window.self !== window.top;

  var RIGHE = deicida ? [
    '> mount /edward_industries/contratti',
    '> load protocollo_deicida.bin ... [OK]',
    '# GODKILLER — PROTOCOLLO DEICIDA',
    'Il cosmo si è aperto, e Dio è diventato paranoico.',
    'Nei settori la fede rinasce: culti, celebranti, guardie armate.',
    'Tu sei il soldato che la *Edward Industries* manda a spegnerla.',
    '',
    '> obiettivo',
    '  · sulla nave apri il [COMPUTER DI BORDO] e scegli un contratto',
    '  · nel settore trova il [CELEBRANTE]: la barra in alto è la sua vita',
    '  · abbattuto lui, torna al cerchio di [ESTRAZIONE]',
    '  · i crediti si spendono all\'[ARMERIA]: armi, tute, poteri',
    '> nota: i muri si rompono. le guardie ti sentono. l\'allarme è rosso.'
  ] : [
    '> mount /edward_industries/archivio',
    '> load operation_godkiller.rom ... [OK]',
    '# OPERATION GODKILLER',
    'Un contratto della *Edward Industries*: eliminare la paranoia di Dio,',
    'una stanza alla volta. Visto dall\'alto, veloce, senza pietà.',
    '',
    '> obiettivo',
    '  · entra nel livello, ripulisci le stanze, trova il [BERSAGLIO]',
    '  · stendi chi ti viene addosso, poi [ESEGUI] chi resta a terra',
    '  · raccogli le armi dei caduti, lanciale quando sono vuote',
    '  · quando il bersaglio cade, raggiungi l\'[ESTRAZIONE]',
    '> nota: un colpo e sei morto. anche loro.'
  ];
  var TASTIERA = deicida ? [
    '  [W A S D] muoviti      [MOUSE] mira      [CLIC] colpisci',
    '  [CLIC DX] lancia l\'arma   [SHIFT] scatto   [SPAZIO] esecuzione',
    '  [E] usa / raccogli     [Q] munizioni     [1-4] poteri',
    '  [R] ricomincia         [ESC] pausa'
  ] : [
    '  [W A S D] muoviti      [MOUSE] mira      [CLIC] colpisci (tieni premuto)',
    '  [Q / CLIC DX] lancia   [SPAZIO] scatto   [E] esegui / raccogli / esci',
    '  [1-4] poteri           [R] ricomincia    [INVIO] conferma'
  ];
  var TELEFONO = [
    '  [levetta sinistra]  tocca e trascina ovunque a sinistra: cammini',
    '  [levetta destra]    tocca e trascina a destra: miri e spari',
    '  [ruota ✦]           tocca: potere dopo · tieni e trascina: scegli',
    '  [» scatto] [◦ usa] [⤴ lancia]  i tasti in alto a destra',
    '  un tocco breve sui menu: si preme quello che c\'è sotto'
  ];

  function centro() { return window.__gkCentro ? window.__gkCentro() : null; }
  function canvasGioco() { return document.getElementById(deicida ? 'game' : 'cv'); }

  /* le levette: solo mentre si gioca, non sui pannelli del computer di bordo */
  function inGioco() {
    if (window.IntroCodice && window.IntroCodice.aperta) return false;
    if (!deicida) return true;
    var aperti = document.querySelectorAll('#ui .panel-screen');
    for (var i = 0; i < aperti.length; i++) {
      var s = getComputedStyle(aperti[i]);
      if (s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity) > 0.05) return false;
    }
    return true;
  }

  var POTERI = [
    { nome: 'stop', icona: '⏸', tasto: 'Digit1' },
    { nome: 'blink', icona: '↯', tasto: 'Digit2' },
    { nome: 'danza', icona: '✶', tasto: 'Digit3' },
    { nome: 'sovracc.', icona: '⚡', tasto: 'Digit4' }
  ];
  var potere = 0;

  function avvia() {
    if (window.ComandiTouch && window.ComandiTouch.touch) {
      window.ComandiTouch.monta({
        attivo: inGioco,
        muovi: { su: 'KeyW', giu: 'KeyS', sinistra: 'KeyA', destra: 'KeyD' },
        mira: { modo: 'puntatore', bersaglio: canvasGioco, centro: centro, raggio: 0.22 },
        armi: {
          voci: function () { return POTERI; },
          corrente: function () { return potere; },
          /* scegliere un potere è lanciarlo: nei due giochi i poteri
             non si «tengono in mano», si usano */
          scegli: function (i) { potere = i; window.ComandiTouch.batti(POTERI[i].tasto); },
          gira: function () { window.ComandiTouch.batti(POTERI[potere].tasto); }
        },
        tasti: [
          { icona: '»', nome: 'scatto', tasto: deicida ? 'ShiftLeft' : 'Space' },
          { icona: '◦', nome: 'usa', tasto: 'KeyE' },
          { icona: '⤴', nome: 'lancia', tasto: 'KeyQ', fn: deicida ? function (on) {
            /* nel deicida si lancia col tasto destro */
            var c = canvasGioco(), p = centro(); if (!c || !on) return;
            var r = c.getBoundingClientRect(), x = p ? p.x : r.left + r.width / 2, y = p ? p.y : r.top + r.height / 2;
            try { c.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, button: 2, bubbles: true })); c.dispatchEvent(new PointerEvent('pointerup', { clientX: x, clientY: y, button: 2, bubbles: true })); } catch (e) { }
          } : null },
          { icona: '☠', nome: 'esegui', tasto: deicida ? 'Space' : 'KeyF' },
          { icona: '↵', nome: 'ok', tasto: 'Enter', mostra: function () { return !deicida; } }
        ]
      });
    }
    if (window.IntroCodice && !dentroCabinato) {
      window.IntroCodice.mostra({
        id: gioco,
        titolo: deicida ? 'godkiller // protocollo_deicida' : 'operation_godkiller',
        righe: RIGHE, tastiera: TASTIERA, telefono: TELEFONO
      });
    }
  }
  if (document.body) avvia(); else document.addEventListener('DOMContentLoaded', avvia);
})();
