/* ============================================================
   I PROGETTI DEL MONTATORE — salvare un montaggio e riaprirlo.
   Il progetto e' un file .json: il piano (i pezzi, i tagli, i disegni, gli
   effetti, cosa e' bloccato), gli eventi di scomposizione, il testo a tempo,
   lo stile e il formato. L'audio non c'e' dentro (pesa troppo): quando apri
   un progetto, carica anche la traccia con lo stesso nome e il montaggio si
   rimette com'era.
   ============================================================ */
(function () {
  'use strict';
  var M = window.MONTATORE; if (!M) return;
  var attesa = null;   // un progetto aperto che aspetta la sua traccia
  function pulisci(g) { var c = {}; for (var k in g) if (k !== 'top' && k !== 'fatte') c[k] = g[k]; return c; }
  function dati(tr) {
    var P = tr.piano;
    return {
      montatore: 1, nome: tr.nome, durata: tr.an.dur, bpm: tr.an.bpm,
      stile: P.stile ? P.stile.nome : null, sceltaStile: M.stile(), formato: M.formatoOra(), mostraTesto: M.mostraTesto(),
      testoGrezzo: tr.testoGrezzo || '', testo: tr.testo || [],
      piano: P.map(pulisci), fx: P.fx || [], ev: P.ev || []
    };
  }
  function applica(tr, d) {
    var P = d.piano.map(function (g) { return g; });
    P.fx = d.fx || []; P.ev = d.ev || []; P.stile = (M.STILI && M.STILI[d.stile]) || (tr.piano && tr.piano.stile);
    tr.piano = P; tr.testoGrezzo = d.testoGrezzo || ''; tr.testo = d.testo || [];
    if (d.formato && d.formato !== M.formatoOra()) M.formato(d.formato);
    if (d.mostraTesto != null) M.mostraTesto(d.mostraTesto);
    M.ricostruisci();
  }
  function scarica(nome, testo) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([testo], { type: 'application/json' }));
    a.download = nome.replace(/[^\w\s.-]+/g, '').trim() + '.montaggio.json'; document.body.appendChild(a); a.click(); a.remove();
  }
  var P = window.Progetto = {
    salva: function () {
      var tr = M.traccia(); if (!tr || !tr.an) return false;
      var d = dati(tr), s = JSON.stringify(d);
      try { localStorage.setItem('montatore-progetto:' + tr.nome, s); } catch (e) { }
      scarica(tr.nome, s); return true;
    },
    apri: function (file, fatto) {
      file.text().then(function (s) {
        var d = JSON.parse(s); if (!d || !d.montatore) throw new Error('non e\' un progetto del montatore');
        var tr = M.traccia();
        if (tr && tr.nome === d.nome && tr.an) { applica(tr, d); fatto && fatto('progetto aperto: ' + d.nome); }
        else { attesa = d; fatto && fatto('ora carica la traccia "' + d.nome + '": il montaggio si rimette com\'era'); }
      }).catch(function (e) { fatto && fatto('non riesco ad aprirlo: ' + e.message); });
    },
    // chiamato quando una traccia ha finito l'ascolto: se c'e' un progetto che la aspetta, lo rimette
    riprendi: function (tr) {
      if (attesa && attesa.nome === tr.nome) { var d = attesa; attesa = null; setTimeout(function () { if (M.traccia() === tr) applica(tr, d); else { tr.testoGrezzo = d.testoGrezzo; tr.testo = d.testo; var P2 = d.piano; P2.fx = d.fx; P2.ev = d.ev; P2.stile = (M.STILI && M.STILI[d.stile]) || tr.piano.stile; tr.piano = P2; } }, 0); }
    },
    dati: dati
  };
})();
