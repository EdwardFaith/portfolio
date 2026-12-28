/* =========================================================
   IL PAVIMENTO DI LUCIDUS SI ROMPE — dappertutto, con qualsiasi arma.
   Il buco e' vero: lo shader del pavimento (lucidus-luce.js, bagna) non disegna
   quello che sta dentro il bordo, e sotto c'e' la fossa: la mattonella, la soletta
   coi ferri che spuntano, la terra, un tubo rotto, il buio.
   Il bordo e' la stessa formula qui e nello shader: bordo(a, R, s).
   gioco2.js decide quando si rompe e chi ci cade.
   ========================================================= */
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const { sin, cos, PI, max, min, atan2, hypot } = Math;
export const RMAX = 1.7;
export const bordo = (a, R, s) => R * (1 + .13 * sin(a * 3 + s) + .09 * sin(a * 7 + s * 2.1) + .05 * sin(a * 13 + s * 3.7));
/* quello che va nello shader del pavimento: le buche piu' vicine a te (x, z, raggio, seme) */
export const GLSL = n => ({
  testa: `uniform vec4 luB[${n}]; float luBuco(vec2 p){ float m = 9.; for (int i = 0; i < ${n}; i++) { if (luB[i].z <= 0.) break; vec2 d = p - luB[i].xy; float l = length(d); if (l > luB[i].z * 1.3 + .4) continue; float a = atan(d.x, d.y), s = luB[i].w; m = min(m, l - luB[i].z * (1. + .13 * sin(a * 3. + s) + .09 * sin(a * 7. + s * 2.1) + .05 * sin(a * 13. + s * 3.7))); } return m; }`,
  corpo: `{ float bu = luBuco(vLu.xz); if (bu < 0.) discard; float cr = smoothstep(.34, .0, bu); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30, .28, .25) * (.7 + .5 * luNoise(vLu.xz * 26.)), smoothstep(.035, .012, bu)); diffuseColor.rgb *= 1. - .55 * cr * smoothstep(.45, .75, luNoise(vLu.xz * 13.)); }`
});
const col = (g, c, f) => { const n = g.attributes.position.count, C = new Float32Array(n * 3), k = new T.Color(c); for (let i = 0; i < n; i++) { const q = f ? f(i) : 1; C[i * 3] = k.r * q; C[i * 3 + 1] = k.g * q; C[i * 3 + 2] = k.b * q; } g.setAttribute('color', new T.BufferAttribute(C, 3)); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(a)) g.deleteAttribute(a); return g.index ? g.toNonIndexed() : g; };
let M = null; export const fossaM = () => M || (M = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0, side: T.DoubleSide, emissive: 0x14100c, emissiveIntensity: .35 }));
export function fossa(R, s) {
  const N = 72, G = [], h = k => { const q = sin(k * 91.7 + s * 13.3) * 43758.5; return q - Math.floor(q); };
  /* le pareti: anelli dall'alto in basso [y, quanto e' largo, colore, quanto e' irregolare] */
  const A = [[.001, 1, 0xa39d90, 0], [-.045, .985, 0x8f897d, .01], [-.05, .975, 0x6d6a64, .02], [-.13, .955, 0x7b7871, .05], [-.23, .985, 0x5d5a55, .06], [-.25, 1.05, 0x2c2119, .05], [-.60, 1.02, 0x3a2a1c, .12], [-1.05, .94, 0x2a1d13, .14], [-1.6, .78, 0x140d08, .16], [-2.1, .50, 0x040302, .10]];
  const P = [], C = [], I = [], k = new T.Color(); A.forEach(([y, l, c, ir], j) => { for (let i = 0; i <= N; i++) { const a = (i % N) / N * 2 * PI, q = (h(i % N + j * 77) - .5) * ir, r = bordo(a, R, s) * (l + q); P.push(sin(a) * r, y + (j > 5 ? (h(i % N * 3 + j) - .5) * .09 : 0), cos(a) * r); k.set(c).multiplyScalar(.7 + .6 * h(i % N * 5 + j * 31)); C.push(k.r, k.g, k.b); } }); for (let j = 0; j < A.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const w = new T.BufferGeometry(); w.setAttribute('position', new T.Float32BufferAttribute(P, 3)); w.setAttribute('color', new T.Float32BufferAttribute(C, 3)); w.setIndex(I); const wi = w.toNonIndexed(); wi.computeVertexNormals(); G.push(wi);
  G.push(col(new T.CircleGeometry(R * .7, 24).rotateX(-PI / 2).translate(0, -2.08, 0), 0x020101));
  const tubo = (L, r, c, m = 10, n = 6) => G.push(col(new T.TubeGeometry(new T.CatmullRomCurve3(L.map(p => new T.Vector3(...p))), m, r, n, false), c));
  /* i ferri della soletta, piegati */
  const nf = 5 + (R * 6 | 0); for (let i = 0; i < nf; i++) { const a = i / nf * 2 * PI + h(i) * .5, r = bordo(a, R, s), l = .12 + h(i + 9) * .26 * R, y = -.10 - .06 * h(i + 5), giu = h(i + 3) * .22; tubo([[sin(a) * (r + .05), y, cos(a) * (r + .05)], [sin(a) * (r - l * .5), y + .01, cos(a) * (r - l * .5)], [sin(a + .06) * (r - l), y - giu, cos(a + .06) * (r - l)]], .0075, 0x5a3a24, 6, 5); }
  /* il tubo rotto che attraversa, e i cavi */
  { const a = s % 6.28, dx = cos(a), dz = -sin(a), o = (h(2) - .5) * R * .5, L = R * 1.05; for (const e of [-1, 1]) { const x0 = sin(a) * o + dx * e * L, z0 = cos(a) * o + dz * e * L, x1 = sin(a) * o + dx * e * R * (.18 + .25 * h(e + 7)), z1 = cos(a) * o + dz * e * R * (.18 + .25 * h(e + 7)); tubo([[x0, -.62, z0], [x1, -.62 - .05 * h(4), z1]], .055, 0x6a6e70, 2, 12); const g = new T.TorusGeometry(.058, .012, 6, 14); g.rotateY(atan2(dx, dz)); g.translate(x1, -.62 - .05 * h(4), z1); G.push(col(g, 0x3a3e40)); }
    for (let i = 0; i < 3; i++) { const b = a + 1 + i * .5, r = bordo(b, R, s); tubo([[sin(b) * r, -.20, cos(b) * r], [sin(b) * r * .86, -.42, cos(b) * r * .86], [sin(b + .1) * r * .82, -.8 - .3 * h(i), cos(b + .1) * r * .82]], .008, [0x8a1c14, 0x101214, 0x9a7a24][i], 8, 5); } }
  /* le mattonelle spezzate sul bordo */
  const nt = 7 + (R * 9 | 0); for (let i = 0; i < nt; i++) { const a = i / nt * 2 * PI + h(i * 3) * .6, r = bordo(a, R, s) + .03 + h(i + 21) * .16, q = .06 + h(i + 31) * .10, g = new T.BoxGeometry(q, .018 + .02 * h(i), q * (.5 + h(i + 41) * .7)); g.rotateX((h(i + 51) - .5) * .7); g.rotateY(h(i + 61) * 6); g.translate(sin(a) * r, .018 + .02 * h(i + 71), cos(a) * r); G.push(col(g, h(i) < .5 ? 0xb0aa9c : 0x35332f)); }
  G.forEach((g, i) => { if (!g.attributes.normal) g.computeVertexNormals(); }); return mergeGeometries(G.map(g => g.index ? g.toNonIndexed() : g));
}
/* piena di corpi e calcinacci: ci si ricammina sopra */
export function colma(R, s) { const N = 40, g = new T.CircleGeometry(1, N, 0, PI * 2), p = g.attributes.position, h = k => { const q = sin(k * 57.3 + s) * 9973.1; return q - Math.floor(q); }; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = atan2(x, y), l = hypot(x, y); p.setXYZ(i, sin(a) * l * bordo(a, R, s) * .99, l < .5 ? .02 : -.05 + .05 * h(i), cos(a) * l * bordo(a, R, s) * .99); } g.computeVertexNormals(); const G = [col(g, 0x3c352c, i => .6 + .6 * h(i))]; for (let i = 0; i < 16; i++) { const a = h(i) * 6.28, r = Math.sqrt(h(i + 9)) * R * .8, q = .05 + .11 * h(i + 3), b = new T.DodecahedronGeometry(q, 0); b.scale(1.4, .6, 1); b.rotateY(h(i + 5) * 6); b.translate(sin(a) * r, .0, cos(a) * r); G.push(col(b, [0x7a746a, 0x5a5650, 0x3a4a3e, 0x4a2620][i % 4])); } return mergeGeometries(G.map(q => { q = q.index ? q.toNonIndexed() : q; q.computeVertexNormals(); return q; })); }
