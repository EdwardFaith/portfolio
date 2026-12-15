/* ============================================================
   MP4MUX — mette insieme il video H.264 e l'audio AAC in un file .mp4
   (quello che si apre in Premiere, DaVinci, sul telefono).
   I pezzi arrivano gia' codificati da WebCodecs (VideoEncoder / AudioEncoder);
   qui si scrive solo la scatola: ftyp, mdat (i dati), moov (l'indice).
   Un campione per blocco, offset a 64 bit: semplice e senza limiti di grandezza.
   ============================================================ */
(function () {
  'use strict';
  function u8(n) { return [n & 255]; }
  function u16(n) { return [(n >> 8) & 255, n & 255]; }
  function u32(n) { return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]; }
  function u64(n) { var hi = Math.floor(n / 4294967296), lo = n >>> 0; return u32(hi).concat(u32(lo)); }
  function str(s) { var a = []; for (var i = 0; i < s.length; i++) a.push(s.charCodeAt(i) & 255); return a; }
  function cat(parts) {
    var n = 0, i; for (i = 0; i < parts.length; i++) n += parts[i].length;
    var o = new Uint8Array(n), p = 0;
    for (i = 0; i < parts.length; i++) { o.set(parts[i], p); p += parts[i].length; }
    return o;
  }
  function A(x) { return x instanceof Uint8Array ? x : new Uint8Array(x); }
  function box(tipo) { var parts = [].slice.call(arguments, 1).map(A), body = cat(parts); return cat([A(u32(body.length + 8)), A(str(tipo)), body]); }
  function full(tipo, ver, flags) { var parts = [].slice.call(arguments, 3).map(A); return box.apply(null, [tipo, A([ver].concat(u8(flags >> 16), u8(flags >> 8), u8(flags)))].concat(parts)); }
  var MATRICE = [].concat(u32(0x00010000), u32(0), u32(0), u32(0), u32(0x00010000), u32(0), u32(0), u32(0), u32(0x40000000));

  function Muxer(o) {
    // o: { larghezza, altezza, fps, audio: { canali, frequenza } | null }
    this.o = o; this.v = []; this.a = []; this.avcC = null; this.asc = null;
  }
  Muxer.prototype.video = function (chunk, meta) {
    var d = new Uint8Array(chunk.byteLength); chunk.copyTo(d);
    this.v.push({ d: d, key: chunk.type === 'key', dur: chunk.duration || 0 });
    if (meta && meta.decoderConfig && meta.decoderConfig.description && !this.avcC) this.avcC = new Uint8Array(meta.decoderConfig.description.buffer ? meta.decoderConfig.description.buffer.slice(meta.decoderConfig.description.byteOffset || 0, (meta.decoderConfig.description.byteOffset || 0) + meta.decoderConfig.description.byteLength) : meta.decoderConfig.description);
  };
  Muxer.prototype.audio = function (chunk, meta) {
    var d = new Uint8Array(chunk.byteLength); chunk.copyTo(d);
    this.a.push({ d: d, dur: chunk.duration || 0 });
    if (meta && meta.decoderConfig && meta.decoderConfig.description && !this.asc) this.asc = new Uint8Array(meta.decoderConfig.description.buffer ? meta.decoderConfig.description.buffer.slice(meta.decoderConfig.description.byteOffset || 0, (meta.decoderConfig.description.byteOffset || 0) + meta.decoderConfig.description.byteLength) : meta.decoderConfig.description);
  };
  Muxer.prototype.fine = function () {
    var o = this.o, conAudio = !!(o.audio && this.a.length && this.asc), i;
    var ftyp = box('ftyp', str('isom'), u32(512), str('isom'), str('iso2'), str('avc1'), str('mp41'));
    var datiV = 0, datiA = 0; this.v.forEach(function (s) { datiV += s.d.length; }); if (conAudio) this.a.forEach(function (s) { datiA += s.d.length; });
    var mdatHead = cat([A(u32(1)), A(str('mdat')), A(u64(16 + datiV + datiA))]);
    var base = ftyp.length + mdatHead.length, off = base, offV = [], offA = [];
    this.v.forEach(function (s) { offV.push(off); off += s.d.length; });
    if (conAudio) this.a.forEach(function (s) { offA.push(off); off += s.d.length; });
    // ---- la traccia video ----
    var TSV = 90000, dV = Math.round(TSV / o.fps), nV = this.v.length, durV = nV * dV, durMs = Math.round(durV / TSV * 1000);
    var stsdV = full('stsd', 0, 0, u32(1), box('avc1', [0, 0, 0, 0, 0, 0], u16(1), new Array(16).fill(0), u16(o.larghezza), u16(o.altezza), u32(0x00480000), u32(0x00480000), u32(0), u16(1), new Array(32).fill(0), u16(0x0018), u16(0xffff), box('avcC', this.avcC || [])));
    var chiavi = []; this.v.forEach(function (s, k) { if (s.key) chiavi.push(k + 1); });
    var stblV = box('stbl', stsdV,
      full('stts', 0, 0, u32(1), u32(nV), u32(dV)),
      full.apply(null, ['stss', 0, 0, u32(chiavi.length)].concat(chiavi.map(u32))),
      full('stsc', 0, 0, u32(1), u32(1), u32(1), u32(1)),
      full.apply(null, ['stsz', 0, 0, u32(0), u32(nV)].concat(this.v.map(function (s) { return u32(s.d.length); }))),
      full.apply(null, ['co64', 0, 0, u32(nV)].concat(offV.map(u64))));
    var trakV = box('trak',
      full('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(durMs), u32(0), u32(0), u16(0), u16(0), u16(0), u16(0), MATRICE, u32(o.larghezza * 65536), u32(o.altezza * 65536)),
      box('mdia', full('mdhd', 0, 0, u32(0), u32(0), u32(TSV), u32(durV), u16(0x55c4), u16(0)),
        full('hdlr', 0, 0, u32(0), str('vide'), u32(0), u32(0), u32(0), str('liminal video'), [0]),
        box('minf', full('vmhd', 0, 1, u16(0), u16(0), u16(0), u16(0)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stblV)));
    var traks = [trakV], durTot = durMs;
    // ---- la traccia audio ----
    if (conAudio) {
      var fr = o.audio.frequenza, ch = o.audio.canali, nA = this.a.length, durA = nA * 1024, durAms = Math.round(durA / fr * 1000);
      var dsi = Array.from(this.asc);
      var dcd = [0x40, 0x15, 0, 0x18, 0].concat(u32(256000), u32(192000), [0x05, dsi.length], dsi);
      var esd = [0, 1, 0, 0x04, dcd.length].concat(dcd, [0x06, 1, 0x02]);
      var esds = full('esds', 0, 0, [0x03, esd.length].concat(esd));
      var stsdA = full('stsd', 0, 0, u32(1), box('mp4a', [0, 0, 0, 0, 0, 0], u16(1), u32(0), u32(0), u16(ch), u16(16), u16(0), u16(0), u32(fr * 65536), esds));
      var stblA = box('stbl', stsdA,
        full('stts', 0, 0, u32(1), u32(nA), u32(1024)),
        full('stsc', 0, 0, u32(1), u32(1), u32(1), u32(1)),
        full.apply(null, ['stsz', 0, 0, u32(0), u32(nA)].concat(this.a.map(function (s) { return u32(s.d.length); }))),
        full.apply(null, ['co64', 0, 0, u32(nA)].concat(offA.map(u64))));
      traks.push(box('trak',
        full('tkhd', 0, 3, u32(0), u32(0), u32(2), u32(0), u32(durAms), u32(0), u32(0), u16(0), u16(1), u16(0x0100), u16(0), MATRICE, u32(0), u32(0)),
        box('mdia', full('mdhd', 0, 0, u32(0), u32(0), u32(fr), u32(durA), u16(0x55c4), u16(0)),
          full('hdlr', 0, 0, u32(0), str('soun'), u32(0), u32(0), u32(0), str('liminal audio'), [0]),
          box('minf', full('smhd', 0, 0, u16(0), u16(0)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stblA))));
      durTot = Math.max(durTot, durAms);
    }
    var mvhd = full('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(durTot), u32(0x00010000), u16(0x0100), u16(0), u32(0), u32(0), MATRICE, new Array(24).fill(0), u32(traks.length + 1));
    var moov = box.apply(null, ['moov', mvhd].concat(traks));
    var parti = [ftyp, mdatHead]; this.v.forEach(function (s) { parti.push(s.d); }); if (conAudio) this.a.forEach(function (s) { parti.push(s.d); }); parti.push(moov);
    return new Blob(parti, { type: 'video/mp4' });
  };
  window.Mp4Mux = Muxer;
})();
