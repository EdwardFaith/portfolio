/* ============================================================
   LE GIF DI RADIO KAOSS LIVE (RadioKaoSs/giff/1.gif, 2.gif, 3.gif)
   Si caricano prima (quando entri nel modo voce), cosi' quando dici
   «Radio KaOsS» partono subito. Ogni fotogramma si prende col decoder
   del browser (ImageDecoder) e si dipinge su una piccola tela, che il
   montatore mette sullo schermo. Dove il decoder non c'e', la gif sta
   nella pagina (quasi invisibile) e si copia il fotogramma che mostra.
   ============================================================ */
(function () {
  'use strict';
  var BASE = '../RadioKaoSs/giff/';
  function Gif(n) {
    this.n = n; this.url = BASE + n + '.gif'; this.c = document.createElement('canvas'); this.c.width = 360; this.c.height = 202;
    this.x = this.c.getContext('2d'); this.dec = null; this.img = null; this.quanti = 0; this.passo = 0.13; this.fr = -1; this.occupato = false; this.pronta = false; this.promessa = null;
  }
  Gif.prototype.carica = function () {
    var G = this; if (G.promessa) return G.promessa;
    G.promessa = fetch(G.url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(function (buf) {
      if (window.ImageDecoder) {
        G.dec = new ImageDecoder({ data: buf, type: 'image/gif' });
        return G.dec.tracks.ready.then(function () {
          G.quanti = G.dec.tracks.selectedTrack.frameCount || 1;
          return G.dec.decode({ frameIndex: 0 });
        }).then(function (r) {
          if (r.image.duration) G.passo = Math.max(0.02, r.image.duration / 1e6);
          G.c.width = r.image.displayWidth; G.c.height = r.image.displayHeight;
          G.x.drawImage(r.image, 0, 0); r.image.close(); G.fr = 0; G.pronta = true;
        });
      }
      return new Promise(function (ok) {
        var im = new Image(); im.decoding = 'async';
        im.style.cssText = 'position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1';
        im.onload = function () { G.img = im; G.c.width = im.naturalWidth; G.c.height = im.naturalHeight; G.pronta = true; ok(); };
        im.src = URL.createObjectURL(new Blob([buf], { type: 'image/gif' })); document.body.appendChild(im);
      });
    }).catch(function () { G.promessa = null; });
    return G.promessa;
  };
  // il fotogramma al tempo t (secondi da quando e' partita)
  Gif.prototype.a = function (t) {
    var G = this; if (!G.pronta) return null;
    if (G.img) { G.x.drawImage(G.img, 0, 0, G.c.width, G.c.height); return G.c; }
    var i = Math.floor(t / G.passo) % G.quanti;
    if (i !== G.fr && !G.occupato) {
      G.occupato = true;
      G.dec.decode({ frameIndex: i }).then(function (r) { G.x.drawImage(r.image, 0, 0); r.image.close(); G.fr = i; G.occupato = false; }).catch(function () { G.occupato = false; });
    }
    return G.c;
  };
  var TUTTE = [new Gif(1), new Gif(2), new Gif(3)];
  window.GifRadio = {
    lista: TUTTE,
    prepara: function () { return Promise.all(TUTTE.map(function (g) { return g.carica(); })); },
    pronta: function (n) { var g = TUTTE[n - 1]; return !!(g && g.pronta); }
  };
})();
