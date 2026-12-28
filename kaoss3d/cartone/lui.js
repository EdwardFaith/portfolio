/* =========================================================
   LUI — il bambino. Nero, col filo bianco attorno, gli occhi rossi, il
   coniglio di pezza. Ha un corpo vero: bacino, schiena, collo, gomiti,
   ginocchia, dita. Niente animazioni registrate: ogni fotogramma decide
   dove stanno i piedi e le mani, e il resto del corpo va dietro.
     · i piedi (e le mani, quando gattona) si PIANTANO dove c'e' posto e
       restano li' finche' il passo non finisce: non scivolano;
     · braccia e gambe sono tubi di gomma, come nei cartoni di allora, e
       girano attorno agli spigoli invece di passarci dentro;
     · quello che c'e' nella stanza glielo dice spazio.js.
   Chi decide che cosa fare e' mente.js: qui c'e' solo il corpo.
   Misure in passi (un passo = 11 cm): alto 11 e mezzo.
   ========================================================= */
import * as T from 'three';
import { Foglio, guazzo, daCarta, velo } from './tratto.js?v=2';
const { PI, sin, cos, min, max, abs, hypot, atan2, sqrt, exp, random, floor, sign } = Math;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), cl = (x, a, b) => max(a, min(b, x)), giro = (a, b) => atan2(sin(a - b), cos(a - b)), liscia = x => x * x * (3 - 2 * x), mescola = (a, b, k) => a + (b - a) * k, SU = V(0, 1, 0);
const NERO = [.043, .031, .047], BIANCO = [.945, .902, .800], ROSA = [.80, .56, .50], ROSSO = [.80, .10, .07], IO = 232;   // IO: il suo numero. La penna fra due pezzi suoi passa solo dove uno sta davanti all'altro (tratto.js)
const SCHIENA = 3.35, BRACCIO = 2.0, AVAMBRACCIO = 1.95, COSCIA = 2.2, STINCO = 2.25, ALTO = 4.3;

/* ---------- LA PELLE: tubi che si rifanno a ogni fotogramma ---------- */
class Pelle {
  constructor() { this.n = 0; this.c = []; this.k = []; this.i = []; }
  tubo(anelli, lati, col, id) { const v0 = this.n, h = { v0, anelli, lati }; for (let r = 0; r < anelli; r++) for (let j = 0; j < lati; j++) { this.c.push(...col); this.k.push(id / 256); if (r) { const a = v0 + (r - 1) * lati + j, b = v0 + (r - 1) * lati + (j + 1) % lati; this.i.push(a, b, b + lati, a, b + lati, a + lati); } } this.n += anelli * lati; return h; }
  mesh(luce) { const g = new T.BufferGeometry(), n = this.n; this.P = new Float32Array(n * 3); this.N = new Float32Array(n * 3); g.setAttribute('position', this.aP = new T.BufferAttribute(this.P, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', this.aN = new T.BufferAttribute(this.N, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('numero', new T.Float32BufferAttribute(this.k, 1)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(n * 2).fill(-9), 2)); g.setIndex(this.i); const m = new T.Mesh(g, guazzo({ luce, muove: true, pieno: 1 })); m.frustumCulled = false; m.raycast = () => { }; this.m = m; return m; }
  /* un giro di punti attorno a c. a, b: i due assi; ra, rb: i raggi; t, nt: quanto la normale guarda lungo il tubo; denti: l'orlo strappato */
  anello(h, r, c, a, b, ra, rb, t, nt, denti = 0) { const { P, N } = this, L = h.lati; let i = (h.v0 + r * L) * 3; for (let j = 0; j < L; j++) { const q = j / L * 2 * PI, u = cos(q), w = sin(q), d = denti ? denti * (j % 2 ? 1 : -.35) * (1 + .5 * sin(j * 2.7)) : 0; P[i] = c.x + a.x * u * ra + b.x * w * rb + t.x * d; P[i + 1] = c.y + a.y * u * ra + b.y * w * rb + t.y * d; P[i + 2] = c.z + a.z * u * ra + b.z * w * rb + t.z * d; const k = sqrt(max(0, 1 - nt * nt)); N[i] = (a.x * u + b.x * w) * k + t.x * nt; N[i + 1] = (a.y * u + b.y * w) * k + t.y * nt; N[i + 2] = (a.z * u + b.z * w) * k + t.z * nt; i += 3; } }
  /* un tubo lungo i punti Q (tanti quanti gli anelli), grosso R. lato: da che parte tenere il primo asse, cosi' non si torce. piatto: quanto e' schiacciato */
  lungo(h, Q, R, lato, piatto = 1, denti) { const n = h.anelli; tA.copy(lato); for (let r = 0; r < n; r++) { const p = Q[max(0, r - 1)], q = Q[min(n - 1, r + 1)]; tT.subVectors(q, p); if (tT.lengthSq() < 1e-8) tT.copy(tU); else tT.normalize(); tU.copy(tT); tA.addScaledVector(tT, -tA.dot(tT)); if (tA.lengthSq() < 1e-6) tA.set(tT.y, tT.z, tT.x).addScaledVector(tT, -(tT.y * tT.x + tT.z * tT.y + tT.x * tT.z)); tA.normalize(); tB.crossVectors(tT, tA); const k = r && r < n - 1 ? cl((R[r - 1] - R[r + 1]) * .9, -.9, .9) : r ? .9 : -.9; this.anello(h, r, Q[r], tA, tB, R[r], R[r] * piatto, tT, k, denti && r === denti[0] ? denti[1] : 0); } }
  /* un uovo: c, i tre assi, i tre raggi (y e' l'asse lungo) */
  uovo(h, c, x, y, z, rx, ry, rz) { const n = h.anelli; for (let r = 0; r < n; r++) { const f = -PI / 2 + PI * r / (n - 1), k = max(0, cos(f)), s = sin(f); tC.copy(c).addScaledVector(y, s * ry); this.anello(h, r, tC, z, x, rz * k, rx * k, y, s); } }
  fine() { this.aP.needsUpdate = this.aN.needsUpdate = true; }
}
const tA = V(), tB = V(), tC = V(), tT = V(), tU = V(0, 1, 0);

/* ---------- la testa: un pezzo solo, duro ---------- */
const PROFILO = [[0, -1.36], [.46, -1.30], [.86, -1.04], [1.13, -.58], [1.29, -.05], [1.31, .42], [1.13, .90], [.72, 1.25], [.32, 1.40], [0, 1.43]];
const raggioTesta = y => { for (let i = 1; i < PROFILO.length; i++) if (y <= PROFILO[i][1]) { const [a, b] = PROFILO[i - 1], [c, d] = PROFILO[i]; return a + (c - a) * (y - b) / (d - b); } return 0; };
const faccia = (x, y) => { const r = raggioTesta(y), a = r > abs(x) ? sqrt(r * r - x * x) * 1.02 : 0, q = 1 - (x / .92) ** 2 - ((y + .52) / .62) ** 2, b = q > 0 ? .80 + .46 * sqrt(q) : 0; return max(a, b); };   // quanto sporge la faccia li'
function toppa(cx, cy, rx, ry, alza, col, id) {   // una macchia di colore appoggiata sulla faccia
  const P = [], N = [], C = [], K = [], U = [], I = [], n = 20, g = new T.BufferGeometry(), z0 = faccia(cx, cy), v = (x, y, k) => { P.push(x - cx, y - cy, faccia(x, y) + alza * (1 - k * k) + .035 - z0); N.push(0, 0, 1); C.push(...col); K.push(id); U.push(-9, -9); }; v(cx, cy, 0); for (const k of [.5, 1]) for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; v(cx + cos(a) * rx * k, cy + sin(a) * ry * k, k); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(0, 1 + i, 1 + j, 1 + i, 1 + n + i, 1 + n + j, 1 + i, 1 + n + j, 1 + j); }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('numero', new T.Float32BufferAttribute(K, 1)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return { g, x: cx, y: cy, z: z0 };
}
function creaTesta(luce) {
  const te = new T.Group(), f = new Foglio({ lato: 8, seme: 11 }), o = { id: IO }; f.tornio(PROFILO, '#0b080c', { ...o, lati: 26, sz: 1.02 }); f.palla(.92, .62, .46, '#0b080c', { ...o, y: -.52, z: .80, lati: 16, giri: 9 }); f.palla(.15, .13, .15, '#0b080c', { ...o, y: -.13, z: 1.36, lati: 9, giri: 6 }); for (const s of [-1, 1]) f.in({ x: s * 1.30, y: -.02, z: -.05, rz: s * -.16, ry: s * .35 }, () => f.palla(.15, .40, .30, '#0b080c', { ...o, lati: 10, giri: 7 }));
  /* i capelli: pochi, e nessuno sta giu'. Sotto un tavolo si schiacciano */
  const ca = new Foglio({ lato: 8, seme: 12 });
  for (const [x, z, l, a, b, c] of [[0, .1, 1.05, .35, .5, .10], [.35, .2, .85, .9, .2, .09], [-.35, .15, .95, -.7, .4, .09], [.15, -.35, .9, .4, -.7, .09], [-.2, -.4, .8, -.6, -.8, .08], [.62, -.1, .65, 1.2, -.3, .08], [-.62, -.05, .7, -1.2, -.1, .08], [.12, .55, .7, .1, 1.2, .085], [-.18, .5, .62, -.4, 1.1, .08]]) { const L = [], y0 = 1.43 - (x * x + z * z) * .52; for (let i = 0; i <= 6; i++) { const t = i / 6; L.push([x + a * t * t * .75, y0 - .12 + l * t - .42 * t * t * abs(a + b * .4), z + b * t * t * .70]); } for (let i = 0; i < 6; i++) ca.asta([L[i][0], L[i][1] - 1.15, L[i][2]], [L[i + 1][0], L[i + 1][1] - 1.15, L[i + 1][2]], c * (1 - i / 6) + .012, c * (1 - (i + 1) / 6) + .012, '#0b080c', { ...o, lati: 5 }); }
  const cap = new T.Mesh(f.geometria(), guazzo({ luce, muove: true, pieno: 1 })), ciuffo = new T.Mesh(ca.geometria(), cap.material); ciuffo.position.y = 1.15; te.add(cap, ciuffo);
  const mO = guazzo({ luce, muove: true, pieno: 1 }), tondo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,60,30,.85)'); q.addColorStop(.35, 'rgba(230,24,12,.34)'); q.addColorStop(1, 'rgba(120,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const occhi = [-1, 1].map(s => { const p = new T.Group(), A = toppa(s * .50, .16, .255, .345, .05, [.86, .07, .045], 1), B = toppa(s * .50, .16, .135, .20, .085, [1.0, .30, .16], 1); p.position.set(A.x, A.y, A.z); p.add(new T.Mesh(A.g, mO), new T.Mesh(B.g, mO)); const al = new T.Mesh(new T.PlaneGeometry(1.9, 1.9), daCarta(velo({ map: tondo, somma: 1, opacity: 1 }))); al.position.set(s * .10, 0, .26); al.rotation.y = s * .36; al.renderOrder = 8; p.add(al); p.al = al; te.add(p); return p; });
  /* la bocca: non c'e', finche' non si apre. I denti li disegna lei */
  const uB = { value: 0 }, gb = new T.PlaneGeometry(1.24, 1.24, 12, 12); { const p = gb.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, faccia(p.getX(i), p.getY(i) - .66) + .045); }
  const bocca = new T.Mesh(gb, new T.ShaderMaterial({ uniforms: { uB }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float uB;
    void main(){float a=max(.001,uB);vec2 p=vec2(u.x/(.62+.16*a),u.y/a);float r=length(p);if(r>1.||uB<.05)discard;float d=abs(fract(u.x*4.2+.5)-.5)*2.,bo=a*sqrt(max(0.,1.-p.x*p.x)),su=smoothstep(.03,.0,(bo-u.y)-(.20*a+.05)*(1.-d*d*.55)),giu=smoothstep(.03,.0,(u.y+bo)-(.15*a+.05)*(.45+.55*d*d));
    vec3 c=mix(vec3(.26,.006,.004),vec3(.010,0.,0.),smoothstep(1.,.45,r));c=mix(c,vec3(.62,.55,.42),max(su,giu)*smoothstep(.90,.70,abs(p.x)));gl_FragColor=vec4(pow(c,vec3(.4545)),1.);}` })); bocca.position.y = -.66; te.add(bocca);
  te.traverse(m => { if (m.isMesh) { m.frustumCulled = false; m.raycast = () => { }; } }); return { te, occhi, bocca, uB, ciuffo };
}

/* ===================== IL CORPO ===================== */
const vuoto = { d: () => 9, spingi: () => 0, altezza: () => 0 };
export function creaLui(gruppo, luce) {
  const g = new T.Group(), sk = new Pelle(), { te, occhi, bocca, uB, ciuffo } = creaTesta(luce); g.name = 'il bambino'; gruppo.add(g); let SP = vuoto;
  const NT = 14, NA = 11, NG = 11, h = { busto: sk.tubo(NT, 18, NERO, IO), collo: sk.tubo(6, 10, NERO, IO), br: [0, 1].map(() => sk.tubo(NA, 9, NERO, IO)), ga: [0, 1].map(() => sk.tubo(NG, 10, NERO, IO)), pa: [0, 1].map(() => sk.tubo(7, 10, NERO, IO)), di: [0, 1].map(() => [0, 1, 2, 3].map(() => sk.tubo(6, 6, NERO, IO))), sc: [0, 1].map(() => [sk.tubo(6, 10, NERO, IO), sk.tubo(7, 10, NERO, IO)]) };
  /* il coniglio di pezza */
  const co = { or: [0, 1].map(i => sk.tubo(7, 7, BIANCO, 181 + i)), te: sk.tubo(8, 12, BIANCO, 183), cu: sk.tubo(8, 12, BIANCO, 184), br: [0, 1].map(i => sk.tubo(5, 7, BIANCO, 185 + i)), ga: [0, 1].map(i => sk.tubo(6, 7, BIANCO, 187 + i)), oc: [0, 1].map(() => sk.tubo(4, 6, ROSSO, 189)), na: sk.tubo(4, 6, ROSA, 190) };
  g.add(sk.mesh(luce), te);

  /* le pose: tutto quello che si muove piano */
  const F = V(), L = V(), Fb = V(), Lb = V(), H = V(), N = V(), Tt = V(), R = V(), v = V(), w = V(), u = V(), sp = V(), hO = V(0, ALTO, 0), nO = V(0, 7.7, 0), tO = V(0, 9.5, 0), guarda = V(0, 0, 1), coda = V(), vR = V(), R0 = V(), gi = V(), po = V();
  const s = { w4: 0, acc: 0, aria: 0, ca: 0, fase: 0, soffio: 0, svelto: 0, groppa: 0, rab: 0, tic: 0 };
  const piede = [0, 1].map(i => ({ p: V(), da: V(), a: V(), u: -1, yaw: 0, s: i ? 1 : -1, q: V() })), ginocchio = [0, 1].map(i => ({ p: V(), da: V(), a: V(), u: -1, s: i ? 1 : -1, piede: V() })), mano = [0, 1].map(i => ({ p: V(), da: V(), a: V(), u: -1, s: i ? 1 : -1, off: V((i ? 1 : -1) * .9, -4, 0), q: V(), fd: V(0, -1, 0), pn: V(), curl: .2, apri: 0, wp: 0, vel: V() }));
  const QA = [0, 1].map(() => Array.from({ length: NA }, () => V())), QG = [0, 1].map(() => Array.from({ length: NG }, () => V())), QT = Array.from({ length: NT }, () => V()), QC = Array.from({ length: 6 }, () => V()), QD = Array.from({ length: 6 }, () => V()), RD = [.15, .155, .15, .135, .10, 0];
  const RA = Array.from({ length: NA }, (_, i) => i < 4 ? .40 + i * .055 : i === 4 ? .33 : .33 - (i - 4) * .010), RG = Array.from({ length: NG }, (_, i) => i < 5 ? .50 + i * .02 : i === 5 ? .40 : .38 - (i - 5) * .014);
  /* il coniglio e' una catena: orecchie, testa, pancia, sedere, e quattro zampe */
  const C = Array.from({ length: 8 }, () => ({ p: V(), v: V() })), LEGA = [[0, 1, 1.15], [1, 2, .80], [2, 3, .72], [2, 4, .72], [2, 5, .72], [3, 6, .95], [3, 7, .95], [1, 3, 1.45]];
  const io = {
    g, te, mani: mano, piedi: piede, ginocchia: ginocchio, sfere: [], testaQui: V(0, 9.7, 0), sguardo: guarda, petto: N, bacino: H, pelle: sk, s, C,
    /* che cosa deve fare. gesto: vedi GESTI. k: a che punto e' (0..1). mira: che cosa guarda. presa: dove mette la mano. testaA: dove mette la testa */
    o: { x: 0, y: 0, z: 0, dir: 0, vel: 0, modo: 0, acc: 0, aria: 0, gesto: '', k: 0, mira: null, presa: null, testaA: null, apre: 0, rabbia: 0, furtivo: 0, tieni: 1, storta: 0, svelto: 0 },
    set spazio(x) { SP = x || vuoto; }, riparti,
    muovi,
    /* per la prova degli urti: i centri e i raggi di tutto quello che si vede */
    assi() { const L = []; for (let i = 3; i < NT; i++) L.push(['busto', QT[i], RTB[i]]); for (const i of [0, 1]) { QA[i].forEach((p, k) => k > 2 && L.push(['braccio', p, RA[k]])); QG[i].forEach((p, k) => k > 2 && L.push(['gamba', p, RG[k]])); L.push(['mano', mano[i].q, .36], ['piede', piede[i].q, .36]); } L.push(['testa', Tt, 1.30]); C.forEach((c, i) => i && L.push(['coniglio', c.p, i === 1 ? .5 : i < 4 ? .5 : .18])); return L; }
  };
  const RTB = [0, 1.18, 1.26, 1.22, 1.13, 1.03, .97, .95, .95, .92, .80, .58, .36, .30].map(x => x * .86);
  /* tutto fermo, in piedi, qui */
  function riparti() {
    const o = io.o; Object.assign(s, { w4: o.modo, acc: 0, aria: 0, ca: 0, fase: 0, groppa: 0, rab: 0 }); R.set(o.x, o.y, o.z); R0.copy(R); F.set(sin(o.dir), 0, cos(o.dir)); L.set(cos(o.dir), 0, -sin(o.dir)); coda.copy(R).addScaledVector(F, -1.2); hO.set(0, ALTO, 0); nO.set(0, 7.7, 0); tO.set(0, 9.5, 0); guarda.copy(F); for (const f of piede) { f.p.copy(R).addScaledVector(L, f.s * .72); f.u = -1; f.yaw = o.dir; } for (const f of ginocchio) { f.p.copy(R).addScaledVector(L, f.s * .72).addScaledVector(F, -3); f.u = -1; f.piede.copy(f.p).addScaledVector(F, -1.9); } for (const m of mano) { m.p.copy(R).addScaledVector(L, m.s).addScaledVector(F, 1); m.u = -1; m.wp = o.modo; m.off.copy(L).multiplyScalar(m.s * 1.3).addScaledVector(SU, -4); } C.forEach((c, i) => { c.p.copy(R).addScaledVector(L, -1.4).addScaledVector(SU, 3.6 - i * .4); c.v.set(0, 0, 0); });
  }
  const terra = (x, z, y0) => y0 > .1 ? max(SP.altezza(x, z, y0) || 0, y0 > 0 && SP !== vuoto ? 0 : y0) : 0;
  /* un posto libero vicino a p per piantarci qualcosa largo r */
  function posto(p, r, y0) { if (y0 > .1 || SP === vuoto) return p; if (SP.d(p.x, .55, p.z) >= r) return p; w.set(p.x, .55, p.z); SP.spingi(w, r, 4); p.x = w.x; p.z = w.z; return p; }
  /* due ossa: dal giunto A alla punta C, il gomito verso polo. Se e' lontano la gomma si allunga */
  function giunto(A, B, l1, l2, polo, out) { v.subVectors(B, A); let d = v.length() || .01; const m = (l1 + l2) * .995, k = d > m ? d / m : 1; l1 *= k; l2 *= k; v.divideScalar(d); const a = cl((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), e = sqrt(max(0, 1 - a * a)) * l1; u.copy(polo).addScaledVector(v, -polo.dot(v)); if (u.lengthSq() < 1e-6) u.set(v.y, -v.x, .1); u.normalize(); return out.copy(A).addScaledVector(v, a * l1).addScaledVector(u, e); }
  /* il tubo da A a C passando dal gomito, tondo; poi gira attorno a quello che trova */
  function gomma(Q, A, J, B, r) { const n = Q.length, mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, mz = (A.z + B.z) / 2, qx = J.x + (J.x - mx) * .55, qy = J.y + (J.y - my) * .55, qz = J.z + (J.z - mz) * .55; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; Q[i].set(A.x * a + qx * b + B.x * c, A.y * a + qy * b + B.y * c, A.z * a + qz * b + B.z * c); }
    if (SP !== vuoto) for (let g = 0; g < 2; g++) { let m = 0; for (let i = 1; i < n - 1; i++) m += SP.spingi(Q[i], r + .10, 2); if (m < .02) break; if (!g) for (let i = 1; i < n - 1; i++) { Q[i].x = Q[i].x * .6 + (Q[i - 1].x + Q[i + 1].x) * .2; Q[i].y = Q[i].y * .6 + (Q[i - 1].y + Q[i + 1].y) * .2; Q[i].z = Q[i].z * .6 + (Q[i - 1].z + Q[i + 1].z) * .2; } } for (let i = 1; i < n - 1; i++) if (Q[i].y < r) Q[i].y = r; }

  /* ---------- I GESTI: dove va una mano (i: 0 quella del coniglio, 1 l'altra). Torna true se la mano e' occupata (non si appoggia per terra) ---------- */
  const GESTI = {
    conta(o, i, m, t) { p_.copy(io.testaQui).addScaledVector(F, 1.12).addScaledVector(L, m.s * .62).addScaledVector(SU, .22); fd.copy(SU).addScaledVector(L, -m.s * .35); pn.copy(F).negate(); m.cT = .10; m.aT = .2; return 1; },
    zampe(o, i, m, t) { p_.copy(N).addScaledVector(F, 1.55).addScaledVector(L, m.s * .74).addScaledVector(SU, -.75 + .16 * sin(s.fase * 4 * PI + i * 2)); fd.copy(F).multiplyScalar(.75).addScaledVector(SU, -.65); pn.copy(SU).negate().addScaledVector(F, -.5); m.cT = .35; m.aT = .1; return 0; },
    caccia(o, i, m, t) { p_.copy(N).addScaledVector(Fb, 2.9 + .35 * sin(t * 8 + i * 2)).addScaledVector(L, m.s * (.95 + .2 * sin(t * 6 + i))).addScaledVector(SU, -.15 + .3 * sin(t * 9 + i * 2.4)); fd.copy(Fb).addScaledVector(SU, .15); pn.copy(SU).negate(); m.cT = .22 + .22 * sin(t * 11 + i * 1.7); m.aT = 1; return 0; },
    visiera(o, i, m, t) { if (!i) return -1; p_.copy(io.testaQui).addScaledVector(guarda, 1.25).addScaledVector(L, .5).addScaledVector(SU, .62); fd.copy(L).multiplyScalar(-1).addScaledVector(F, .25); pn.copy(SU).negate(); m.cT = .05; m.aT = 0; return 1; },
    carica(o, i, m, t) { if (!i) return -1; const k = liscia(min(1, o.k * 1.4)); p_.copy(N).addScaledVector(SU, 1.4 * k + .3).addScaledVector(F, .4 - 1.3 * k).addScaledVector(L, 1.5 + .4 * k); fd.copy(SU).addScaledVector(F, .5); pn.copy(F); m.cT = .12; m.aT = 1.2; return 1; },
    colpo(o, i, m, t) { if (!i) return -1; p_.copy(o.presa); fd.subVectors(o.presa, N).normalize(); pn.copy(SU).negate(); m.cT = o.k > .8 ? .95 : .08; m.aT = 1.2; m.ve = 34; return 1; },
    infila(o, i, m, t) { if (i) { p_.copy(o.presa); fd.subVectors(o.presa, N).setY(0).normalize(); pn.copy(SU).negate(); m.cT = .15 + .30 * max(0, sin(t * 7)); m.aT = 1; m.ve = 16; return 1; } p_.copy(R).addScaledVector(F, .9).addScaledVector(L, -1.35).setY(R.y + .34); fd.copy(F); pn.copy(SU).negate(); m.cT = .05; m.aT = .6; return 1; },
    martella(o, i, m, t) { const k = o.k < .55 ? liscia(o.k / .55) : 1 - (o.k - .55) / .12; if (k > 0) { p_.copy(N).addScaledVector(SU, 2.0 * k).addScaledVector(F, .9 - .5 * k).addScaledVector(L, m.s * .6); fd.copy(SU); } else { p_.copy(o.presa).addScaledVector(L, m.s * .55); fd.copy(F); } pn.copy(F); m.cT = 1; m.aT = 0; m.ve = k > 0 ? 16 : 36; return 1; },
    sfonda(o, i, m, t) { const k = cl(o.k * 1.25 - (i ? 0 : .22), 0, 1), e = liscia(cl((k - .35) / .45, 0, 1)); p_.copy(N).addScaledVector(SU, 1.6 - 4.0 * e).addScaledVector(F, -.3 + 3.2 * sin(e * PI * .8)).addScaledVector(L, m.s * (1.7 - 2.4 * e)); fd.copy(F).addScaledVector(SU, .5 - e); pn.copy(L).multiplyScalar(-m.s); m.cT = 1; m.aT = 0; m.ve = 26; return 1; },
    ahi(o, i, m, t) { if (!i) return -1; p_.copy(N).addScaledVector(F, 1.7).addScaledVector(L, .7 + .35 * sin(t * 38)).addScaledVector(SU, .55 + .2 * cos(t * 33)); fd.copy(SU).addScaledVector(L, .5 * sin(t * 38)); pn.copy(F).negate(); m.cT = 0; m.aT = 1.3; m.ve = 40; return 1; },
    cade(o, i, m, t) { p_.copy(N).addScaledVector(SU, 2.5 + .3 * sin(t * 22 + i * 2)).addScaledVector(L, m.s * (1.4 + .3 * cos(t * 19 + i))); fd.copy(SU); pn.copy(F); m.cT = 0; m.aT = 1.2; return 1; },
    rincorsa(o, i, m, t) { p_.copy(N).addScaledVector(F, -1.7).addScaledVector(SU, -1.5).addScaledVector(L, m.s * 1.35); fd.copy(F).negate().addScaledVector(SU, -.4); pn.copy(L).multiplyScalar(-m.s); m.cT = .3; m.aT = .4; return 1; },
    volo(o, i, m, t) { p_.copy(N).addScaledVector(F, 2.1).addScaledVector(SU, .9 - .6 * o.k).addScaledVector(L, m.s * 1.15); fd.copy(F).addScaledVector(SU, -.3); pn.copy(SU).negate(); m.cT = .1; m.aT = 1; m.ve = 20; return 1; },
    rabbia(o, i, m, t) { p_.copy(N).addScaledVector(F, .9).addScaledVector(L, m.s * 1.35).addScaledVector(SU, -2.0 + .8 * max(0, sin(t * 13 + i * PI))); fd.copy(F); pn.copy(SU).negate(); m.cT = 1; m.aT = 0; m.ve = 26; return 1; },
    mangia(o, i, m, t) { if (!i) return -1; p_.copy(o.presa); fd.copy(guarda).multiplyScalar(-.3).addScaledVector(SU, 1); pn.copy(guarda).negate(); m.cT = .97; m.aT = .5; m.ve = 40; return 1; },
    abbraccia(o, i, m, t) { p_.copy(N).addScaledVector(F, 1.62).addScaledVector(L, m.s * .30).addScaledVector(SU, (i ? -1.75 : -1.0) + .03 * sin(t * 1.7)); fd.copy(L).multiplyScalar(-m.s).addScaledVector(SU, i ? .25 : .45); pn.copy(F).negate(); m.cT = .35; m.aT = 0; return 1; }
  }, p_ = V(), fd = V(), pn = V();

  function muovi(t, dt) {
    const o = io.o; dt = min(dt, .05); const V1 = (a, b, k) => a + (b - a) * (1 - exp(-dt * k)); R.set(o.x, o.y, o.z); vR.subVectors(R, R0).divideScalar(max(dt, 1e-3)); vR.y = 0; if (vR.length() > 14) vR.set(0, 0, 0); R0.copy(R); F.set(sin(o.dir), 0, cos(o.dir)); L.set(cos(o.dir), 0, -sin(o.dir));
    const ge = GESTI[o.gesto] ? o.gesto : ''; s.w4 = V1(s.w4, o.modo, o.svelto ? 13 : 8); s.acc = V1(s.acc, o.acc, 9); s.aria = V1(s.aria, o.aria, 22); s.ca = V1(s.ca, min(1, o.vel / 1.4), 9); s.fu = V1(s.fu || 0, o.furtivo, 6); s.rab = V1(s.rab, o.rabbia, 8); const w4 = s.w4 * (1 - s.aria), ca = s.ca, acc = s.acc * (1 - w4);
    const lungo = mescola(1.75 + o.vel * .27, 1.55 + o.vel * .16, w4), T2 = o.vel > .1 ? 2 * lungo / o.vel : 1; if (o.vel > .1) s.fase += dt / T2; const f2 = s.fase * 2 * PI;
    /* la coda del corpo: il sedere passa dove e' passata la testa */
    { const dx = R.x - coda.x, dz = R.z - coda.z, l = hypot(dx, dz) || .01, m = 3.05; coda.y = R.y; if (l > m) { coda.x = R.x - dx / l * m; coda.z = R.z - dz / l * m; } else if (l < 2.3 && w4 > .3) { const k = (l < .3 ? F.x : dx / l), q = (l < .3 ? F.z : dz / l), e = 1 - exp(-dt * 7); coda.x += (R.x - k * 2.3 - coda.x) * e; coda.z += (R.z - q * 2.3 - coda.z) * e; } if (R.y < .1 && w4 > .05) { w.set(coda.x, 2.2, coda.z); SP.spingi(w, 1.05, 2); coda.x = w.x; coda.z = w.z; } if (R.y > .1) { const e = 1 - exp(-dt * 6); coda.x += (R.x - F.x * 2.0 - coda.x) * e; coda.z += (R.z - F.z * 2.0 - coda.z) * e; } }
    Fb.set(R.x - coda.x, 0, R.z - coda.z); if (Fb.lengthSq() < .04) Fb.copy(F); Fb.normalize().multiplyScalar(w4).addScaledVector(F, 1 - w4 + .001).normalize(); Lb.set(Fb.z, 0, -Fb.x);
    /* il bacino e le spalle: in piedi, chino, a quattro zampe, in volo */
    const batt = cos(f2 * 2), pend = .05 + .034 * o.vel * ca + .30 * s.fu + (ge === 'conta' ? .10 : 0), pi = mescola(pend, 1.02, acc), hh = mescola(ALTO - .10 * ca - .45 * s.fu + .17 * ca * batt + .03 * sin(t * 1.7), 1.75, acc) + s.rab * .25 * abs(sin(t * 13)), hb = mescola(-.10 - .25 * s.fu, -1.0, acc);
    H.copy(R).addScaledVector(F, hb).addScaledVector(L, .16 * ca * sin(f2)); H.y += hh; N.copy(H).addScaledVector(F, sin(pi) * SCHIENA).addScaledVector(SU, cos(pi) * SCHIENA).addScaledVector(L, -.10 * ca * sin(f2));
    if (w4 > .001) { v.set(coda.x, R.y + 2.72 + .12 * ca * batt, coda.z).addScaledVector(Lb, .16 * ca * sin(f2)); H.lerp(v, w4); v.set(R.x, R.y + 3.15 - .14 * ca * batt, R.z).addScaledVector(Lb, -.14 * ca * sin(f2)); N.lerp(v, w4); }
    if (s.aria > .001) { v.copy(R).addScaledVector(F, -1.0); v.y += 2.5; H.lerp(v, s.aria); v.copy(R).addScaledVector(F, 1.3); v.y += 4.1; N.lerp(v, s.aria); }
    { const k = 1 - exp(-dt * 18); v.subVectors(H, R); hO.lerp(v, k); H.copy(R).add(hO); v.subVectors(N, R); nO.lerp(v, k); N.copy(R).add(nO); } if (SP.spingi(N, .95, 2) > 0) nO.subVectors(N, R); if (SP.spingi(H, .98, 2) > 0) hO.subVectors(H, R); sp.subVectors(N, H).normalize();
    /* la testa */
    const piano = cl(1 - sp.y, 0, 1); Tt.copy(N).addScaledVector(SU, mescola(1.80, .84, piano)).addScaledVector(Fb, .12 + .35 * s.fu + 1.28 * piano).addScaledVector(L, .10 * sin(t * .8)); if (o.testaA) { v.set(o.testaA.x, o.testaA.y, o.testaA.z); const d = v.distanceTo(N); if (d > 3.3) v.sub(N).multiplyScalar(3.3 / d).add(N); Tt.lerp(v, o.testaA.k ?? 1); }
    { v.subVectors(Tt, R); tO.lerp(v, 1 - exp(-dt * 15)); Tt.copy(R).add(tO); if (Tt.y < R.y + 1.4) Tt.y = R.y + 1.4; const d = v.subVectors(Tt, N).length(); if (d < 1.55) Tt.addScaledVector(v.normalize(), 1.55 - d); if (SP.spingi(Tt, 1.44, 5) > .01) { if (Tt.y < R.y + 1.38) Tt.y = R.y + 1.38; tO.subVectors(Tt, R); } }
    if (o.mira) { w.set(o.mira.x - Tt.x, o.mira.y - Tt.y, o.mira.z - Tt.z); if (w.lengthSq() < .01) w.copy(Fb); w.normalize(); } else w.copy(Fb).multiplyScalar(cos(o.sg || 0)).addScaledVector(Lb, sin(o.sg || 0)).addScaledVector(SU, o.su ?? -.12).normalize();
    { let a = giro(atan2(w.x, w.z), atan2(Fb.x, Fb.z)); a = cl(a, -1.35, 1.35); const b = cl(Math.asin(cl(w.y, -1, 1)), -1.05, .8), q = atan2(Fb.x, Fb.z) + a; w.set(sin(q) * cos(b), sin(b), cos(q) * cos(b)); guarda.lerp(w, 1 - exp(-dt * (o.lesto || 8))).normalize(); }
    if (random() < dt * .22 && !ge) s.tic = .18; s.tic = max(0, s.tic - dt); const rol = (o.storta || 0) + (s.tic > 0 ? .28 : 0) + .06 * sin(t * .9) + .07 * ca * sin(f2); s.rol = V1(s.rol || 0, rol, 9); te.position.copy(Tt); u.copy(Tt).add(guarda); M4.lookAt(u, Tt, SU); te.quaternion.setFromRotationMatrix(M4); te.rotateZ(s.rol); io.testaQui.copy(Tt); { const a = SP === vuoto ? 2.4 : SP.d(Tt.x, Tt.y + 1.5, Tt.z) + 1.5; ciuffo.scale.y = V1(ciuffo.scale.y, cl((a - 1.30) / 1.05, .12, 1), 14); ciuffo.rotation.x = V1(ciuffo.rotation.x, -.05 * min(8, o.vel) * ca, 6); }
    uB.value = V1(uB.value, o.apre, 14); { const k = 1 + max(0, uB.value - .6) * .9; bocca.scale.set(k, k, 1); bocca.position.z = 0; } bocca.visible = uB.value > .04; { const b = t % 4.3 < .12 || o.chiudi ? .10 : 1, q = b * (1 + .22 * o.apre); occhi.forEach((e, i) => { e.children[0].scale.y = e.children[1].scale.y = V1(e.children[0].scale.y, q, 30); e.rotation.z = (i ? 1 : -1) * -.42 * (o.svelto || s.rab > .3 ? 1 : 0); e.al.material.opacity = (.62 + .38 * min(1, o.apre * 1.5)) * (b < .5 ? .1 : 1) * (.93 + .07 * sin(t * 17)); }); }

    /* ---------- i piedi ---------- */
    const sw = mescola(.44, .5, min(1, o.vel / 6)), alza = mescola(.55 + .10 * o.vel, 1.65, s.fu) * (1 - w4), largo = .72 + .28 * acc;
    for (const f of piede) {
      const i = f.s > 0 ? 1 : 0, ph = ((s.fase + i * .5) % 1 + 1) % 1; v.copy(R).addScaledVector(F, .15 + .35 * acc).addScaledVector(L, f.s * largo);
      if (w4 > .97 || s.aria > .5) { f.p.copy(v); f.p.y = R.y; f.u = -1; f.yaw = o.dir; }
      else if (ca > .22 && o.vel > .3) { if (ph < sw) { if (f.u < 0 || f.reazione) { f.da.copy(f.p); f.reazione = 0; } f.u = ph / sw; f.a.copy(v).addScaledVector(vR, (1 - f.u) * sw * T2 + (1 - sw) * T2 * .5); f.a.y = R.y; posto(f.a, .62, R.y); const e = liscia(f.u); f.p.lerpVectors(f.da, f.a, e); f.p.y = max(terra(f.p.x, f.p.z, R.y), mescola(f.da.y, R.y, e)) + sin(f.u * PI) * alza; f.yaw += giro(o.dir, f.yaw) * min(1, dt * 12); } else if (f.u >= 0) { f.u = -1; f.p.y = terra(f.p.x, f.p.z, R.y); f.giu = 1; } if (f.u < 0 && hypot(f.p.x - v.x, f.p.z - v.z) > lungo * 1.5) { f.p.x += (v.x - f.p.x) * min(1, dt * 9); f.p.z += (v.z - f.p.z) * min(1, dt * 9); } }
      else { const al = piede[1 - i]; if (f.u >= 0) { f.u += dt / (s.rab > .3 ? .13 : .24); if (!f.reazione) { f.reazione = 1; f.da.copy(f.p); f.u = 0; } f.a.copy(v); f.a.y = R.y; posto(f.a, .62, R.y); const e = min(1, f.u); f.p.lerpVectors(f.da, f.a, liscia(e)); f.p.y = max(terra(f.p.x, f.p.z, R.y), mescola(f.da.y, R.y, e)) + sin(e * PI) * (s.rab > .3 ? 1.5 : .5); f.yaw += giro(o.dir, f.yaw) * min(1, dt * 14); if (f.u >= 1) { f.u = -1; f.p.y = terra(f.p.x, f.p.z, R.y); f.giu = 1; } } else if (al.u < 0 && (hypot(f.p.x - v.x, f.p.z - v.z) > .5 || abs(giro(o.dir, f.yaw)) > .6 || s.rab > .3)) { f.u = 0; f.reazione = 1; f.da.copy(f.p); } }
      if (f.p.y < R.y + .9) { w.set(f.p.x, max(.5, f.p.y + .4), f.p.z); if (SP.spingi(w, .5, 2) > 0 && R.y < .1) { f.p.x = w.x; f.p.z = w.z; } }
    }
    /* ---------- a quattro zampe: le ginocchia ---------- */
    for (const f of ginocchio) {
      const i = f.s > 0 ? 1 : 0, ph = ((s.fase + (1 - i) * .5) % 1 + 1) % 1; v.set(coda.x, R.y, coda.z).addScaledVector(Lb, f.s * .74).addScaledVector(Fb, .25);
      if (w4 < .03) { f.p.copy(v); f.u = -1; f.piede.copy(piede[i].p); } else pianta(f, v, ph, T2, lungo, .42, .24); w.subVectors(f.piede, f.p).setY(0); const l = w.length() || .01; if (l > 1.95) f.piede.copy(f.p).addScaledVector(w, 1.95 / l); else if (l < 1.5) f.piede.copy(f.p).addScaledVector(l < .2 ? w.copy(Fb).negate() : w.divideScalar(l), 1.5); f.piede.y = f.p.y + .10; if (R.y < .1) { w.set(f.piede.x, .5, f.piede.z); if (SP.spingi(w, .45, 2) > 0) { f.piede.x = w.x; f.piede.z = w.z; } }
    }
    function pianta(f, v, ph, T2, lungo, su, fermo) { if (ca > .15 && o.vel > .25) { if (ph < .5) { if (f.u < 0) f.da.copy(f.p); f.u = ph / .5; f.a.copy(v).addScaledVector(vR, (1 - f.u) * .5 * T2 + .25 * T2); f.a.y = R.y; posto(f.a, .5, R.y); const e = liscia(f.u); f.p.lerpVectors(f.da, f.a, e); f.p.y = max(terra(f.p.x, f.p.z, R.y), mescola(f.da.y, R.y, e)) + sin(f.u * PI) * su; } else if (f.u >= 0) { f.u = -1; f.p.y = terra(f.p.x, f.p.z, R.y); f.giu = 1; } } else { if (f.u >= 0) { f.u += dt / .2; const e = min(1, f.u); f.a.copy(v); f.a.y = R.y; posto(f.a, .5, R.y); f.p.lerpVectors(f.da, f.a, liscia(e)); f.p.y = max(terra(f.p.x, f.p.z, R.y), mescola(f.da.y, R.y, e)) + sin(e * PI) * su * .7; if (f.u >= 1) { f.u = -1; f.p.y = terra(f.p.x, f.p.z, R.y); } } else if (hypot(f.p.x - v.x, f.p.z - v.z) > .55 || abs(f.p.y - R.y) > 1.3) { f.u = 0; f.da.copy(f.p); } } if (hypot(f.p.x - v.x, f.p.z - v.z) > 2.6) { f.p.lerp(w.copy(v).setY(terra(v.x, v.z, R.y)), min(1, dt * 14)); } }

    /* ---------- le mani ---------- */
    s.groppa = V1(s.groppa, w4 > .4 || s.aria > .4 || !o.tieni && o.gesto !== 'abbraccia' ? 1 : 0, 7);
    for (const m of mano) {
      const i = m.s > 0 ? 1 : 0, ph = ((s.fase + i * .5) % 1 + 1) % 1; m.ve = 13; m.cT = .25; m.aT = .1; po.copy(m.q); let occ = ge ? GESTI[ge](o, i, m, t) : -1;
      if (occ < 0) { sh.copy(N).addScaledVector(sp, -.5).addScaledVector(Lb, m.s * .85); const a = sin(f2 + (i ? 0 : PI)) * ca * (i || !o.tieni ? 1 : .5) * (.7 + .16 * o.vel); p_.copy(sh).addScaledVector(SU, -3.55 + .35 * abs(a) * .5 + .05 * sin(t * 1.3 + i)).addScaledVector(L, m.s * (.50 + .06 * sin(t * .9))).addScaledVector(F, .25 + a); fd.copy(SU).negate().addScaledVector(F, .25); pn.copy(L).multiplyScalar(-m.s); m.cT = .3 + .05 * sin(t * 1.1 + i); occ = 0; }
      if (!i && o.tieni && s.groppa < .5) m.cT = 1;
      m.wp = V1(m.wp, w4 > .35 && !(occ > 0) ? 1 : 0, 12); v.subVectors(p_, N); m.off.lerp(v, 1 - exp(-dt * m.ve)); m.q.copy(N).add(m.off);
      if (m.wp > .01) { v.copy(R).addScaledVector(Lb, m.s * .98).addScaledVector(Fb, .95); if (R.y > .1) v.addScaledVector(Fb, -.35); pianta(m, v, ph, T2, lungo, .75, .2); w.copy(m.p); w.y += .30; m.q.lerp(w, m.wp); fd.lerp(w.copy(Fb).addScaledVector(Lb, m.s * .18), m.wp); pn.lerp(w.copy(SU).negate(), m.wp); m.cT = mescola(m.cT, m.u >= 0 ? .35 : .04, m.wp); m.aT = mescola(m.aT, .7, m.wp); } else { m.p.copy(R).addScaledVector(Lb, m.s * .98).addScaledVector(Fb, .95); m.p.y = R.y; m.u = -1; }
      if (m.q.y < .32) m.q.y = .32; const d = m.wp > .8 ? .42 : occ > 0 && (ge === 'colpo' || ge === 'infila') ? .46 : .74; SP.spingi(m.q, d, 3); if (m.wp < .5) m.off.subVectors(m.q, N); { const k = 1 - exp(-dt * 16); m.fd.lerp(fd.normalize(), k).normalize(); m.pn.lerp(pn.normalize(), k); m.pn.addScaledVector(m.fd, -m.pn.dot(m.fd)); if (m.pn.lengthSq() < 1e-4) m.pn.set(m.fd.y, m.fd.z, m.fd.x); m.pn.normalize(); m.curl = V1(m.curl, m.cT, m.ve); m.apri = V1(m.apri, m.aT, 12); } m.vel.subVectors(m.q, po).divideScalar(max(dt, 1e-3));
    }
    coniglio(t, dt, o); pelle(t); sfere(dt);
  }
  const M4 = new T.Matrix4(), sh = V(), an = V(), kn = V(), el = V(), pol = V(), hj = V(), lat = V();

  /* ---------- il coniglio: penzola dalla mano, oppure gli sta in groppa ---------- */
  function coniglio(t, dt, o) {
    const g = s.groppa, m = mano[0], n = 2, d = dt / n; lat.crossVectors(sp, Lb); if (lat.y < 0) lat.negate(); w.copy(m.q).addScaledVector(m.fd, .12).addScaledVector(m.pn, .16);
    for (let q = 0; q < n; q++) {
      for (let i = 0; i < 8; i++) { const c = C[i]; c.v.y -= 30 * d; c.v.multiplyScalar(exp(-d * 2.6)); c.v0 = c.v0 || V(); c.v0.copy(c.p); c.p.addScaledVector(c.v, d); }
      if (g < .5) C[0].p.copy(w); if (g > .02) { const k = min(1, g * 1.2), B = (c, a, b, e) => { v.copy(H).lerp(N, a).addScaledVector(lat, b).addScaledVector(Lb, e); c.p.lerp(v, k); }; B(C[0], 1.22, 1.95, .25); B(C[1], .98, 1.60, 0); B(C[2], .70, 1.52, 0); B(C[3], .46, 1.48, 0); B(C[4], .98, .95, .92); B(C[5], .98, .95, -.92); B(C[6], .36, .72, 1.12); B(C[7], .36, .72, -1.12); }
      if (o.gesto === 'abbraccia') { const B = (c, y, z, x) => c.p.lerp(v.copy(N).addScaledVector(SU, y).addScaledVector(F, z).addScaledVector(L, x), .8); B(C[0], 1.05, 1.45, .55); B(C[1], .02, 1.36, .34); B(C[2], -.78, 1.32, .16); B(C[3], -1.50, 1.30, .06); }
      for (let e = 0; e < 4; e++) { for (const [a, b, l] of LEGA) { const A = C[a], B = C[b]; v.subVectors(B.p, A.p); const r = v.length() || .01, k = (r - l) / r * .5; if (a === 0 && g < .5) B.p.addScaledVector(v, -2 * k); else { A.p.addScaledVector(v, k); B.p.addScaledVector(v, -k); } } if (g < .5) C[0].p.copy(w); }
      for (let i = 1; i < 8; i++) { const c = C[i], r = i === 1 ? .56 : i < 4 ? .62 : .22; if (c.p.y < r + .02) c.p.y = r + .02; SP.spingi(c.p, r + .08, 2); if (g < .5) for (let j = 0; j < 2; j++) for (let k = 2; k < NG - 1; k += 2) { v.subVectors(c.p, QG[j][k]); const l = v.length(), e = r + .46; if (l < e && l > .01) c.p.addScaledVector(v, (e - l) / l); } c.v.subVectors(c.p, c.v0).divideScalar(d); if (c.v.length() > 26) c.v.multiplyScalar(26 / c.v.length()); }
    }
  }

  /* ---------- si rifa' la pelle ---------- */
  function pelle(t) {
    // il busto: una camicia larga, con l'orlo strappato. Si piega come una molla
    lat.crossVectors(Lb, sp).normalize(); v.copy(H).addScaledVector(SU, 0); const curva = cl(1 - sp.y, 0, 1); for (let i = 0; i < NT; i++) { const a = [-.13, -.33, -.32, -.18, -.02, .15, .32, .50, .66, .80, .90, .97, 1.02, 1.04][i]; QT[i].copy(H).addScaledVector(sp, a * SCHIENA).addScaledVector(lat, -sin(cl(a, 0, 1) * PI) * .30 * (1 - curva * .4)); }
    const RT = [0, 1.18, 1.26, 1.22, 1.13, 1.03, .97, .95, .95, .92, .80, .58, .36, .30]; if (SP !== vuoto) for (let i = 3; i < NT - 2; i++) SP.spingi(QT[i], RT[i] * .92, 2); w.copy(Lb); sk.lungo(h.busto, QT, RT, w, .80, [2, -.20]);
    // il collo
    v.copy(Tt).addScaledVector(guarda, -.18); v.y -= .75; for (let i = 0; i < 6; i++) { const a = i / 5; QC[i].copy(N).lerp(v, a); QC[i].y += sin(a * PI) * .10; } sk.lungo(h.collo, QC, [.36, .33, .31, .31, .33, .38], Lb);
    for (const i of [0, 1]) {
      const e = i ? 1 : -1, m = mano[i]; sh.copy(N).addScaledVector(sp, -.42).addScaledVector(Lb, e * .74); pol.copy(Lb).multiplyScalar(e * (1.0 + s.w4 * .5)).addScaledVector(Fb, -.55).addScaledVector(SU, -.45 + s.w4 * .5 + (io.o.gesto === 'conta' ? -.4 : 0)); an.copy(m.q).addScaledVector(m.fd, -.34); giunto(sh, an, BRACCIO, AVAMBRACCIO, pol, el); m.gomito = m.gomito || V(); m.gomito.copy(el); gomma(QA[i], sh, el, an, .33); sk.lungo(h.br[i], QA[i], RA, w.copy(SU).addScaledVector(Fb, .3));
      dita(i, m);
      const f = piede[i], k = ginocchio[i], w4 = s.w4 * (1 - s.aria); hj.copy(H).addScaledVector(Lb, e * .52).addScaledVector(sp, -.20); an.copy(f.p); an.y += .46; const punta = f.u >= 0 ? sin(f.u * PI) : 0; u.set(sin(f.yaw), 0, cos(f.yaw)); an.addScaledVector(u, -.18 - .25 * punta); if (s.aria > .01) { v.copy(H).addScaledVector(SU, -1.7).addScaledVector(F, .55 - e * .35).addScaledVector(L, e * .72); an.lerp(v, s.aria); }
      pol.copy(F).addScaledVector(L, e * (.22 + s.acc * .5)).addScaledVector(SU, .15); giunto(hj, an, COSCIA, STINCO, pol, kn); if (w4 > .01) { v.copy(k.p); v.y += .46; kn.lerp(v, w4); v.copy(k.piede); v.y += .34; an.lerp(v, w4); } k.q = k.q || V(); k.q.copy(kn); gomma(QG[i], hj, kn, an, .38); sk.lungo(h.ga[i], QG[i], RG, w.copy(Lb));
      // la scarpa: tacco e punta
      fd.copy(u).multiplyScalar(cos(punta * .7)).addScaledVector(SU, -sin(punta * .7)); if (w4 > .01) { v.subVectors(k.p, k.piede).setY(0).normalize().negate(); fd.lerp(v, w4).normalize(); if (fd.lengthSq() < .1) fd.copy(v); } if (s.aria > .3) fd.lerp(v.copy(F).addScaledVector(SU, -.8), s.aria).normalize(); lat.set(fd.z, 0, -fd.x); if (lat.lengthSq() < .01) lat.copy(Lb); lat.normalize(); pn.crossVectors(fd, lat).normalize(); if (pn.y < 0) pn.negate(); f.q.copy(an); v.copy(an).addScaledVector(pn, -.10); sk.uovo(h.sc[i][0], v, lat, pn, fd, .36, .34, .42); v.copy(an).addScaledVector(fd, .58).addScaledVector(pn, -.13); sk.uovo(h.sc[i][1], v, lat, pn, fd, .43, .32, .56);
    }
    pezza(); sk.fine();
  }
  function dita(i, m) {   // il palmo, tre dita e il pollice
    const e = i ? 1 : -1; lat.crossVectors(m.pn, m.fd).normalize(); sk.uovo(h.pa[i], m.q, lat, m.fd, m.pn, .40, .44, .30); for (let k = 0; k < 4; k++) { const pol2 = k === 3, a = (k - 1) * .27, c = m.curl; if (pol2) { v.copy(m.q).addScaledVector(lat, -e * .30).addScaledVector(m.fd, -.02); fd.copy(m.fd).multiplyScalar(.55 + c * .3).addScaledVector(lat, -e * (.95 - c * .5)).normalize(); } else { v.copy(m.q).addScaledVector(lat, a).addScaledVector(m.fd, .26 - abs(k - 1) * .03); fd.copy(m.fd).addScaledVector(lat, a * (.35 + m.apri * 1.1) * (1 - c)).normalize(); }
      const l = pol2 ? .27 : .33 - abs(k - 1) * .02; let q = 0; QD[0].copy(v); for (let j = 1; j < 6; j++) { q = c * [0, .7, 1.5, 2.2, 2.7, 2.9][j]; const z = j === 5 ? .10 : j === 4 ? .16 : l; QD[j].copy(QD[j - 1]).addScaledVector(fd, cos(q) * z).addScaledVector(m.pn, sin(q) * z); if (QD[j].y < .15) QD[j].y = .15; } sk.lungo(h.di[i][k], QD, RD, w.copy(lat)); }
  }
  const pz = V(), px = V(), py = V(), QE = Array.from({ length: 7 }, () => V());
  function pezza() {   // il coniglio, dalla sua catena
    const [o0, tt, pa, se, b1, b2, g1, g2] = C.map(c => c.p); py.subVectors(o0, tt).normalize(); px.subVectors(b1, b2); if (px.lengthSq() < .01) px.copy(Lb); px.addScaledVector(py, -px.dot(py)).normalize(); pz.crossVectors(px, py).normalize(); sk.uovo(co.te, tt, px, py, pz, .54, .52, .50);
    for (const i of [0, 1]) { const e = i ? 1 : -1; v.copy(tt).addScaledVector(py, .36).addScaledVector(px, e * .20); for (let k = 0; k < 7; k++) { const a = k / 6; QE[k].copy(v).lerp(o0, a * (i ? 1 : .96)).addScaledVector(px, e * sin(a * PI) * .20); } sk.lungo(co.or[i], QE, [.10, .17, .21, .22, .20, .15, 0], px, .45); w.copy(tt).addScaledVector(px, e * .19).addScaledVector(py, .08).addScaledVector(pz, .44); sk.uovo(co.oc[i], w, px, py, pz, .085, .12, .05); }
    w.copy(tt).addScaledVector(py, -.12).addScaledVector(pz, .50); sk.uovo(co.na, w, px, py, pz, .07, .05, .05); py.subVectors(pa, se).normalize(); px.addScaledVector(py, -px.dot(py)).normalize(); pz.crossVectors(px, py); v.copy(pa).lerp(se, .55); sk.uovo(co.cu, v, px, py, pz, .56, .80, .50);
    for (const i of [0, 1]) { const A = i ? b2 : b1, B = i ? g2 : g1, e = i ? -1 : 1; for (let k = 0; k < 5; k++) QE[k].copy(pa).addScaledVector(px, e * .34).lerp(A, k / 4); sk.lungo(co.br[i], QE, [.17, .18, .18, .19, 0], pz); for (let k = 0; k < 6; k++) QE[k].copy(se).addScaledVector(px, e * .26).lerp(B, k / 5); sk.lungo(co.ga[i], QE, [.20, .21, .20, .23, .22, 0], pz); }
  }
  /* le palle di cui e' fatto, per chi ci va contro: dove, quanto larghe, a che velocita' */
  function sfere(dt) { const S = io.sfere, metti = (i, p, r) => { const q = S[i] || (S[i] = { x: p.x, y: p.y, z: p.z, r, vx: 0, vy: 0, vz: 0 }), k = 1 / max(dt, 1e-3), sv = hypot(p.x - q.x, p.y - q.y, p.z - q.z) * k > 45 ? 0 : 1; q.vx = (p.x - q.x) * k * sv; q.vy = (p.y - q.y) * k * sv; q.vz = (p.z - q.z) * k * sv; q.x = p.x; q.y = p.y; q.z = p.z; q.r = r; }; metti(0, Tt, 1.35); metti(1, N, .95); metti(2, H, 1.05); w.copy(H).lerp(N, .5); metti(3, w, .98); for (const i of [0, 1]) { metti(4 + i * 6, mano[i].q, .52); metti(5 + i * 6, mano[i].gomito, .36); metti(6 + i * 6, QG[i][5], .42); metti(7 + i * 6, piede[i].q, .56); metti(8 + i * 6, QG[i][2], .5); metti(9 + i * 6, QG[i][8], .4); } }
  riparti(); return io;
}

