/* =========================================================
   IL PAVIMENTO DI LUCIDUS SI ROMPE — dappertutto, con qualsiasi arma.
   Il buco e' vero: lo shader del pavimento (lucidus-luce.js, bagna) non disegna
   quello che sta dentro il bordo, e sotto c'e' la fossa: la mattonella, la soletta
   coi ferri che spuntano, la terra, un tubo rotto, il buio.
   Il bordo e' la stessa formula qui e nello shader: bordo(a, R, s).
   gioco2.js decide quando si rompe e chi ci cade.
   POI SI RICUCE DA SOLO (sarta): dieci secondi dopo che si e' aperto la buca non c'e' piu'.
   Sette resta aperta; negli ultimi tre i pezzi risalgono dal fondo girando, scavalcano il
   bordo e si posano uno per uno, da fuori verso il centro; dove si toccano la crepa si
   salda d'oro, e l'oro si spegne piano. Se no bastava bucare tutto e il gioco era facile.
   ========================================================= */
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const { sin, cos, PI, max, min, atan2, hypot } = Math;
export const RMAX = 1.7;
export const bordo = (a, R, s) => R * (1 + .13 * sin(a * 3 + s) + .09 * sin(a * 7 + s * 2.1) + .05 * sin(a * 13 + s * 3.7));
/* quello che va nello shader del pavimento: le buche piu' vicine a te (x, z, raggio, seme) */
export const GLSL = n => ({
  testa: `uniform vec4 luB[${n}]; uniform vec2 luC[${n}]; float luOro; float luBuco(vec2 p){ float m = 9.; luOro = 0.; for (int i = 0; i < ${n}; i++) { if (luB[i].z <= 0.) break; vec2 d = p - luB[i].xy; float l = length(d); if (luC[i].y > 0.) { float ro = luC[i].x * 1.12; luOro = max(luOro, luC[i].y * smoothstep(ro + .25, ro * .75, l)); } if (l > luB[i].z * 1.3 + .4) continue; float a = atan(d.x, d.y), s = luB[i].w; m = min(m, l - luB[i].z * (1. + .13 * sin(a * 3. + s) + .09 * sin(a * 7. + s * 2.1) + .05 * sin(a * 13. + s * 3.7))); } return m; }`,
  corpo: `{ float bu = luBuco(vLu.xz); if (bu < 0.) discard; float cr = smoothstep(.34, .0, bu); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30, .28, .25) * (.7 + .5 * luNoise(vLu.xz * 26.)), smoothstep(.035, .012, bu)); diffuseColor.rgb *= 1. - .55 * cr * smoothstep(.45, .75, luNoise(vLu.xz * 13.));
    if (luOro > 0.) { float ve = 1. - smoothstep(.0, .055, abs(luNoise(vLu.xz * 4.3 + 7.) - .5)), vf = 1. - smoothstep(.0, .035, abs(luNoise(vLu.xz * 9.1) - .5)); totalEmissiveRadiance += vec3(1., .58, .16) * luOro * (ve * 2.6 + vf * .9 + 3.4 * exp(-max(bu, 0.) * 22.) * step(bu, .5) + .05); } }`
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

/* ================= la sarta: richiude le buche =================
   apri(o): da adesso conta. muovi(dt): torna true se una buca ha cambiato misura (lo shader del pavimento va avvisato).
   Una mesh sola per tutti i pezzi di tutte le buche. o.R si stringe davvero: chi ci cade e chi ci cammina guarda sempre lo stesso bordo */
export const APERTA = 7, CHIUDE = 3, SCIA = 2.4;
export function sarta(g, hi, { emetti, suono, chiusa, pavimento = () => null }) {
  const NP = hi ? 460 : 220, m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), C = new T.Color(), ORO = new T.Color(0xffb347), jobs = [], scie = [];
  const mat = new T.MeshStandardMaterial({ roughness: .62, metalness: .04, emissive: 0xff8a28, emissiveIntensity: .10 }), M = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat, NP); M.count = 0; M.frustumCulled = false; M.raycast = () => { }; M.setColorAt(0, C.set(0xffffff)); M.name = 'pezzi del pavimento'; g.add(M);
  /* il chiarore che sale dal buco mentre si chiude */
  const tel = document.createElement('canvas'); tel.width = tel.height = 128; { const f = tel.getContext('2d'), k = f.createRadialGradient(64, 64, 4, 64, 64, 62); k.addColorStop(0, 'rgba(255,196,110,.95)'); k.addColorStop(.35, 'rgba(255,140,46,.42)'); k.addColorStop(1, 'rgba(255,90,10,0)'); f.fillStyle = k; f.fillRect(0, 0, 128, 128); } const tx = new T.CanvasTexture(tel); tx.colorSpace = T.SRGBColorSpace;
  const luci = Array.from({ length: 5 }, () => { const m = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); m.visible = false; m.raycast = () => { }; m.renderOrder = 4; g.add(m); return m; });
  const h = (k, s) => { const a = sin(k * 78.233 + s * 37.7) * 43758.5453; return a - Math.floor(a); };
  function pezzi(o) {   // una griglia di pezzi dentro il bordo, un po' storta
    const L = [], R = o.R0, p = max(.17, R * .19); for (let x = -R * 1.3; x <= R * 1.3; x += p) for (let z = -R * 1.3; z <= R * 1.3; z += p) { const k = L.length + x * 3.1, l = hypot(x, z) / (bordo(atan2(x, z), R, o.seme) || 1); if (l > 1.02) continue; const chiaro = (Math.floor((o.x + x) / .5) + Math.floor((o.z + z) / .5)) % 2 === 0; L.push({ x, z, l: min(1, l), s: (1 - min(1, l)) * .60 + h(k, 1) * .03, p: p * (.86 + .2 * h(k, 2)), gi: h(k, 3) * 6.28, rx: (h(k, 4) - .5) * 9, ry: (h(k, 5) - .5) * 7, rz: (h(k, 6) - .5) * 9, su: .28 + .34 * h(k, 7), giu: 1.1 + .8 * h(k, 8), c: pavimento(o.x + x, o.z + z) || (chiaro ? 0xb4ae9f : 0x2f2f2c), posato: false }); } return L;
  }
  const O = {
    scie, get lavora() { return jobs.length > 0 || scie.length > 0; },
    apri(o) { o.vitaB = 0; o.R0 = o.R; o.oro = 0; jobs.push(o); },
    /* si e' allargata: i pezzi si rifanno sulla misura nuova, ma il tempo non riparte */
    allarga(o) { o.R0 = o.R; o.pz = null; },
    chiudendo: o => o.vitaB > APERTA,
    via() { jobs.length = 0; scie.length = 0; M.count = 0; luci.forEach(l => { l.visible = false; }); },
    muovi(dt) {
      let cambia = false, n = 0, li = 0;
      for (let i = jobs.length - 1; i >= 0; i--) {
        const o = jobs[i]; if (o.toltaB) { jobs.splice(i, 1); continue; } const v0 = o.vitaB; o.vitaB += dt; o.oro = min(1, max(0, (o.vitaB - APERTA + .9) / 1.1)); if (o.oro > 0) cambia = true; if (o.vitaB <= APERTA) continue;
        if (!o.pz) { o.pz = pezzi(o); } if (v0 <= APERTA) suono('ricuce', o);
        const c = (o.vitaB - APERTA) / CHIUDE, k = max(.0, min(1, 1 - (c - .38) / .58)); o.R = max(.001, o.R0 * k); o.w = o.d = o.R * 2; const a = max(.02, k); o.gr.scale.set(a, 1, a); o.gr.visible = k > .03;
        for (const z of o.pz) {
          if (n >= NP) break; const t = min(1, max(0, (c - z.s) / .34)), pre = min(1, c * 5); if (z.l > k + .10 && t >= 1) continue;   // gia' coperto dal pavimento vero
          const f = 1 - (1 - t) ** 3, l = .30 + .70 * f, gi = (1 - f) * 2.2, ca = cos(gi), sa = sin(gi), y = t <= 0 ? -z.giu * (1.25 - .25 * pre) + .05 * sin(o.vitaB * 5 + z.gi) : t < .62 ? -z.giu + (z.giu + z.su) * (1 - (1 - t / .62) ** 2.2) : z.su * (1 - ((t - .62) / .38) ** 2);
          P.set(o.x + (z.x * ca - z.z * sa) * l, y - .020, o.z + (z.x * sa + z.z * ca) * l); const g1 = 1 - f + (t < 1 ? .02 : 0); q.setFromEuler(e.set(z.rx * g1, z.ry * g1 + o.vitaB * (t <= 0 ? .8 : 0), z.rz * g1)); S.set(z.p, .034, z.p).multiplyScalar(t <= 0 ? .55 * pre : .55 + .45 * f);
          M.setMatrixAt(n, m4.compose(P, q, S)); M.setColorAt(n, C.set(z.c).lerp(ORO, t > 0 && t < 1 ? .55 * sin(t * PI) : .06)); n++;
          if (t >= 1 && !z.posato) { z.posato = true; if (h(z.gi, 9) < (hi ? .55 : .25)) emetti(P.setY(.03), 2, true); if (h(z.gi, 10) < .16) suono('posa', o); }
        }
        const lu = luci[li++]; if (lu) { lu.visible = true; lu.position.set(o.x, .05, o.z); lu.scale.setScalar(o.R0 * (2.2 + 1.3 * k)); lu.material.opacity = .75 * sin(min(1, c * 1.05) * PI) + .06 * sin(o.vitaB * 23) * k; }
        if (c >= 1) { jobs.splice(i, 1); o.R = .001; scie.push({ x: o.x, z: o.z, R: .001, seme: o.seme, R0: o.R0, oro: 1, t: 0 }); emetti(P.set(o.x, .05, o.z), hi ? 26 : 12, false); suono('richiusa', o); chiusa(o); }
      }
      for (let i = scie.length - 1; i >= 0; i--) { const s = scie[i]; s.t += dt; s.oro = max(0, 1 - s.t / SCIA) ** 1.6; cambia = true; if (s.t >= SCIA) scie.splice(i, 1); }
      for (; li < luci.length; li++) luci[li].visible = false;
      if (n || M.count) { M.count = n; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true; } return cambia;
    },
    /* la prova generale: i pezzi e il chiarore si vedono un momento */
    prova() { M.setMatrixAt(0, m4.compose(P.set(0, -5, 0), q.identity(), S.set(.1, .1, .1))); M.count = 1; return () => { M.count = 0; }; }
  };
  return O;
}
