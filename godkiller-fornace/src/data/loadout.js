// ============================================================
// loadout.js — il listino dell'armeria della nave: armi, tute,
// poteri e scorte. Solo dati e prezzi: chi compra cosa lo
// decide la nave (nave.js), lo stato sta nel salvataggio.
// ============================================================

(function (GK) {
  'use strict';

  // ------------------------------------------------------- tute
  // hp = tacche di vita, armor = piastre (un colpo ciascuna)
  // stealth < 1 = meno rumore, visible < 1 = ti vedono piu tardi
  var SUITS = {
    standard: {
      id: 'standard', name: 'TUTA DA CONTRATTO', price: 0,
      hp: 6, armor: 0, speed: 1, stealth: 1, visible: 1, dash: 1,
      body: '#2b3a4e', trim: '#4e7fa8', visor: '#7fd4ff',
      desc: 'Quella di serie. Numero nove sulla schiena.',
    },
    vipera: {
      id: 'vipera', name: 'TUTA VIPERA', price: 6000,
      hp: 5, armor: 0, speed: 1.14, stealth: 0.9, visible: 1, dash: 0.75,
      body: '#26473a', trim: '#7df09a', visor: '#c6ffaa',
      desc: 'Leggera. Corri di più, scatti più spesso.',
    },
    spettro: {
      id: 'spettro', name: 'TUTA SPETTRO', price: 11000,
      hp: 5, armor: 0, speed: 1.05, stealth: 0.55, visible: 0.7, dash: 0.85,
      body: '#2e2840', trim: '#a08ee0', visor: '#d9c6ff',
      desc: 'Mangia i passi e la luce. Ti vedono tardi.',
    },
    crociata: {
      id: 'crociata', name: 'TUTA CROCIATA', price: 16000,
      hp: 7, armor: 2, speed: 0.95, stealth: 1.15, visible: 1.1, dash: 1.1,
      body: '#4a3a2a', trim: '#e8c060', visor: '#fff0c0',
      desc: 'Piastre rubate alla flotta. Due colpi gratis.',
    },
    eclisse: {
      id: 'eclisse', name: 'TUTA ECLISSE', price: 26000,
      hp: 5, armor: 1, speed: 1.18, stealth: 0.4, visible: 0.55, dash: 0.65,
      body: '#16161c', trim: '#ff3a2a', visor: '#ffb0a0',
      desc: 'Nera come il dietro di un occhio chiuso.',
    },
  };
  var SUIT_ORDER = ['standard', 'vipera', 'spettro', 'crociata', 'eclisse'];

  // ---------------------------------------------------- armeria
  // l'arma con cui sbarchi. Quelle raccolte sul campo restano sul campo.
  var WEAPON_SHOP = [
    { id: 'knife', price: 0 },
    { id: 'silenced', price: 3500 },
    { id: 'shotgun', price: 6000 },
    { id: 'smg', price: 7500 },
    { id: 'katana', price: 9000 },
    { id: 'revolver', price: 11000 },
    { id: 'axe', price: 12500 },
    { id: 'crossbow', price: 15000 },
    { id: 'rifle', price: 18000 },
    { id: 'sledge', price: 21000 },
    { id: 'minigun', price: 30000 },
  ];

  // ----------------------------------------------------- poteri
  // si sbloccano coi contratti, si potenziano coi crediti
  var PERKS = {
    cyber: {
      id: 'cyber', key: 'F', codice: 'KeyF', name: 'CYBER', icon: '⌬', maxLevel: 1, prezzi: [0],
      cd: [3], dur: [5],
      desc: 'Entri nella testa di un nemico e lo muovi tu. 5 secondi. Usalo troppo e ti trovano.',
    },
    stop: {
      id: 'stop', key: '1', name: 'STOP DEL TEMPO', icon: '⏸', maxLevel: 3, prezzi: [0, 7000, 15000],
      cd: [36, 30, 24], dur: [3, 4.5, 6],
      desc: 'Il mondo si ferma. Tu no.',
    },
    blink: {
      id: 'blink', key: '2', name: 'BLINK', icon: '↯', maxLevel: 3, prezzi: [0, 6000, 13000],
      cd: [7, 5.5, 4], dur: [0, 0, 0], range: [180, 215, 250],
      desc: 'Uno strappo nello spazio, dove cammini.',
    },
    dance: {
      id: 'dance', key: '3', name: 'DANZA MACABRA', icon: '✶', maxLevel: 3, prezzi: [0, 9000, 18000],
      cd: [32, 26, 20], dur: [4, 4, 4], range: [240, 320, 400],
      desc: 'Chi è vicino balla. Poi cade.',
    },
    occhio: {
      id: 'occhio', key: '4', name: 'TERZO OCCHIO', icon: '◉', maxLevel: 3, prezzi: [0, 10000, 20000],
      cd: [30, 25, 20], dur: [3, 4.5, 6],
      desc: 'Vedi tutti. Nessuno vede te.',
    },
    super: {
      id: 'super', key: '5', name: 'SOVRACCARICO', icon: '⚡', maxLevel: 3, prezzi: [0, 12000, 24000],
      cd: [38, 31, 24], dur: [4, 6, 8],
      desc: 'Colpi tripli, muri sfondati di corsa.',
    },
  };
  var PERK_ORDER = ['cyber', 'stop', 'blink', 'dance', 'occhio', 'super'];

  // ----------------------------------------------------- scorte
  var SCORTE = {
    razioni: { id: 'razioni', name: 'RAZIONI', max: 3, prezzi: [2000, 4000, 7000], desc: 'Una razione in più a ogni sbarco.' },
    piastre: { id: 'piastre', name: 'PIASTRE', max: 2, prezzi: [6000, 14000], desc: 'Una piastra che assorbe un colpo.' },
    cuore: { id: 'cuore', name: 'CUORE DI RISERVA', max: 2, prezzi: [8000, 18000], desc: 'Una tacca di vita in più.' },
    caricatore: { id: 'caricatore', name: 'CARICATORI', max: 2, prezzi: [3000, 8000], desc: 'Armi da fuoco con il 50% di colpi in più.' },
  };
  var SCORTE_ORDER = ['razioni', 'piastre', 'cuore', 'caricatore'];

  function perkCooldown(id, lvl) {
    var d = PERKS[id];
    if (!d || lvl < 1) return 0;
    return d.cd[Math.min(d.cd.length - 1, lvl - 1)];
  }
  function perkDuration(id, lvl) {
    var d = PERKS[id];
    if (!d || lvl < 1) return 0;
    return d.dur[Math.min(d.dur.length - 1, lvl - 1)];
  }
  // il tasto: i numeri per i poteri dei contratti, F per il cyber
  function perkCodice(id) {
    var d = PERKS[id];
    return d ? (d.codice || 'Digit' + d.key) : '';
  }
  function perkRange(id, lvl) {
    var d = PERKS[id];
    if (!d || !d.range || lvl < 1) return 0;
    return d.range[Math.min(d.range.length - 1, lvl - 1)];
  }

  GK.loadout = {
    SUITS: SUITS, SUIT_ORDER: SUIT_ORDER, WEAPON_SHOP: WEAPON_SHOP,
    PERKS: PERKS, PERK_ORDER: PERK_ORDER, SCORTE: SCORTE, SCORTE_ORDER: SCORTE_ORDER,
    perkCooldown: perkCooldown, perkDuration: perkDuration, perkRange: perkRange, perkCodice: perkCodice,
  };
}(window.GK));
