/* =========================================================
   IL MENU DI GIOCO DEL SITO 2D — le tre lineette rosse.
   Lo stesso segno di tutti i siti (menu-rosso.js), qui accanto al
   punto di domanda di Charles, un po' piu' grande di lui.
   Dentro, come nel sito 3D: riprendi · vai a… (il teletrasporto in
   ogni sala) · comandi · la radio · la lingua · gli altri siti ·
   esci e torna a liminal.exe.
   Col menu aperto il museo si ferma (museo/sosta.js).
   Esc apre e chiude, Q apre direttamente «vai a…».
   ========================================================= */
(function () {
  "use strict";
  var M = window.MUSEO = window.MUSEO || {};
  var MR = window.MenuRosso;
  if (!MR) return;
  var esc = MR.esc;

  function en() { return !!(M.lang && M.lang.l === "en"); }
  function t(x) { return x && typeof x === "object" ? (en() ? (x.en || x.it) : (x.it || x.en)) : (x || ""); }
  function G() { return M.GAME || {}; }
  function touch() { return document.body.classList.contains("touch-device") || matchMedia("(pointer: coarse)").matches; }

  var tasti = function (righe) {
    return '<div class="mr-tasti">' + righe.map(function (r) {
      return "<div>" + r[0].split(" / ").map(function (k) { return "<kbd>" + esc(k) + "</kbd>"; }).join(" ") + "</div><span>" + esc(r[1]) + "</span>";
    }).join("") + "</div>";
  };

  var menu = MR.finestra({
    titolo: "PAUSA",
    dove: function () {
      var r = G().dove && G().dove();
      return r ? (en() ? "you are in " : "sei in ") + "<b>" + esc(t(r.title)) + "</b>" : "";
    },
    piede: "Esc · riprende   Q · teletrasporti",
    prima: "riprendi",
    voci: function () {
      return [
        { id: "riprendi", nome: en() ? "resume" : "riprendi", tasto: touch() ? "" : "Esc", pagina: function (el) {
          if (touch() && innerWidth < 760) { el.classList.add("vuoto"); return; }
          el.innerHTML = "<h2>" + (en() ? "The museum" : "Il museo") + "</h2><p>" +
            (en() ? "A museum to walk through, room by room: every room is a section of the artist's work. Walk, jump, and get close to things to use them."
                  : "Un museo da camminare, sala per sala: ogni sala è una parte del lavoro dell'artista. Cammini, salti, e ti avvicini alle cose per usarle.") +
            "</p><p>" + (en() ? "Lost? «go to…» takes you anywhere in a blink. The <b>?</b> next to the menu is Charles, the guide."
                               : "Ti sei perso? «vai a…» ti porta in qualunque sala in un battito di ciglia. Il <b>?</b> accanto al menu è Charles, la guida.") + "</p>";
        } },
        { id: "vai", nome: en() ? "go to…" : "vai a…", tasto: touch() ? "" : "Q", azione: function () { menu.chiudi(); if (G().mappa) setTimeout(function () { G().mappa(true); }, 60); } },   // i teletrasporti a cartelle di sempre
        { id: "comandi", nome: en() ? "controls" : "comandi", pagina: comandi },
        { id: "radio", nome: "radio kaoss", tasto: touch() ? "" : "R", azione: function () { menu.chiudi(); if (G().radio) G().radio(); } },
        { id: "lingua", nome: en() ? "italiano" : "english", tasto: touch() ? "" : "M", azione: function () { if (G().lang) G().lang(); menu.chiudi(); menu.apri(); } },
        "sep",
        { id: "siti", nome: en() ? "the other sites" : "gli altri siti", pagina: function (el) {
          el.innerHTML = "<h2>" + (en() ? "The other sites" : "Gli altri siti") + "</h2><p>" + (en() ? "The same artist, different ways in." : "Lo stesso artista, in modi diversi di entrarci.") + "</p>" + MR.htmlSiti("", "2d");
        } },
        { id: "consenso", nome: en() ? "screens and cookies" : "schermi e cookie", azione: function () { menu.chiudi(); if (window.Consenso) window.Consenso.apri(); } },
        { id: "esci", nome: en() ? "exit · back to liminal.exe" : "esci · torna a liminal.exe", azione: function () { menu.chiudi(); if (G().exit) G().exit(); else location.href = "index.html"; } }
      ];
    }
  });

  /* il teletrasporto: tutte le sale, in fila (le sottocartelle rientrate) */
  function mete(el) {
    var L = G().mete ? G().mete() : [], qui = G().dove && G().dove();
    el.innerHTML = "<h2>" + (en() ? "go to…" : "vai a…") + "</h2><p>" + (en() ? "the quick teleport: a blink and you're there." : "il teletrasporto rapido: un battito di ciglia e sei lì.") + '</p><div class="mr-mete">' +
      L.map(function (m) {
        var sei = qui && qui.id === m.id;
        return '<button class="mr-meta' + (m.parent ? " mr-sotto" : "") + (sei ? " qui" : "") + '" data-m="' + esc(m.id) + '"><b>' + esc(m.num || "") + "</b>" + esc(t(m.title)) + "<small>" + (sei ? (en() ? "you are here" : "sei qui") : "") + "</small></button>";
      }).join("") + "</div>";
    el.querySelectorAll("[data-m]").forEach(function (b) {
      b.addEventListener("click", function () { menu.chiudi(); if (G().go) G().go(b.dataset.m); });
    });
  }

  function comandi(el) {
    var h = "<h2>" + (en() ? "Controls" : "Comandi") + "</h2>";
    if (touch()) {
      h += "<h3>" + (en() ? "with your thumbs" : "coi pollici") + "</h3>" + tasti(en() ? [["← / →", "walk"], ["JUMP", "jump"], ["USE", "use, talk, enter"], ["?", "Charles, the guide"], ["☰", "this menu"]]
        : [["← / →", "camminare"], ["SALTA", "saltare"], ["USA", "usare, parlare, entrare"], ["?", "Charles, la guida"], ["☰", "questo menu"]]);
    }
    h += "<h3>" + (en() ? "keyboard" : "tastiera") + "</h3>" + tasti(en() ? [["← / → / A / D", "walk"], ["Shift", "run"], ["↑ / W / Space", "jump"], ["E / Enter", "use, talk, enter a door"], ["R", "Radio KaOsS"], ["Q", "go to… (teleport)"], ["M", "language"], ["Esc", "close / this menu"]]
      : [["← / → / A / D", "camminare"], ["Shift", "correre"], ["↑ / W / Spazio", "saltare"], ["E / Invio", "usare, parlare, entrare in una porta"], ["R", "Radio KaOsS"], ["Q", "vai a… (teletrasporto)"], ["M", "lingua"], ["Esc", "chiudere / questo menu"]]);
    el.innerHTML = h;
  }

  /* col menu aperto il museo si ferma */
  if (M.SOSTA && M.SOSTA.fonte) M.SOSTA.fonte("menu", function () { return menu.aperto; });
  M.MENUG = menu;

  /* la sfera: dentro alla fila dei bottoni in alto a destra, dopo il punto di domanda */
  function metti() {
    var tools = document.getElementById("tools");
    var b = MR.sfera({ misura: 40, titolo: "menu", dentro: tools || document.body, fisso: !tools });
    b.id = "menuG";
    b.addEventListener("click", function (e) { e.stopPropagation(); menu.aperto ? menu.chiudi() : menu.apri(); });
    b.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", metti); else metti();
})();
