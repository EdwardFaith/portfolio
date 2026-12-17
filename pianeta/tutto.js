/* ============================================================
   IL PIANETA — SI UCCIDE TUTTO (tutto.js)
   Nel pianeta ogni cosa che vive si può uccidere. Le bestie lo
   sapevano già (bestie.js); qui stanno tutti gli altri, quelli che non
   sono bestie e che le armi prima attraversavano:
     · la gente di Lucidus City (gente.js): chi muore non torna, come
       chi prende il Bambino — casa vuota, bottega chiusa. E la città
       se ne accorge: i soldati ce l'hanno con te (assedio.js)
     · i gatti sui tetti e i cani in strada
     · lui, il Bambino della notte delle porte (settimana.js)
     · le sagome nere sedute sulle panche della metro (metro.js)
   bestie.js chiama TU.arco (i colpi corpo a corpo), TU.punto (i colpi
   in volo) e TU.area (le esplosioni del coniglio).
   ============================================================ */
(function (root) {
  "use strict";
  var P = root.PIANETA;
  var u = P.u, TS = P.TS;
  var TU = P.TU = {};
  var VITA_PERSONA = 24, VITA_CANE = 14, VITA_GATTO = 8, VITA_SAGOMA = 18;
  var GRIDA = ["aiuto!", "no!", "l'ha ucciso!", "assassino!", "scappate!", "chiamate i soldati!", "non guardate!"];
  function scegli(L) { return L[Math.floor(Math.random() * L.length)]; }
  function dici(t) { if (P.G && P.G.dici) P.G.dici(t); }

  /* tutti quelli che si possono colpire qui, con un corpo: x, y (i piedi), w, h */
  function bersagli() {
    var out = [];
    if (P.GE && P.GE.corpi) P.GE.corpi().forEach(function (e) {
      if (!e.morto) out.push({ tipo: "persona", e: e, x: e.x, y: e.y, w: 8, h: e.h || 46 });
    });
    if (P.GE && P.GE.bestiole) P.GE.bestiole().forEach(function (b) {
      if (!b.morto) out.push({ tipo: b.cane ? "cane" : "gatto", e: b, x: b.x, y: b.y, w: b.cane ? 10 : 7, h: b.h || 12 });
    });
    if (P.MT && P.MT.sagome) P.MT.sagome().forEach(function (q) {
      out.push({ tipo: "sagoma", e: q, x: q.x, y: q.y, w: 9, h: q.h });
    });
    var bb = P.SE && P.SE.vivo ? P.SE.vivo() : null;
    if (bb && bb.alfa > 0.2) out.push({ tipo: "lui", e: bb, x: bb.x, y: bb.y, w: 8 + bb.h * 0.12, h: bb.h });
    return out;
  }
  function chiave(t) { return t.tipo + ":" + (t.e.p ? t.e.p.id : t.e.chiave || Math.round(t.e.x0 || t.x)); }

  /* un colpo a uno di loro */
  function colpisci(t, danno, daX) {
    danno = Math.max(1, Math.round(danno || 1));
    if (t.tipo === "lui") return P.SE.colpisci(t.x, t.y - t.h / 2, 0, danno);
    var e = t.e, FX = P.FX;
    if (e.vita == null) e.vita = t.tipo === "persona" ? VITA_PERSONA : t.tipo === "cane" ? VITA_CANE : t.tipo === "gatto" ? VITA_GATTO : VITA_SAGOMA;
    e.vita -= danno;
    if (FX) {
      FX.numero(t.x, t.y - t.h - 6, danno, "#efe6d0");
      FX.sangue(t.x, t.y - t.h / 2, t.tipo === "sagoma" ? 0 : 3);
      if (t.tipo === "sagoma") FX.fumo(t.x, t.y - t.h / 2, 3, "#050304");
    }
    P.snd && P.snd("colpito", 0.7);
    if (daX != null && t.tipo !== "sagoma") e.x = u.giraPx(e.x + (u.dxPx(daX, e.x) >= 0 ? 1 : -1) * 6);
    if (e.vita > 0) {
      if (t.tipo === "persona" && FX && FX.parla) FX.parla(e, scegli(["ahi!", "perché?", "basta!", "aiuto!"]), 1.4);
      /* chi è colpito (e chi guarda) scappa da te */
      if (t.tipo === "persona" && P.GE && P.GE.spavento) P.GE.spavento(0, 0, 12 * TS, 10, true);
      if (t.tipo === "cane" && FX && FX.parla) FX.parla(e, "kaì!", 1);
      return true;
    }
    muore(t);
    return true;
  }

  function muore(t) {
    var e = t.e, FX = P.FX;
    e.morto = true;
    if (FX) { FX.sangue(t.x, t.y - t.h / 2, t.tipo === "sagoma" ? 0 : 12); FX.fumo(t.x, t.y - t.h / 2, t.tipo === "sagoma" ? 12 : 3, t.tipo === "sagoma" ? "#050304" : undefined); }
    P.snd && P.snd("muore", 0.6);
    if (t.tipo === "persona") {
      var p = e.p;
      /* chi muore non torna: come chi prende il Bambino */
      if (p && P.SE && P.SE.portaVia) P.SE.portaVia(p.id);
      togli(P.GE.corpi(), e);
      if (P.BE) P.BE.cadi(t.x, t.y - 20, { id: "osso", n: 1 + Math.floor(Math.random() * 3) });
      dici(p ? p.nome + (p.cognome ? " " + p.cognome : "") + " è morto. Non tornerà a casa." : "è morto.");
      /* chi ha visto grida, e la città se ne accorge */
      P.GE.corpi().forEach(function (q) {
        if (Math.abs(u.dxPx(q.x, t.x)) < 14 * TS && FX && FX.parla && Math.random() < 0.7) FX.parla(q, scegli(GRIDA), 2.2);
      });
      if (P.AS && P.AS.provoca) P.AS.provoca(t.x);
      /* e adesso hanno paura di te: chi ti vede scappa */
      if (P.GE && P.GE.spavento) P.GE.spavento(0, 0, 18 * TS, 25, true);
    } else if (t.tipo === "cane" || t.tipo === "gatto") {
      togli(P.GE.bestiole(), e);
      if (P.BE && Math.random() < 0.5) P.BE.cadi(t.x, t.y - 8, { id: "osso", n: 1 });
    } else if (t.tipo === "sagoma") {
      P.MT.uccidiSagoma(e);
      if (P.BE) P.BE.cadi(t.x, t.y - 20, { id: "occhio", n: 1 });
    }
  }
  function togli(L, e) { var i = L.indexOf(e); if (i >= 0) L.splice(i, 1); }

  /* il corpo a corpo: un arco davanti al coniglio */
  TU.arco = function (x, y, r, ang, arco, danno, o) {
    var n = 0;
    bersagli().forEach(function (t) {
      var dx = u.dxPx(x, t.x), dy = (t.y - t.h / 2) - y;
      var d = Math.sqrt(dx * dx + dy * dy) - Math.max(t.w, t.h / 2) * 0.8;
      if (d > r) return;
      var a = Math.atan2(dy, dx), da = Math.abs(((a - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (da > arco / 2 + 0.35 && d > 10) return;
      if (colpisci(t, danno, x)) n++;
    });
    return n;
  };
  /* un colpo in volo: il primo che tocca. preso: chi ha già preso */
  TU.punto = function (x, y, danno, preso) {
    var L = bersagli();
    for (var i = 0; i < L.length; i++) {
      var t = L[i], k = "tu:" + chiave(t);
      if (preso && preso[k]) continue;
      if (Math.abs(u.dxPx(x, t.x)) < t.w + 4 && y > t.y - t.h - 4 && y < t.y + 4) {
        if (preso) preso[k] = 1;
        colpisci(t, danno, x);
        return true;
      }
    }
    return false;
  };
  /* un'esplosione: tutti quelli dentro il raggio */
  TU.area = function (x, y, R, danno) {
    var n = 0;
    bersagli().forEach(function (t) {
      var dx = u.dxPx(x, t.x), dy = (t.y - t.h / 2) - y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < R) { colpisci(t, danno * (1 - d / (R * 1.25)), x); n++; }
    });
    return n;
  };
})(typeof window !== "undefined" ? window : globalThis);
