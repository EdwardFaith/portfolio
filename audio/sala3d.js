/* ============================================================
   LA SALA 3D — il teatro abbandonato e l'orchestra con gli occhi, in tre dimensioni.
   Si scarica a parte (la scheda «LA SALA 3D»): finche' non e' pronta, o se il browser non ce la
   fa, resta la sala disegnata (sala.js).

   Si presenta al montatore come sala.js:  Sala3D.crea() -> { disegna(o, scr, S), inquadra(k),
   automatica(), inquadraturaOra(), rettSchermo(), INQ }, con le stesse inquadrature e la stessa regia
   (taglia sul battere, sceglie secondo chi suona di piu', dissolvenze e frustate).

   Il modello viene da Blender (audio/sala3d/blender, vedi costruisci.py): il teatro con la luce
   cotta (A = le luci della sala, B = la luce dello schermo, che qui si colora col video), e un pezzo
   per tipo dell'orchestra che qui si ripete in istanze. Le braccia si muovono con la cinematica
   (spalla, gomito, polso): gli archetti vanno, i fiati respirano, il direttore batte il tempo,
   e gli occhi guardano la camera.

     Sala3D.attiva([si])     usarla al posto della sala disegnata (si ricorda)
     Sala3D.scarica(cb)      mette i file nel browser (Cache Storage); cb({pct, kb, kbTot, fatti, tot})
     Sala3D.stato()          Promise {possibile, si, tot, kbTot}: quanti file sono gia' nel browser
     Sala3D.svuota()         li toglie
     Sala3D.crea()           la sala (3D appena e' pronta; intanto quella disegnata)
   ============================================================ */
(function () {
  'use strict';
  var QUI = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^/]*$/, '') : ''; })();
  var BASE = QUI + 'sala3d/web/';
  var VERS = '6';
  var FILE = ['sala.json', 'sala.glb', 'occhio.webp', 'luce-a-arch.webp', 'luce-a-palco.webp', 'luce-b-arch.webp', 'luce-b-palco.webp', 'luce-c-arch.webp', 'luce-c-palco.webp'];
  var KB = { 'sala.json': 112, 'sala.glb': 1584, 'occhio.webp': 80, 'luce-a-arch.webp': 773, 'luce-a-palco.webp': 541, 'luce-b-arch.webp': 208, 'luce-b-palco.webp': 179, 'luce-c-arch.webp': 230, 'luce-c-palco.webp': 302 };
  var KB_TOT = FILE.reduce(function (a, f) { return a + (KB[f] || 0); }, 0);
  var MAG = 'montatore-sala3d';
  var haMag = typeof caches !== 'undefined' && location.protocol !== 'file:';
  var DRACO = QUI + 'lib/three/addons/libs/draco/gltf/';   // in casa (three.js r170, MIT): niente CDN, funziona anche offline
  function url(f) { return BASE + f + '?v=' + VERS; }

  /* ======================= IL MAGAZZINO (Cache Storage) ======================= */
  function prendi(f) {
    if (!haMag) return fetch(url(f));
    return caches.open(MAG).then(function (c) { return c.match(url(f)).then(function (r) { return r || fetch(url(f)); }); });
  }
  function stato() {
    if (!haMag) return Promise.resolve({ possibile: false, si: 0, tot: FILE.length, kbTot: KB_TOT });
    return caches.open(MAG).then(function (c) {
      return Promise.all(FILE.map(function (f) { return c.match(url(f)); })).then(function (rr) {
        return { possibile: true, si: rr.filter(Boolean).length, tot: FILE.length, kbTot: KB_TOT };
      });
    });
  }
  function scarica(cb) {
    if (!haMag) return Promise.reject(new Error('questo browser non tiene i file (serve https)'));
    var fatti = 0, kbFatti = 0;
    return caches.open(MAG).then(function (c) {
      // via le versioni vecchie
      return c.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.url.indexOf('?v=' + VERS) < 0; }).map(function (k) { return c['delete'](k); })); })
        .then(function () {
          var p = Promise.resolve();
          FILE.forEach(function (f) {
            p = p.then(function () {
              return c.match(url(f)).then(function (gia) {
                if (gia) { fatti++; kbFatti += KB[f] || 0; cb && cb({ pct: 100 * kbFatti / KB_TOT, kb: kbFatti, kbTot: KB_TOT, fatti: fatti, tot: FILE.length }); return; }
                return fetch(url(f)).then(function (r) {
                  if (!r.ok) throw new Error(f + ': ' + r.status);
                  var rd = r.body && r.body.getReader ? r.body.getReader() : null, pezzi = [], n = 0;
                  if (!rd) return r.blob().then(function (b) { return c.put(url(f), new Response(b, { headers: r.headers })); });
                  function leggi() {
                    return rd.read().then(function (x) {
                      if (x.done) return;
                      pezzi.push(x.value); n += x.value.length;
                      cb && cb({ pct: Math.min(100, 100 * (kbFatti + n / 1024) / KB_TOT), kb: kbFatti + n / 1024, kbTot: KB_TOT, fatti: fatti, tot: FILE.length });
                      return leggi();
                    });
                  }
                  return leggi().then(function () {
                    return c.put(url(f), new Response(new Blob(pezzi), { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } }));
                  }).then(function () { fatti++; kbFatti += KB[f] || n / 1024; });
                });
              });
            });
          });
          return p;
        });
    }).then(function () { cb && cb({ pct: 100, kb: KB_TOT, kbTot: KB_TOT, fatti: FILE.length, tot: FILE.length }); });
  }
  function svuota() { return haMag ? caches['delete'](MAG) : Promise.resolve(); }
  function attiva(v) {
    try {
      if (v != null) localStorage.setItem('montatore-sala3d', v ? '1' : '0');
      return localStorage.getItem('montatore-sala3d') === '1';
    } catch (e) { return false; }
  }

  /* ======================= LE INQUADRATURE (in metri, come in Blender: z in alto, il pubblico guarda +y) ======================= */
  // p: dove sta la camera, t: dove guarda, mm: l'obiettivo. d: 0 campo, 1 medio, 2 primo piano (come sala.js)
  var INQ = {
    campo: { nome: 'campo lungo', d: 0, p: [0, -16.8, 5.0], t: [0, 6, 3.3], mm: 25 },
    galleria: { nome: 'dalla galleria', d: 0, drift: 1, p: [-8.2, -10, 6.6], t: [0.6, 3, 1.6], mm: 28 },
    mezzo: { nome: 'la sala', d: 0, p: [0, -11.5, 3.0], t: [0, 4.5, 2.4], mm: 28 },
    schermo: { nome: 'lo schermo', d: 1, p: [0, -7.5, 7.2], t: [0, 12.5, 8.3], mm: 34 },
    bocca: { nome: 'la bocca', d: 2, p: [0, -3.5, 7.2], t: [0, 12.5, 7.6], mm: 32 },
    riflesso: { nome: 'il palco lucido', d: 1, p: [-7.5, -6.0, 0.9], t: [6.0, -2.0, 1.6], mm: 24 },
    violini: { nome: 'i violini', d: 2, p: [-7.2, -7.6, 2.3], t: [-3.4, -0.8, 1.0], mm: 42 },
    celli: { nome: 'i violoncelli', d: 2, p: [7.2, -7.6, 2.3], t: [3.4, -0.8, 1.0], mm: 42 },
    bassi: { nome: 'i contrabbassi', d: 2, p: [4.2, -4.2, 3.1], t: [8.0, 2.8, 1.4], mm: 40 },
    viole: { nome: 'le viole', d: 2, p: [2.8, -5.8, 3.3], t: [1.8, 2.4, 0.9], mm: 46 },
    ottoni: { nome: 'gli ottoni', d: 2, p: [1.0, 0.9, 3.5], t: [1.0, 7.6, 1.8], mm: 40 },
    corni: { nome: 'i corni', d: 2, p: [-2.8, 0.7, 3.4], t: [-2.5, 5.4, 1.5], mm: 44 },
    legni: { nome: 'i legni', d: 2, p: [2.0, -0.4, 3.3], t: [2.4, 5.3, 1.4], mm: 44 },
    percussioni: { nome: 'i timpani', d: 2, p: [2.2, 3.0, 5.0], t: [-4.8, 10.6, 2.5], mm: 34 },
    gong: { nome: 'il gong', d: 2, p: [3.6, 3.6, 4.1], t: [-2.1, 10.8, 2.7], mm: 38 },
    batteria: { nome: 'la batteria', d: 2, p: [-1.6, 5.0, 4.3], t: [0.2, 10.8, 2.4], mm: 40 },
    marimba: { nome: 'la marimba', d: 2, p: [-3.2, 3.6, 4.3], t: [3.3, 11.0, 2.6], mm: 38 },
    arpe: { nome: 'le arpe', d: 2, p: [-4.2, -3.6, 3.6], t: [-7.8, 2.8, 1.2], mm: 40 },
    piano: { nome: 'il pianoforte', d: 2, p: [-2.6, 2.4, 2.5], t: [-6.2, 5.8, 1.5], mm: 40 },
    direttore: { nome: 'il direttore', d: 2, p: [1.2, -7.4, 2.4], t: [0, -2.5, 1.75], mm: 52 },
    spalle: { nome: 'dietro il direttore', d: 1, p: [0.9, -5.4, 3.0], t: [0, 3.0, 1.2], mm: 30 },
    solista: { nome: 'il solista (chi suona di piu\')', d: 2, solista: 1, p: [0, -7, 2], t: [0, 0, 1], mm: 55 },
    panArchi: { nome: 'carrello sugli archi', d: 1, pan: [[-6.5, -6.6, 2.2], [6.5, -6.6, 2.2]], tz: 1.0, ty: 0.2, mm: 34 },
    panFiati: { nome: 'carrello sui fiati', d: 1, pan: [[-3.6, 0.8, 2.9], [3.8, 0.8, 2.9]], tz: 1.7, ty: 6.6, mm: 38 },
    panPerc: { nome: 'carrello sulle percussioni', d: 1, pan: [[-6.5, 2.6, 4.8], [6.5, 2.6, 4.8]], tz: 2.6, ty: 10.8, tx: 0.25, mm: 32 },
    gru: { nome: 'la gru (dalla sala allo schermo)', d: 0, gru: 'schermo', p: [0, -16.8, 5.0], t: [0, 6, 3.3], mm: 25 }
  };
  // la regia: uguale a sala.js
  var PESI = {
    intro: { b: [8, 8], w: { gru: 3, campo: 2, galleria: 2, mezzo: 1.5, panArchi: 1.5, arpe: 1, riflesso: 1.2, spalle: 1.5, piano: 1 } },
    strofa: { b: [4, 8], w: { schermo: 3, spalle: 2, panArchi: 1.5, violini: 1.5, celli: 1.2, viole: 0.8, arpe: 1, direttore: 1, mezzo: 1.5, corni: 1, legni: 0.8, piano: 0.8, solista: 1.2, riflesso: 1, galleria: 0.8 } },
    build: { b: [2, 4], w: { schermo: 2, percussioni: 2, batteria: 1.2, direttore: 2, spalle: 2, ottoni: 1, violini: 1, panPerc: 1, solista: 1 } },
    drop: { b: [1, 2], w: { schermo: 3.5, ottoni: 2, percussioni: 2, bassi: 1.5, celli: 1.2, gong: 1.2, marimba: 1, batteria: 1.2, campo: 1.5, spalle: 1.5, direttore: 1, violini: 1, panFiati: 0.8, solista: 1.5, riflesso: 0.8 } },
    'break': { b: [8, 8], w: { schermo: 2, mezzo: 2, arpe: 2, panArchi: 2, gru: 1.5, piano: 1.5, spalle: 1, galleria: 1.5, riflesso: 1.5, legni: 0.8 } },
    rit: { b: [2, 4], w: { schermo: 3.5, ottoni: 1.5, violini: 1.5, campo: 1.5, corni: 1, direttore: 1, spalle: 1.5, panFiati: 1, solista: 1.2, celli: 1 } },
    fine: { b: [16, 16], w: { gru: 1, galleria: 1 } }
  };
  var LEGAME = { bassi: 'basso', celli: 'basso', viole: 'medi', percussioni: 'colpi', gong: 'colpi', batteria: 'colpi', marimba: 'acuti', violini: 'acuti', arpe: 'acuti', legni: 'acuti', piano: 'acuti', ottoni: 'medi', corni: 'medi', schermo: 'voce', panArchi: 'acuti', panFiati: 'medi', panPerc: 'colpi', solista: 'max' };
  var CALMI = { intro: 1, strofa: 1, 'break': 1, fine: 1 };
  var SEZ = { violino: 'acuti', viola: 'medi', violoncello: 'basso', contrabbasso: 'basso', corno: 'medi', tromba: 'medi', trombone: 'medi', tuba: 'basso', flauto: 'acuti', clarinetto: 'medi', arpa: 'acuti', piano: 'acuti', direttore: 'medi',
    timpani: 'colpi', gong: 'colpi', batteria: 'colpi', grancassa: 'colpi', marimba: 'acuti', vibrafono: 'acuti' };
  var FASE = { violino: 'violini', viola: 'viole', violoncello: 'celli', contrabbasso: 'bassi' };

  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, q) { return a + (b - a) * q; }
  function liscio(x) { x = cl(x); return x * x * (3 - 2 * x); }
  function caso(n) { var v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); }
  function tela(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

  /* ======================= IL CARICAMENTO ======================= */
  var CARICO = null;   // una volta sola per pagina
  function carica() {
    if (CARICO) return CARICO;
    CARICO = Promise.all([
      import('three'), import('three/addons/loaders/GLTFLoader.js'), import('three/addons/loaders/DRACOLoader.js'),
      import('three/addons/lights/RectAreaLightUniformsLib.js'), import('three/addons/environments/RoomEnvironment.js'),
      prendi('sala.json').then(function (r) { return r.json(); }),
      prendi('sala.glb').then(function (r) { return r.arrayBuffer(); }),
      Promise.all(['occhio.webp', 'luce-a-arch.webp', 'luce-a-palco.webp', 'luce-b-arch.webp', 'luce-b-palco.webp', 'luce-c-arch.webp', 'luce-c-palco.webp'].map(function (f) {
        return prendi(f).then(function (r) { return r.blob(); }).then(function (b) { return createImageBitmap(b); });
      }))
    ]).then(function (x) {
      var THREE = x[0], GLTFLoader = x[1].GLTFLoader, DRACOLoader = x[2].DRACOLoader;
      x[3].RectAreaLightUniformsLib.init();
      var dl = new DRACOLoader(); dl.setDecoderPath(DRACO);
      var gl = new GLTFLoader(); gl.setDRACOLoader(dl);
      return new Promise(function (ok, no) { gl.parse(x[6], '', ok, no); }).then(function (gltf) {
        return { THREE: THREE, RoomEnvironment: x[4].RoomEnvironment, dati: x[5], gltf: gltf, img: x[7] };
      });
    });
    CARICO['catch'](function () { CARICO = null; });
    return CARICO;
  }

  /* ======================= IL MOTORE ======================= */
  function motore(R) {
    var THREE = R.THREE, D = R.dati, V3 = THREE.Vector3, M4 = THREE.Matrix4;
    function B(a) { return new V3(a[0], a[2], -a[1]); }    // da Blender (z su) a three (y su)
    function vt(a) { return new V3(a[0], a[1], a[2]); }
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping || THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = Math.pow(2, 0.25);
    renderer.setClearColor(0x000000, 1);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap; renderer.shadowMap.autoUpdate = false;   // ombre morbide sull'orchestra (rifatte un fotogramma si' e uno no)
    var scene = new THREE.Scene();
    // la foschia: la sala e' piena di polvere, il fondo sfuma (e prende il colore dello schermo)
    var NEBBIA = new THREE.Color(0x120203);
    scene.fog = new THREE.FogExp2(NEBBIA.getHex(), 0.017);
    var camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 200);
    var pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new R.RoomEnvironment(), 0.04).texture;
    if ('environmentIntensity' in scene) scene.environmentIntensity = 0.07;

    function tex(bmp) { var t = new THREE.Texture(bmp); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; }
    var T = { occhio: tex(R.img[0]), aA: tex(R.img[1]), pA: tex(R.img[2]), aB: tex(R.img[3]), pB: tex(R.img[4]), aC: tex(R.img[5]), pC: tex(R.img[6]) };
    var FL = new THREE.Vector4(1, 1, 1, 1);   // lo sfarfallio della ribalta: davanti sinistra e destra, dietro sinistra e destra
    var SCH = new THREE.Color(0.1, 0.4, 0.15);   // la luce dello schermo (lineare): la prende dal video

    /* ---- il teatro: la luce cotta, A + B * colore dello schermo ---- */
    var VS = '#include <fog_pars_vertex>\nvarying vec2 vUv; varying vec4 vCol; varying vec3 vPos; void main(){ vUv = uv; vCol = vec4(1.0);\n#ifdef USE_COLOR_ALPHA\n vCol = color;\n#endif\n' +
      ' vPos = (modelMatrix * vec4(position, 1.0)).xyz; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}';
    var uLuce = { value: 1 };   // il rosso dall'alto (respira, e ogni tanto cala)
    // il teatro: A = il rosso dall'alto, B = la luce dello schermo, C = la ribalta bianca dal basso (che sfarfalla a zone)
    function luceMat(tA, kA, tB, kB, tC, kC, vertici) {
      var u = THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
      u.tA = { value: tA }; u.tB = { value: tB }; u.tC = { value: tC }; u.kA = { value: kA }; u.kB = { value: kB }; u.kC = { value: kC };
      u.uSch = { value: SCH }; u.uLuce = uLuce; u.uFl = { value: FL };
      return new THREE.ShaderMaterial({
        uniforms: u, fog: true,
        vertexColors: !!vertici,
        vertexShader: VS,
        fragmentShader: '#include <fog_pars_fragment>\nuniform sampler2D tA, tB, tC; uniform float kA, kB, kC, uLuce; uniform vec3 uSch; uniform vec4 uFl; varying vec2 vUv; varying vec4 vCol; varying vec3 vPos;\n' +
          'void main(){ float sx = smoothstep(-2.5, 2.5, vPos.x), davanti = smoothstep(-6.0, -2.0, vPos.z);\n' +
          ' float fl = mix(mix(uFl.z, uFl.w, sx), mix(uFl.x, uFl.y, sx), davanti); vec3 c;\n' +
          (vertici ? ' c = vCol.rgb * kA * uLuce + vec3(vCol.a * kB) * uSch + vec3(1.0, 0.7, 0.56) * (vUv.x * kC * fl);\n'
            : ' c = texture2D(tA, vUv).rgb * kA * uLuce + texture2D(tB, vUv).rgb * kB * uSch + texture2D(tC, vUv).rgb * kC * fl * 1.35;\n') +
          ' gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}'
      });
    }
    var L = D.luce, pezzi = {}, schermo = null;
    var radice = R.gltf.scene.clone(true);   // ogni sala ha la sua copia (le geometrie restano condivise)
    radice.updateMatrixWorld(true);
    radice.traverse(function (n) {
      if (n.name === 'TEATRO_ARCH' && n.isMesh) { n.material = luceMat(T.aA, L.A_arch.k, T.aB, L.B_arch.k, T.aC, L.C_arch.k); }
      else if (n.name === 'TEATRO_PALCO' && n.isMesh) { n.material = luceMat(T.pA, L.A_palco.k, T.pB, L.B_palco.k, T.pC, L.C_palco.k); }
      else if (n.name === 'TEATRO_MINUZIE' && n.isMesh) { n.material = luceMat(null, L.minuzie.kA, null, L.minuzie.kB, null, L.minuzie.kC, true); }
      else if (n.name === 'SCHERMO' && n.isMesh) schermo = n;
      if (n.name.indexOf('PEZZO__') === 0) {
        var prim = [];
        if (n.isMesh) prim.push(n); else n.traverse(function (c) { if (c.isMesh) prim.push(c); });
        pezzi[n.name.slice(7)] = prim.map(function (m) { return { g: m.geometry, mat: m.material && m.material.name || '' }; });
      }
    });
    ['TEATRO_ARCH', 'TEATRO_PALCO', 'TEATRO_MINUZIE'].forEach(function (k) { var o = radice.getObjectByName(k); if (o) { o.removeFromParent(); o.matrixAutoUpdate = false; scene.add(o); } });

    /* ---- lo schermo: il montaggio ci va dentro ---- */
    var piccola = tela(1024, 576), pcx = piccola.getContext('2d');
    var mini = tela(8, 8), mx = mini.getContext('2d', { willReadFrequently: true });   // il colore medio dello schermo
    var bag = tela(320, 180), gx = bag.getContext('2d'), bag2 = tela(320, 180), gx2 = bag2.getContext('2d');   // il bagliore
    var schTex = new THREE.CanvasTexture(piccola); schTex.flipY = false; schTex.colorSpace = THREE.SRGBColorSpace;
    var matSch = new THREE.MeshBasicMaterial({ map: schTex, toneMapped: false });
    var matBuco = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, blending: THREE.NoBlending, toneMapped: false });
    if (schermo) { schermo.removeFromParent(); schermo.material = matSch; scene.add(schermo); }
    var angoli = D.schermo.angoli.map(vt);

    /* ---- le luci per l'orchestra (il teatro ha la sua, cotta) ---- */
    // come in Blender: rosso dall'alto (uno fa l'ombra), bianco dal basso che sfarfalla, un caldo sul direttore
    // e sugli ottoni, e il controluce dello schermo che contorna le teste
    var cielo = new THREE.HemisphereLight(0x6a1c14, 0x140806, 0.55); scene.add(cielo);
    function faro(col, int, da, a, cono, ombra) {
      var f = new THREE.SpotLight(col, int, 45, cono, 0.8, 2);
      f.position.copy(da); f.target.position.copy(a); scene.add(f, f.target);
      if (ombra) {
        f.castShadow = true; f.shadow.mapSize.set(1024, 1024); f.shadow.radius = 6; f.shadow.blurSamples = 10;
        f.shadow.bias = -0.0005; f.shadow.camera.near = 4; f.shadow.camera.far = 32;
      }
      return f;
    }
    var faroDir = faro(0xffd49a, 260, B([0, -7.5, 12]), B([0, -2.2, 1.2]), 0.22, false);
    var rosso1 = faro(0xff1c0e, 620, B([-6.8, -3.0, 13]), B([-3.4, 0.6, 0.6]), 0.42, true);
    var rosso2 = faro(0xff1c0e, 620, B([6.8, -3.0, 13]), B([3.4, 0.6, 0.6]), 0.42, false);
    var rosso3 = faro(0xff2412, 500, B([0, 10, 14]), B([0, 6.5, 1.4]), 0.55, false);
    var ambra = faro(0xffae16, 260, B([4.5, -1, 11]), B([0.6, 8.5, 1.6]), 0.4, false);
    var PIEDE = [[-4.6, -3.6, 0.75], [4.6, -3.6, 0.75], [-6.6, 4.0, 0.75], [6.6, 4.0, 0.75]].map(function (p) {
      var l = new THREE.PointLight(0xfff0dc, 24, 11, 2); l.position.copy(B(p)); scene.add(l); return l;
    });
    // le lampade della ribalta (si vedono), col loro alone e un filo di fascio verso l'alto
    function alone() {
      var c = tela(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,240,220,.45)'); g.addColorStop(1, 'rgba(255,220,200,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64); var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    }
    /* IL BUCO DELLO SCHERMO: con un video (YouTube, i file) dietro la tela, i fasci di luce non ci passano sopra.
       Prima il fascio scriveva opaco (alpha 1) anche dove la tela e' bucata, e i tre coni rossi dal soffitto
       coprivano il video. Adesso: dentro al rettangolo dello schermo il fascio si spegne e non tocca la trasparenza;
       le figure (l'orchestra, i leggii) restano davanti al video come prima. */
    var BUCO_U = { bu: { value: 0 }, rb: { value: new THREE.Vector4(0, 0, 0, 0) } };
    function fascio(colore, forza) {   // un cono di luce nella polvere: additivo, sfuma coi bordi e con la distanza
      return new THREE.ShaderMaterial({
        uniforms: { col: { value: new THREE.Color(colore) }, k: { value: forza }, t: { value: 0 }, bu: BUCO_U.bu, rb: BUCO_U.rb },
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        // si somma il colore; la trasparenza si somma solo fuori dal buco (dentro resta quella del buco: il video si vede)
        blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
        vertexShader: 'varying vec3 vN, vV; varying float vH; varying vec3 vP; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; vH = uv.y; vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform vec3 col; uniform float k, t, bu; uniform vec4 rb; varying vec3 vN, vV, vP; varying float vH;\n' +
          'void main(){ float b = abs(dot(normalize(vN), normalize(vV))); b = b * b * b;\n' +
          ' float polvere = 0.8 + 0.2 * sin(vP.x * 3.1 + t * 0.7) * sin(vP.y * 2.3 - t * 0.9) * sin(vP.z * 2.7 + t * 0.4);\n' +
          ' float a = b * k * polvere * smoothstep(0.0, 0.55, vH) * smoothstep(1.0, 0.92, vH);\n' +
          ' a *= 1.0 - 0.9 * smoothstep(8.2, 7.2, abs(vP.x)) * smoothstep(3.6, 4.6, vP.y) * smoothstep(12.9, 12.0, vP.y) * smoothstep(-3.5, -5.0, vP.z);   // davanti allo schermo (i fasci in fondo) il fascio si spegne: il video resta pulito\n' +
          ' float fuori = 1.0;\n' +
          ' if (bu > 0.5) { vec2 f = gl_FragCoord.xy; float d = min(min(f.x - rb.x, rb.z - f.x), min(f.y - rb.y, rb.w - f.y)); fuori = 1.0 - smoothstep(-3.0, 3.0, d); }\n' +
          ' gl_FragColor = vec4(col * a * fuori, fuori);\n#include <colorspace_fragment>\n}'
      });
    }
    function cono(da, a, r0, r1, mat) {   // da "da" (stretto, v = 1) verso "a" (largo, v = 0)
      var d = a.clone().sub(da), L = d.length(), g = new THREE.CylinderGeometry(r0, r1, L, 24, 1, true);
      var m = new THREE.Mesh(g, mat); m.position.copy(da).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize().negate()); scene.add(m); return m;
    }
    var fasciRossi = fascio(0xff1608, 0.075);
    (D.fari || []).forEach(function (f) { cono(vt(f[0]), vt(f[1]), 0.12, 1.9, fasciRossi); });
    var texAlone = alone(), GRUPPI = [0, 1, 2, 3].map(function () {
      return {
        lamp: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
        alone: new THREE.SpriteMaterial({ map: texAlone, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
        fascio: fascio(0xfff0dc, 0.03)
      };
    });
    var scatola = new THREE.CylinderGeometry(0.13, 0.16, 0.12, 12), lente = new THREE.CircleGeometry(0.1, 16), nero = new THREE.MeshBasicMaterial({ color: 0x060404 });
    (D.piedi || []).forEach(function (f) {
      var p = vt(f[0]), a = vt(f[1]), g = GRUPPI[(p.z > -4 ? 0 : 2) + (p.x > 0 ? 1 : 0)], d = a.clone().sub(p).normalize();
      var s = new THREE.Mesh(scatola, nero); s.position.copy(p); s.position.y -= 0.02; scene.add(s);
      var l = new THREE.Mesh(lente, g.lamp); l.position.copy(p); l.position.y += 0.05; l.rotation.x = -Math.PI / 2; scene.add(l);
      var h = new THREE.Sprite(g.alone); h.position.copy(p); h.position.y += 0.1; h.scale.set(0.9, 0.9, 1); scene.add(h);
      // il fascio parte stretto dalla lampada e si allarga salendo
      var fine = p.clone().addScaledVector(d, f[2] === 'muro' ? 5.5 : 3.2);
      cono(fine, p, f[2] === 'muro' ? 1.0 : 0.55, 0.08, g.fascio);
    });
    // lo sfarfallio: quasi sempre accese con un tremolio, ogni tanto uno scatto (acceso e spento) o un buio
    // (gli scatti stanno sotto i tre lampi al secondo e toccano solo una zona per volta)
    var SF = [0, 1, 2, 3].map(function (i) { return { v: 1, mira: 1, scatto: 0, passo: 0, buio: 0, ph: i * 1.9 }; });
    var ROSSO = { v: 1, mira: 1, scatto: 0, passo: 0 };   // il rosso dall'alto: cede piu' di rado, tutto insieme
    function sfarfalla(t, dt, S, suona) {
      var forte = suona && (S.tipo === 'drop' || S.tipo === 'build');
      for (var i = 0; i < 4; i++) {
        var f = SF[i];
        var base = 0.9 + 0.06 * Math.sin(t * 17 + f.ph * 3) * Math.sin(t * 5.3 + f.ph) + 0.05 * Math.sin(t * 31 + f.ph);
        if (f.buio > 0) { f.buio -= dt; f.mira = 0.06; }
        else if (f.scatto > 0) { f.scatto -= dt; f.passo -= dt; if (f.passo <= 0) { f.passo = 0.17 + Math.random() * 0.12; f.mira = f.mira > 0.6 ? 0.02 + 0.1 * Math.random() : 1.2 + 0.6 * Math.random(); } }
        else {
          f.mira = base + (suona && forte ? 0.25 * (S.Fx && S.Fx.cassa || 0) : 0);
          var r = Math.random();
          if (r < dt * (forte ? 0.75 : 0.45)) f.scatto = 0.35 + Math.random() * 0.8;
          else if (r > 1 - dt * 0.07) f.buio = 0.35 + Math.random() * 0.9;
        }
        f.v += (f.mira - f.v) * Math.min(1, dt * 28);
      }
      if (ROSSO.scatto > 0) { ROSSO.scatto -= dt; ROSSO.passo -= dt; if (ROSSO.passo <= 0) { ROSSO.passo = 0.18 + Math.random() * 0.14; ROSSO.mira = ROSSO.mira > 0.8 ? 0.35 + 0.2 * Math.random() : 1.05; } }
      else { ROSSO.mira = 1; if (Math.random() < dt * (forte ? 0.2 : 0.13)) ROSSO.scatto = 0.4 + Math.random() * 0.6; }
      ROSSO.v += (ROSSO.mira - ROSSO.v) * Math.min(1, dt * 24);
      FL.set(SF[0].v, SF[1].v, SF[2].v, SF[3].v);
      for (var j = 0; j < 4; j++) {
        var v = SF[j].v, g = GRUPPI[j];
        PIEDE[j].intensity = 24 * v;
        g.lamp.color.setRGB(v, 0.94 * v, 0.84 * v); g.alone.opacity = 0.55 * v; g.fascio.uniforms.k.value = 0.03 * v; g.fascio.uniforms.t.value = t;
      }
      fasciRossi.uniforms.t.value = t; fasciRossi.uniforms.k.value = 0.075 * ROSSO.v;
    }
    var rect = new THREE.RectAreaLight(0x40ff40, 3, 14.8, 8.3); rect.position.copy(B([0, 12.3, 6.16])); rect.lookAt(B([0, 0, 6.16])); scene.add(rect);

    /* ---- i materiali dell'orchestra ---- */
    var MAT = {};
    function materiale(nome) {
      if (MAT[nome]) return MAT[nome];
      var p = D.materiali[nome] || { c: '#808080', r: 0.6 }, m;
      if (p.emissivo) m = new THREE.MeshBasicMaterial({ color: 0x000000 });
      else {
        var o = { color: new THREE.Color(p.c), roughness: p.r != null ? p.r : 0.6, metalness: p.m || 0 };
        if (p.mappa) { o.map = T.occhio; o.color = new THREE.Color(0xffffff); }
        if (p.coat || p.sheen) {
          m = new THREE.MeshPhysicalMaterial(o);
          if (p.coat) { m.clearcoat = p.coat; m.clearcoatRoughness = 0.06; }
          if (p.sheen) { m.sheen = p.sheen; m.sheenColor = new THREE.Color(0x4a524a); m.sheenRoughness = 0.6; }
        } else m = new THREE.MeshStandardMaterial(o);
      }
      return (MAT[nome] = m);
    }

    /* ---- i gruppi di istanze: un pezzo, tante copie ---- */
    function Gruppo(nome, n) {
      var pr = pezzi[nome] || [];
      this.m = pr.map(function (x) {
        var im = new THREE.InstancedMesh(x.g, materiale(x.mat), n);
        im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.castShadow = im.receiveShadow = true; scene.add(im); return im;
      });
      this.n = n; this.i = 0;
    }
    Gruppo.prototype.metti = function (i, m) { for (var k = 0; k < this.m.length; k++) this.m[k].setMatrixAt(i, m); };
    Gruppo.prototype.fine = function () { for (var k = 0; k < this.m.length; k++) this.m[k].instanceMatrix.needsUpdate = true; };
    function nuovoPosto(G) { return G.i++; }

    var tmp = new M4(), gongBase = null, gong = null, tamburi = [];
    Object.keys(D.fermi).forEach(function (nome) {
      var L2 = D.fermi[nome], G = new Gruppo(nome, L2.length);
      L2.forEach(function (a, i) { G.metti(i, tmp.fromArray(a)); });
      G.fine();
      if (/^timpano|^grancassa|^batteria|^gong|^campane|^marimba|^vibrafono/.test(nome)) G.m.forEach(function (im) { im.receiveShadow = false; });   // le percussioni non ricevono ombre: niente macchie nere che tremano sulle pelli
      if (nome === 'gong_disco') { gong = G; gongBase = new M4().fromArray(L2[0]); }
      // i tamburi senza musicista: sobbalzano sui colpi
      if (/^timpano|^grancassa/.test(nome)) tamburi.push({ G: G, nome: nome, base: L2.map(function (a) { return new M4().fromArray(a); }), cassa: /grancassa/.test(nome) });
    });

    // i pezzi che si muovono: quanti per tipo
    var conta = {};
    function piu(k) { conta[k] = (conta[k] || 0) + 1; }
    D.musicisti.forEach(function (m) {
      piu(m.busto.mesh); piu(m.testa || 'occhio'); piu('braccio_su'); piu('braccio_su'); piu('braccio_giu'); piu('braccio_giu'); piu('mano'); piu('mano');
      if (m.arco) piu(m.arco.mesh); if (m.strumento) piu(m.strumento.mesh); if (m.bacchetta) piu(m.bacchetta.mesh);
      if (m.mazza_dx) piu(m.mazza_dx); if (m.mazza_sx) piu(m.mazza_sx);
    });
    var G = {}; Object.keys(conta).forEach(function (k) { G[k] = new Gruppo(k, conta[k]); });

    var MUS = D.musicisti.map(function (d, n) {
      var m = {
        d: d, tipo: d.tipo, root: new M4().fromArray(d.root), sez: SEZ[d.tipo] || 'medi', ph: caso(n * 3.1) * 6.28, ph2: caso(n * 7.7) * 6.28,
        anca: new V3(0, 0.5 + (d.dz || 0), -0.05),
        busto: new M4().fromArray(d.busto.m), sBusto: nuovoPosto(G[d.busto.mesh]), gBusto: G[d.busto.mesh],
        occhio: vt(d.occhio || [0, 1.26, 0]), gTesta: G[d.testa || 'occhio'], sOcchio: nuovoPosto(G[d.testa || 'occhio']),
        spalle: d.spalla.map(vt), mani: d.mano.map(vt), poli: d.polo.map(vt),
        sSu: [nuovoPosto(G.braccio_su), nuovoPosto(G.braccio_su)], sGiu: [nuovoPosto(G.braccio_giu), nuovoPosto(G.braccio_giu)], sMano: [nuovoPosto(G.mano), nuovoPosto(G.mano)],
        guarda: new V3(0, 3, 10), salto: new V3(), dove: new V3(), mira: 0, cambia: caso(n * 5.3) * 4, palpebra: 2 + caso(n * 9.1) * 6, chiude: 0,
        ritardo: caso(n * 2.3) * 0.05, riposo: 0, yaw: 0, mx: [0, 0], n: n, rid: new M4().copy(new M4().fromArray(d.root)).invert()
      };
      if (d.strumento) { m.strum = new M4().fromArray(d.strumento.m); m.gStrum = G[d.strumento.mesh]; m.sStrum = nuovoPosto(m.gStrum); m.perno = new V3().setFromMatrixPosition(m.strum); }
      if (d.arco) { m.gArco = G[d.arco.mesh]; m.sArco = nuovoPosto(m.gArco); m.contatto = vt(d.corde_contatto); m.arcoDir = vt(d.arco_dir); m.faccia = vt(d.arco_faccia); m.L = d.arco_L; }
      if (d.bacchetta) { m.gBac = G[d.bacchetta.mesh]; m.sBac = nuovoPosto(m.gBac); }
      if (d.colpi_dx || d.colpi_sx) {   // le percussioni: per ogni mano la bacchetta e i punti dove colpisce
        m.perc = ['dx', 'sx'].map(function (l) {
          var c = d['colpi_' + l]; if (!c || !d['mazza_' + l]) return null;
          var g = G[d['mazza_' + l]];
          return { g: g, s: nuovoPosto(g), L: d['L_' + l], ultimo: -1e9, colpi: c.map(function (a, i) { return { p: new V3(a[0], a[1], a[2]), d: new V3(a[3], a[4], a[5]).normalize(), tag: (d['tag_' + l] || [])[i] || '' }; }) };
        });
        m.pd = [new V3(0, 1, 0), new V3(0, 1, 0)]; m.botta = 0;
      }
      return m;
    });

    /* ---- la matematica delle braccia ---- */
    var _x = new V3(), _y = new V3(), _z = new V3(), _u = new V3(), _d = new V3(), _a = new V3(), _b = new V3(), _c = new V3(), _q = new THREE.Quaternion(), _s = new V3();
    var SU = new V3(0, 1, 0), GIU_Z = new V3(0, 0, -1);
    // come base() di Blender portata in Y-su: l'asse del pezzo (Y) va su d; "su" orienta il resto
    function orienta(out, pos, d, su, lung) {
      _y.copy(d).normalize();
      var s = su || (Math.abs(_y.y) < 0.9 ? SU : GIU_Z);
      _u.copy(s).addScaledVector(_y, -s.dot(_y)).normalize();
      _x.crossVectors(_u, _y);
      _z.copy(_u).negate();
      out.makeBasis(_x, _y, _z);
      if (lung != null) { out.elements[4] *= lung; out.elements[5] *= lung; out.elements[6] *= lung; }
      out.setPosition(pos);
      return out;
    }
    var A_SU = 0.3, A_GIU = 0.27;
    function gomito(S, H, P, E) {   // E: dove esce il gomito; H si accorcia se non ci arriva
      _d.subVectors(H, S); var d = _d.length();
      d = Math.min(Math.max(d, Math.abs(A_SU - A_GIU) + 0.01), (A_SU + A_GIU) * 0.995);
      _d.normalize();
      var ca = (A_SU * A_SU + d * d - A_GIU * A_GIU) / (2 * A_SU * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
      _a.subVectors(P, S); _a.addScaledVector(_d, -_a.dot(_d));
      if (_a.lengthSq() < 1e-8) _a.set(0, -1, 0); _a.normalize();
      E.copy(S).addScaledVector(_d, A_SU * ca).addScaledVector(_a, A_SU * sa);
      H.copy(S).addScaledVector(_d, d);
    }
    var mS = new M4(), mW = new M4(), mR = new M4(), mT = new M4();
    var Sw = [new V3(), new V3()], Pw = [new V3(), new V3()], Hw = [new V3(), new V3()], Ew = new V3();
    function braccia(m, RS) {
      for (var i = 0; i < 2; i++) {
        Sw[i].copy(m.spalle[i]).applyMatrix4(RS); Pw[i].copy(m.poli[i]).applyMatrix4(RS); Hw[i].applyMatrix4(RS);
        gomito(Sw[i], Hw[i], Pw[i], Ew);
        _b.subVectors(Ew, Sw[i]); G.braccio_su.metti(m.sSu[i], orienta(mT, Sw[i], _b, null, _b.length() / A_SU));
        _c.subVectors(Hw[i], Ew); G.braccio_giu.metti(m.sGiu[i], orienta(mT, Ew, _c, null, _c.length() / A_GIU));
        G.mano.metti(m.sMano[i], orienta(mT, Hw[i], _c, SU));
        if (i === 0) m.gomitoDx = (m.gomitoDx || new V3()).copy(Ew);
      }
    }

    /* ---- lo stato della musica ---- */
    var inv = { basso: 0, medi: 0, acuti: 0, colpi: 0, voce: 0 }, fasi = { violini: 0, viole: 0, celli: 0, bassi: 0, arpa: 0, piano: 0 }, eco = { gong: 0 };
    var picco = { basso: 0.3, medi: 0.3, acuti: 0.3, colpi: 0.3, voce: 0.3 }, colpito = {};   // il picco recente di ogni sezione; i tamburi appena colpiti
    var col = [80, 200, 120], lum = 0.5, fot = 0;
    // dove stanno le sezioni: il direttore le chiama, gli occhi ci si girano
    var SEZIONI = { acuti: B([-3.6, 0.2, 1.4]), medi: B([0.5, 6.2, 2.0]), basso: B([4.8, 0.8, 1.4]), colpi: B([0, 10.6, 2.6]) };
    var stato = { drop: 0, cue: 'acuti', cueT: 0 };
    var TESTA_DIR = B([0, -2.5, 2.4]), SCH_C = B([0, 12.5, 8.3]);
    var FIATI = { tromba: 1, trombone: 1, corno: 1, flauto: 1, clarinetto: 1, tuba: 0.35 };

    var RS = new M4(), Rinv = new M4(), _p = new V3(), _h = new V3(), _l = new V3(), ROT = new M4(), qRoll = new THREE.Quaternion(), ASSE_Z = new V3(0, 0, 1), ASSE_X = new V3(1, 0, 0);
    function anima(t, dt, S) {
      var suona = S.suona && S.modo !== 'voce', fase = S.fase || 0;
      var batt = Math.floor(fase), q = fase - batt;
      var accento = suona ? Math.exp(-q * 5) * ((((batt % 4) + 4) % 4) === 0 ? 1 : 0.6) : 0;   // il colpo del battere
      var calmo = !suona || CALMI[S.tipo];
      if (S.dropInizia) stato.drop = 2.5;
      stato.drop = Math.max(0, stato.drop - dt);
      // la sezione che suona di piu': il direttore la chiama (con un po' di isteresi)
      var mg = stato.cue;
      ['acuti', 'medi', 'basso', 'colpi'].forEach(function (k) { if (inv[k] > inv[mg] + 0.15) mg = k; });
      if (mg !== stato.cue && suona) { stato.cue = mg; stato.cueT = 1.4; }
      stato.cueT = Math.max(0, stato.cueT - dt);

      for (var i = 0; i < MUS.length; i++) {
        var m = MUS[i], I = suona ? inv[m.sez] : 0, tp = m.tipo, mani = m.mani, dir = tp === 'direttore';
        var acc = accento * (0.3 + I);
        // ---- prima i numeri: l'arcata, il fiato a riposo, dove si gira il direttore
        var xArco = 0, w = liscio(I * 2.2);
        if (m.gArco) {   // tutta la fila tira e spinge insieme, a tempo: un'arcata a battito (o ogni due, se piano)
          var rate = I > 0.62 ? 1 : 0.5, pp = fase * rate + m.ritardo, k = Math.floor(pp), qq = pp - k;
          xArco = lerp(Math.sin(t * 0.6 + m.ph) * 0.4, -Math.cos(Math.PI * qq) * ((k & 1) ? 1 : -1), w);
        }
        if (FIATI[tp] != null) {   // i fiati: se la loro sezione tace lo strumento scende in grembo, quando tocca a loro si rialza
          var vuole = suona && I > 0.12 ? 0 : 1;
          m.riposo += (vuole - m.riposo) * cl(dt * (vuole ? 0.5 : 2.5));
        }
        var yawT = 0.025 * Math.sin(t * 0.45 + m.ph2);
        if (dir) {
          _l.copy(SEZIONI[stato.cue]).applyMatrix4(m.rid);
          yawT = Math.max(-0.38, Math.min(0.38, Math.atan2(_l.x, _l.z) * 0.45)) + 0.03 * Math.sin(t * 0.5);
        }
        m.yaw += (yawT - m.yaw) * cl(dt * 2.2);
        // ---- il busto: respira, segue l'arcata, annuisce sul battere
        var a = 0.014 * Math.sin(t * 0.8 + m.ph) + acc * 0.045, roll = 0;
        if (m.gArco) { a += xArco * 0.05 * (0.3 + I); roll = xArco * (tp === 'violino' || tp === 'viola' ? 0.07 : 0.04) * (0.25 + I); }
        else if (FIATI[tp] != null) { a += -m.riposo * 0.05 + I * 0.07 * Math.sin(fase * Math.PI * 0.25 + m.ph); roll = I * 0.035 * Math.sin(fase * Math.PI * 0.5 + m.ph2); }
        else if (tp === 'piano' || tp === 'arpa') { a += I * 0.06 * Math.sin(fase * Math.PI * 0.5 + m.ph); roll = I * 0.05 * Math.sin(fase * Math.PI * 0.25 + m.ph2); }
        else if (m.perc) { m.botta *= Math.pow(0.02, dt); a += m.botta * 0.06 + I * 0.03; roll = I * 0.04 * Math.sin(fase * Math.PI * 0.5 + m.ph); }
        if (dir) a += (S.tipo === 'drop' ? 0.05 : S.tipo === 'break' ? -0.02 : 0) + acc * 0.02;
        mS.makeTranslation(m.anca.x, m.anca.y, m.anca.z).multiply(mR.makeRotationX(-a)).multiply(mT.makeRotationY(m.yaw)).multiply(ROT.makeRotationZ(roll)).multiply(mW.makeTranslation(-m.anca.x, -m.anca.y, -m.anca.z));
        RS.multiplyMatrices(m.root, mS);
        m.gBusto.metti(m.sBusto, mW.multiplyMatrices(RS, m.busto));

        // ---- la testa: annuisce, guarda qualcosa, ogni tanto "sbatte" (l'occhio si schiaccia)
        _p.copy(m.occhio).applyMatrix4(RS);
        _p.y -= acc * 0.04;
        if (dir) TESTA_DIR.copy(_p);
        m.dove.copy(_p);
        m.cambia -= dt;
        if (m.cambia <= 0 || S.dropInizia) {
          var r = Math.random();
          m.mira = !calmo ? (r < 0.85 ? 0 : 1) : (r < 0.45 ? 0 : r < 0.75 ? 1 : r < 0.88 ? 2 : 3);
          m.cambia = 1.5 + Math.random() * 4.5;
          if (Math.random() < 0.3) m.salto.set((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 3);
        }
        m.salto.multiplyScalar(Math.pow(0.6, dt));
        var mira = stato.drop > 0 ? 0 : dir ? 4 : m.mira;
        if (mira === 0) _h.copy(camera.position).add(m.salto);
        else if (mira === 1) _h.copy(TESTA_DIR);
        else if (mira === 2) _h.copy(SCH_C);
        else if (mira === 3) _h.copy(MUS[(i + 7) % MUS.length].dove);
        else { _h.copy(SEZIONI[stato.cue]); _h.y += 1.0 - accento * 0.7 * (suona ? 1 : 0); _h.x += Math.sin(t * 0.7) * 0.6; }
        m.guarda.lerp(_h, cl(dt * (dir ? 3 : 11)));
        mT.lookAt(m.guarda, _p, SU); _q.setFromRotationMatrix(mT);
        if (!dir) _q.multiply(qRoll.setFromAxisAngle(ASSE_X, acc * 0.24 - 0.03));   // annuisce sul battere
        var sx = 1 + acc * 0.05, sy = sx;
        if (dir) {   // la margherita ondeggia come un fiore al vento, e gira un po' su se stessa
          _q.multiply(qRoll.setFromAxisAngle(ASSE_Z, 0.18 * Math.sin(t * 0.6) + 0.12 * Math.sin(fase * Math.PI * 0.5) * (suona ? 1 : 0)));
        } else {
          m.palpebra -= dt;
          if (m.palpebra <= 0) { m.chiude = 0.17; m.palpebra = 2.5 + Math.random() * 6; }
          if (m.chiude > 0) { m.chiude -= dt; sy *= 1 - 0.5 * Math.sin(Math.PI * cl(1 - m.chiude / 0.17)); }
        }
        m.gTesta.metti(m.sOcchio, mW.compose(_p, _q, _s.set(sx, sy, sx)));

        // ---- le mani, strumento per strumento (nel sistema del musicista; braccia() le porta nel mondo)
        Hw[0].copy(mani[0]); Hw[1].copy(mani[1]);
        if (m.gArco) {
          var tutto = tp === 'violino' || tp === 'viola';
          var base = tutto ? RS : m.root;     // violino e viola stanno sulla spalla; violoncello e contrabbasso a terra
          if (m.strum) m.gStrum.metti(m.sStrum, mW.multiplyMatrices(base, m.strum));   // violoncello e contrabbasso sono fermi (a terra)
          _d.subVectors(mani[1], m.contatto).transformDirection(base);   // il manico: dal ponticello verso la mano sinistra
          var corsa = 0.5 + (0.1 + 0.36 * I) * xArco;
          _a.copy(m.contatto).applyMatrix4(base);
          ROT.extractRotation(base);
          _b.copy(m.arcoDir).applyMatrix4(ROT).normalize();
          _c.copy(m.faccia).applyMatrix4(ROT);
          _c.addScaledVector(_b, -_c.dot(_b)).normalize();
          _p.copy(_a).addScaledVector(_b, -(m.L * corsa + 0.02));                 // il tallone dell'arco
          _z.crossVectors(_b, _c);
          mT.makeBasis(_b, _c, _z).setPosition(_p);
          m.gArco.metti(m.sArco, mT);
          Hw[0].copy(_p).add(_h.set(0, 0.03, 0).applyMatrix4(ROT));
          // la sinistra: cambia posizione sul manico ogni due battute, e fa il vibrato
          var pos = (caso(Math.floor(fase / 2) * 1.7 + m.n * 0.37) - 0.5) * 0.09 * w;
          m.mx[1] += (pos - m.mx[1]) * cl(dt * 9);
          Hw[1].copy(mani[1]).applyMatrix4(base).addScaledVector(_d, m.mx[1]).addScaledVector(_d, 0.005 * Math.sin(t * 36 + m.ph) * (0.2 + I));
          Rinv.copy(RS).invert(); Hw[0].applyMatrix4(Rinv); Hw[1].applyMatrix4(Rinv);
        } else if (m.strum) {   // i fiati: respirano a tempo, alzano la campana sugli accenti, a riposo lo strumento scende
          var rp = m.riposo * FIATI[tp];
          var p2 = 0.02 * Math.sin(t * 0.7 + m.ph) + (suona ? 0.07 * I * Math.sin(fase * Math.PI * 0.5 + m.ph) - 0.1 * acc * I : 0) + rp * 0.95;
          mW.makeTranslation(m.perno.x, m.perno.y, m.perno.z).multiply(mR.makeRotationX(p2)).multiply(mT.makeTranslation(-m.perno.x, -m.perno.y, -m.perno.z));
          mW.premultiply(mT.makeTranslation(0, -0.17 * rp, 0.08 * rp));
          Hw[0].copy(mani[0]).applyMatrix4(mW); Hw[1].copy(mani[1]).applyMatrix4(mW);
          var dita = suona ? 0.007 * I * (1 - rp) : 0;
          Hw[0].y += dita * Math.sin(t * 17 + m.ph); Hw[1].y += dita * Math.sin(t * 13 + m.ph2);
          m.gStrum.metti(m.sStrum, mT.multiplyMatrices(RS, mW).multiply(m.strum));
        } else if (tp === 'arpa') {   // pizzica: ogni mezzo battito la mano va a un'altra altezza e tira la corda
          var kk = Math.floor(fase * 2), qh = fase * 2 - kk, w2 = suona ? 0.25 + I : 0.12;
          m.mx[0] += ((caso(kk * 3.1 + m.n) - 0.5) * 0.4 * w2 - m.mx[0]) * cl(dt * 14);
          m.mx[1] += ((caso(kk * 5.7 + m.n + 9) - 0.5) * 0.4 * w2 - m.mx[1]) * cl(dt * 14);
          var tira = suona ? Math.exp(-qh * 7) * 0.05 * (0.3 + I) : 0;
          Hw[0].y += m.mx[0]; Hw[1].y += m.mx[1]; Hw[0].z -= tira; Hw[1].z -= tira * 0.7;
        } else if (tp === 'piano') {   // le mani corrono sulla tastiera e battono: la destra a ottavi, la sinistra sui battiti
          var kp = Math.floor(fase), wp = suona ? 0.3 + I : 0.08;
          m.mx[0] += ((caso(kp * 2.3 + 1) - 0.5) * 0.32 * wp - m.mx[0]) * cl(dt * 9);
          m.mx[1] += ((caso(kp * 4.1 + 7) - 0.5) * 0.32 * wp - m.mx[1]) * cl(dt * 9);
          var p8 = fase * 2 - Math.floor(fase * 2);
          Hw[0].x += m.mx[0]; Hw[0].y += 0.03 * wp * (1 - Math.exp(-p8 * 9)) - 0.01;
          Hw[1].x += m.mx[1]; Hw[1].y += 0.03 * wp * (1 - Math.exp(-q * 7)) - 0.01;
        } else if (m.perc) {
          percuoti(m, S, fase, t, suona, I);
        } else if (dir) {
          dirige(Hw, fase, S, suona, t, accento);
        }
        braccia(m, RS);
        if (m.perc) for (var j = 0; j < 2; j++) { var Pm = m.perc[j]; if (Pm) Pm.g.metti(Pm.s, orienta(mT, Hw[j], _d.copy(m.pd[j]).transformDirection(RS))); }
        if (m.gBac) {
          var Hd = Hw[0];
          _d.subVectors(Hd, m.gomitoDx).normalize().addScaledVector(SU, 0.45);
          _a.set(0, 0, 1).applyMatrix4(ROT.extractRotation(RS)); _d.addScaledVector(_a, 0.35);
          m.gBac.metti(m.sBac, orienta(mT, Hd, _d));
        }
      }
      // il gong oscilla quando lo colpiscono; i timpani e la grancassa vibrano sotto le bacchette
      if (gong) {
        eco.t = (eco.t || 0) + dt;   // dal colpo: il disco va indietro, torna, oscilla e trema
        var sw = Math.sin(eco.t * 3.2) * 0.16 * eco.gong + Math.sin(eco.t * 31) * 0.012 * eco.gong * eco.gong + 0.008 * Math.sin(t * 0.7);
        _p.setFromMatrixPosition(gongBase); _p.y += 0.55;
        mW.makeTranslation(_p.x, _p.y, _p.z).multiply(mR.makeRotationX(sw)).multiply(mT.makeTranslation(-_p.x, -_p.y, -_p.z)).multiply(gongBase);
        gong.metti(0, mW); gong.fine();
      }
      var colpo = suona ? accento * Math.max(inv.colpi, inv.basso * 0.6) : 0;
      tamburi.forEach(function (tb) {
        var h = colpito[tb.nome] != null ? colpito[tb.nome] : colpo * 0.25, sq = 1 - 0.06 * h, la = 1 + 0.025 * h;
        tb.base.forEach(function (b0, j) { tb.G.metti(j, mW.copy(b0).multiply(mR.makeScale(la, sq, la))); });
        tb.G.fine();
      });
      for (var g in G) G[g].fine();
    }
    // il direttore: la destra batte il quattro quarti (grande nel drop, piccolo nel break); la sinistra chiama le sezioni,
    // sale nel build, accompagna in specchio nel drop, calma a palmo in giu' nel break
    var PUNTI = [[0, -0.24], [0.2, -0.1], [-0.24, -0.06], [-0.02, 0.16]];
    var AMPIO = { intro: 0.45, strofa: 0.65, build: 0.85, drop: 1.25, 'break': 0.35, rit: 1.05, fine: 0.4 };
    function dirige(H, fase, S, suona, t, accento) {
      var A = suona ? (AMPIO[S.tipo] || 0.7) * (0.65 + 0.55 * Math.max(inv.colpi, inv.medi, inv.basso)) : 0.12;
      var b = ((fase % 4) + 4) % 4, i = Math.floor(b), q = b - i, a0 = PUNTI[i], a1 = PUNTI[(i + 1) % 4];
      var e = q < 0.25 ? 0 : liscio((q - 0.25) / 0.75), rimb = Math.sin(Math.min(1, q / 0.3) * Math.PI) * 0.05;
      var x = lerp(a0[0], a1[0], e), y = lerp(a0[1], a1[1], e) + rimb;
      if (!suona) { x = 0.03 * Math.sin(t * 0.6); y = 0.02 * Math.sin(t * 0.8); }
      H[0].x += x * A; H[0].y += y * A;
      if (!suona) { H[1].y -= 0.05; H[1].x += 0.03 * Math.sin(t * 0.5); return; }
      if (S.tipo === 'drop' || S.tipo === 'rit') { H[1].x -= x * A * 0.85; H[1].y += y * A * 0.85; return; }   // le due mani a specchio
      if (S.tipo === 'build') { H[1].y += 0.12 + 0.3 * inv.colpi + 0.05 * Math.sin(fase * Math.PI); return; }
      if (S.tipo === 'break' || S.tipo === 'intro') { H[1].y -= 0.12 - 0.04 * Math.sin(t * 1.2); H[1].z += 0.06; return; }
      // la chiamata: la sinistra si allunga verso la sezione che entra
      var c = stato.cueT > 0 ? Math.sin(Math.PI * cl(1 - stato.cueT / 1.4)) : 0;
      _l.copy(SEZIONI[stato.cue]).applyMatrix4(MUS[0].rid).setY(0).normalize();
      H[1].x += _l.x * 0.22 * c; H[1].z += _l.z * 0.18 * c; H[1].y += 0.12 * c + 0.05 * Math.sin(fase * Math.PI * 0.5);
    }

    /* ---- le percussioni: ogni mano alza la bacchetta, la cala sul colpo, rimbalza; lo strumento colpito vibra ---- */
    // il ritmo di ogni mano: r colpi per battito (off: in levare), dens quanti ne fa davvero, A quanto alza la bacchetta
    function ritmo(tp, j, tipo, w) {
      var forte = tipo === 'drop' || tipo === 'rit', build = tipo === 'build', piano = tipo === 'break' || tipo === 'intro' || tipo === 'fine';
      if (tp === 'timpani') return { r: build ? 2 : forte ? 1 : 0.5, off: j ? 0.5 : 0, dens: build ? 0.9 : forte ? 0.6 + 0.4 * w : piano ? 0.2 * w : 0.3 + 0.4 * w, A: 0.8 + 0.4 * w };
      if (tp === 'marimba' || tp === 'vibrafono') return { r: forte || build ? 2 : 1, off: j ? 0.5 : 0, dens: piano ? 0.25 + 0.4 * w : 0.45 + 0.55 * w, A: 0.55 + 0.35 * w };
      if (tp === 'batteria') return j === 0 ? { r: piano ? 1 : 2, off: 0, dens: piano ? 0.5 * w : 0.97, A: 0.55 + 0.5 * w } : { r: 2, off: 0, dens: piano ? 0 : 1, A: 0.9 + 0.4 * w };
      if (tp === 'gong') return j === 0 ? { r: 0.25, off: 0, dens: forte ? 0.15 : 0.6, A: 0.7 } : { r: 0.125, off: 0, dens: forte || build ? 1 : 0, A: 1.7 };
      if (tp === 'grancassa') return { r: 1, off: 0, dens: piano ? 0 : 1, ogni: forte ? 2 : 4, A: 0.9 + 0.4 * w };
      return { r: 1, off: 0, dens: 0, A: 0.5 };
    }
    function riempi(k, tipo) { return (tipo === 'drop' || tipo === 'build' || tipo === 'rit') && (((Math.floor(k / 2) % 16) + 16) % 16) === 15; }   // il giro di tamburi a fine frase
    function batte(m, j, k, R, tipo) {
      var c = caso(k * 1.731 + j * 17.3 + m.n * 3.7);
      if (R.dens <= 0) return false;
      if (m.tipo === 'batteria') return j === 0 ? c < R.dens : ((((k % 4) + 4) % 4) === 2 || riempi(k, tipo));   // la destra a ottavi, la sinistra sul 2 e sul 4
      if (m.tipo === 'grancassa') return (((k % R.ogni) + R.ogni) % R.ogni) === 0;
      if (m.tipo === 'gong' && j === 1) return true;
      return c < R.dens;
    }
    function bersaglio(m, j, k, tipo) {
      var n = m.perc[j].colpi.length;
      if (m.tipo === 'batteria') {
        if (j === 0) return riempi(k, tipo) ? 2 : ((tipo === 'drop' || tipo === 'rit') && (((k % 8) + 8) % 8) === 0) ? 1 : 0;   // il charleston; il piatto in testa alla battuta; il tom nel giro
        return riempi(k, tipo) ? 1 + (((k % 2) + 2) % 2) : 0;   // il rullante; i tom nel giro
      }
      return Math.min(n - 1, Math.floor(caso(k * 2.17 + j * 5.1 + m.n * 1.3) * n));
    }
    function percuoti(m, S, fase, t, suona, I) {
      var w = liscio(cl(I * 1.4)), tipo = S.tipo;
      for (var j = 0; j < 2; j++) {
        var P = m.perc[j];
        if (!P) { Hw[j].copy(m.mani[j]); Hw[j].y += 0.012 * Math.sin(t * 0.8 + m.ph); continue; }
        var R = ritmo(m.tipo, j, tipo, w), sub = fase * R.r + R.off, k = Math.floor(sub), q = sub - k, Sb = 1 / R.r, cs = Math.min(Sb, 1);
        var hN = suona && batte(m, j, k, R, tipo), hX = suona && batte(m, j, k + 1, R, tipo);
        var dopo = q * Sb, prima = (1 - q) * Sb;   // in battiti: da quanto ha colpito, fra quanto colpisce
        var su = hN ? liscio(cl(dopo / (0.32 * cs))) : 1, giu = hX ? Math.pow(cl(prima / (0.2 * cs)), 0.7) : 1;
        var attesa = cl(Math.min(dopo - 0.5, prima - 1) / 0.5);   // se il prossimo colpo e' lontano la bacchetta si riposa un po' piu' giu'
        var h = suona ? R.A * Math.min(su, giu) * (1 - 0.6 * attesa) : 0.22 + 0.03 * Math.sin(t * 0.9 + m.ph);
        var a = suona ? bersaglio(m, j, k, tipo) : 0, b = hX ? bersaglio(m, j, k + 1, tipo) : a, e = hX ? liscio(cl((q - 0.25) / 0.5)) : 0;
        var Ca = P.colpi[a], Cb = P.colpi[b];
        _a.lerpVectors(Ca.p, Cb.p, e); _b.lerpVectors(Ca.d, Cb.d, e).normalize();
        Hw[j].copy(_a).addScaledVector(_b, -P.L - 0.18 * h).addScaledVector(SU, 0.26 * h);
        m.pd[j].copy(_b).addScaledVector(SU, 1.7 * h).normalize();
        if (hN && P.ultimo !== k && dopo < 0.1) {   // il colpo: lo strumento suona
          P.ultimo = k; m.botta = Math.max(m.botta, 0.5 + 0.5 * w);
          var tg = Ca.tag;
          if (tg === 'gong_disco') { eco.gong = 1; eco.t = 0; }
          else if (tg) colpito[tg] = Math.max(colpito[tg] || 0, 0.6 + 0.4 * w);
        }
      }
    }

    /* ======================= LA REGIA (come sala.js, ma in 3D) ======================= */
    var cam = { p: B(INQ.campo.p), t: B(INQ.campo.t), mm: 25, vp: new V3(), vt: new V3(), vmm: 0 };
    var shot = { k: 'campo', t0: -99, len: 8, mov: 0, d: new V3(), verso: 1 }, storia = [], forzata = null, auto = true, solo = null;
    var tPrima = 0, silenzio = 99, tipoPrima = '', tipoInizio = 0, battPrima = -1, diss = null, frusta = null;
    var prec = null, pcx2 = null, Wc = 0, Hc = 0;

    function trovaSolista() {
      var meglio = 'medi', mv = -1; for (var f in inv) if (f !== 'voce' && inv[f] > mv) { mv = inv[f]; meglio = f; }
      var cand = MUS.filter(function (m) { return m.sez === meglio && m.tipo !== 'piano' && m.tipo !== 'direttore'; });
      if (!cand.length) cand = MUS;
      var m = cand[Math.floor(Math.random() * cand.length)];
      var occ = m.occhio.clone().applyMatrix4(m.root), avanti = new V3(0, 0, 1).applyMatrix4(new M4().extractRotation(m.root));
      return { p: occ.clone().addScaledVector(avanti, 1.2).add(new V3(0, 0.6, 0)), t: occ.clone().add(new V3(0, -0.2, 0)), mm: 42 };   // sopra il leggio, un po' dall'alto
    }
    function scegli(tipo) {
      var P = PESI[tipo] || PESI.strofa, tot = 0, cand = [], ultima = storia[storia.length - 1], prima = INQ[ultima];
      for (var k in P.w) {
        if (k === ultima) continue;
        var w = P.w[k], leg = LEGAME[k], I = INQ[k];
        if (leg === 'max') w *= 0.6 + 1.6 * Math.max(inv.basso, inv.medi, inv.acuti, inv.colpi);
        else if (leg) w *= 0.6 + 1.6 * (inv[leg] || 0);
        if (storia.indexOf(k) >= 0) w *= 0.35;
        if (prima && I.d === 2 && prima.d === 2) w *= 0.55;
        if (prima && I.d === 0 && prima.d === 0) w *= 0.4;
        cand.push([k, w]); tot += w;
      }
      var r = Math.random() * tot; for (var j = 0; j < cand.length; j++) { r -= cand[j][1]; if (r <= 0) return { k: cand[j][0], len: P.b[0] + Math.floor(Math.random() * (P.b[1] - P.b[0] + 1)) }; }
      return { k: 'schermo', len: 4 };
    }
    function punto(I, sh, q) {
      if (I.solista && solo) return solo;
      var p, t, mm = I.mm;
      if (I.pan) {
        var a = sh.verso > 0 ? I.pan[0] : I.pan[1], b = sh.verso > 0 ? I.pan[1] : I.pan[0], e = liscio(q);
        p = B([lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)]);
        t = B([p.x * (I.tx != null ? I.tx : 0.85), I.ty, I.tz]);
      } else if (I.gru) {
        var J = INQ[I.gru], e2 = liscio(q);
        p = B(I.p).lerp(B(J.p), e2); t = B(I.t).lerp(B(J.t), e2); mm = lerp(I.mm, J.mm, e2);
      } else {
        p = B(I.p); t = B(I.t);
        if (I.drift) p.x += Math.sin(q * 3) * 0.8 * sh.verso;
      }
      p.add(sh.d); t.addScaledVector(sh.d, 0.6);
      return { p: p, t: t, mm: mm };
    }
    function taglia(k, t, len, come, o) {
      storia.push(k); if (storia.length > 4) storia.shift();
      shot = { k: k, t0: t, len: len, mov: Math.floor(Math.random() * 4), d: new V3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.2, 0), verso: Math.random() < 0.5 ? 1 : -1, come: come || 'netto' };
      if (INQ[k].solista) solo = trovaSolista();
      var p0 = punto(INQ[k], shot, 0);
      if (come === 'dissolvi' && o && pcx2) { pcx2.globalCompositeOperation = 'copy'; pcx2.drawImage(o.canvas, 0, 0); pcx2.globalCompositeOperation = 'source-over'; diss = { t0: performance.now(), d: 650 }; }
      if (come === 'frusta') frusta = { t0: performance.now(), d: 240, dx: Math.sign(p0.t.x - cam.t.x) || 1 };
      if (come === 'netto' || come === 'dissolvi') { cam.p.copy(p0.p); cam.t.copy(p0.t); cam.mm = p0.mm; cam.vp.set(0, 0, 0); cam.vt.set(0, 0, 0); cam.vmm = 0; }
    }
    function molla(dt, P, rig) {
      var w = rig, z = Math.exp(-w * dt);
      [['p', 'vp'], ['t', 'vt']].forEach(function (c) {
        var x = cam[c[0]], v = cam[c[1]];
        _a.subVectors(x, P[c[0]]);
        if (_a.length() > 40) { x.copy(P[c[0]]); v.set(0, 0, 0); return; }
        v.addScaledVector(_a, -w * w * dt).multiplyScalar(z); x.addScaledVector(v, dt);
      });
      var dm = cam.mm - P.mm; cam.vmm = (cam.vmm - w * w * dm * dt) * z; cam.mm += cam.vmm * dt;
    }
    function regia(t, dt, S, o) {
      var fase = S.fase || 0, beat = S.beat || 0.5, batt = Math.floor(fase), nuovoBatt = batt !== battPrima; battPrima = batt;
      if (S.modo === 'voce' || S.ripresa === 'video') {
        var parla = S.modo === 'voce' ? S.parla || 0 : 0; if (parla > 0.15) silenzio = 0; else silenzio += dt;
        var kV;
        if (forzata) kV = forzata;
        else if (S.ripresa === 'video') {
          var GV = [['schermo', 9], ['campo', 3], ['schermo', 9], ['bocca', 3], ['schermo', 9], ['mezzo', 3]], tv = t % 36, qv = 0;
          kV = GV[0][0]; for (var gv = 0; gv < GV.length; gv++) { if (tv < qv + GV[gv][1]) { kV = GV[gv][0]; break; } qv += GV[gv][1]; }
        } else if (parla > 0.15 || silenzio < 4) kV = 'bocca';
        else {
          var GB = [['bocca', 6], ['schermo', 3.5], ['bocca', 6], ['campo', 3.5], ['bocca', 6], ['mezzo', 3]], tb = (silenzio - 4) % 28, qb = 0;
          kV = GB[0][0]; for (var gb = 0; gb < GB.length; gb++) { if (tb < qb + GB[gb][1]) { kV = GB[gb][0]; break; } qb += GB[gb][1]; }
        }
        if (!INQ[kV]) kV = 'bocca';
        if (kV !== shot.k && !forzata) taglia(kV, t, 999, parla > 0.15 ? 'netto' : 'dissolvi', o);
        var pv = punto(INQ[kV], shot, 0);
        pv.mm *= 1 + 0.04 * parla;
        molla(dt, pv, kV === 'bocca' ? 3.2 : 1.6);
        shot.k = kV;
        return;
      }
      var durB = (t - shot.t0) / (S.suona ? beat : 0.5);
      if (S.tipo !== tipoPrima) { tipoInizio = t; tipoPrima = S.tipo; }
      var calmo = CALMI[S.tipo], suBattuta = !S.suona || (((batt % 4) + 4) % 4 === 0);
      if (forzata) { if (shot.k !== forzata) taglia(forzata, t, 999, 'morbido'); }
      else if (S.tipo === 'build' && !S.ferma && t - tipoInizio < 0.1 && shot.k !== 'gru') taglia('gru', t, 16, 'morbido');
      else if (S.tipo === 'drop' && S.dropInizia) taglia('campo', t, 4, 'netto');
      else if (shot.k === 'gru' && shot.len === 16 && S.tipo !== 'build' && S.tipo !== 'intro' && durB > 1) { var s0 = scegli(S.tipo); taglia(s0.k, t, s0.len, 'netto', o); }
      else if (t < shot.t0 || durB > 32 || (!S.suona && durB >= shot.len) ||
        (S.suona && nuovoBatt && durB >= shot.len - 0.3 && (calmo ? suBattuta : true)) ||
        (S.suona && nuovoBatt && S.taglio && durB >= 1.5 && Math.random() < 0.3)) {
        if (!(S.tipo === 'build' && shot.k === 'gru' && durB < 32)) {
          var sc = scegli(S.tipo), come = 'netto', rr = Math.random();
          if (calmo) come = rr < 0.35 ? 'dissolvi' : rr < 0.7 ? 'morbido' : 'netto';
          else if (S.tipo === 'drop' || S.tipo === 'rit') come = rr < 0.22 ? 'frusta' : 'netto';
          taglia(sc.k, t, sc.len, come, o);
        }
      }
      // dentro l'inquadratura la camera non sta mai ferma: carrello avanti, indietro, di lato, a mano
      var I = INQ[shot.k], qd = t - shot.t0, mv = shot.mov;
      var lung = shot.k === 'gru' && S.tipo === 'build' ? Math.max(4, beat * 16) : Math.max(1, shot.len * beat);
      var pt = punto(I, shot, cl(qd / lung));
      if (!I.pan && !I.gru && !I.drift) {
        _a.subVectors(pt.t, pt.p);
        if (mv === 1) pt.p.addScaledVector(_a, Math.min(0.12, qd * 0.012));
        else if (mv === 2) pt.p.addScaledVector(_a, -Math.min(0.08, qd * 0.008));
        else if (mv === 3) { _b.crossVectors(_a, SU).normalize(); pt.p.addScaledVector(_b, Math.sin(qd * 0.25) * 0.5); }
      }
      var mano = I.d === 2 ? 1 : 0.35;
      pt.t.x += Math.sin(t * 0.9 + 1.3) * 0.03 * mano; pt.t.y += Math.sin(t * 1.3) * 0.02 * mano;
      molla(dt, pt, shot.come === 'frusta' ? 22 : shot.come === 'morbido' ? 1.6 : 4.5);
    }

    /* ======================= IL DISEGNO ======================= */
    var E = { INQ: INQ, pronta: true };
    E.inquadra = function (k) { if (k === 'auto' || !k) { forzata = null; auto = true; return; } if (INQ[k]) { forzata = k; auto = false; taglia(k, tPrima, 999, 'morbido'); } };
    E.automatica = function () { return auto; };
    E.inquadraturaOra = function () { return shot.k; };
    E.rettSchermo = function () {
      var v = E.vista; if (!v) return null;
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      angoli.forEach(function (a) { _a.copy(a).project(camera); var x = (_a.x + 1) / 2 * v.W, y = (1 - _a.y) / 2 * v.H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
      return [x0, y0, x1, y1];
    };
    // i quattro angoli dello schermo sull'immagine (non il rettangolo che li contiene: lo schermo visto di sbieco e' storto)
    E.quadSchermo = function () { var v = E.vista; if (!v) return null; return angoli.map(function (a) { _a.copy(a).project(camera); return [(_a.x + 1) / 2 * v.W, (1 - _a.y) / 2 * v.H]; }); };
    function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    E.disegna = function (o, scr, S) {
      var W = o.canvas.width, H = o.canvas.height;
      var t = S.t, dt = Math.max(0, Math.min(0.1, t - tPrima)); if (t < tPrima - 0.5) dt = 0; tPrima = t;
      if (W !== Wc || H !== Hc) {
        Wc = W; Hc = H; prec = tela(W, H); pcx2 = prec.getContext('2d');
        var q = Math.min(1, 1920 / W); renderer.setSize(Math.round(W * q), Math.round(H * q), false);
      }
      var Fx = S.Fx || {}, suona = S.suona && S.modo !== 'voce';
      var mira = { basso: suona ? Math.max(Fx.basso || 0, (Fx.bassi || 0) * 0.8) : 0, medi: suona ? Math.max(Fx.voce || 0, Fx.nota || 0) * 0.9 + (Fx.energia || 0) * 0.3 : 0, acuti: suona ? Math.max(Fx.synth || 0, Fx.alti || 0) * 0.8 + (Fx.voce || 0) * 0.3 : 0, colpi: suona ? Math.max(Fx.cassa || 0, Fx.rullante || 0, Fx.batteria || 0) : 0, voce: Math.max(Fx.voce || 0, Fx.nota || 0) };
      // ogni sezione si misura col suo picco recente: anche un pezzo registrato basso fa suonare l'orchestra per intero
      for (var k in mira) {
        var v = Math.min(1, mira[k]);
        picco[k] = Math.max(v, picco[k] * Math.pow(0.88, dt), 0.18);
        v = Math.min(1, Math.pow(v / picco[k], 0.8));
        inv[k] += (v - inv[k]) * Math.min(1, dt * (v > inv[k] ? 12 : 2.5));
      }
      eco.gong *= Math.pow(0.45, dt);
      for (var tg in colpito) colpito[tg] *= Math.pow(0.004, dt);
      fasi.violini += dt * Math.PI * 2 * (0.25 + 1.3 * inv.acuti); fasi.viole += dt * Math.PI * 2 * (0.25 + 1.1 * inv.medi);
      fasi.celli += dt * Math.PI * 2 * (0.2 + 1.0 * Math.max(inv.basso, inv.medi * 0.6)); fasi.bassi += dt * Math.PI * 2 * (0.15 + 0.8 * inv.basso);
      fasi.arpa += dt * (1 + 5 * inv.acuti); fasi.piano += dt * (1 + 6 * inv.acuti);
      // lo schermo: il montaggio dentro, e il suo colore che illumina la sala
      if (scr) {
        pcx.drawImage(scr, 0, 0, piccola.width, piccola.height); schTex.needsUpdate = true;
        if (fot++ % 3 === 0) {
          mx.drawImage(piccola, 0, 0, 8, 8);
          var d = mx.getImageData(0, 0, 8, 8).data, r = 0, g = 0, b = 0;
          for (var j = 0; j < d.length; j += 4) { r += d[j]; g += d[j + 1]; b += d[j + 2]; }
          r /= 64; g /= 64; b /= 64; lum += ((r + g + b) / 765 - lum) * 0.3;
          col = [lerp(col[0], r, 0.3), lerp(col[1], g, 0.3), lerp(col[2], b, 0.3)];
        }
      }
      // lo schermo illumina col colore del video, ma virato al rosso: nella sala il rosso comanda (poco verde)
      var cr = lin(col[0]), cg = lin(col[1]), cb = lin(col[2]), ly = 0.2126 * cr + 0.7152 * cg + 0.0722 * cb;
      cr = lerp(cr, ly * 1.6, 0.7); cg = lerp(cg, ly * 0.45, 0.7); cb = lerp(cb, ly * 0.28, 0.7);
      SCH.setRGB(cr * 1.3, cg * 1.3, cb * 1.3);
      rect.color.setRGB(cr, cg, cb); rect.intensity = 2.5 + 9 * lum;
      sfarfalla(t, dt, S, suona);
      // la foschia rossastra; il rosso dall'alto respira piano, e cala un poco quando la ribalta fa i suoi scatti
      scene.fog.color.copy(NEBBIA).lerp(SCH, 0.05 + 0.08 * lum);
      var resp = 0.95 + 0.04 * Math.sin(t * 0.37) + (suona && S.tipo === 'drop' ? 0.08 * inv.colpi : 0) - (SF[0].buio > 0 && SF[1].buio > 0 ? 0.2 : 0);
      resp *= ROSSO.v;
      uLuce.value = resp * 1.8; rosso1.intensity = rosso2.intensity = 620 * resp; rosso3.intensity = 500 * resp;
      if (schermo) schermo.material = S.buco ? matBuco : matSch;

      regia(t, dt, S, o);
      var scossa = suona ? (Fx.cassa || 0) * (S.tipo === 'drop' ? 0.05 : 0.015) : 0;
      camera.position.copy(cam.p);
      _a.copy(cam.t).add(_b.set((Math.random() - 0.5) * scossa, (Math.random() - 0.5) * scossa, 0));
      camera.lookAt(_a);
      var asp = W / H, hf = 2 * Math.atan(18 / Math.max(10, cam.mm));
      // quadrato o verticale: si tagliano i lati, non si allarga in alto e in basso (si vedrebbero soffitto e muri)
      camera.aspect = asp; camera.fov = 2 * Math.atan(Math.tan(hf / 2) / Math.max(asp, 1.3)) * 180 / Math.PI; camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      // dove sta il buco dello schermo, in pixel del disegno 3D (l'origine in basso a sinistra, come gl_FragCoord)
      // anche coi video caricati (o il link in onda sullo schermo): sopra lo schermo i fasci non passano
      var sulVideo = !!S.buco || S.ripresa === 'video';
      BUCO_U.bu.value = sulVideo ? 1 : 0;
      if (sulVideo) {
        var bw = renderer.domElement.width, bh = renderer.domElement.height, bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
        angoli.forEach(function (a) { _b.copy(a).project(camera); var x = (_b.x + 1) / 2 * bw, y = (_b.y + 1) / 2 * bh; bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); });
        BUCO_U.rb.value.set(bx0, by0, bx1, by1);
      }
      anima(t, dt, S);
      renderer.shadowMap.needsUpdate = (fot & 1) === 0;
      renderer.render(scene, camera);
      E.vista = { W: W, H: H };

      o.save(); o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.filter = 'none';
      o.globalCompositeOperation = 'copy'; o.drawImage(renderer.domElement, 0, 0, W, H);
      o.globalCompositeOperation = 'source-over';
      // fuori dal buco dello schermo (se c'e' un video dietro, li' la tela resta trasparente)
      o.save();
      if (S.buco) { var R0 = E.rettSchermo(); o.beginPath(); o.rect(0, 0, W, H); o.rect(R0[0], R0[1], R0[2] - R0[0], R0[3] - R0[1]); o.clip('evenodd'); }
      // il bagliore: la luce si spande nella polvere (l'immagine piccola, sfocata, solo le parti chiare, sopra in "schiarisci")
      gx.globalCompositeOperation = 'copy'; gx.filter = 'none'; gx.drawImage(renderer.domElement, 0, 0, bag.width, bag.height);
      gx2.globalCompositeOperation = 'copy'; gx2.filter = 'blur(' + Math.round(bag.width / 70) + 'px) brightness(0.9) contrast(1.7)'; gx2.drawImage(bag, 0, 0);
      o.globalCompositeOperation = 'screen'; o.globalAlpha = 0.5; o.drawImage(bag2, 0, 0, W, H);
      o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1;
      // la vignetta
      var vg = o.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.36, W / 2, H / 2, Math.max(W, H) * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); o.fillStyle = vg; o.fillRect(0, 0, W, H);
      o.restore();
      // i passaggi: la dissolvenza e la frustata (come nella sala disegnata)
      if (diss) {
        var qd2 = (performance.now() - diss.t0) / diss.d;
        if (qd2 >= 1) diss = null; else { o.globalAlpha = Math.pow(1 - qd2, 1.4); o.drawImage(prec, 0, 0); o.globalAlpha = 1; }
      }
      if (frusta) {
        var qf = (performance.now() - frusta.t0) / frusta.d;
        if (qf >= 1) frusta = null;
        else { var fzz = Math.sin(qf * Math.PI), sp = W * 0.05 * fzz; pcx2.globalCompositeOperation = 'copy'; pcx2.drawImage(o.canvas, 0, 0); pcx2.globalCompositeOperation = 'source-over'; for (var f2 = 1; f2 <= 4; f2++) { o.globalAlpha = 0.22 * fzz; o.drawImage(prec, -frusta.dx * sp * f2 / 4, 0); } o.globalAlpha = 1; }
      }
      o.restore();
    };
    E.libera = function () { renderer.dispose(); renderer.forceContextLoss(); };
    return E;
  }

  /* ======================= LA SALA: 3D appena e' pronta, intanto quella disegnata ======================= */
  function crea() {
    var due = null, tre = null, forzata = 'auto';
    function d2() { if (!due && window.Sala) due = window.Sala.crea(); return due; }
    function ora() { return tre || d2(); }
    var E = { INQ: window.Sala ? window.Sala.INQ : INQ };
    E.inquadra = function (k) { forzata = k || 'auto'; var s = ora(); if (s) s.inquadra(k); };
    E.automatica = function () { var s = ora(); return s ? s.automatica() : true; };
    E.inquadraturaOra = function () { var s = ora(); return s ? s.inquadraturaOra() : null; };
    E.rettSchermo = function () { var s = ora(); return s ? s.rettSchermo() : null; };
    E.quadSchermo = function () { var s = ora(); return s && s.quadSchermo ? s.quadSchermo() : null; };
    E.disegna = function (o, scr, S) { var s = ora(); if (s) { s.disegna(o, scr, S); E.vista = s.vista; } };
    E.tre = function () { return !!tre; };
    E.libera = function () { morta = true; if (tre) tre.libera(); tre = null; };
    var morta = false;
    E.errore = null;
    carica().then(function (R) {
      if (morta) return;
      tre = motore(R);
      tre.inquadra(forzata);
      if (window.Sala3D.pronta) window.Sala3D.pronta();
    })['catch'](function (e) { E.errore = e; console.warn('sala 3D: resta quella disegnata', e); if (window.Sala3D.guasto) window.Sala3D.guasto(e); });
    return E;
  }

  window.Sala3D = { crea: crea, attiva: attiva, scarica: scarica, stato: stato, svuota: svuota, kbTotali: KB_TOT, INQ: INQ, pronta: null };
})();
