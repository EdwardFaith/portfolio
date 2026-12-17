/* ============================================================
   IL PANNELLO DEGLI EVENTI (P.EV)
   F10 + F11 tenuti insieme: si apre un elenco di tutti gli eventi
   speciali del pianeta, e ognuno si lancia con un tocco, anche
   quelli che una partita normale non fa mai arrivare.
   Si chiude con Esc o di nuovo con F10 + F11.
   Sul telefono: aggiungere #eventi all'indirizzo.
   ============================================================ */
(function (root) {
  "use strict";
  var P = root.PIANETA;
  if (!P) return;
  var doc = root.document;
  var EV = P.EV = {};
  var TS = P.TS || 20;

  function G() { return P.G; }
  function S() { return P.G && P.G.stato ? P.G.stato() : null; }
  function dici(t) { if (P.G && P.G.dici) P.G.dici(t); }
  function tx() { return Math.floor(P.C.x / TS); }
  function giorno() { var s = S(); return s ? s.giorno : 1; }

  /* Lucidus City: si arriva alla sua fermata, nel cuore del quartiere
     della stazione (la città si costruisce quando ci si arriva) */
  function inCitta(poi) {
    var W = P.W, b = W.BIOMA && (W.BIOMA.citta || W.BIOMI.filter(function (q) { return q.citta; })[0]);
    var f = b && W.fermate && W.fermate[b.i != null ? b.i : W.BIOMI.indexOf(b)];
    if (!f) { dici("non c'è nessuna città su questo pianeta"); return; }
    G().teletrasporta(f.porta + 6, f.by - 1, poi);
  }
  function ora(h) { var s = S(); if (s) s.ora = ((h / 24) % 1 + 1) % 1; }
  /* il primo giorno, da domani in poi, che ha quella fase della settimana */
  function giornoCon(fase) {
    var F = ["mercato", "segni", "porte"], g = giorno() + 1;
    while (F[((g - 1) % 3 + 3) % 3] !== fase) g++;
    return g;
  }
  function saltaA(g, h) { var s = S(); if (!s) return; s.giorno = g; ora(h); dici("giorno " + g); }

  /* ---------------- gli eventi ---------------- */
  var GRUPPI = [
    { nome: "la città", voci: [
      { n: "l'assedio: il colosso arriva", d: "la sirena, poi qualcosa di enorme verso Lucidus City", fn: function () {
        inCitta(function () {
          var st = S() && S().assedio;
          if (st && st.fase !== "pace") { dici("l'assedio è già cominciato"); return; }
          if (st) st.attesa = 0;
          if (!P.AS || !P.AS.assalto()) dici("l'assedio non parte: la città non è pronta");
        });
      } },
      { n: "la città si arrabbia", d: "la polizia ti dà la caccia", fn: function () {
        if (P.AS && P.AS.provoca) { P.AS.provoca(P.C.x); dici("la città ce l'ha con te"); }
      } }
    ] },
    { nome: "la settimana", voci: [
      { n: "giorno del mercato", d: "salta al prossimo giorno del mercato", fn: function () { saltaA(giornoCon("mercato"), 9); } },
      { n: "giorno dei segni", d: "salta al prossimo giorno dei segni", fn: function () { saltaA(giornoCon("segni"), 9); } },
      { n: "giorno delle porte", d: "le assi sulle porte, la sirena alle 17", fn: function () { saltaA(giornoCon("porte"), 15); } },
      { n: "la notte di caccia", d: "le 21:30 del giorno delle porte, in città: lui esce", fn: function () {
        var g = giornoCon("porte");
        inCitta(function () { saltaA(g, 21.55); });
      } }
    ] },
    { nome: "le ombre", voci: [
      { n: "il bambino ombra", d: "si fa notte: arriva dove non c'è luce", fn: function () {
        var s = S(); if (!s) return;
        if (!P.CI.notte(s.ora)) ora(23);
        s.ombra = s.ombra || { cresce: 0, t: 0, visto: 0, giorno: s.giorno };
        s.ombra.tregua = 0; s.ombra.t = 0; s.ombra.giorno = s.giorno;
        dici("si è fatto buio. Allontanati dalle luci.");
      } },
      { n: "il primogenito dello Scrittore", d: "arriva adesso", fn: function () {
        var st = P.PG && P.PG.stato();
        if (!st) return;
        if (P.PG.lui()) { dici("il primogenito è già qui"); return; }
        P.PG.chiama(); dici("qualcuno ti sta cercando");
      } },
      { n: "il primogenito, cresciuto", d: "la sua forma peggiore, adesso", fn: function () {
        var st = P.PG && P.PG.stato();
        if (!st) return;
        if (st.cresce < 12) P.PG.cresci(12 - st.cresce);
        if (!P.PG.lui()) P.PG.chiama();
        dici("il primogenito è cresciuto");
      } },
      { n: "il ragno grande come il sole", d: "si sveglia sopra di te", fn: function () {
        if (P.BE.boss()) { dici("il ragno è già sveglio"); return; }
        var x = tx(), W = P.W;
        P.BE.svegliaRagno(x, W.alto[P.u.giraT(x)]);
      } }
    ] },
    { nome: "il tempo", voci: [
      { n: "alba", d: "le 6:00", fn: function () { ora(6); } },
      { n: "mezzogiorno", d: "le 12:00", fn: function () { ora(12); } },
      { n: "tramonto", d: "le 18:00", fn: function () { ora(18); } },
      { n: "mezzanotte", d: "le 0:00", fn: function () { ora(0); } },
      { n: "un giorno avanti", d: "domani, alla stessa ora", fn: function () { var s = S(); if (s) saltaA(s.giorno + 1, s.ora * 24); } }
    ] },
    { nome: "la metro", voci: [
      { n: "la linea", d: "il treno: scegli dove scendere", fn: function () { chiudi(); G().apriLinea(); } },
      { n: "la stazione più vicina", d: "", fn: function () { G().vaiStazione(); } },
      { n: "torna al museo", d: "il treno riparte verso il museo", fn: function () { G().viaggio(); } }
    ] }
  ];

  /* i luoghi: una voce per ogni regione, alla sua fermata */
  function luoghi() {
    var W = P.W, v = [];
    (W.BIOMI || []).forEach(function (b, i) {
      var f = W.fermate && W.fermate[i];
      if (!f) return;
      v.push({ n: b.nome, d: "", fn: function () { G().teletrasporta(f.porta - 3, f.by - 1); } });
    });
    return { nome: "vai in un posto", voci: v };
  }
  /* le creature: tutte, anche quelle che non si incontrano mai */
  function creature() {
    var v = [], SP = P.BE.SPECIE;
    Object.keys(SP).forEach(function (k) {
      var s = SP[k];
      if (s.boss || s.amico || s.citta || s.resta || k === "bambino" || k === "primogenito") return;
      v.push({ n: s.nome, d: "", fn: function () {
        var C = P.C, lato = C.dir || 1, x = C.x + lato * 7 * TS;
        var bx = P.u.giraT(Math.floor(x / TS)), y = (s.vola ? P.W.alto[bx] - 4 : P.W.alto[bx]) * TS;
        if (y > C.y + 6 * TS || y < C.y - 12 * TS) y = C.y - (s.vola ? 3 * TS : 0);
        P.BE.nasce(k, x, y, {});
        dici(s.nome);
      } });
    });
    return { nome: "fai nascere", voci: v };
  }

  /* ---------------- il pannello ---------------- */
  var box = null;
  function stile() {
    var st = doc.createElement("style");
    st.textContent =
      "#ev-pannello{position:fixed;inset:0;z-index:2147483000;background:rgba(6,3,4,.86);color:#e8dccb;" +
      "font:14px/1.35 Inconsolata,Consolas,monospace;overflow:auto;-webkit-overflow-scrolling:touch;padding:22px 18px 40px;box-sizing:border-box}" +
      "#ev-pannello h1{font-size:18px;margin:0 0 4px;color:#ff4a3a;letter-spacing:.08em;text-transform:uppercase}" +
      "#ev-pannello .ev-sub{opacity:.6;margin:0 0 16px}" +
      "#ev-pannello h2{font-size:13px;margin:18px 0 8px;color:#c9a27a;text-transform:uppercase;letter-spacing:.12em}" +
      "#ev-pannello .ev-g{display:flex;flex-wrap:wrap;gap:8px}" +
      "#ev-pannello button{font:inherit;color:inherit;background:#1a1012;border:1px solid #5a2a2a;padding:8px 11px;cursor:pointer;text-align:left;max-width:300px}" +
      "#ev-pannello button:hover,#ev-pannello button:focus{background:#3a1616;border-color:#ff4a3a;outline:none}" +
      "#ev-pannello button small{display:block;opacity:.55;font-size:12px}" +
      "#ev-pannello .ev-x{position:fixed;top:12px;right:14px;max-width:none}";
    doc.head.appendChild(st);
  }
  function apri() {
    if (box) return;
    if (!doc.getElementById("ev-stile")) { stile(); doc.head.lastChild.id = "ev-stile"; }
    box = doc.createElement("div");
    box.id = "ev-pannello";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Eventi speciali");
    var h = doc.createElement("h1"); h.textContent = "eventi speciali"; box.appendChild(h);
    var p = doc.createElement("p"); p.className = "ev-sub";
    p.textContent = "tocca un evento per lanciarlo · Esc o F10+F11 per chiudere";
    box.appendChild(p);
    var x = doc.createElement("button"); x.className = "ev-x"; x.textContent = "✕ chiudi";
    x.addEventListener("click", chiudi); box.appendChild(x);
    GRUPPI.concat([luoghi(), creature()]).forEach(function (g) {
      var h2 = doc.createElement("h2"); h2.textContent = g.nome; box.appendChild(h2);
      var d = doc.createElement("div"); d.className = "ev-g";
      g.voci.forEach(function (v) {
        var b = doc.createElement("button");
        b.textContent = v.n;
        if (v.d) { var sm = doc.createElement("small"); sm.textContent = v.d; b.appendChild(sm); }
        b.addEventListener("click", function () {
          chiudi();
          try { v.fn(); } catch (e) { dici("l'evento non è partito"); if (root.console) console.error(e); }
        });
        d.appendChild(b);
      });
      box.appendChild(d);
    });
    /* i tasti dentro il pannello non arrivano al gioco */
    box.addEventListener("keydown", function (e) { if (e.key !== "Escape" && e.key !== "F10" && e.key !== "F11") e.stopPropagation(); });
    doc.body.appendChild(box);
    var primo = box.querySelector("h2 + .ev-g button");
    if (primo) primo.focus();
  }
  function chiudi() {
    if (!box) return;
    box.parentNode.removeChild(box);
    box = null;
    try { root.focus(); } catch (e) { /* niente */ }
  }
  EV.apri = apri;
  EV.chiudi = chiudi;
  EV.aperto = function () { return !!box; };
  EV.alterna = function () { if (box) chiudi(); else apri(); };

  /* F10 e F11 insieme: si tengono a mente i due tasti */
  var giu = {};
  root.addEventListener("keydown", function (e) {
    var k = e.key;
    if (k === "F10" || k === "F11") {
      e.preventDefault();
      if (e.repeat) return;
      giu[k] = true;
      if (giu.F10 && giu.F11) { giu.F10 = giu.F11 = false; EV.alterna(); }
      return;
    }
    if (k === "Escape" && box) { e.preventDefault(); e.stopImmediatePropagation(); chiudi(); }
  }, true);
  root.addEventListener("keyup", function (e) {
    if (e.key === "F10" || e.key === "F11") { giu[e.key] = false; e.preventDefault(); }
  }, true);
  root.addEventListener("blur", function () { giu = {}; });

  /* dal telefono, senza tasti F: #eventi nell'indirizzo */
  function dalHash() { if (/^#eventi$/i.test(root.location.hash)) setTimeout(apri, 400); }
  root.addEventListener("hashchange", dalHash);
  if (doc.readyState === "complete") dalHash(); else root.addEventListener("load", dalHash);
})(this);
