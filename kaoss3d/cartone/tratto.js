/* =========================================================
   IL TRATTO — un cartone animato del 1963, ma ci si cammina dentro.
   Niente luci vere, niente materiali veri. Tre cose:
     FOGLIO      dove si costruisce: scatole, torniti, sagome ritagliate.
                 Ogni faccia ha un colore piatto e un NUMERO. Tutto finisce
                 in un pezzo solo: una stanza sono tre o quattro disegni.
     GUAZZO      la materia: tre toni netti, il tondo di luce delle lampade
                 col bordo a pennello, l'ombra di sbieco come un ritaglio.
     INCHIOSTRO  l'ultimo passaggio: dove due numeri diversi si toccano
                 passa la penna. Grossa e fine, trema otto volte al secondo,
                 e il colore non ci sta mai esatto dentro: e' stampato male,
                 come allora. Sul nero il segno e' bianco: come il bambino.
   Il numero viaggia nell'alfa del colore. 1 = "e' gia' disegnato, non
   toccarlo" (il bambino, le scritte).
   ========================================================= */
import * as T from 'three';
const { PI, sin, cos, min, max, abs, hypot, sqrt, round } = Math;
export const caso = s => () => (s = Math.imul(s || 1, 48271) % 2147483647, abs(s) / 2147483647);
export const esa = h => { const c = parseInt(h.slice(1), 16); return [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255]; };

/* la grana della carta e il tremito della mano: una tela sola, quattro rumori diversi nei quattro canali */
let grana = null;
export function rumore() {
  if (grana) return grana; const S = 256, d = new Uint8Array(S * S * 4), r = caso(77);
  const liscio = n => { const q = new Float32Array(n * n).map(() => r()); return (x, y) => { x = x / S * n; y = y / S * n; const i = x | 0, j = y | 0, u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), Q = (p, k) => q[(k % n) * n + p % n]; return (Q(i, j) * (1 - a) + Q(i + 1, j) * a) * (1 - b) + (Q(i, j + 1) * (1 - a) + Q(i + 1, j + 1) * a) * b; }; };
  const A = liscio(11), B = liscio(13), C = liscio(29), D = liscio(64), E = liscio(128);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4; d[i] = A(x, y) * 255; d[i + 1] = B(x, y) * 255; d[i + 2] = C(x, y) * 255; d[i + 3] = (D(x, y) * .45 + E(x, y) * .3 + r() * .25) * 255; }
  grana = new T.DataTexture(d, S, S, T.RGBAFormat); grana.wrapS = grana.wrapT = T.RepeatWrapping; grana.minFilter = T.LinearMipmapLinearFilter; grana.magFilter = T.LinearFilter; grana.generateMipmaps = true; grana.needsUpdate = true; return grana;
}

/* ===================== IL FOGLIO ===================== */
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), a_ = v(), b_ = v(), c_ = v();
let numero = 7; const nuovo = () => { const n = 1 + (numero = (numero * 97 + 31) % 251); return n > 228 && n < 235 ? nuovo() : n; };   // 232 e' il bambino (lui.js)

export class Foglio {
  constructor({ lato = 1024, seme = 5 } = {}) {
    this.p = []; this.n = []; this.c = []; this.k = []; this.u = []; this.pila = []; this.M = new T.Matrix4(); this.N = new T.Matrix3(); this.storto = null; this.lato = lato; this.r = caso(seme);
    this.tela = null; this.riga = [2, 2, 0];
  }
  /* un pezzo: tutto quello che si mette dentro fn sta li', girato e storto cosi' */
  in({ x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1, storto = null }, fn) {
    this.pila.push([this.M, this.storto]); this.M = this.M.clone().multiply(new T.Matrix4().compose(v(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? v(...s) : v(s, s, s))); if (storto) this.storto = { ...storto, I: this.M.clone().invert(), M: this.M.clone(), su: this.storto };
    fn(this); [this.M, this.storto] = this.pila.pop(); return this;
  }
  /* il disegnatore non usa la riga: x e z scivolano salendo (kx, kz), si stringe o si allarga (st), gira (gi) */
  piega(p) { for (let S = this.storto; S; S = S.su) { p.applyMatrix4(S.I); const y = p.y, k = 1 + (S.st || 0) * y, g = (S.gi || 0) * y, x = p.x * k, z = p.z * k; p.x = x * cos(g) + z * sin(g) + (S.kx || 0) * y; p.z = -x * sin(g) + z * cos(g) + (S.kz || 0) * y; p.applyMatrix4(S.M); } return p; }
  /* triangoli: P = [[x,y,z]…], f(nudo) normale lisca o null (faccia piatta), col, id, U = uv sull'atlante */
  tri(P, N, col, id, U) {
    const q = P.map(p => this.piega(a_.set(p[0], p[1], p[2]).applyMatrix4(this.M).clone())); this.N.getNormalMatrix(this.M);
    for (let i = 0; i < q.length; i += 3) {
      const A = q[i], B = q[i + 1], C = q[i + 2]; let fn = null; if (!N) { fn = b_.subVectors(B, A).cross(c_.subVectors(C, A)); if (fn.lengthSq() < 1e-12) continue; fn.normalize(); }
      for (let j = 0; j < 3; j++) { const p = q[i + j]; this.p.push(p.x, p.y, p.z); if (fn) this.n.push(fn.x, fn.y, fn.z); else { a_.set(...N[i + j]).applyMatrix3(this.N).normalize(); this.n.push(a_.x, a_.y, a_.z); } this.c.push(col[0], col[1], col[2]); this.k.push(id / 256); if (U) this.u.push(...U[i + j]); else this.u.push(-9, -9); }
    }
  }
  col(c) { return typeof c === 'string' ? esa(c) : c; }
  quad(A, B, C, D, c, o = {}) { const u = o.u; this.tri([A, B, C, A, C, D], null, this.col(c), o.id || nuovo(), u ? [[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[1]], [u[2], u[3]], [u[0], u[3]]] : null); return this; }

  /* una scatola, col centro in basso a (x, y, z). a = quanto si stringe in cima (1 = dritta); d = pittura sulla faccia davanti (+z) */
  scatola(w, h, d, c, o = {}) {
    const { x = 0, y = 0, z = 0, a = 1, az = a, su = c, lati = c, id = 0, smusso = 0, sotto = c } = o, W = w / 2, D = d / 2, y1 = y + h, wa = W * a, da = D * az, P = (sx, sz, t) => [x + sx * (t ? wa : W), t ? y1 : y, z + sz * (t ? da : D)];
    this.quad(P(-1, 1, 0), P(1, 1, 0), P(1, 1, 1), P(-1, 1, 1), c, { id, u: o.d }); this.quad(P(1, -1, 0), P(-1, -1, 0), P(-1, -1, 1), P(1, -1, 1), o.dietro || c, { id, u: o.dd }); this.quad(P(1, 1, 0), P(1, -1, 0), P(1, -1, 1), P(1, 1, 1), lati, { id, u: o.dl }); this.quad(P(-1, -1, 0), P(-1, 1, 0), P(-1, 1, 1), P(-1, -1, 1), lati, { id, u: o.dl });
    if (!o.aperta) this.quad(P(-1, 1, 1), P(1, 1, 1), P(1, -1, 1), P(-1, -1, 1), su, { id, u: o.ds }); if (y > .02) this.quad(P(-1, -1, 0), P(1, -1, 0), P(1, 1, 0), P(-1, 1, 0), sotto, { id }); return this;
  }
  /* un tornito: L = [[raggio, y]…] dal basso. Dove il profilo fa uno spigolo passa la penna (numero nuovo). sx, sz: schiacciato */
  tornio(L, c, o = {}) {
    const { x = 0, y = 0, z = 0, lati = 20, sx = 1, sz = 1, da = 0, a = 2 * PI, spigolo = .62 } = o, cc = Array.isArray(c) && typeof c[0] === 'string' ? c : null; let id = o.id || nuovo(), prima = null;
    for (let i = 0; i < L.length - 1; i++) {
      const [r0, y0] = L[i], [r1, y1] = L[i + 1], an = Math.atan2(r1 - r0, y1 - y0); if (prima !== null && !o.id && abs(an - prima) > spigolo) id = nuovo(); if (cc && cc[i] !== cc[i - 1] && i) id = nuovo(); prima = an; const nr = cos(an), ny = -sin(an), P = [], N = [];
      for (let j = 0; j < lati; j++) { const t0 = da + a * j / lati, t1 = da + a * (j + 1) / lati, Q = (r, h, t) => [x + sin(t) * r * sx, y + h, z + cos(t) * r * sz], M = t => [sin(t) * nr / sx, ny, cos(t) * nr / sz]; const A = Q(r0, y0, t0), B = Q(r0, y0, t1), C = Q(r1, y1, t1), D = Q(r1, y1, t0); if (r0 > 1e-4) { P.push(A, B, C); N.push(M(t0), M(t1), M(t1)); } if (r1 > 1e-4) { P.push(A, C, D); N.push(M(t0), M(t1), M(t0)); } }
      this.tri(P, N, this.col(cc ? cc[min(i, cc.length - 1)] : c), id);
    } return this;
  }
  palla(rx, ry, rz, c, o = {}) { const L = [], n = o.giri || 11; for (let i = 0; i <= n; i++) { const a = -PI / 2 + PI * i / n; L.push([max(0, cos(a)), sin(a) * ry]); } return this.tornio(L, c, { spigolo: 9, ...o, sx: rx, sz: rz }); }
  /* un bastone da A a B: gambe, manici, antenne. r0 in A, r1 in B */
  asta(A, B, r0, r1, c, o = {}) { const n = o.lati || 8, d = b_.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]).clone(), z = d.clone().normalize(), x = abs(z.y) > .95 ? v(1, 0, 0) : v(0, 1, 0).cross(z).normalize(), y = v().crossVectors(z, x).normalize(); x.crossVectors(y, z); const id = o.id || nuovo(), P = [], N = [], Q = (p, r, t) => { const k = x.clone().multiplyScalar(cos(t) * r).addScaledVector(y, sin(t) * r); return [p[0] + k.x, p[1] + k.y, p[2] + k.z]; }, M = t => { const k = x.clone().multiplyScalar(cos(t)).addScaledVector(y, sin(t)); return [k.x, k.y, k.z]; };
    for (let j = 0; j < n; j++) { const t0 = 2 * PI * j / n, t1 = 2 * PI * (j + 1) / n, a = Q(A, r0, t0), b = Q(A, r0, t1), e = Q(B, r1, t1), f = Q(B, r1, t0); P.push(a, b, e, a, e, f); N.push(M(t0), M(t1), M(t1), M(t0), M(t1), M(t0)); if (!o.tappi) { P.push(f, e, B); const u = [z.x, z.y, z.z]; N.push(u, u, u); } } this.tri(P, N, this.col(c), id); return this; }
  tubo(L, r, c, o = {}) { const id = o.id || nuovo(); for (let i = 0; i < L.length - 1; i++) this.asta(L[i], L[i + 1], r, r, c, { ...o, id, tappi: i < L.length - 2 }); return this; }
  /* una sagoma ritagliata e messa in piedi (xy), spessa s. L = [[x,y]…] antiorario */
  sagoma(L, s, c, o = {}) {
    const { x = 0, y = 0, z = 0, bordo = c } = o, S = new T.Shape(L.map(p => new T.Vector2(...p))); for (const b of o.buchi || []) S.holes.push(new T.Path(b.map(p => new T.Vector2(...p)))); const { shape, holes } = S.extractPoints(1); if (T.ShapeUtils.isClockWise(shape)) shape.reverse(); holes.forEach(h => { if (!T.ShapeUtils.isClockWise(h)) h.reverse(); }); const F = T.ShapeUtils.triangulateShape(shape, holes), V = shape.concat(...holes), A = [], B = [], i1 = o.id || nuovo(), i2 = o.id || nuovo(), i3 = o.id || nuovo(); let bx = null; if (o.d) { bx = [1e9, 1e9, -1e9, -1e9]; V.forEach(p => { bx = [min(bx[0], p.x), min(bx[1], p.y), max(bx[2], p.x), max(bx[3], p.y)]; }); } const UU = [], uv = p => [o.d[0] + (o.d[2] - o.d[0]) * (p.x - bx[0]) / (bx[2] - bx[0]), o.d[1] + (o.d[3] - o.d[1]) * (p.y - bx[1]) / (bx[3] - bx[1])];
    for (const f of F) { for (const i of f) { A.push([x + V[i].x, y + V[i].y, z + s / 2]); if (bx) UU.push(uv(V[i])); } for (const i of [f[0], f[2], f[1]]) B.push([x + V[i].x, y + V[i].y, z - s / 2]); } this.tri(A, null, this.col(c), i1, bx ? UU : null); if (s > 0) { this.tri(B, null, this.col(o.dietro || c), i2);
      for (const R of [shape, ...holes]) { const P = [], N = []; for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], q = [x + a.x, y + a.y, z + s / 2], w = [x + b.x, y + b.y, z + s / 2], e = [x + b.x, y + b.y, z - s / 2], g = [x + a.x, y + a.y, z - s / 2]; P.push(q, g, e, q, e, w); } this.tri(P, null, this.col(bordo), i3); } } return this;
  }
  /* la stessa, sdraiata per terra (xz): tappeti, piani dei tavolini. y = quota della faccia di sopra */
  piatta(L, s, c, o = {}) { return this.in({ x: o.x || 0, y: (o.y || 0) - s / 2, z: o.z || 0, rx: -PI / 2, rz: o.gira || 0 }, f => f.sagoma(L.map(([a, b]) => [a, -b]), s, c, { bordo: o.bordo || c, d: o.d, buchi: o.buchi && o.buchi.map(b => b.map(([p, q]) => [p, -q])), id: o.id })); }

  /* un pezzo di atlante dipinto a mano: torna l'uv. w, h in punti; disegna(g, w, h) */
  pittura(w, h, disegna) {
    if (!this.tela) { const c = document.createElement('canvas'); c.width = c.height = this.lato; this.tela = c; this.gg = c.getContext('2d'); }
    const R = this.riga, S = this.lato; w = round(w); h = round(h); if (R[0] + w + 2 > S) { R[0] = 2; R[1] += R[2] + 3; R[2] = 0; } if (R[1] + h + 2 > S) { console.warn('atlante pieno'); return null; }
    const g = this.gg; g.save(); g.translate(R[0], R[1]); g.beginPath(); g.rect(-1, -1, w + 2, h + 2); g.clip(); g.clearRect(-1, -1, w + 2, h + 2); disegna(g, w, h); g.restore(); const u = [(R[0] + .5) / S, 1 - (R[1] + h - .5) / S, (R[0] + w - .5) / S, 1 - (R[1] + .5) / S]; R[0] += w + 3; R[2] = max(R[2], h); return u;
  }
  /* un foglio dipinto appoggiato (xy, guarda +z) */
  quadro(w, h, u, o = {}) { const { x = 0, y = 0, z = 0, c = '#000000', id } = o; return this.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], c, { u, id }); }

  geometria() { const G = new T.BufferGeometry(), A = (k, L, n) => G.setAttribute(k, new T.Float32BufferAttribute(L, n)); A('position', this.p, 3); A('normal', this.n, 3); A('color', this.c, 3); A('numero', this.k, 1); A('uv', this.u, 2); G.computeBoundingSphere(); return G; }
  tinta() { if (!this.tela) return null; const t = new T.CanvasTexture(this.tela); t.anisotropy = 4; return t; }
  mesh(o = {}) { const m = new T.Mesh(this.geometria(), guazzo({ mappa: o.mappa || this.tinta(), ...o })); m.raycast = () => { }; return m; }
}

/* ===================== IL GUAZZO ===================== */
/* la luce di tutta la scena: fino a cinque lampade (x, y, z, raggio), la notte (il colore di quello che sta al buio), l'ombra */
export function creaLuce() { return { uL: { value: Array.from({ length: 5 }, () => new T.Vector4(0, 0, 0, 0)) }, uNotte: { value: new T.Vector3(.35, .34, .62) }, uFondo: { value: .0 }, uO: { value: v() }, uSole: { value: v(-.45, .8, .4).normalize() }, tOmbra: { value: null }, mOmbra: { value: new T.Matrix4() }, uOmbra: { value: 0 }, uScala: { value: 1 } }; }   // uScala: quanto e' grossa la setola (la camera vera e' piccola: 3)
export function guazzo({ mappa = null, luce, ripeti = false, due = false, muove = false, pieno = 0, mano = false } = {}) {
  const m = new T.ShaderMaterial({
    side: due ? T.DoubleSide : T.FrontSide, fog: false, uniforms: { ...luce, map: { value: mappa }, uMappa: { value: mappa ? 1 : 0 }, tR: { value: rumore() }, uPieno: { value: pieno }, uTinta: { value: new T.Vector4(0, 0, 0, 0) } },
    vertexShader: `attribute float numero;attribute vec3 color;flat varying float vK;varying vec3 vC,vN,vW,vP;varying vec2 vU;uniform vec3 uO;
    void main(){vC=color;vK=numero;vU=uv;vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz-uO;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;${mano ? 'gl_Position.z=gl_Position.z*.02-.98*gl_Position.w;' : ''}}`,
    fragmentShader: `flat varying float vK;varying vec3 vC,vN,vW,vP;varying vec2 vU;uniform sampler2D map,tR,tOmbra;uniform float uMappa,uFondo,uOmbra,uPieno,uScala;uniform vec3 uNotte,uSole;uniform vec4 uL[5],uTinta;uniform mat4 mOmbra;
    void main(){
      vec3 c=vC,N=normalize(vN)*(gl_FrontFacing?1.:-1.),A=abs(N);
      if(uMappa>.5&&vU.x>-5.){vec4 a=texture2D(map,vU);c=mix(c,a.rgb,a.a);}
      // il pennello: sulle tre facce del mondo, cosi' non scivola
      vec2 q=${muove ? 'vP.xy+vP.zx' : 'A.y>.6?vW.xz:A.x>.6?vW.zy:vW.xy'};q*=uScala;vec4 r=texture2D(tR,q*.055),r2=texture2D(tR,q*.21+.37);float n=r.b*.6+r2.a*.4-.5;
      float l=dot(N,uSole)+n*.35;vec3 k=c*(l>.52?1.10:l>-.12?1.:.80);
      // le lampade: un tondo di luce ritagliato, e uno piu' largo e piu' piano
      float lu=uFondo;for(int i=0;i<5;i++){vec4 L=uL[i];if(L.w<=0.)continue;vec3 D=L.xyz-vW;float d=length(D)/L.w+n*.10,f=dot(N,D)>-.4?1.:0.;lu=max(lu,f*(d<.62?1.:d<1.?.55:0.));}
      if(uOmbra>.5&&lu>.4){vec4 s=mOmbra*vec4(vW+N*.16,1.);vec2 t=s.xy+(r.rg-.5)*.0030;if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.){vec2 p=t*1024.-.5,f=fract(p),b=(floor(p)+.5)/1024.;float e=1./1024.,z=s.z-.0024;vec4 h=step(vec4(z),vec4(texture2D(tOmbra,b).r,texture2D(tOmbra,b+vec2(e,0.)).r,texture2D(tOmbra,b+vec2(0.,e)).r,texture2D(tOmbra,b+vec2(e)).r));if(mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y)<.5)lu=min(lu,.22);}}
      lu=max(lu,uPieno);
      vec3 b=k*uNotte;float g=dot(k,vec3(.3,.59,.11));b=mix(vec3(g)*uNotte*1.05,b,.62);
      vec3 o=mix(b,k,lu>.9?1.:lu>.4?.78:lu>.25?.54:lu>.1?.26:0.);
      // la tempera non copre tutta uguale: si vede la setola
      o*=1.+(r2.a-.5)*.13+(r.g-.5)*.10;
      o=mix(o,uTinta.rgb,uTinta.a);
      gl_FragColor=vec4(o,vK);
    }`
  }); m.userData.finto = true; return m;
}
/* i materiali normali (il bambino, i suoi occhi) qui dentro: scrivono i colori gia' pronti per la carta, e il numero 1 = non ripassare */
export function daCarta(m) { if (m.userData.carta) return m; m.userData.carta = 1; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <colorspace_fragment>', 'gl_FragColor.rgb=pow(max(gl_FragColor.rgb,0.),vec3(.4545));'); }; m.customProgramCacheKey = () => 'carta'; m.needsUpdate = true; return m; }
/* una cosa trasparente (ombre per terra, coni di luce) che non cancella i numeri sotto */
export const velo = ({ somma, ...o }) => Object.assign(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, ...o }), { blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: somma ? T.OneFactor : T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });

/* ===================== L'INCHIOSTRO ===================== */
export function creaInchiostro() {
  const RT = new T.WebGLRenderTarget(4, 4, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: true, generateMipmaps: false }); RT.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); RT.depthTexture.minFilter = RT.depthTexture.magFilter = T.NearestFilter;
  const U = { tC: { value: RT.texture }, tD: { value: RT.depthTexture }, tR: { value: rumore() }, passo: { value: new T.Vector2() }, asp: { value: 1 }, px: { value: 1 }, seme: { value: new T.Vector2() }, t: { value: 0 }, vicino: { value: .05 }, lontano: { value: 100 }, nero: { value: new T.Vector3(.055, .035, .06) }, crema: { value: new T.Vector3(.95, .90, .80) }, aria: { value: new T.Vector4(0, 0, 0, 0) }, iride: { value: new T.Vector3(.5, .5, 3) }, paura: { value: 0 }, fuori: { value: 1 }, botta: { value: 0 }, vecchio: { value: 1 }, scala: { value: 1 }, lui: { value: 1 } };
  const M = new T.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: U, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D tC,tD,tR;uniform vec2 passo,seme;uniform float asp,px,t,vicino,lontano,paura,fuori,botta,vecchio,scala,lui;uniform vec3 nero,crema,iride;uniform vec4 aria;
    float lin(float d){return vicino*lontano/(lontano-d*(lontano-vicino));}
    void main(){
      vec2 q=u*vec2(asp,1.);vec4 r=texture2D(tR,q*1.7+seme),r3=texture2D(tR,q*.55+seme*.3);
      vec2 w=((r.rg-.5)*3.4+(r3.gr-.5)*3.)*px*passo;
      vec2 p=u+w;vec4 c0=texture2D(tC,p);float d=lin(texture2D(tD,p).r)*scala,dv=d;bool io=c0.a>.90&&c0.a<.91;if(io)d=min(d,9.);
      // la penna: sulle cose vicine preme, su quelle lontane sfiora
      float gr=px*clamp(.62+8./max(d,.5),.85,2.5)*(.50+1.15*r3.b);
      float e=0.,s=dot(c0.rgb,vec3(.3,.59,.11)),dm=d;
      for(int i=0;i<8;i++){float a=float(i)*.7854+.39;vec2 o=vec2(cos(a),sin(a))*gr*(i-(i/2)*2==0?1.:.62)*passo;vec4 c=texture2D(tC,p+o);if(abs(c.a-c0.a)>.0018&&c.a<.998&&c0.a<.998){e+=1.;s=min(s,dot(c.rgb,vec3(.3,.59,.11)));}else if(io&&c.a>.90&&c.a<.91){float q=lin(texture2D(tD,p+o).r)*scala-dv;if(q>(.34+dv*.012)*lui)e+=.85;}}   // il bambino e' tutto nero: la penna segna dove un pezzo suo sta davanti a un altro
      float li=smoothstep(.6,2.6,e);
      // il colore: stampato un po' spostato, mai lo stesso
      vec2 sf=(vec2(1.5,-1.2)+(r3.rg-.5)*2.6)*px*passo*clamp(9./max(d,1.),.5,1.5);
      vec4 cs=texture2D(tC,u+w*.6+sf);vec3 c=c0.a>.998?c0.rgb:cs.a>.998?c0.rgb:cs.rgb;
      // l'aria: a strati, come i fondali
      float ar=aria.a*(d>34.?.5:d>24.?.30:d>15.?.14:0.);c=mix(c,aria.rgb,ar);
      float l=dot(c,vec3(.3,.59,.11));vec4 g=texture2D(tR,q*3.1+seme*.5),g2=texture2D(tR,q*9.);
      // nel nero la setola lascia dei puntini
      c+=vec3(.05,.045,.045)*smoothstep(.13,.02,l)*smoothstep(.66,.80,g.a);
      vec3 pe=s<.075?crema*(.86+.2*g.a):nero;float sb=s<.075?smoothstep(.20,.42,g.a+r.b*.35):smoothstep(.10,.30,g.a+r.b*.30);   // la penna secca salta
      c=mix(c,pe,li*sb*(1.-.45*smoothstep(26.,60.,d)));
      // la carta, la stampa vecchia
      c*=1.+(g2.a-.5)*.12*vecchio+(g.b-.5)*.05*vecchio;c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.04,1.,.9),.06*vecchio);
      vec2 v2=(u-.5)*vec2(min(asp,1.6),1.);float vg=length(v2)+(r3.r-.5)*.09;c*=vg>.88?.62:vg>.76?.80:vg>.66?.92:1.;
      if(paura>.01){float k=vg+(r.g-.5)*.10;float o=1.02-paura*.42;if(k>o)c=mix(c,vec3(.72,.05,.03)*(k>o+.10?.55:1.),.82);}
      if(botta>.01)c=mix(c,vec3(1.)-c,step(.5,botta));
      // un pelo e un graffio sulla pellicola, ogni tanto
      float gf=fract(sin(floor(t*9.)*12.9898)*43758.5);if(gf>.90){float x=fract(gf*57.3);c+=vec3(.16)*smoothstep(.0012,.0,abs(u.x-x+sin(u.y*9.)*.003))*step(.5,g.b);}
      // l'iride: il tondo nero che si chiude
      float di=length((u-iride.xy)*vec2(asp,1.))+(r3.b-.5)*.016,ri=iride.z;if(di>ri)c=di<ri+.006?crema:di<ri+.012?vec3(.02):vec3(.030,.020,.026)*(1.+(g2.a-.5)*.5);
      gl_FragColor=vec4(c*fuori,1.);
    }`
  });
  const S = new T.Scene(), Q = new T.Mesh(new T.PlaneGeometry(2, 2), M), K = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); Q.frustumCulled = false; S.add(Q); const mis = new T.Vector2(); let boll = 0;
  return {
    U, RT,
    /* t: il tempo. La mano ridisegna otto volte al secondo (calmo: due) */
    disegna(R, scena, cam, t, calmo) {
      R.getDrawingBufferSize(mis); if (RT.width !== mis.x || RT.height !== mis.y) { RT.setSize(mis.x, mis.y); U.passo.value.set(1 / mis.x, 1 / mis.y); U.asp.value = mis.x / mis.y; U.px.value = max(.62, mis.y / 760); }
      const b = Math.floor(t * (calmo ? 2 : 8)); if (b !== boll) { boll = b; const r = caso(b * 131 + 7); r(); U.seme.value.set(r(), r()); } U.t.value = t; U.vicino.value = cam.near; U.lontano.value = cam.far;
      const f = scena.fog, bg = scena.background, ac = R.autoClear; scena.fog = null; scena.background = null; R.autoClear = true; R.setRenderTarget(RT); const cc = R.getClearColor(new T.Color()), ca = R.getClearAlpha(); R.setClearColor(0x000000, 0); R.clear(); R.render(scena, cam); R.setRenderTarget(null); R.setClearColor(cc, ca); R.render(S, K); R.autoClear = ac; scena.fog = f; scena.background = bg;
    }
  };
}

/* l'ombra di sbieco: si fa una volta, quando la stanza nasce. L'orlo lo sporca il pennello */
export function creaOmbra(luce, lato = 1024) {
  const RT = new T.WebGLRenderTarget(lato, lato, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }); RT.depthTexture = new T.DepthTexture(lato, lato, T.UnsignedIntType); const K = new T.OrthographicCamera(-26, 26, 26, -26, 1, 90), M = new T.MeshBasicMaterial({ side: T.DoubleSide }), B = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  return { getta(R, meshes, dir) { const S = new T.Scene(), pa = meshes.map(m => [m, m.parent, m.position.clone()]); for (const m of meshes) { const k = new T.Mesh(m.geometry, M); k.position.copy(m.position); k.rotation.copy(m.rotation); k.scale.copy(m.scale); S.add(k); } K.position.copy(dir).multiplyScalar(46); K.lookAt(0, 0, 0); K.updateMatrixWorld(); const p = R.getRenderTarget(); R.setRenderTarget(RT); R.clear(); R.render(S, K); R.setRenderTarget(p); luce.tOmbra.value = RT.depthTexture; luce.mOmbra.value.copy(B).multiply(K.projectionMatrix).multiply(K.matrixWorldInverse); luce.uSole.value.copy(dir).normalize(); luce.uOmbra.value = 1; }, RT };
}
