/* =========================================================
   GLI ALBERI E GLI ARBUSTI DELLA PIAZZA.
   Il legno: tronchi fatti di fasci che si torcono (come i fichi vecchi),
   rami che si dividono fino ai ramoscelli, radici che rompono la vasca e
   corrono per terra fino alla buca. Dentro ci passa qualcosa: un battito
   rosso che parte dall'occhio, segue le radici e sale nei rami.
   Le foglie: rametti disegnati una volta sola su una tela (quattro tipi),
   ritagliati, che si muovono col vento. Fra le foglie dei cespugli ci
   sono bacche che non sono bacche: ti guardano, e ogni tanto si chiudono.
   ========================================================= */
import * as T from 'three';

/* la tela dei rametti: rosso = quanto e' chiara, verde = nervatura, blu = fiore · alfa = il ritaglio */
function tela(hi) {
  const Q = hi ? 256 : 128, c = document.createElement('canvas'); c.width = Q * 4; c.height = Q; const f = c.getContext('2d'); let s = 71; const R = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296), Rr = (a, b) => a + R() * (b - a);
  const foglia = (x, y, a, l, w, lu, fiore = 0) => { f.save(); f.translate(x, y); f.rotate(a); const g = f.createLinearGradient(-w, 0, w, 0), v = Math.round(lu * 255), b = fiore ? 255 : 0; g.addColorStop(0, `rgb(${v * .62 | 0},0,${b})`); g.addColorStop(.48, `rgb(${v * .80 | 0},0,${b})`); g.addColorStop(.52, `rgb(${v},0,${b})`); g.addColorStop(1, `rgb(${v * .86 | 0},0,${b})`); f.fillStyle = g; f.beginPath(); f.moveTo(0, 0); f.bezierCurveTo(-w * 1.25, -l * .30, -w * .85, -l * .78, 0, -l); f.bezierCurveTo(w * .85, -l * .78, w * 1.25, -l * .30, 0, 0); f.fill();
    if (!fiore) { f.strokeStyle = `rgb(${v},190,0)`; f.lineWidth = Math.max(.7, w * .09); f.beginPath(); f.moveTo(0, 0); f.lineTo(0, -l * .92); f.stroke(); f.lineWidth *= .55; for (let k = 1; k < 5; k++) for (const q of [-1, 1]) { f.beginPath(); f.moveTo(0, -l * k * .18); f.quadraticCurveTo(q * w * .4, -l * (k * .18 + .10), q * w * .72, -l * (k * .18 + .15)); f.stroke(); } } f.restore(); };
  const stelo = (p, l) => { f.strokeStyle = 'rgb(70,40,0)'; f.lineWidth = l; f.lineCap = 'round'; f.beginPath(); f.moveTo(...p[0]); f.quadraticCurveTo(...p[1], ...p[2]); f.stroke(); };
  const cella = (i, fn) => { f.save(); f.beginPath(); f.rect(i * Q, 0, Q, Q); f.clip(); f.translate(i * Q + Q / 2, Q); f.scale(Q / 256, Q / 256); fn(); f.restore(); };
  // 0 · l'albero: un rametto con le foglie a punta
  cella(0, () => { stelo([[0, 0], [10, -110], [-6, -205]], 5); for (let k = 0; k < 13; k++) { const t = k / 12, y = -28 - t * 178, q = k % 2 ? 1 : -1; foglia(q * 4 + t * 2, y, q * (1.15 - t * .75) + Rr(-.16, .16), Rr(62, 84) * (1 - t * .25), Rr(15, 20), Rr(.55, 1)); } foglia(-6, -196, Rr(-.1, .1), 58, 15, .95); });
  // 1 · il bosso: fitto, foglie piccole e tonde
  cella(1, () => { for (const k of [-1, 0, 1]) stelo([[0, 0], [k * 20, -80], [k * 66, -165 - (k ? 0 : 45)]], 4); for (let k = 0; k < 92; k++) { const a = Rr(-1.05, 1.05), r = Math.pow(R(), .6) * 205 + 14; const x = Math.sin(a) * r * .66, y = -Math.cos(a) * r; if (Math.abs(x) > 112 || y < -222) continue; foglia(x, y, a + Rr(-.8, .8), Rr(26, 38), Rr(9, 13), Rr(.42, 1)); } });
  // 2 · le lame: erba alta, felce
  cella(2, () => { for (let k = 0; k < 19; k++) { const a = (k / 18 - .5) * 1.9 + Rr(-.05, .05), l = Rr(130, 236) * (1 - Math.abs(a) * .24), x1 = Math.sin(a) * l * .60, y1 = -Math.cos(a) * l, v = Rr(.45, 1) * 255 | 0; f.fillStyle = `rgb(${v},${v * .3 | 0},0)`; const mx = x1 * .30, my = y1 * .68, w = Rr(3.5, 6); f.beginPath(); f.moveTo(-w + k - 9, 0); f.quadraticCurveTo(mx - w, my, x1, y1); f.quadraticCurveTo(mx + w, my, w + k - 9, 0); f.fill(); } });
  // 3 · il rovo: gambi storti, spine, foglie rade e i fiori rossi
  cella(3, () => { for (const [a, b, x, y] of [[-30, -90, -70, -190], [24, -100, 40, -226], [44, -50, 100, -120], [-44, -40, -104, -96]]) { stelo([[0, 0], [a, b], [x, y]], 4.5); for (let k = 1; k < 9; k++) { const t = k / 9, X = 2 * (1 - t) * t * a + t * t * x, Y = 2 * (1 - t) * t * b + t * t * y, q = k % 2 ? 1 : -1; f.fillStyle = 'rgb(120,60,0)'; f.beginPath(); f.moveTo(X - 3, Y); f.lineTo(X + q * 13, Y - 7); f.lineTo(X + 3, Y - 4); f.fill(); if (k > 2) foglia(X, Y, q * Rr(.7, 1.4) + Math.atan2(x, -y), Rr(38, 54), Rr(13, 17), Rr(.4, .85)); } for (let j = 0; j < 15; j++) { const r = 24 - j * 1.4, an = j * 2.399; foglia(x * .93 + Math.cos(an) * r * .2, y * .93 + 8 + Math.sin(an) * r * .2, an, r * 1.15, r * .52, .30 + .7 * (j / 15), 1); } } });
  const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = hi ? 4 : 1; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t;
}

export function creaVerde({ g, L, hi, buca, muro, vieta }) {
  const U = L.U; U.uRami = { value: tela(hi) }; U.uBattito = { value: 0 };
  let s = 90210; const R = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296), Rr = (a, b) => a + R() * (b - a), scegli = a => a[R() * a.length | 0];
  const P = [], N = [], A = [], I = [], F = [];   // il legno: A = [quanto e' lontano dall'occhio seguendo il legno, giro, raggio, seme]
  const c = new T.Vector3(), a1 = new T.Vector3(), a2 = new T.Vector3(), n1 = new T.Vector3();
  /* un pezzo di legno che segue dei punti. lob: quanto si vedono i fasci, tor: quanto si torcono */
  function legno(pt, r0, r1, lati, seg, { lob = 0, tor = 0, d0 = 0, base = 0, piatto = 1 } = {}) {
    const cu = new T.CatmullRomCurve3(pt.map(p => new T.Vector3(...p))), fr = cu.computeFrenetFrames(seg, false), b = P.length / 3, se = R(), lu = cu.getLength(), W = lati + 1;
    for (let i = 0; i <= seg; i++) { const t = i / seg; cu.getPoint(t, c); const rr = r0 + (r1 - r0) * Math.pow(t, .82) + base * Math.pow(Math.max(0, 1 - t * 5), 2); for (let j = 0; j <= lati; j++) { const q = j / lati * 6.28319, w = q + t * tor, l = 1 + lob * (.62 * Math.cos(3 * w + se * 9) + .38 * Math.cos(5 * w - t * tor * 1.4 + se * 5)) * (1 - t * .5), k = Math.cos(q) * rr * l, h = Math.sin(q) * rr * l; const n = fr.normals[i], m = fr.binormals[i]; P.push(c.x + n.x * k + m.x * h, c.y + (n.y * k + m.y * h) * piatto, c.z + n.z * k + m.z * h); A.push(d0 + t * lu, j / lati, rr, se); if (i < seg && j < lati) { const o = b + i * W + j; I.push(o, o + W, o + W + 1, o, o + W + 1, o + 1); } } }
    // le normali, guardando i vicini (la cucitura non si vede)
    const V = (i, j, o) => { const k = (b + i * W + (j + lati) % lati) * 3; return o.set(P[k], P[k + 1], P[k + 2]); };
    for (let i = 0; i <= seg; i++) for (let j = 0; j <= lati; j++) { a1.copy(V(i, j + 1, c)).sub(V(i, j - 1, n1)); a2.copy(V(Math.min(seg, i + 1), j, c)).sub(V(Math.max(0, i - 1), j, n1)); n1.crossVectors(a2, a1).normalize(); N.push(n1.x, n1.y, n1.z); }
    return cu;
  }
  /* un rametto di foglie: dove, quanto grande, verso dove cresce, quale (0-3; 4 = l'occhio), tinta, ombra */
  const ramo2 = (p, sz, d, che, tin, ao = 1, ve = 1) => vieta && vieta(p[0], p[1], p[2]) || F.push(p[0], p[1], p[2], sz, d[0], d[1], d[2], che, tin, ao, R(), ve);
  const occhi = (p, sz) => F.push(p[0], p[1], p[2], sz, 0, 1, 0, 4, 0, 1, R(), .2);

  /* ---------------- l'albero ---------------- */
  function albero(x, z, h, pende, dirB, tin = 0) {
    const d0 = Math.hypot(x - buca.x, z - buca.z) * 1.15, cima = [];
    const cresci = (p, d, l, r, n, dd) => {
      const q = [p]; let a = p, v = d; const M = n > 2 ? 4 : 3; for (let i = 1; i <= M; i++) { v = [v[0] + Rr(-.30, .30), v[1] + Rr(-.16, .14) - (n < 2 ? .10 : 0), v[2] + Rr(-.30, .30)]; const k = l / M / Math.hypot(...v); a = [a[0] + v[0] * k, a[1] + v[1] * k, a[2] + v[2] * k]; q.push(a); }
      const r1 = r * (n ? .58 : .12); legno(q, r, r1, n > 3 ? (hi ? 12 : 8) : n > 2 ? (hi ? 7 : 5) : n > 1 ? (hi ? 5 : 4) : 3, n > 3 ? (hi ? 16 : 9) : n > 2 ? (hi ? 8 : 5) : hi ? 5 : 3, { lob: n > 3 ? .24 : n > 2 ? .15 : 0, tor: n > 3 ? 3.4 : 2, d0: dd, base: n > 3 ? r * .75 : 0 });
      if (n < 2) cima.push([a, v, n]); if (!n) return; const m = n > 3 ? 4 : n > 2 ? 3 : 2 + (R() < (hi ? .5 : .2) ? 1 : 0), g0 = R() * 6.28;
      for (let i = 0; i < m; i++) { const w = g0 + i / m * 6.28 + Rr(-.4, .4), ap = n > 3 ? Rr(.75, 1.15) : Rr(.55, 1.0), b = i && n < 4 && R() < .45 ? q[q.length - 2] : a; cresci(b, [v[0] * .7 + Math.cos(w) * ap, Math.max(.10, v[1] * .7 + Rr(-.08, .30)), v[2] * .7 + Math.sin(w) * ap], l * Rr(.60, .80), r1 * Rr(.62, .86), n - 1, dd + l); }
    };
    const R0 = h * .046; cresci([x, .1, z], [Math.cos(dirB) * pende, 1, Math.sin(dirB) * pende], h * .40, R0, hi ? 4 : 4, d0);
    // le radici: sei attorno alla vasca, e due lunghe che vanno all'occhio
    for (let i = 0; i < 7; i++) { const a = i * .8976 + Rr(-.2, .2), l = R0 * Rr(3.6, 5.2); legno([[x + Math.cos(a) * R0 * .4, h * .10, z + Math.sin(a) * R0 * .4], [x + Math.cos(a) * R0 * 1.25, .52, z + Math.sin(a) * R0 * 1.25], [x + Math.cos(a + .15) * l * .62, .24, z + Math.sin(a + .15) * l * .62], [x + Math.cos(a + .08) * l, .10, z + Math.sin(a + .08) * l]], R0 * .52, .05, hi ? 6 : 4, hi ? 7 : 5, { d0: d0 - 1.5 }); }
    for (const [cp, v, n] of cima) { const m = n ? (hi ? 4 : 2) : hi ? 9 : 5; for (let k = 0; k < m; k++) { const t = Rr(-.85, .20), d = [v[0] + Rr(-.9, .9), v[1] + Rr(-.75, .55), v[2] + Rr(-.9, .9)], l = Math.hypot(...d); ramo2([cp[0] + v[0] * t + Rr(-.42, .42), cp[1] + v[1] * t + Rr(-.34, .34), cp[2] + v[2] * t + Rr(-.42, .42)], Rr(.40, .72) * (hi ? 1 : 1.5), d.map(q => q / l), 0, tin + Rr(-.12, .12), Rr(.55, 1), 1); } }
    muro && muro(x - R0 * 1.5, z - R0 * 1.5, x + R0 * 1.5, z + R0 * 1.5, 0, 4, 'albero');
  }
  /* le radici lunghe: dalla vasca alla buca, a pelo di terra */
  function radice(x, z, piega = 0) {
    const dx = buca.x - x, dz = buca.z - z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, fine = l - buca.r - .1, p = []; const n = 8; for (let i = 0; i <= n; i++) { const t = i / n, q = Math.sin(t * 3.1416) * piega + Math.sin(t * 11 + x) * .22 * (t > .05 && t < .95 ? 1 : 0); p.push([x + ux * fine * t - uz * q, i === n ? .30 : (i % 2 ? .05 : .11) + (t < .1 ? .3 * (1 - t * 10) : 0), z + uz * fine * t + ux * q]); }
    p.push([buca.x - ux * (buca.r - .35), -.25, buca.z - uz * (buca.r - .35)], [buca.x - ux * (buca.r - .1), -2.4, buca.z - uz * (buca.r - .1)]); p.reverse(); legno(p, .11, .20, hi ? 6 : 4, hi ? 34 : 18, { d0: 0, piatto: .8 });
  }
  /* ---------------- gli arbusti ---------------- */
  /* tosato: una forma piena (sfera, dado, onda) fatta di bosso; selvatico: gambi e foglie che scappano */
  function tosato(x, y, z, rx, ry, rz, n, tin = 0, occ = 0) {
    n = Math.round(n * (hi ? 1 : .55)); for (let i = 0; i < n; i++) { const k = (i + .5) / n, v = 1 - k * 1.35, r = Math.sqrt(Math.max(0, 1 - v * v)), a = i * 2.39996, d = [Math.cos(a) * r, v, Math.sin(a) * r]; const q = [x + d[0] * rx, y + Math.max(.04, d[1] * ry), z + d[2] * rz], l = Math.hypot(d[0] / rx, d[1] / ry, d[2] / rz); const nn = [d[0] / rx / l + Rr(-.28, .28), d[1] / ry / l + Rr(.0, .45), d[2] / rz / l + Rr(-.28, .28)], m = Math.hypot(...nn), sz = Math.min(rx, rz, ry) * Rr(.42, .60) * (hi ? 1 : 1.3); ramo2([q[0] - nn[0] / m * sz * .62, q[1] - nn[1] / m * sz * .5, q[2] - nn[2] / m * sz * .62], sz, nn.map(e => e / m), 1, tin + Rr(-.10, .10), .30 + .70 * Math.min(1, Math.max(0, (d[1] + .55) / 1.2)), .35); }
    for (let i = 0; i < occ; i++) { const a = R() * 6.283, v = Rr(.05, .75), r = Math.sqrt(1 - v * v); occhi([x + Math.cos(a) * r * rx * 1.10, y + v * ry * 1.10, z + Math.sin(a) * r * rz * 1.10], Rr(.055, .085)); }
  }
  function selvatico(x, y, z, s, che, tin = 0, occ = 0) {
    const n = Math.round((hi ? 20 : 11) * (.7 + s * .4)); for (let i = 0; i < n; i++) { const a = i * 2.39996 + Rr(-.3, .3), k = i / n, su = 1 - k * .85, l = Math.hypot(1, su * 1.3), d = [Math.cos(a) / l, su * 1.3 / l, Math.sin(a) / l]; const r = s * .22 * Math.sqrt(k); ramo2([x + Math.cos(a) * r, y - .03, z + Math.sin(a) * r], s * Rr(.72, 1.1), d, che, tin + Rr(-.12, .12), .45 + .5 * su, 1); if (che !== 2 && i % 2) ramo2([x + d[0] * s * .42, y + d[1] * s * .42, z + d[2] * s * .42], s * Rr(.5, .75), [d[0] + Rr(-.4, .4), d[1] + .2, d[2] + Rr(-.4, .4)], che, tin, .85, 1); }
    if (che === 3) for (let i = 0; i < 4; i++) { const a = i * 1.57 + R(); legno([[x, y, z], [x + Math.cos(a) * s * .3, y + s * .5, z + Math.sin(a) * s * .3], [x + Math.cos(a) * s * .8, y + s * Rr(.5, .9), z + Math.sin(a) * s * .8]], .028, .008, 3, 4, { d0: 40 }); }
    for (let i = 0; i < occ; i++) { const a = R() * 6.283, q = Rr(.35, .8) * s; occhi([x + Math.cos(a) * q * .8, y + Rr(.35, .8) * s, z + Math.sin(a) * q * .8], Rr(.05, .075)); }
  }
  /* il rampicante: cade dal muro a festoni. nx,nz la normale del muro, la: quanto e' largo, y: da dove, giu: quanto scende */
  function edera(x, y, z, nx, nz, la, giu, tin = 0) {
    const tx = nz, tz = -nx, n = Math.round(la * (hi ? 1.7 : 1)); for (let i = 0; i <= n; i++) { const u = (i / n - .5) * la + Rr(-.2, .2), l = giu * (.35 + .65 * Math.pow(R(), .7)) * (1 - .5 * Math.pow(Math.abs(i / n - .5) * 2, 2)), m = Math.max(2, Math.round(l / (hi ? .62 : .95))); for (let k = 0; k < m; k++) { const yy = y - k / m * l + Rr(-.1, .1); ramo2([x + tx * (u + Rr(-.14, .14)) + nx * .06, yy, z + tz * (u + Rr(-.14, .14)) + nz * .06], Rr(.62, .95) * (hi ? 1 : 1.35), [nx * .55 + tx * Rr(-.4, .4), -.8, nz * .55 + tz * Rr(-.4, .4)], R() < .8 ? 1 : 0, tin + Rr(-.12, .12), Rr(.5, .95), .5); } }
  }

  function chiudi() {
    {
      const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('aA', new T.Float32BufferAttribute(A, 4)); G.setIndex(P.length / 3 > 65535 ? new T.Uint32BufferAttribute(I, 1) : new T.Uint16BufferAttribute(I, 1));
      const m = new T.Mesh(G, L.mat('legno', 'attribute vec4 aA; varying vec3 vP,vN; varying vec4 vA; void main(){vP=position;vN=normal;vA=aA;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', /* glsl */`
        uniform float uBattito; varying vec3 vP,vN; varying vec4 vA;
        void main(){
          vec3 n=normalize(vN),V=normalize(vP-uCam);float gi=vA.y,lu=vA.x,q=max(1.,floor(vA.z*22.)),dist=distance(vP,uCam);
          // la corteccia: solchi lunghi che seguono il legno e si incrociano
          float so=texture2D(uGrana,vec2(gi*q*.32+vA.w,lu*.11)).r,s2=texture2D(uGrana,vec2(gi*q*.9+vA.w*3.,lu*.34)).g,cr=abs(texture2D(uGrana,vec2(gi*q*.24+vA.w*7.,lu*.075)).b-.5);
          float fo=smoothstep(.0,.075,cr);n=normalize(n+(vec3(dFdx(so),dFdy(so),0.)*0.));
          vec3 al=mix(vec3(.016,.012,.012),vec3(.150,.118,.098),so*.75+s2*.5)*(.30+.75*fo);al=mix(al,vec3(.055,.095,.072)*(.5+s2),smoothstep(.25,.85,n.y+so*.5-.25)*.55*step(vA.z,3.));
          vec3 lz=neon(vP,n)*(.80+.20*n.y)+cielo(n)*1.5;vec3 c=al*lz*1.9;float fr=pw(1.-max(0.,-dot(V,n)),3.);c+=(coloreAria(reflect(V,n))*1.3+vec3(.030,.075,.080)*(.4+.6*max(0.,n.y)))*fr*(.4+.8*so);
          // il battito: parte dall'occhio, corre nelle radici, sale nel tronco e si perde nei rami
          float on=fract(lu*.026-uT*.115),on2=pw(1.-on,9.)+.25*pw(1.-fract(on+.12),14.),ve=smoothstep(.030,.004,cr)*smoothstep(.62,.30,abs(so-.5)*2.+.1);
          c+=vec3(1.5,.115,.045)*ve*(on2*(1.+uBattito)+.05)*exp(-lu*.045)*2.0*smoothstep(60.,10.,dist);c+=vec3(.55,.035,.015)*on2*exp(-lu*.06)*.10*(.3+s2);
          gl_FragColor=vec4(aria(c,vP),1.);
        }`)); m.matrixAutoUpdate = false; m.raycast = () => { }; m.layers.enable(1); g.add(m);
    }
    {
      const n = F.length / 12, G = new T.InstancedBufferGeometry(), S = hi ? 2 : 1, vp = [], ix = []; for (let i = 0; i <= S; i++) { vp.push(-.5, i / S, 0, .5, i / S, 0); if (i < S) ix.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); } G.setAttribute('position', new T.Float32BufferAttribute(vp, 3)); G.setIndex(ix);
      const B = new T.InstancedInterleavedBuffer(new Float32Array(F), 12); G.setAttribute('aP', new T.InterleavedBufferAttribute(B, 4, 0)); G.setAttribute('aD', new T.InterleavedBufferAttribute(B, 4, 4)); G.setAttribute('aT', new T.InterleavedBufferAttribute(B, 4, 8)); G.instanceCount = n;
      const m = new T.Mesh(G, L.mat('foglie', /* glsl */`attribute vec4 aP,aD,aT; varying vec3 vP,vN; varying vec4 vT; varying vec2 vU; uniform vec3 uCam; uniform float uT;
        void main(){
          vec3 d=normalize(aD.xyz),v=normalize(uCam-aP.xyz),p;vT=vec4(aD.w,aT.xyz);vU=vec2(position.x+.5,position.y);
          if(aD.w>3.5){vec3 r=normalize(cross(vec3(0.,1.,0.),v)),u=cross(v,r);p=aP.xyz+(r*position.x+u*(position.y-.5))*aP.w*2.;p.y+=.02*sin(uT*1.1+aP.x*3.);vN=v;}
          else{
            float a=aT.z*6.283;vec3 k=abs(d.y)>.95?vec3(1.,0.,0.):vec3(0.,1.,0.),r=normalize(cross(d,k)),f=cross(r,d);r=r*cos(a)+f*sin(a);
            // di taglio non si vedrebbe: ogni rametto si gira un poco verso chi guarda
            vec3 w=normalize(cross(d,v)+r*.75);f=cross(w,d);float y=position.y;
            float ve=(sin(uT*1.35+aP.x*.7+aP.z*.9)+.5*sin(uT*3.1+aP.x*2.1+aT.z*9.))*.055*aT.w;
            p=aP.xyz+(w*position.x+d*y+f*(y*y*.16*(aT.z-.3)))*aP.w+vec3(ve,-.02*abs(ve),ve*.7)*(.35+y*aP.w);vN=normalize(d*.75+f*.55+vec3(0.,.35,0.));
          }
          vP=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, /* glsl */`
        uniform sampler2D uRami; varying vec3 vP,vN; varying vec4 vT; varying vec2 vU;
        void main(){
          vec3 V=normalize(vP-uCam);
          if(vT.x>3.5){   // la bacca che guarda
            vec2 q=(vU-.5)*2.;float r=length(q);if(r>1.)discard;vec3 n=vec3(q,sqrt(1.-r*r));float se=vT.w,ba=step(.965,fract(uT*.11+se*7.3)),sg=.16*sin(uT*.6+se*40.);vec2 i=q-vec2(sg,-.05+.10*sin(uT*.43+se*20.));float ri=length(i);
            vec3 c=mix(vec3(.74,.66,.54),vec3(.42,.10,.06),smoothstep(.55,1.,r));c=mix(c,mix(vec3(.90,.52,.08),vec3(.30,.05,.02),smoothstep(.18,.50,ri)),smoothstep(.54,.49,ri));c*=smoothstep(.17,.23,ri);c=mix(c,vec3(.10,.020,.018),max(ba,smoothstep(.62,.70,abs(q.y))));
            c*=(neon(vP,vec3(0.,1.,0.))*1.1+cielo(vec3(0.,1.,0.))*3.+.05)*(.45+.6*n.y+.3*n.z);c+=vec3(.8)*smoothstep(.16,.05,length(q-vec2(-.26,.32)))*(1.-ba);gl_FragColor=vec4(aria(c,vP),1.);return;}
          vec4 t=texture2D(uRami,vec2((vT.x+.006+vU.x*.988)*.25,vU.y));float a=(t.a-.42)/max(fwidth(t.a),.0008)+.5;if(a<.5)discard;t.rgb/=max(t.a,.25);
          vec3 n=normalize(vN);float k=vT.y,g=texture2D(uGrana,vP.xz*.21+vP.y*.13).r;
          // la tinta: 0 rosso sangue · 1 verde petrolio · in mezzo il vino
          vec3 al=mix(mix(vec3(.205,.012,.014),vec3(.085,.010,.018),vT.w),vec3(.024,.080,.062),smoothstep(.25,.75,k));al=mix(al,al.brg*vec3(1.,.9,.8)+vec3(.05,.03,0.),.12*g);al=mix(al,vec3(.86,.62,.44)*.42,t.g*.28);if(t.b>.5)al=mix(vec3(.62,.030,.028),vec3(.80,.62,.48),step(.62,vT.w))*(.35+t.r);
          al*=.28+.95*t.r;vec3 lz=neon(vP,n)*1.05+cielo(n)*1.9;float tr=pw(max(0.,dot(V,normalize(vec3(vP.x,-6.,vP.z)-vP)*-1.)),1.);
          vec3 c=al*lz*2.1*vT.z;c+=al*neon(vP,-n)*.75*vT.z;                                    // la luce che passa attraverso la foglia
          float fr=pw(1.-abs(dot(V,n)),2.5);c+=vec3(.026,.070,.076)*fr*t.r*vT.z*(1.-.5*t.b)+uLampo*vec3(.10,.13,.14)*t.r;
          gl_FragColor=vec4(aria(c,vP),1.);
        }`, { side: T.DoubleSide })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.raycast = () => { }; m.layers.enable(1); g.add(m);
    }
    const tri = I.length / 3 + F.length / 12 * (hi ? 4 : 2); P.length = N.length = A.length = I.length = F.length = 0; return tri;
  }
  void scegli; return { albero, radice, tosato, selvatico, edera, legno, chiudi };
}
