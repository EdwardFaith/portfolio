// 1 · LA FOTO: la testa 3D di audio/faccia vista di fronte, in piu' strati (colore piatto, normali, profondita', bulbi, palpebre).
// Serve il sito acceso su http://localhost:8123 e Playwright.   node tools/cielo-charles/fotografa.cjs CARTELLA   poi colora.py
const { chromium } = require('playwright'), fs = require('fs'); const D = (process.argv[2] || '.').replace(/\/?$/, '/'); fs.mkdirSync(D, { recursive: true });
(async () => { const W = 960, H = 1120; const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', e => console.log(e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()));
await p.addInitScript(() => localStorage.setItem('eb.consenso.v1', JSON.stringify({ youtube: false, immagini: true, quando: Date.now() })));
await p.goto('http://localhost:8123/audio/prova-faccia.html?novhs&nopan&fermo&passo=.03&d=' + (process.argv[3] || .74) + '&cy=' + (process.argv[4] || '.012') + '&pitch=' + (process.argv[5] || '-.10')); await p.waitForFunction(() => window.pronto, null, { timeout: 100000 });
await p.evaluate(async () => { window.T3 = await import('three'); for (let i = 0; i < 40; i++) fotogramma(); });
const scatti = await p.evaluate(async () => { const T = T3, P = palco, f = faccia(), out = {}; const NOMI = (await import('./faccia/faccia.js')).NOMI; const zero = () => { const o = {}; NOMI.forEach(n => o[n] = 0); return o; };
  const foto = n => { P.r.render(P.scena, P.cam); out[n] = P.r.domElement.toDataURL('image/png'); };
  P.r.toneMapping = T.NoToneMapping; P.r.shadowMap.enabled = false; P.scena.traverse(o => { if (o.isLight) o.intensity = 0; });
  const h = new T.HemisphereLight(0xffffff, 0x9a9a9a, 2.4), d = new T.DirectionalLight(0xffffff, .9); d.position.set(0, .4, 1); P.scena.add(h, d); P.r.setClearColor(0x000000, 1);
  const eOcchio = o => { let q = o; while (q) { if (f.occhi.indexOf(q) >= 0) return true; q = q.parent; } return false; };
  const maschera = () => { const salva = []; const bi = new T.MeshBasicMaterial({ color: 0x00ff00 }); f.gruppo.traverse(o => { if (o.isMesh) { salva.push([o, o.material, o.visible]); if (eOcchio(o)) o.material = bi; else if ([].concat(o.material).every(m => m.transparent)) o.visible = false; } }); return () => salva.forEach(([o, m, v]) => { o.material = m; o.visible = v; }); };
  for (const [n, bl] of [['c0', 0], ['c1', .34], ['c2', .67], ['c3', 1]]) { const w = zero(); w.eyeBlinkLeft = w.eyeBlinkRight = bl; f.metti(w); foto(n); const via = maschera(); foto('m' + n[1]); via(); }
  f.metti(zero()); P.scena.overrideMaterial = new T.MeshNormalMaterial({ side: T.DoubleSide }); foto('n');
  const dm = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: '#include <common>\n#include <morphtarget_pars_vertex>\nvarying float z;void main(){#include <begin_vertex>\n#include <morphtarget_vertex>\nvec4 m=modelViewMatrix*vec4(transformed,1.);z=-m.z;gl_Position=projectionMatrix*m;}'.replace('main(){', 'main(){\n'), fragmentShader: 'varying float z;void main(){gl_FragColor=vec4(vec3(clamp((.86-z)/.30,0.,1.)),1.);}' }); P.scena.overrideMaterial = dm; foto('d'); P.scena.overrideMaterial = null;
  out.occhi = JSON.stringify(f.occhi.map(o => { const v = o.getWorldPosition(new T.Vector3()).project(P.cam); return [v.x, v.y]; })); return out; });
delete scatti.occhi; for (const k in scatti) fs.writeFileSync(D + k + '.png', Buffer.from(scatti[k].split(',')[1], 'base64')); await b.close(); })();
