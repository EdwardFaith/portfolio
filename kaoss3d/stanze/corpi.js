/* =========================================================
   I CORPI — ragni, scarafaggi, mosche, centopiedi, criceto e gatto.
   Le forme le scolpisce scolpisci.mjs (bestie.bin); qui si vestono di
   chitina, pelo e occhi, e si muovono: ogni zampa sa dove sta il suo
   piede, lo tiene fermo per terra finche' puo' e poi fa il passo
   (coscia, gamba e piede si piegano da soli). Funziona uguale per
   terra, sui muri e appesi al filo.
   Ogni pezzo e' un disegno solo ripetuto (InstancedMesh): dieci ragni
   sono sei disegni.
   ========================================================= */
import * as T from 'three';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { sin, cos, min, max, abs, PI, sqrt } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v;
let dati = null;
const apri = (nome, v) => fetch(new URL('./' + nome + '?v=' + v, import.meta.url)).then(r => { if (!r.ok) throw Error(nome + ' ' + r.status); return r.arrayBuffer(); }).then(b => {
  const h = new DataView(b).getUint32(0, true), Q = {}; let o = 4 + h;
  for (const q of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h)))) {
    const A = new Uint16Array(b, o, q.n * 4); o += q.n * 8; const N = new Int8Array(b, o, q.n * 4); o += q.n * 4; const I = new Uint16Array(b, o, q.i); o += Math.ceil(q.i * 2 / 4) * 4; const P = [], N3 = [], M = [];
    for (let i = 0; i < q.n; i++) { for (let k = 0; k < 3; k++) { P.push(q.lo[k] + A[i * 4 + k] / 65535 * q.gr); N3.push(N[i * 4 + k] / 127); } M.push(A[i * 4 + 3] >> 8, (A[i * 4 + 3] & 255) >> 4); }
    Q[q.nome] = { P, N: N3, M, I: Array.from(I) };
  } return Q;
});
const scarica = () => dati ||= Promise.all([apri('bestie.bin', 1), apri('ratti.bin', 1)]).then(([a, b]) => ({ ...a, ...b })).catch(e => { dati = null; throw e; });

/* i peli: un triangolo sottile l'uno, piantati a caso dove la materia lo permette */
function peli(q, n, lun, lar, giu = [0, -.1, -.55], quali = m => m === 0, dove = null) {
  const { P, N, M, I } = q, buoni = []; for (let i = 0; i < P.length / 3; i++) if (quali(M[i * 2 + 1]) && (!dove || dove(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]))) buoni.push(i); if (!buoni.length) return q;
  let s = 91; const R = () => (s = Math.imul(s, 1103515245) + 12345 >>> 0) / 4294967296;
  for (let k = 0; k < n; k++) {
    const i = buoni[R() * buoni.length | 0], nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], l = lun * (.35 + R() * R() * 1.3), a = V(nx, ny, nz), d = V(nx + giu[0] + (R() - .5) * .7, ny + giu[1] + (R() - .5) * .7, nz + giu[2] + (R() - .5) * .5).normalize(), t = V(R() - .5, R() - .5, R() - .5).cross(d).normalize().multiplyScalar(lar), b = P.length / 3;
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; P.push(x - t.x, y - t.y, z - t.z, x + t.x, y + t.y, z + t.z, x + d.x * l, y + d.y * l, z + d.z * l); for (let j = 0; j < 3; j++) { N.push(a.x, a.y, a.z); M.push(j === 2 ? 255 : M[i * 2] * .8, 12); } I.push(b, b + 1, b + 2);
  } return q;
}
const geo = q => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q.P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q.N, 3)); g.setAttribute('aM', new T.Uint8BufferAttribute(q.M.map(v => v | 0), 2)); g.setIndex(q.I); g.computeBoundingSphere(); return g; };

/* la grana: tre rumori in una tela sola (r: larga, g: fine, b: puntini, per i peli) */
let granaT = null;
function grana() {
  if (granaT) return granaT; const n = 256, d = new Uint8Array(n * n * 4), h = (x, y, s) => { const a = Math.imul(x * 374761393 ^ y * 668265263 ^ s * 91138233, 1274126177); return ((a ^ a >>> 15) >>> 0) / 4294967296; }, L = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (i, j) => h((i % p + p) % p, (j % p + p) % p, s); return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4, k = (f, s) => L(x / n * f, y / n * f, f, s); d[o] = 255 * (k(8, 1) * .5 + k(16, 2) * .3 + k(32, 3) * .2); d[o + 1] = 255 * (k(32, 4) * .5 + k(64, 5) * .5); let m = 0; const f = 48, cx = Math.floor(x / n * f), cy = Math.floor(y / n * f); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const a = (cx + i + f) % f, b = (cy + j + f) % f, px = cx + i + .2 + .6 * h(a, b, 6), py = cy + j + .2 + .6 * h(a, b, 7), q = Math.hypot(x / n * f - px, y / n * f - py); m = max(m, (1 - q * 1.7) * (.55 + .45 * h(a, b, 8))); } d[o + 2] = 255 * lim(m, 0, 1); d[o + 3] = 255; }
  granaT = new T.DataTexture(d, n, n); granaT.wrapS = granaT.wrapT = T.RepeatWrapping; granaT.minFilter = T.LinearMipmapLinearFilter; granaT.magFilter = T.LinearFilter; granaT.generateMipmaps = true; granaT.anisotropy = 4; granaT.needsUpdate = true; return granaT;
}

/* LA PELLE. aS: tinta, bagnato, colpito, guscio del pelo (1 = la pelle, verso 0 = la punta). manto: 0 insetti, 1 gatto, 2 criceto */
export function pelle(manto = 0, lungo = 0, freq = 1) {
  const m = new T.MeshStandardMaterial({ roughness: .5, metalness: 0 }); m.side = manto ? T.FrontSide : T.DoubleSide;
  m.onBeforeCompile = s => {
    s.uniforms.uGr = { value: grana() };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aM;attribute vec4 aS;varying vec3 vO;varying vec3 vOn;varying float vA;flat varying float vMt;varying vec4 vS;`)
      .replace('#include <begin_vertex>', `vec3 transformed=position;vO=position;vOn=normal;vA=aM.x/255.;vMt=aM.y;vS=aS;${lungo ? `float gu=1.-aS.w;transformed+=(normal*(1.-.35*gu)+vec3(0.,-.45,-.35)*gu*gu)*gu*${lungo.toFixed(4)};` : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>
      uniform sampler2D uGr;varying vec3 vO;varying vec3 vOn;varying float vA;flat varying float vMt;varying vec4 vS;float gLu,gMe,gAl;vec3 gCo,gEm;
      vec3 tri(vec3 p,float s){vec3 w=pow(abs(normalize(vOn)),vec3(4.));w/=w.x+w.y+w.z;return texture2D(uGr,p.zy*s).rgb*w.x+texture2D(uGr,p.xz*s).rgb*w.y+texture2D(uGr,p.xy*s).rgb*w.z;}
      vec3 uno(vec3 p,float s){vec3 w=abs(vOn);return w.x>w.y&&w.x>w.z?texture2D(uGr,p.zy*s).rgb:w.y>w.z?texture2D(uGr,p.xz*s).rgb:texture2D(uGr,p.xy*s).rgb;}
      void materia(){
        float m=floor(vMt+.5),F=${freq.toFixed(2)};vec3 a=tri(vO,1.1*F),b=tri(vO+3.,3.7*F);float g=a.r*.6+b.g*.4;float px=fwidth(vO.x)+fwidth(vO.y)+fwidth(vO.z),vic=smoothstep(.020,.004,px*F);gAl=(b.g-.5)*.32*vic+(a.r-.5)*.5;gLu=.5;gMe=0.;gEm=vec3(0.);
        if(m<.5||m>11.5&&m<12.5){                                                                      // chitina scura pelosa: il disegno del ragno lupo
          float x=abs(vO.x),z=vO.z,se=smoothstep(.055,.02,abs(x-.075-.02*sin(z*16.)))*step(-.04,z)*step(z,.50);float ab=step(z,-.12)*smoothstep(.10,.30,vO.y);
          float ch=smoothstep(.030,.0,abs(x-.10-.055*abs(fract(z*8.)-.5)*2.))*ab*step(-.80,z)+smoothstep(.05,.02,x)*ab*step(-.45,z)*.8;
          vec3 k=mix(vec3(.022,.014,.011),vec3(.115,.070,.042),smoothstep(.30,.75,g+(b.b-.4)*.25));k=mix(k,vec3(.36,.245,.140),clamp(se*.35+ch*.75,0.,1.)*smoothstep(.2,.6,g+.12));gCo=mix(k,k*vec3(.42,.36,.40),vS.x);gLu=.52-.2*b.g;if(m>11.){gCo=mix(vec3(.030,.018,.012),vec3(.30,.20,.12),vA*vA*.8);gAl=0.;gLu=.7;}}
        else if(m<1.5){float ve=smoothstep(.2,.8,a.r);gCo=mix(vec3(.095,.020,.006),vec3(.34,.105,.030),ve*.75+smoothstep(.0,-.5,vO.z)*.25);float bo=smoothstep(.130,.175,abs(vO.x))*smoothstep(.18,.30,vO.z)*step(.03,vO.y)*step(vO.z,.47);gCo=mix(gCo,vec3(.62,.38,.15),bo*.8);gLu=.16+.22*b.g;gAl*=.35;}
        else if(m<2.5){gCo=mix(vec3(.36,.22,.12),vec3(.60,.46,.30),g);gLu=.42;gAl*=.6;}
        else if(m<3.5){gCo=vec3(.006,.005,.006);gLu=.04;gAl=0.;gEm=vec3(.05,.004,.001)*pow(max(0.,dot(normalize(vNormal),normalize(vViewPosition))),6.);}
        else if(m<4.5){vec3 nn=normalize(vOn);vec2 q=vec2(nn.y,nn.z-abs(nn.x)*.35)*15.;q.x+=mod(floor(q.y),2.)*.5;vec2 c=fract(q)-.5;float e=mix(.6,smoothstep(.55,.28,length(c)),smoothstep(.030,.006,px));gCo=mix(vec3(.05,.004,.004),vec3(.40,.030,.014),e*(.5+.5*g))*(.55+.45*sin(nn.y*7.+nn.z*4.));gLu=.18;gMe=.25;gAl=e*.7;}
        else if(m<5.5){gCo=mix(vec3(.010,.007,.006),vec3(.16,.035,.015),g*.5);gLu=.14;gAl*=.2;}
        else if(m<6.5){
          ${manto === 1 ? `float st=sin(vO.z*4.2+a.r*3.2+abs(vO.x)*1.1)*.5+.5,mu=smoothstep(.35,.95,vO.z)*smoothstep(.05,-.35,vO.y);vec3 k=mix(vec3(.085,.062,.046),vec3(.23,.165,.108),g);k=mix(k,vec3(.014,.010,.009),smoothstep(.50,.80,st));k=mix(k,vec3(.44,.38,.31),clamp(mu*uMuso+smoothstep(.55,-.2,vO.y)*uPancia,0.,1.));`
        : manto === 0 ? `vec3 k=mix(vec3(.030,.024,.020),vec3(.150,.118,.092),smoothstep(.25,.75,g+vO.y*.6));k=mix(k,vec3(.20,.17,.145),smoothstep(-.04,-.16,vO.y)*.7);k=mix(k,vec3(.10,.018,.014),smoothstep(.62,.72,a.r)*step(.3,vO.z)*.7);`
        : `float st=smoothstep(.16,.02,abs(vO.x))*step(vO.y,9.)*smoothstep(.2,.45,vO.y);vec3 k=mix(vec3(.55,.28,.10),vec3(.78,.48,.20),g);k=mix(k,vec3(.86,.78,.66),smoothstep(.02,-.22,vO.y+.10*sin(vO.z*3.))+smoothstep(.10,.0,length(vec2(abs(vO.x)-.27,vO.y+.05))-.10)*.6*step(.2,vO.z));k=mix(k,vec3(.20,.09,.035),st*.7);`}
          gCo=k;gLu=.82;}
        else if(m<7.5){gCo=mix(vec3(.62,.26,.24),vec3(.80,.44,.40),g);gLu=.38;}
        else if(m<8.5){float r=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));gCo=mix(vec3(.030,.085,.075),mix(vec3(.06,.20,.11),vec3(.05,.07,.26),r),smoothstep(.2,.7,g));gCo=mix(gCo,vec3(.015),smoothstep(.035,.015,abs(abs(vO.x)-.075))*step(-.12,vO.z));gLu=.24;gMe=.75;gAl*=.4;}
        else if(m<9.5){gCo=mix(vec3(.17,.035,.010),vec3(.52,.16,.035),smoothstep(.25,.7,g+vO.z*.8));gCo=mix(gCo,vec3(.03,.045,.035),smoothstep(.02,.06,vO.y)*.45);gLu=.14+.15*b.g;gAl*=.25;}
        else if(m<10.5){gCo=mix(vec3(.74,.66,.48),vec3(.86,.82,.70),g);gLu=.2;gAl*=.2;}
        else{gCo=mix(vec3(.16,.02,.025),vec3(.34,.07,.07),g);gLu=.22;}
        ${lungo ? `float gu=1.-vS.w;if(m<5.5||m>6.5){if(gu>.01)discard;}else{float p=uno(vO,${(freq * 2.3).toFixed(2)}).b*.75+uno(vO+5.,${(freq * 4.9).toFixed(2)}).b*.35;if(gu>.01&&p<gu*.92+.08)discard;gCo*=.42+.85*gu+.25*step(gu,.01);}` : ''}
        float ao=vA;if(m>11.5)ao=1.;gCo*=.20+.80*ao*ao;gCo=mix(gCo,gCo*.55,vS.y);gLu=mix(gLu,.10,vS.y*.8);gEm+=vec3(1.4,.55,.35)*vS.z*vS.z;
      }
      ${manto === 1 ? 'uniform float uMuso,uPancia;' : ''}`.replace(/(void materia[\s\S]*)(uniform float uMuso,uPancia;)/, '$2$1'))
      .replace('#include <color_fragment>', 'materia();diffuseColor.rgb=gCo;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gLu;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMe;')
      .replace('#include <normal_fragment_maps>', `{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float hx=dFdx(gAl),hy=dFdy(gAl);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float de=dot(dx,r1);vec3 gr=sign(de)*(hx*r1+hy*r2)*${manto ? '.05' : '.022'};normal=normalize(abs(de)*normal-gr*faceDirection);}`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gEm;');
    if (manto === 1) { s.uniforms.uMuso = { value: m.userData.muso ?? 0 }; s.uniforms.uPancia = { value: m.userData.pancia ?? 0 }; }
  };
  m.customProgramCacheKey = () => 'corpi' + manto + '|' + lungo + '|' + freq; return m;
}

/* un pezzo ripetuto. via: la bestia e' fuori dallo sguardo, i suoi pezzi non si disegnano (si muove lo stesso) */
let via = false;
class Pezzo {
  constructor(g, mat, n, dove, ombra = true) { this.g = g; this.s = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.s.setUsage(T.DynamicDrawUsage); g.setAttribute('aS', this.s); const m = this.m = new T.InstancedMesh(g, mat, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.castShadow = ombra; m.receiveShadow = true; m.raycast = () => { }; this.n = n; dove.add(m); }
  zero() { this.m.count = 0; }
  /* asse z lungo A→B, y verso su; r = spessore */
  metti(ax, ay, az, bx, by, bz, ux, uy, uz, r, S) { const i = this.m.count; if (via || i >= this.n) return; this.m.count++; const M = this.m.instanceMatrix.array, o = i * 16, zx = bx - ax, zy = by - ay, zz = bz - az; let xx = uy * zz - uz * zy, xy = uz * zx - ux * zz, xz = ux * zy - uy * zx; let l = sqrt(xx * xx + xy * xy + xz * xz) || 1e-6; xx /= l; xy /= l; xz /= l; const L = sqrt(zx * zx + zy * zy + zz * zz) || 1e-6; let yx = (zy * xz - zz * xy) / L, yy = (zz * xx - zx * xz) / L, yz = (zx * xy - zy * xx) / L; M[o] = xx * r; M[o + 1] = xy * r; M[o + 2] = xz * r; M[o + 3] = 0; M[o + 4] = yx * r; M[o + 5] = yy * r; M[o + 6] = yz * r; M[o + 7] = 0; M[o + 8] = zx; M[o + 9] = zy; M[o + 10] = zz; M[o + 11] = 0; M[o + 12] = ax; M[o + 13] = ay; M[o + 14] = az; M[o + 15] = 1; this.s.array.set(S, i * 4); }
  mat(m, S) { const i = this.m.count; if (via || i >= this.n) return; this.m.count++; m.toArray(this.m.instanceMatrix.array, i * 16); this.s.array.set(S, i * 4); }
  fine() { this.m.visible = this.m.count > 0; this.m.instanceMatrix.needsUpdate = true; this.s.needsUpdate = true; }
}

/* come sono fatte le zampe di ognuno: anche, piedi a riposo, lunghezze, spessore */
const FORME = {
  ragno: { alt: .34, L: [.56, .60, .46], r: .62, passo: .34, anche: [], piedi: [], pezzi: ['rcoscia', 'rgamba', 'rpiede'], giu: .62 },
  blatta: { alt: .115, L: [.27, .34, .24], r: .40, passo: .20, anche: [], piedi: [], pezzi: ['icoscia', 'igamba', 'ipiede'], giu: .30, fuori: 1.5 },
  ratto: { alt: .27, L: [.21, .19, .17], r: .62, passo: .24, anche: [], piedi: [], pezzi: ['tcoscia', 'tgamba', 'tpiede'], giu: .22 }
};
for (let i = 0; i < 2; i++) for (const k of [-1, 1]) { FORME.ratto.anche.push(V(k * .115, -.045, i ? -.34 : .19)); FORME.ratto.piedi.push(V(k * .15, 0, i ? -.24 : .34)); }
for (let i = 0; i < 4; i++) for (const k of [-1, 1]) { const a = [.62, .12, -.42, -1.05][i]; FORME.ragno.anche.push(V(k * .22, .0, .06 + i * .105).setZ(.375 - i * .105)); FORME.ragno.piedi.push(V(k * cos(a) * [1.10, 1.20, 1.16, 1.12][i], 0, .22 + sin(a) * [1.25, 1.1, 1.1, 1.18][i])); }
for (let i = 0; i < 3; i++) for (const k of [-1, 1]) { FORME.blatta.anche.push(V(k * .125, -.045, .235 - i * .165)); FORME.blatta.piedi.push(V(k * [.36, .46, .46][i], 0, [.56, .02, -.56][i])); }

const Z0 = [0, 0, 0, 1], m4 = new T.Matrix4(), m5 = new T.Matrix4(), q1 = new T.Quaternion(), R = V(), U = V(), F = V(), a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), sc = V();
export async function creaCorpi({ hi }) {
  const Q = hi ? structuredClone(await scarica()) : await apri('fauna-leggera.bin', 2), g = new T.Group(); g.name = 'i corpi'; const L = hi ? '' : '0', ch = pelle(0), P = {};
  const muso = (x, y, z) => !(z > .33 && y > .02);
  peli(Q['ragno' + L], hi ? 5200 : 700, .060, hi ? .0016 : .003, undefined, undefined, muso); peli(Q['ragno' + L], hi ? 320 : 60, .14, .0022, [0, .3, -.3], undefined, muso);
  for (const n of ['rcoscia', 'rgamba', 'rpiede']) { peli(Q[n], hi ? 340 : 40, .17, hi ? .0045 : .009, [0, 0, .6]); if (hi) peli(Q[n], 20, .40, .0065, [0, 0, .25]); }
  peli(Q['mosca' + L], hi ? 420 : 90, .11, .0035, [0, .1, -.6], m => m === 8 || m === 0); peli(Q.mzampa, 0, 0, 0);
  const pezzo = (n, k, mat = ch, q = Q[n], om = true) => P[n] = new Pezzo(geo(q), mat, k, g, om);
  P.ragno = pezzo('ragno' + L, 16); pezzo('rcoscia', 128); pezzo('rgamba', 128); pezzo('rpiede', 128);
  P.blatta = pezzo('blatta' + L, 26); pezzo('icoscia', 220); pezzo('igamba', 220); pezzo('ipiede', 220);
  P.mosca = pezzo('mosca' + L, 18); pezzo('ctesta', 3); pezzo('canello', 60); pezzo('czampa', 120);
  // il ratto: pelo ispido, la coda a pezzetti.
  peli(Q['ratto' + L], hi ? 3200 : 1100, .070, hi ? .0022 : .0030, [0, -.1, -.75], m => m === 6, (x, y, z) => z < .60); peli(Q.tcoscia, hi ? 120 : 40, .08, .004, [0, 0, .6], m => m === 6);
  P.ratto = pezzo('ratto' + L, 14); pezzo('tcoscia', 56); pezzo('tgamba', 56); pezzo('tpiede', 56); pezzo('tcoda', 14 * 9);
  // le antenne: un filo che si assottiglia; la seta; le ali
  const filo = (n, r0, r1, curva, lati = 5) => { const p = [], N = [], M = [], I = [], S = 10; for (let i = 0; i <= S; i++) { const t = i / S, r = r0 + (r1 - r0) * t; for (let j = 0; j <= lati; j++) { const a = j / lati * 6.2832; p.push(cos(a) * r, sin(a) * r + curva * t * t, t); N.push(cos(a), sin(a), 0); M.push(255, 5); } } for (let i = 0; i < S; i++) for (let j = 0; j < lati; j++) { const a = i * (lati + 1) + j, b = a + lati + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } return pezzo(n, 64, ch, { P: p, N, M, I }, false); };
  filo('antenna', .012, .003, .22);
  const seta = new T.MeshStandardMaterial({ color: 0xe8ecf0, emissive: 0x30343a, roughness: .4, transparent: true, opacity: .75 }); P.seta = new Pezzo(new T.CylinderGeometry(.012, .012, 1, 5, 1, true).rotateX(PI / 2).translate(0, 0, .5), seta, 20, g, false);
  const ali = document.createElement('canvas'); ali.width = 256; ali.height = 128; { const f = ali.getContext('2d'); f.beginPath(); f.moveTo(4, 50); f.bezierCurveTo(60, 0, 190, -4, 250, 46); f.bezierCurveTo(256, 90, 170, 126, 90, 118); f.bezierCurveTo(40, 110, 20, 80, 4, 66); f.closePath(); const gr = f.createLinearGradient(0, 0, 256, 128); gr.addColorStop(0, 'rgba(190,205,215,.55)'); gr.addColorStop(.5, 'rgba(215,220,235,.30)'); gr.addColorStop(1, 'rgba(190,215,225,.42)'); f.fillStyle = gr; f.fill(); f.save(); f.clip(); f.strokeStyle = 'rgba(40,26,18,.9)'; f.lineCap = 'round'; const li = (w, ...p) => { f.lineWidth = w; f.beginPath(); f.moveTo(p[0], p[1]); f.quadraticCurveTo(p[2], p[3], p[4], p[5]); f.stroke(); }; li(5, 4, 52, 90, -2, 236, 34); li(3, 6, 54, 100, 22, 250, 52); li(2.4, 6, 57, 110, 50, 244, 78); li(2.4, 8, 60, 100, 72, 200, 112); li(2.2, 8, 62, 70, 84, 120, 118); li(1.6, 120, 31, 122, 44, 116, 56); li(1.6, 178, 43, 186, 60, 176, 96); li(1.6, 90, 64, 86, 74, 80, 92); f.restore(); f.strokeStyle = 'rgba(40,26,18,.6)'; f.lineWidth = 1.5; f.stroke(); }
  const aliT = new T.CanvasTexture(ali); aliT.colorSpace = T.SRGBColorSpace; const aliM = new T.MeshStandardMaterial({ map: aliT, transparent: true, side: T.DoubleSide, depthWrite: false, roughness: .15, metalness: .3, emissive: 0x20262a });
  P.ala = new Pezzo(new T.PlaneGeometry(1, .5).translate(.5, -.02, 0).rotateX(-PI / 2), aliM, 56, g, false);

  const tutti = [...new Set(Object.values(P))]; let vede = null; const palla = new T.Sphere();
  const base = e => { U.copy(e.n); F.copy(e.f).addScaledVector(U, -e.f.dot(U)).normalize(); R.crossVectors(U, F); };
  /* due ossa: dove sta il ginocchio */
  function ginocchio(a, c, l1, l2, su, o) { a4.subVectors(c, a); let d = a4.length(); const D = min(d, (l1 + l2) * .999); a4.multiplyScalar(1 / (d || 1)); const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D || 1), h = sqrt(max(0, l1 * l1 - x * x)); a5.copy(su).addScaledVector(a4, -su.dot(a4)).normalize(); o.copy(a).addScaledVector(a4, x).addScaledVector(a5, h); if (d > D) c.copy(a).addScaledVector(a4, D); return o; }

  /* una bestia con le zampe: e = { tipo, s, p (dove tocca), n (il su della superficie), f (dove guarda), vel, colpo, bagnato, tinta, morta, attacco, appeso } */
  function zampe(e, t, dt) {
    const W = FORME[e.tipo], s = e.s, S = e.S ||= [0, 0, 0, 1]; S[0] = e.tinta || 0; S[1] = e.bagnato || 0; S[2] = e.colpo || 0; base(e);
    const mo = e.morta ? min(1, e.morta * 2.6) : 0, at = e.attacco || 0, alt = W.alt * s * (1 - .55 * mo) * (1 + (e.alza || 0)), fr = e.vel / s;
    e.fase = (e.fase || e.seme * 9) + dt * (2 + fr * 7); const on = sin(e.fase) * .03 * min(1, fr) * s;
    // il corpo: molleggia, si inclina, si alza sulle zampe di dietro quando minaccia
    const B = e.B ||= V(); B.copy(e.p).addScaledVector(U, alt + on + at * .22 * s); if (e.appeso) B.copy(e.p);
    const inc = -at * .62 + (e.china || 0) + sin(t * 1.3 + e.seme * 20) * .02; a1.copy(F).multiplyScalar(cos(inc)).addScaledVector(U, -sin(inc)); a2.copy(U).multiplyScalar(cos(inc)).addScaledVector(F, sin(inc));
    if (mo) { const r = mo * PI * .93; a2.applyAxisAngle(F, r); a1.copy(F); }
    a3.crossVectors(a2, a1); m4.makeBasis(a3, a2, a1).scale(sc.setScalar(s)).setPosition(B); P[e.tipo].mat(m4, S);
    const N = W.anche.length, [l1, l2, l3] = W.L, K = e.piedi ||= W.piedi.map((_, i) => ({ q: V(), a: V(), b: V(), k: 1, giu: false })), nuovo = !e.nate; e.nate = 1; let inAria = 0; for (const f of K) if (f.k < 1) inAria++;
    const cos_ = P[W.pezzi[0]], gam = P[W.pezzi[1]], pie = P[W.pezzi[2]], su = e.Us ||= V(); su.copy(mo ? a2 : U); const Ux = U.x, Uy = U.y, Uz = U.z, Fx = F.x, Fy = F.y, Fz = F.z, Rx = R.x, Ry = R.y, Rz = R.z;
    for (let i = 0; i < N; i++) {
      const f = K[i], h = W.anche[i], r = W.piedi[i], lato = h.x < 0 ? -1 : 1, A = f.A ||= V(), C = f.C ||= V(), G = f.G ||= V(), H = f.H ||= V(); A.copy(h).applyMatrix4(m4);
      const an = .13 * min(1, fr * .5);   // il piede cade un po' avanti, nel verso del passo
      const rx = r.x * s, rz = r.z * s + an * s * 1.6; H.set(e.p.x + Rx * rx + Fx * rz, e.p.y + Ry * rx + Fy * rz, e.p.z + Rz * rx + Fz * rz);
      if (mo || e.appeso) {   // morta: le zampe si chiudono; appesa: pendono e remano
        const c = mo || .0, w = sin(t * (e.appeso ? 5 : 1) + i * 1.7) * (e.appeso ? .16 : .02), ax = mo ? lato * (.42 - .25 * mo) : lato * (.62 + w), ay = mo ? .55 * mo + .1 : -.55 + w, az = r.z * (mo ? .35 : .62); G.set(ax, ay, az).applyMatrix4(m4); f.q.lerp(G, nuovo ? 1 : min(1, dt * (mo ? 9 : 12))); if (!e.appeso || mo) { f.k = 1; }
      } else if (at > .05 && i < (e.tipo === 'ragno' ? 4 : 2)) {   // le zampe davanti in alto
        const j = i >> 1, w = sin(t * 11 + i * 2) * .05; G.set(lato * (j ? .95 : .55), .62 + w + (j ? -.15 : .20), j ? .55 : .95).applyMatrix4(m4); H.lerp(G, min(1, at * 1.3)); f.q.lerp(H, min(1, dt * 16)); f.k = 1;
      } else {
        if (nuovo) { f.q.copy(H); f.k = 1; }
        if (f.k < 1) { f.k = min(1, f.k + dt * (5 + fr * 4.5)); f.b.lerp(H, min(1, dt * 14)); f.q.lerpVectors(f.a, f.b, f.k * f.k * (3 - 2 * f.k)).addScaledVector(U, sin(f.k * PI) * .20 * s); }
        else { const d = f.q.distanceTo(H), gr = (i >> 1) + (i & 1) & 1; if (d > W.passo * s && (inAria < N / 2 || d > W.passo * s * 2.4) && (e.turno === undefined || e.turno === gr || d > W.passo * s * 1.8)) { f.k = 0; f.a.copy(f.q); f.b.copy(H); e.turno = gr; inAria++; if (inAria >= N / 2) e.turno = 1 - gr; } if (d > W.passo * s * 5) f.q.copy(H); }
      }
      // piede → caviglia → ginocchio
      C.subVectors(A, f.q); C.addScaledVector(U, -C.dot(U)).normalize(); const c3 = l3 * s * .94; a3.copy(su).multiplyScalar(W.giu + .22).addScaledVector(C, sqrt(max(0, 1 - (W.giu + .22) ** 2))); C.copy(f.q).addScaledVector(a3, c3); if (W.fuori) { a3.copy(su).addScaledVector(R, lato * W.fuori); ginocchio(A, C, l1 * s, l2 * s, a3, G); } else ginocchio(A, C, l1 * s, l2 * s, su, G);
      const ra = W.r * s; cos_.metti(A.x, A.y, A.z, G.x, G.y, G.z, su.x, su.y, su.z, ra, S); gam.metti(G.x, G.y, G.z, C.x, C.y, C.z, su.x, su.y, su.z, ra, S); pie.metti(C.x, C.y, C.z, f.q.x, f.q.y, f.q.z, su.x, su.y, su.z, ra, S);
    }
    if (e.tipo === 'blatta') for (const k of [-1, 1]) { const w = sin(t * 3.1 + e.seme * 30 + k) * .25, w2 = sin(t * 4.7 + e.seme * 11 + k * 2) * .2; a1.set(k * .045, .035, .47).applyMatrix4(m4); a2.set(k * (.38 + w * .5), .16 + w2 * .3, 1.15 + w * .2).applyMatrix4(m4); P.antenna.metti(a1.x, a1.y, a1.z, a2.x, a2.y, a2.z, Ux, Uy, Uz, s * .8, S); }
  }
  /* la mosca: ali che si vedono due volte, zampe che penzolano */
  function mosca(e, t, dt) {
    const s = e.s, S = e.S ||= [0, 0, 0, 1]; S[1] = e.bagnato || 0; S[2] = e.colpo || 0; base(e); const mo = e.morta ? min(1, e.morta * 3) : 0, inc = e.china ?? .15; a1.copy(F).multiplyScalar(cos(inc)).addScaledVector(U, -sin(inc)); a2.copy(U).multiplyScalar(cos(inc)).addScaledVector(F, sin(inc)); if (mo) a2.applyAxisAngle(a1, mo * 2.9); a2.applyAxisAngle(a1, (e.piega || 0)); a3.crossVectors(a2, a1); m4.makeBasis(a3, a2, a1).scale(sc.setScalar(s)).setPosition(e.p); P.mosca.mat(m4, S);
    for (const k of [-1, 1]) for (let j = 0; j < (mo ? 1 : 2); j++) { const bat = mo ? .1 : e.posata ? .06 : sin(t * 97 + j * 1.9 + e.seme) * .85 + .1; m5.makeRotationFromEuler(new T.Euler(0, k > 0 ? .75 : PI - .75, bat * (k > 0 ? 1 : 1), 'YXZ')); m5.scale(sc.set(.98, 1, k > 0 ? 1 : -1)); m5.setPosition(k * .13, .19, .02); m5.premultiply(m4); P.ala.mat(m5, Z0); }
    for (let i = 0; i < 6; i++) { const k = i & 1 ? 1 : -1, j = i >> 1, w = mo ? .1 : sin(t * 6 + i * 2.3) * .05, A = a1.set(k * .12, -.14, .15 - j * .125).applyMatrix4(m4), G = a2.set(k * (.36 + w), -.06 - w, .22 - j * .26).applyMatrix4(m4), C = a3.set(k * (.40 + w), -.36, .16 - j * .32).applyMatrix4(m4), E = a4.set(k * (.44 + w), -.55 - w, .10 - j * .38).applyMatrix4(m4); const r = s * .30; P.icoscia.metti(A.x, A.y, A.z, G.x, G.y, G.z, U.x, U.y, U.z, r, S); P.igamba.metti(G.x, G.y, G.z, C.x, C.y, C.z, F.x, F.y, F.z, r, S); P.ipiede.metti(C.x, C.y, C.z, E.x, E.y, E.z, F.x, F.y, F.z, r, S); }
  }
  /* il ratto: quattro zampe come gli altri, e la coda che gli viene dietro */
  function ratto(e, t, dt) {
    zampe(e, t, dt); const s = e.s, K = e.codaP ||= Array.from({ length: 10 }, () => V().copy(e.p)), l = s * .135, mo = e.morta || 0; a1.set(0, -.02, -.62).applyMatrix4(m4); if (K[0].distanceTo(a1) > s * 3) for (const k of K) k.copy(a1); K[0].copy(a1);
    for (let i = 1; i < K.length; i++) { const k = K[i]; k.y += ((.05 + (i < 4 && !mo ? .10 * (4 - i) / 4 : 0)) * s + e.p.y - k.y) * min(1, dt * 7); a2.subVectors(k, K[i - 1]); if (!mo) a2.addScaledVector(R, sin(t * 5 - i * .8 + e.seme * 9) * .010 * s * (1 + e.vel * .5)); const d = a2.length() || 1; k.copy(K[i - 1]).addScaledVector(a2, l / d); P.tcoda.metti(K[i - 1].x, K[i - 1].y, K[i - 1].z, k.x, k.y, k.z, 0, 1, .01, s * (1.15 - i * .095), e.S); }
  }
  /* il centopiedi: e.catena = punti dalla testa alla coda, distanti e.s*.24 */
  function centopiedi(e, t, dt) {
    const s = e.s, S = e.S ||= [0, 0, 0, 1], C = e.catena; S[1] = e.bagnato || 0; const mo = e.morta || 0;
    for (let i = 0; i < C.length; i++) {
      const c = C[i], q = i ? C[i - 1] : null; if (q) F.subVectors(q, c); else F.copy(e.f); F.normalize(); U.copy(e.n).addScaledVector(F, -F.dot(e.n)).normalize(); R.crossVectors(U, F); S[2] = max(e.colpo || 0, 0) * (abs(i - (e.dove || 0)) < 3 ? 1 : .15);
      const fs = t * (3 + e.vel * 3.6) - i * .62, al = .085 * s + abs(sin(fs * .5)) * .012 * s, fi = 1 - .35 * max(0, (i - C.length * .55) / (C.length * .45)); a1.copy(c).addScaledVector(U, i ? al : al + (e.alzata || 0) * .3 * s); if (mo) U.applyAxisAngle(F, min(1, mo * 2) * (2.6 + sin(i) * .4)); R.crossVectors(U, F); m4.makeBasis(R, U, F).scale(sc.set(s * fi, s * fi, s)).setPosition(a1);
      if (!i) { P.ctesta.mat(m4, S); continue; } P.canello.mat(m4, S);
      for (const k of [-1, 1]) { const w = sin(fs + (k > 0 ? 0 : PI)), l = .42, ya = k * (PI / 2 - .25 - w * .38), ro = mo ? .5 : max(0, cos(fs + (k > 0 ? 0 : PI))) * .30; m5.makeRotationFromEuler(new T.Euler(-ro, ya, 0, 'YXZ')).scale(sc.setScalar(l)).setPosition(k * .15, -.02, 0).premultiply(m4); P.czampa.mat(m5, S); }
    }
  }
  const O = {
    g, P, Q, FORME, inizia() { for (const p of tutti) p.zero(); }, fine() { for (const p of tutti) p.fine(); },
    /* sul telefono: quello che vede la telecamera, nella misura della casa (sul computer no: la luna fa le ombre anche di chi sta dietro) */
    occhio(cam) { if (hi) return; vede = vede || new T.Frustum(); g.updateWorldMatrix(true, false); vede.setFromProjectionMatrix(m5.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(g.matrixWorld)); },
    disegna(e, t, dt) {
      via = !!vede && e.tipo !== 'centopiedi' && !!e.nate && !vede.intersectsSphere(palla.set(e.p, 1 + 2.4 * e.s));
      e.tipo === 'ratto' ? ratto(e, t, dt) : e.tipo === 'mosca' ? mosca(e, t, dt) : e.tipo === 'centopiedi' ? centopiedi(e, t, dt) : zampe(e, t, dt); via = false;
    },
    filo(a, b) { P.seta.metti(a.x, a.y, a.z, b.x, b.y, b.z, 0, .02, 1, 1, Z0); },
    /* un pezzo che vola via, da dare a chi lancia la carne */
    brandello(n) { const m = new T.Mesh((P[n] || P.rgamba).g, ch); m.raycast = () => { }; return m; },
    nuova: (tipo, s, x = 0, y = 0, z = 0) => ({ tipo, s, seme: Math.random(), p: V(x, y, z), n: V(0, 1, 0), f: V(0, 0, 1), vel: 0, colpo: 0, bagnato: 0, tinta: 0 }),
    pezzo, geo, peli, tutti, Pezzo, ch
  };
  return O;
}
