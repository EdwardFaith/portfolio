/* ============================================================
   LA CARTELLA — i suoni, i video e i link dello spettacolo restano
   nel browser (IndexedDB): la prossima volta, sullo stesso computer,
   sono gia' li'. Niente server: stanno solo su questo computer.
   ============================================================ */
(function () {
  'use strict';
  var DB = null;
  function apri() {
    if (DB) return Promise.resolve(DB);
    return new Promise(function (ok, ko) {
      if (!window.indexedDB) { ko(new Error('niente IndexedDB')); return; }
      var r = indexedDB.open('montatore-cartella', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('cose', { keyPath: 'chiave', autoIncrement: true }); };
      r.onsuccess = function () { DB = r.result; ok(DB); };
      r.onerror = function () { ko(r.error); };
    });
  }
  function fai(modo, f) {
    return apri().then(function (db) {
      return new Promise(function (ok, ko) {
        var tx = db.transaction('cose', modo), st = tx.objectStore('cose'), r = f(st);
        tx.oncomplete = function () { ok(r && r.result); }; tx.onerror = function () { ko(tx.error); };
      });
    });
  }
  window.Cartella = {
    // tipo: 'suono' | 'video' | 'link'; dato: un Blob (suoni, video) o un indirizzo (link)
    metti: function (tipo, nome, dato) { return fai('readwrite', function (st) { return st.add({ tipo: tipo, nome: nome, dato: dato, quando: Date.now() }); }); },
    tutte: function () { return fai('readonly', function (st) { return st.getAll(); }).catch(function () { return []; }); },
    togli: function (chiave) { return fai('readwrite', function (st) { return st.delete(chiave); }).catch(function () { }); },
    svuota: function () { return fai('readwrite', function (st) { return st.clear(); }).catch(function () { }); }
  };
})();
