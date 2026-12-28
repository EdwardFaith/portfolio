/* =========================================================
   I MANIFESTI DELLA PIAZZA — ognuno porta in un pezzo del sito.
   Una tela sola per tutti (un disegno solo). Dentro ci sono le opere
   vere (kaoss3d/opere): arrivano dopo, la carta nel frattempo c'e' gia'.
   ========================================================= */
import * as T from 'three';

const CARTELLA = new URL('../opere/', import.meta.url).href, SITO = new URL('../../', import.meta.url).href;
/* id, titolo, sotto, opera, dove: pagina (href) o stanza (fn dentro ctx). taglio: quale pezzo dell'opera (0-1) */
export const MANIFESTI = [
  { id: 'sito', t: 'IL SITO', s: 'tutto in una pagina sola', o: '9', href: 'sito.html', x: .22 },
  { id: '2d', t: 'IL MUSEO', s: 'da camminare · sito 2D', o: '5', href: 'museo.html', x: .3 },
  { id: 'liminal', t: 'LIMINAL.EXE', s: 'non chiudere gli occhi, ED', o: '14', href: 'index.html' },
  { id: 'desktop', t: 'IL DESKTOP', s: 'i file dell\'artista', o: '4', href: 'desktop/index.html', x: .4 },
  { id: 'live', t: 'IN DIRETTA', s: 'radio kaoss · la stanza del live', o: '10', fn: c => c.alLive && c.alLive() },
  { id: 'godkiller', t: 'GODKILLER', s: 'la fornace', o: '3', href: 'godkiller-fornace/fornace.html' },
  { id: 'lucidus', t: 'LUCIDUS', s: 'la luce è un diritto', o: 'impegno', fn: c => c.entra('gioco2'), x: .55 },
  { id: 'fanciullo', t: 'IL FANCIULLO', s: 'vuoi giocare?', o: '11', fn: c => c.entra('gioco1') },
  { id: 'spedizione', t: 'SPEDIZIONE', s: 'memorie del cosmo · il gioco', o: '6', href: 'cosmo/index.html', x: .45 },
  { id: 'conigli', t: 'ANCHE I CONIGLI', s: 'hanno le ali', o: '12', href: 'subconscio/index.html', y: .1 },
  { id: 'occhio', t: 'PUNKMAN', s: 'gli occhi con la cresta · porta 03', o: 'simboli', fn: c => c.entra('gioco3'), x: .72 },
  { id: 'spiaggia', t: 'LA SPIAGGIA', s: 'porta 01', o: '13', href: 'spiaggia/index.html', x: .36 },
  { id: 'audio', t: 'MONTATORE.EXE', s: 'suona con le mani', o: 'whisky', href: 'audio/index.html', y: .1 },
  { id: 'metro', t: 'LA METRO', s: 'il treno passa sempre', o: 'pasaggio', fn: c => c.metro && c.metro(null), x: .6 },
  { id: 'fuori', t: 'IL MONDO FUORI', s: 'si esce dal vault dell\'hotel', o: '15', fn: c => c.entra('codice'), x: .8 }
];
const COL = 5, RIG = 3, W0 = 408, H0 = 612;

export function creaManifesti({ g, L, hi, ctx, vicino, interact, posti, say }) {
  const K = hi ? 1 : .6, w = Math.round(W0 * K), h = Math.round(H0 * K), c = document.createElement('canvas'); c.width = w * COL; c.height = h * RIG; const f = c.getContext('2d');
  let s = 9; const R = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296), FT = '"Arial Narrow",Impact,"Helvetica Neue",Arial,sans-serif';
  function dipingi(i, img) {
    const M = MANIFESTI[i], scuro = i % 3 === 0, rosso = i % 3 === 1; f.save(); f.beginPath(); f.rect(i % COL * w, (i / COL | 0) * h, w, h); f.clip(); f.translate(i % COL * w, (i / COL | 0) * h); f.scale(K, K); s = 90 + i * 77;
    f.fillStyle = scuro ? '#100c0b' : rosso ? '#7c0f0b' : '#cdbf9f'; f.fillRect(0, 0, W0, H0); const ink = scuro ? '#e6dcc4' : rosso ? '#f0e4c8' : '#120e0c', sg = scuro ? '#c8231a' : rosso ? '#100c0b' : '#a4150f';
    const y0 = 26, hh = 426; f.fillStyle = '#080606'; f.fillRect(22, y0, W0 - 44, hh);
    if (img) { const A = (W0 - 44) / hh, a = img.width / img.height; let sw = img.width, sh = img.height; if (a > A) sw = sh * A; else sh = sw / A; f.drawImage(img, (img.width - sw) * (M.x ?? .5), (img.height - sh) * (M.y ?? .5), sw, sh, 22, y0, W0 - 44, hh); }
    else { f.strokeStyle = sg; f.lineWidth = 5; for (let k = 0; k < 9; k++) { f.beginPath(); f.arc(W0 / 2, y0 + hh / 2, 20 + k * 24, 0, 7); f.stroke(); } }
    f.textAlign = 'center'; f.textBaseline = 'alphabetic'; f.fillStyle = ink; let d = 92; do { f.font = `900 ${d}px ${FT}`; d -= 3; } while (f.measureText(M.t).width > W0 - 40 && d > 20); f.fillText(M.t, W0 / 2, 536);
    f.fillStyle = sg; f.fillRect(22, 552, W0 - 44, 4); d = 27; do { f.font = `700 ${d}px ${FT}`; d--; } while (f.measureText(M.s).width > W0 - 48 && d > 10); f.fillText(M.s, W0 / 2, 587);
    // la vita che ha fatto: sporco e colature
    for (let k = 0; k < 420; k++) { f.fillStyle = R() > .5 ? `rgba(12,8,6,${R() * .22})` : `rgba(235,224,200,${R() * .09})`; f.fillRect(R() * W0, R() * H0, R() * 26, R() * 4); } 
    for (let k = 0; k < 5; k++) { const x = R() * W0, l = 80 + R() * 300, q = f.createLinearGradient(0, 0, 0, l); q.addColorStop(0, 'rgba(18,10,8,.5)'); q.addColorStop(1, 'rgba(18,10,8,0)'); f.fillStyle = q; f.fillRect(x, 0, 3 + R() * 9, l); }
    f.restore();
  }
  MANIFESTI.forEach((_, i) => dipingi(i)); const tex = new T.CanvasTexture(c); tex.colorSpace = T.NoColorSpace; tex.anisotropy = hi ? 8 : 2; tex.generateMipmaps = true;
  (async () => { for (let i = 0; i < MANIFESTI.length; i++) { const im = new Image(); im.src = `${CARTELLA}telefono/${MANIFESTI[i].o}.webp`; try { await im.decode(); dipingi(i, im); } catch (e) { } if (i % 5 === 4) tex.needsUpdate = true; } })();

  /* posti: [quale, x, y, z, nx, nz, larghezza, storto, solo per bellezza] */
  const p = [], n = [], u = [], ix = [], tocco = new T.MeshBasicMaterial({ visible: false }), N = 1;
  posti.forEach(([k, x, y, z, nx, nz, la, st = 0, muto = 0, dx = 0], j) => {
    const al = la * H0 / W0, tx = nz, tz = -nx, c1 = Math.cos(st), s1 = Math.sin(st), b = p.length / 3, cx = k % COL, cy = k / COL | 0;
    for (let a = 0; a <= N; a++) for (let e = 0; e <= N; e++) { const U = a / N, V = e / N, X = (U - .5) * la, Y = (V - .5) * al, q = X * c1 - Y * s1, r = X * s1 + Y * c1, on = 0; p.push(x + tx * q + nx * on, y + r, z + tz * q + nz * on); n.push(nx, 0, nz); u.push((cx + .004 + U * .992) / COL, 1 - (cy + 1 - (.004 + V * .992)) / RIG, U, V); if (a < N && e < N) { const o = b + a * (N + 1) + e; ix.push(o, o + N + 1, o + N + 2, o, o + N + 2, o + 1); } }
    if (muto) return; const M = MANIFESTI[k], m = new T.Mesh(new T.PlaneGeometry(la, al), tocco); m.position.set(x + nx * .04, y, z + nz * .04); m.rotation.y = Math.atan2(nx, nz); g.add(m);
    interact.push({ mesh: m, label: 'il manifesto · ' + M.t.toLowerCase() + ' · ' + M.s, view: vicino(x, z, nx, nz, y), action: () => { if (M.fn) return M.fn(ctx); say(M.t.toLowerCase() + '…'); setTimeout(() => { location.href = SITO + M.href; }, 350); } });
  });
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G.setAttribute('aU', new T.Float32BufferAttribute(u, 4)); G.setIndex(ix); L.U.uMan = { value: tex };
  const m = new T.Mesh(G, L.mat('manifesti', 'attribute vec4 aU; varying vec4 vU; varying vec3 vP,vN; void main(){vU=aU;vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', /* glsl */`
    uniform sampler2D uMan; varying vec4 vU; varying vec3 vP,vN;
    void main(){
      // una lastra di vetro accesa da dietro: la lampada e' stanca, ognuna sfarfalla quando le pare
      vec2 b=min(vU.zw,1.-vU.zw);float id=floor(vP.x*.21+.5)*3.1+floor(vP.z*.21+.5),h=h1(id+4.),gu=step(.72,h1(floor(uT*.28+h*9.)+id)),fl=(1.-gu*.62*step(.42,h1(floor(uT*13.)+id*3.)))*(.94+.06*sin(uT*37.+h*40.));
      float g=texture2D(uGrana,vP.xy*.9+vP.z*.7).r,g2=texture2D(uGrana,vec2(vU.z*1.3+h*5.,vU.w*.12)).g;
      vec3 t=texture2D(uMan,vU.xy).rgb;t*=t;vec3 n=normalize(vN),V=normalize(vP-uCam);float d=distance(vP,uCam),neon1=.62+.38*exp(-pow((vU.w-.74)*2.6,2.))+.25*exp(-pow((vU.w-.18)*4.,2.));
      vec3 c=t*neon1*fl*vec3(1.,.92,.82)*(.62+.38*smoothstep(.30,.60,g2))*.72*smoothstep(0.,.05,b.x)*smoothstep(0.,.035,b.y);
      vec3 r=reflect(V,n);float fr=pw(1.-max(0.,-dot(V,n)),4.);c+=(coloreAria(r)*1.2+luceQui(vP.xz+r.xz*4.).rgb*.25)*(.03+fr*.7)*(.5+g);c+=vec3(.012,.010,.010)*g;
      gl_FragColor=vec4(limpida(c,vP),1.);}`, { side: T.DoubleSide })); m.matrixAutoUpdate = false; m.raycast = () => { }; m.layers.enable(1); g.add(m); return m;
}
