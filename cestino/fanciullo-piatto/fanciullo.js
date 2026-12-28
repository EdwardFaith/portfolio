/* =========================================================
   IL FANCIULLO — disegnato, non scolpito. Una sagoma nera ritagliata,
   come nel disegno opere/grande/13: nero pieno, un filo di luce da una
   parte sola, gli occhi rossi, e il coniglio bianco.
   Qui ci sono i DISEGNI (una tela sola, tutti i pezzi insieme) e i
   FOGLI: ogni pezzo e' un rettangolo che sta girato verso di te, e si
   muove come un'ombra cinese (perno alla spalla, all'anca, al collo).
     piccolo()   quello della stanza: in piedi, abbraccia il coniglio
     grande()    quello che ti cerca per casa (ombra.js): cammina, si
                 china, apre la bocca, trascina il coniglio per un orecchio
   Metri, l'origine ai piedi, y in su. Si cambia un disegno qui sotto e
   cambia dappertutto: nessun file da rifare.
   ========================================================= */
import * as T from 'three';
const { sin, cos, PI, abs, min, max, hypot } = Math;
const caso = s => () => (s = Math.imul(s, 48271) % 2147483647, abs(s) / 2147483647);

const K = 700, NERO = '#030203', FILO = 'rgba(236,222,214,.92)', BIANCO = '#efeae2';
/* una curva morbida per i punti dati, con la mano che trema un poco */
function linea(P, chiusa = true, trema = .0011, seme = 3) {
  const n = P.length, L = [], r = caso(seme * 7919 + n), f = r() * 9, at = i => P[chiusa ? (i + n) % n : max(0, min(n - 1, i))]; let s = 0;
  for (let i = 0; i < (chiusa ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), l = hypot(c[0] - b[0], c[1] - b[1]), m = max(3, Math.ceil(l / .008)); for (let k = 0; k < m; k++) { const t = k / m, u = t * t, w = u * t, q = j => b[2] === 'v' && c[2] === 'v' ? b[j] + (c[j] - b[j]) * t : .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * w); s += l / m; L.push([q(0) + trema * (sin(s * 61 + f) + .6 * sin(s * 143 + f * 3)), q(1) + trema * (cos(s * 53 + f * 2) + .6 * sin(s * 121 + f))]); } }
  if (!chiusa) L.push(P[n - 1].slice(0, 2)); return L;
}
const via = (g, L, chiudi = true) => { g.beginPath(); L.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (chiudi) g.closePath(); };
/* la sagoma: prima il filo di luce, spostato di lato, poi il nero sopra */
function sagoma(g, P, { filo = 1, dx = -.0062, dy = .0040, seme = 3, trema } = {}) {
  const L = linea(P, true, trema, seme); if (filo) { g.save(); g.translate(dx, dy); g.fillStyle = FILO; g.globalAlpha = filo; via(g, linea(P, true, .0024, seme + 5)); g.fill(); g.restore(); }
  g.fillStyle = NERO; via(g, L); g.fill(); return L;
}
const tratto = (g, P, w, c, a = 1) => { g.save(); g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; via(g, linea(P, false, .0009, P.length + 11), false); g.stroke(); g.restore(); };
/* un arto: si assottiglia lungo la linea */
function arto(g, P, larghi, o = {}) {
  const L = linea(P, false, 0), n = L.length, A = [], B = []; L.forEach((p, i) => { const a = L[max(0, i - 1)], b = L[min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, t = i / (n - 1) * (larghi.length - 1), j = min(larghi.length - 2, Math.floor(t)), w = larghi[j] + (larghi[j + 1] - larghi[j]) * (t - j); A.push([p[0] + nx * w, p[1] + ny * w]); B.unshift([p[0] - nx * w, p[1] - ny * w]); });
  const fin = L[n - 1], wf = larghi[larghi.length - 1], giro = [], pr = L[n - 2], an = Math.atan2(fin[1] - pr[1], fin[0] - pr[0]); for (let k = 1; k < 7; k++) { const a = an + PI / 2 - k / 7 * PI; giro.push([fin[0] + cos(a) * wf, fin[1] + sin(a) * wf]); }
  const w0 = larghi[0], a0 = Math.atan2(L[1][1] - L[0][1], L[1][0] - L[0][0]), capo = []; for (let k = 1; k < 7; k++) { const a = a0 - PI / 2 - k / 7 * PI; capo.push([L[0][0] + cos(a) * w0, L[0][1] + sin(a) * w0]); }
  const F = [...A, ...giro, ...B, ...capo]; if (o.filo !== 0) { g.save(); g.translate(o.dx ?? -.0055, o.dy ?? .0036); g.fillStyle = FILO; g.globalAlpha = o.filo ?? 1; via(g, F); g.fill(); g.restore(); } g.fillStyle = o.colore || NERO; via(g, F); g.fill();
}
/* la mano: una sfera e cinque dita, come le tue (sagome.js) */
function mano(g, x, y, a, r = .030, dita = [[-.95, .052], [-.42, .066], [-.08, .072], [.26, .066], [.62, .054]], filo = 1) {
  g.save(); g.translate(x, y); g.rotate(a); for (const [b, l] of dita) arto(g, [[cos(b) * r * .4, sin(b) * r * .4], [cos(b) * (r + l * .45), sin(b) * (r + l * .45)], [cos(b * .8) * (r + l * .95), sin(b * .8) * (r + l * .95)]], [.0088, .0092, .0082], { filo: filo * .8, dx: -.0030, dy: .0026 });
  if (filo > .6) { g.fillStyle = FILO; g.beginPath(); g.arc(-.0035, .0035, r, 0, 7); g.fill(); } g.fillStyle = NERO; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore();
}
/* il pelo: trattini chiari sul bordo, e dentro ombre grigie a matita */
function pelo(g, L, r, n = 1, l = .0062) { g.save(); g.strokeStyle = BIANCO; g.lineCap = 'round'; let ar = 0; for (let i = 1; i < L.length; i++) ar += L[i][0] * L[i - 1][1] - L[i - 1][0] * L[i][1]; const ve = ar > 0 ? 1 : -1; for (let i = 0; i < L.length * n; i++) { const j = r() * L.length | 0, p = L[j], q = L[(j + 1) % L.length], d = hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / d * -ve, ny = -(q[0] - p[0]) / d * -ve, k = l * (.4 + r()); g.lineWidth = .0016 + r() * .0016; g.beginPath(); g.moveTo(p[0] - nx * .004, p[1] - ny * .004); g.quadraticCurveTo(p[0] + nx * k * .6, p[1] + ny * k * .6 - .001, p[0] + nx * k + (r() - .5) * .006, p[1] + ny * k - .004); g.stroke(); } g.restore(); }
function matita(g, r, x, y, rx, ry, a, n, c = '#8d8580', w = .0017) { g.save(); g.strokeStyle = c; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const t = r() * 6.28, d = Math.sqrt(r()), px = x + cos(t) * rx * d, py = y + sin(t) * ry * d, l = .010 + r() * .016; g.globalAlpha = .25 + r() * .45; g.lineWidth = w * (.6 + r() * .8); g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + cos(a) * l * .5 + .002, py + sin(a) * l * .5, px + cos(a) * l, py + sin(a) * l); g.stroke(); } g.restore(); }

const SPECCHIO = P => P.map(([x, y, v]) => [-x, y, v]);
/* ---------- I DISEGNI: nome, larghezza, altezza, dove sta il perno (da sinistra, dal basso) ---------- */
const DISEGNI = {
  /* --- il piccolo --- */
  corpo: [.52, 1.02, .26, .01, (g, r) => {
    for (const s of [-1, 1]) { const x = s * .058; arto(g, [[x, .34], [x + s * .006, .20], [x + s * .002, .095], [x + s * .006, .030]], [.030, .024, .018, .017], { filo: .8 }); sagoma(g, [[x - .020, .046], [x + .020, .046], [x + s * .020 + .022, .018], [x + s * .026 + .018, .003], [x + s * .010 - .030, .003], [x - .028, .020]], { filo: .7 }); }
    // la camicia da notte, larga, con l'orlo strappato; le spalle strette, i gomiti in fuori
    const orlo = [], N = 15; for (let i = 0; i <= N; i++) { const x = .186 - .372 * i / N, su = i % 2; orlo.push([x + (r() - .5) * .010, .262 + .020 * cos(x * 9) + (su ? .030 + r() * .030 : -r() * .024), 'v']); }
    sagoma(g, [[.030, .990], [.033, .935], [.070, .908], [.108, .886], [.134, .836], [.158, .760], [.172, .690], [.160, .652], [.132, .640], [.126, .580], [.144, .470], [.170, .350], ...orlo, [-.170, .350], [-.146, .470], [-.128, .580], [-.134, .640], [-.162, .652], [-.174, .690], [-.160, .760], [-.136, .836], [-.110, .886], [-.071, .908], [-.033, .935], [-.030, .990]], { seme: 21 });
    for (const [x, a] of [[-.082, -.05], [-.030, -.02], [.034, .02], [.092, .055]]) tratto(g, [[x * .72, .600], [x * .92 + .004, .470], [x * 1.12, .330 + r() * .03]], .0020, 'rgba(190,176,170,.9)', .30);   // le pieghe
  }],
  testa: [.40, .42, .20, .075, (g, r) => {   // il perno e' il collo
    for (const s of [-1, 1]) sagoma(g, [[s * .118, .165], [s * .140, .172], [s * .148, .145], [s * .138, .112], [s * .118, .108]], { filo: s < 0 ? 1 : .5, seme: 8 });
    // il ciuffo: tre ciocche, poi la testa grande e tonda
    for (const [x, a, l] of [[-.020, 1.9, .060], [.008, 1.45, .078], [.036, 1.05, .056], [-.052, 2.25, .040]]) arto(g, [[x, .272], [x + cos(a) * l * .5, .272 + sin(a) * l * .55], [x + cos(a - .45) * l, .272 + sin(a - .5) * l]], [.017, .011, .0012], { filo: .9 });
    sagoma(g, [[0, -.006], [.048, .008], [.088, .048], [.115, .100], [.128, .160], [.120, .222], [.088, .270], [.040, .294], [-.010, .298], [-.058, .288], [-.100, .254], [-.125, .200], [-.129, .150], [-.114, .098], [-.088, .047], [-.048, .008]], { seme: 5, dx: -.0070 });
  }],
  coniglio: [.34, .58, .17, .20, (g, r) => {   // il perno e' in mezzo alla pancia
    const B = P => { const L = linea(P, true, .0016, P.length); pelo(g, L, r, 1.6); g.fillStyle = BIANCO; via(g, L); g.fill(); return L; };
    // le zampe dietro, molli, penzolano
    for (const s of [-1, 1]) { const x = s * .040; B([[x - .022, -.085], [x + .022, -.085], [x + .021 + s * .006, -.135], [x + .022 + s * .010, -.172], [x + s * .010, -.186], [x - .022 + s * .010, -.170], [x - .020 + s * .004, -.130]]); for (const k of [-.008, .006]) tratto(g, [[x + s * .010 + k, -.180], [x + s * .009 + k, -.163]], .0017, '#6e6660', .8); }
    B([[0, .108], [.050, .088], [.080, .030], [.086, -.035], [.066, -.092], [.022, -.116], [-.026, -.115], [-.069, -.088], [-.087, -.030], [-.080, .034], [-.050, .090]]);
    // le orecchie: una dritta, una spezzata
    const O1 = B([[-.044, .176], [-.016, .190], [-.030, .228], [-.058, .272], [-.092, .305], [-.114, .308], [-.116, .284], [-.096, .240], [-.066, .202]]); const O2 = B([[.010, .188], [.036, .180], [.052, .215], [.075, .252], [.108, .262], [.136, .238], [.146, .204], [.136, .188], [.114, .200], [.092, .206], [.070, .184]]);
    g.fillStyle = '#c98f8c'; g.globalAlpha = .55; via(g, linea([[-.044, .200], [-.034, .214], [-.060, .258], [-.094, .292], [-.106, .288], [-.090, .246], [-.062, .212]])); g.fill(); via(g, linea([[.030, .195], [.048, .222], [.078, .246], [.108, .248], [.128, .218], [.104, .222], [.078, .220], [.056, .200]])); g.fill(); g.globalAlpha = 1;
    B([[0, .072], [.034, .080], [.057, .108], [.058, .145], [.040, .182], [.004, .196], [-.034, .186], [-.056, .148], [-.056, .110], [-.034, .080]]);
    matita(g, r, .030, -.010, .050, .080, -1.4, 80); matita(g, r, -.055, -.060, .026, .050, -1.7, 40, '#a59c96'); matita(g, r, .034, .110, .020, .034, -1.2, 32); matita(g, r, 0, .068, .040, .010, -.2, 34, '#6f6761'); matita(g, r, -.030, -.150, .030, .020, -1.5, 18); matita(g, r, .046, -.150, .020, .024, -1.5, 22, '#7d746e');
    // il muso: gli occhi tondi, neri, senza bianco. Uno guarda te
    for (const [x, y, a] of [[-.028, .140, .10], [.029, .141, -.10]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#7a1512'; g.beginPath(); g.ellipse(0, 0, .0125, .0145, 0, 0, 7); g.fill(); g.fillStyle = '#120203'; g.beginPath(); g.ellipse(0, 0, .0098, .0118, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-.0034, .0046, .0024, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = '#b05a58'; via(g, linea([[-.008, .118], [.008, .118], [0, .108]])); g.fill(); tratto(g, [[0, .109], [0, .100], [-.010, .094]], .0019, '#4a403c'); tratto(g, [[0, .100], [.010, .094]], .0019, '#4a403c'); for (const s of [-1, 1]) for (const k of [0, 1, 2]) tratto(g, [[s * .014, .108 - k * .003], [s * .046, .112 - k * .009]], .0010, '#fff', .8);
  }],
  braccia: [.44, .28, .22, .14, (g, r) => {   // gli avambracci e le mani, sopra il coniglio. Perno: come il coniglio
    arto(g, [[.142, -.052], [.108, -.076], [.050, -.070], [-.004, -.050]], [.027, .024, .019, .017], { filo: .9, dx: -.0020, dy: .0052 }); mano(g, -.022, -.044, 2.86, .0290);
    arto(g, [[-.140, -.034], [-.112, -.030], [-.062, -.002], [-.010, .034]], [.027, .025, .019, .017], { filo: 1, dx: -.0030, dy: .0050 }); mano(g, .008, .046, .52, .0295);
  }],
  sorriso: [.14, .06, .07, .035, (g, r) => { const P = [[-.054, .010], [-.030, -.006], [0, -.012], [.031, -.007], [.056, .012]]; tratto(g, P, .0052, '#7e0a08'); tratto(g, P, .0026, '#ff3a28'); for (let i = -4; i <= 4; i++) { const x = i * .0112, y = -.012 + x * x * 7.4; tratto(g, [[x, y + .0055], [x + .0005, y - .0050]], .0013, '#ff5a44', .85); } }],
  /* --- il grande: di fronte (e di spalle), poi di lato. Le braccia sono troppo lunghe --- */
  gCorpo: [.46, .72, .23, .24, (g, r) => {   // il perno e' l'anca (y .46)
    const orlo = [], N = 13; for (let i = 0; i <= N; i++) { const x = .170 - .340 * i / N; orlo.push([x + (r() - .5) * .012, -.150 + .020 * cos(x * 9) + (i % 2 ? .030 + r() * .050 : -r() * .040), 'v']); }
    sagoma(g, [[.028, .470], [.031, .432], [.066, .412], [.104, .390], [.112, .340], [.100, .250], [.092, .160], [.108, .040], [.146, -.080], ...orlo, [-.148, -.080], [-.110, .040], [-.094, .160], [-.102, .250], [-.114, .340], [-.106, .390], [-.067, .412], [-.031, .432], [-.028, .470]], { filo: .55, seme: 31 });
  }],
  gGamba: [.14, .50, .065, .47, g => { arto(g, [[0, .015], [.004, -.150], [0, -.290], [.002, -.425]], [.031, .025, .019, .016], { filo: .45 }); sagoma(g, [[-.018, -.415], [.020, -.415], [.036, -.442], [.034, -.459], [-.030, -.459], [-.030, -.440]], { filo: .45 }); }],
  gBraccio: [.16, .66, .08, .62, g => { arto(g, [[0, 0], [.010, -.150], [.004, -.300], [-.004, -.450]], [.026, .020, .0165, .0135], { filo: .5 }); mano(g, -.005, -.476, -1.62, .0290, [[-.62, .062], [-.26, .080], [.03, .086], [.32, .078], [.90, .052]], .5); }],
  lCorpo: [.46, .72, .23, .24, (g, r) => {
    const orlo = [], N = 11; for (let i = 0; i <= N; i++) { const x = .150 - .310 * i / N; orlo.push([x + (r() - .5) * .012, -.150 + (i % 2 ? .030 + r() * .050 : -r() * .040), 'v']); }
    sagoma(g, [[.052, .468], [.050, .420], [.066, .360], [.068, .270], [.058, .160], [.074, .040], [.122, -.080], ...orlo, [-.132, -.070], [-.094, .060], [-.080, .180], [-.078, .280], [-.058, .372], [-.022, .418], [-.006, .468]], { filo: .55, seme: 33 });
  }],
  lGamba: [.22, .50, .09, .47, g => { arto(g, [[0, .015], [.006, -.150], [-.002, -.290], [-.006, -.425]], [.031, .026, .020, .016], { filo: .45 }); sagoma(g, [[-.026, -.415], [.014, -.415], [.060, -.440], [.080, -.452], [.074, -.460], [-.028, -.460], [-.034, -.440]], { filo: .45 }); }],
  lTesta: [.42, .42, .18, .075, g => {   // di profilo, guarda a destra: la fronte, il naso, le labbra, come nel disegno
    for (const [x, a, l] of [[-.044, 2.3, .052], [-.012, 1.9, .068], [.020, 1.5, .054]]) arto(g, [[x, .272], [x + cos(a) * l * .5, .272 + sin(a) * l * .55], [x + cos(a + .4) * l, .272 + sin(a + .3) * l]], [.017, .011, .0012], { filo: .5 });
    sagoma(g, [[.016, -.004], [.066, .002], [.098, .014], [.104, .030], [.098, .040], [.112, .048], [.108, .057], [.116, .064], [.112, .076], [.139, .090], [.136, .102], [.120, .128], [.126, .165], [.120, .215], [.090, .262], [.042, .290], [-.010, .298], [-.066, .284], [-.108, .246], [-.130, .190], [-.126, .130], [-.098, .080], [-.052, .044], [-.026, .010]], { filo: .55, seme: 35 });
  }],
  appeso: [.24, .56, .12, .54, (g, r) => {   // il coniglio, tenuto per un orecchio. Il perno e' la mano
    const B = P => { const L = linea(P, true, .0016, P.length); pelo(g, L, r, 1.5); g.fillStyle = BIANCO; via(g, L); g.fill(); };
    B([[-.010, .010], [.010, .010], [.018, -.050], [.016, -.110], [-.012, -.112], [-.018, -.050]]); B([[.020, -.120], [.040, -.104], [.070, -.130], [.088, -.180], [.078, -.206], [.060, -.180], [.036, -.150]]);
    for (const s of [-1, 1]) B([[s * .030 - .018, -.330], [s * .030 + .018, -.330], [s * .036 + .018, -.400], [s * .038 + .020, -.450], [s * .038, -.466], [s * .038 - .020, -.448], [s * .032 - .016, -.390]]);
    B([[0, -.170], [.040, -.190], [.060, -.250], [.058, -.310], [.030, -.352], [-.024, -.354], [-.056, -.316], [-.060, -.250], [-.042, -.192]]); B([[.002, -.096], [.036, -.108], [.052, -.140], [.044, -.176], [.014, -.196], [-.024, -.190], [-.046, -.156], [-.040, -.116]]);
    matita(g, r, .020, -.270, .034, .060, -1.5, 60); matita(g, r, .018, -.166, .020, .016, -1.2, 18); for (const x of [-.018, .022]) { g.fillStyle = '#120203'; g.beginPath(); g.ellipse(x, -.142, .0085, .0105, 0, 0, 7); g.fill(); } g.fillStyle = '#7a0f0c'; for (const [x, y, w] of [[-.030, -.232, .010], [-.022, -.268, .007], [.026, -.226, .006]]) { g.beginPath(); g.ellipse(x, y, w * .6, w * 1.4, .2, 0, 7); g.fill(); }
  }]
};

/* ---------- la tela: i pezzi in fila, uno sotto l'altro ---------- */
let AT = null;
export function disegni() {
  if (AT) return AT; const W = 1024, M = 6, C = {}, L = Object.entries(DISEGNI).sort((a, b) => b[1][1] - a[1][1]); let x = M, y = M, riga = 0;
  for (const [n, [w, h]] of L) { const a = Math.ceil(w * K), b = Math.ceil(h * K); if (x + a + M > W) { x = M; y += riga + M; riga = 0; } C[n] = { x, y, a, b }; x += a + M; riga = max(riga, b); }
  const c = document.createElement('canvas'); c.width = W; c.height = y + riga + M; const g = c.getContext('2d'), H = c.height;
  L.forEach(([n, [w, h, ox, oy, f]], i) => { const q = C[n]; g.save(); g.beginPath(); g.rect(q.x, q.y, q.a, q.b); g.clip(); g.translate(q.x + ox * K, q.y + q.b - oy * K); g.scale(K, -K); f(g, caso(1009 + n.length * 131 + i)); g.restore(); });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.premultiplyAlpha = true; t.userData = { c };
  const G = {}; for (const [n, [w, h, ox, oy]] of L) { const q = C[n], u0 = q.x / W, u1 = (q.x + q.a) / W, v0 = 1 - (q.y + q.b) / H, v1 = 1 - q.y / H, giu = /corpo|Corpo/.test(n) ? 10 : 1, ge = new T.PlaneGeometry(q.a / K, q.b / K, giu > 1 ? 4 : 1, giu); ge.translate(q.a / K / 2 - ox, q.b / K / 2 - oy, 0); const uv = ge.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i)); G[n] = ge; }
  return AT = { t, G, C };
}
/* l'ombra lunga del piccolo sul pavimento: la sua stessa sagoma, sfocata, che sbiadisce allontanandosi. I piedi in alto, la testa in fondo */
export function ombraDi() {
  const { t, C } = disegni(), src = t.image, c = document.createElement('canvas'), w = 96, h = 256, S = h / 1.30; c.width = w; c.height = h; const g = c.getContext('2d'); g.translate(w / 2, 0); g.scale(1, 1);
  const metti = (n, y0) => { const q = C[n], [lw, lh, ox, oy] = DISEGNI[n]; g.save(); g.translate(0, (y0 - oy) * S); g.scale(S * 1.0, -S); g.drawImage(src, q.x, q.y, q.a, q.b, -ox, -lh, lw, lh); g.restore(); };
  for (const d of [-1.5, 0, 1.5]) { g.globalAlpha = .6; g.save(); g.translate(d, d); metti('corpo', .01); metti('testa', .962); g.restore(); } g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#000'; g.fillRect(-w, 0, w * 2, h); g.globalCompositeOperation = 'destination-in'; const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(0,0,0,.92)'); s.addColorStop(.5, 'rgba(0,0,0,.62)'); s.addColorStop(1, 'rgba(0,0,0,.22)'); g.fillStyle = s; g.fillRect(-w, 0, w * 2, h);
  const o = new T.CanvasTexture(c); o.colorSpace = T.SRGBColorSpace; return o;
}
/* la carta: niente luci. I pezzi si coprono nell'ordine in cui si disegnano (renderOrder), non con la profondita' */
export function carta({ nebbia = false } = {}) { return new T.MeshBasicMaterial({ map: disegni().t, transparent: true, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, depthWrite: false, side: T.DoubleSide, fog: nebbia, toneMapped: false }); }
const nullo = () => { };
export function foglio(nome, mat, ordine, z = 0) { const m = new T.Mesh(disegni().G[nome], mat); m.renderOrder = ordine; m.position.z = z; m.frustumCulled = false; return m; }

/* gli occhi rossi: due braci col loro alone */
let aloneT = null; const alone = () => aloneT ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const f = c.getContext('2d'), q = f.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,90,60,1)'); q.addColorStop(.22, 'rgba(255,28,14,.55)'); q.addColorStop(.55, 'rgba(255,8,4,.14)'); q.addColorStop(1, 'rgba(255,0,0,0)'); f.fillStyle = q; f.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
export function occhi(x, y, r, ordine) {
  const g = new T.Group(), rosso = new T.MeshBasicMaterial({ color: 0xff2414, toneMapped: false, fog: false, transparent: true, depthWrite: false }), al = new T.MeshBasicMaterial({ map: alone(), color: 0xff5a48, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false }), O = [], A = [];
  for (const s of [-1, 1]) { const o = new T.Mesh(new T.CircleGeometry(r, 18), rosso), a = new T.Mesh(new T.PlaneGeometry(1, 1), al); o.position.set(s * x, y, .003); a.position.set(s * x, y, .0035); o.renderOrder = ordine; a.renderOrder = ordine + 1; for (const m of [o, a]) { m.raycast = nullo; m.frustumCulled = false; g.add(m); } O.push(o); A.push(a); }
  /* ap: quanto sono aperti · luce: quanto e' grande l'alone · dx, dy: dove guardano */
  return { g, O, A, metti(ap, luce, dx = 0, dy = 0) { O.forEach((o, i) => { const s = i ? 1 : -1; o.scale.set(1.15, max(.06, ap), 1); o.rotation.z = -s * .16; o.position.set(s * x + dx, y + dy, .003); A[i].position.set(s * x + dx, y + dy, .0035); A[i].scale.setScalar(luce * (.45 + .55 * min(1, ap))); }); } };
}

/* ---------- IL PICCOLO: in piedi, abbraccia il coniglio ---------- */
export function piccolo() {
  const g = new T.Group(), mat = carta(), testa = new T.Group(), abbraccio = new T.Group(); g.name = 'il fanciullo';
  const corpo = foglio('corpo', mat, 5), capo = foglio('testa', mat, 6), con = foglio('coniglio', mat, 9, .004), bra = foglio('braccia', mat, 10, .006), sor = foglio('sorriso', mat.clone(), 7, .002), oc = occhi(.047, .128, .0125, 7);
  for (const m of [sor]) m.raycast = nullo; testa.position.set(0, .962, .002); sor.position.y = .064; sor.material.opacity = 0; testa.add(capo, oc.g, sor); abbraccio.position.set(0, .735, 0); abbraccio.add(con, bra); g.add(corpo, testa, abbraccio);
  const P = corpo.geometry.attributes.position, P0 = P.array.slice(); let k = 0, colpo = 0;
  return {
    g, corpo, testa: capo, coniglio: con,
    /* k: 0 sta chino sul coniglio, 1 ti guarda · sx, sy: da che parte guarda (-1..1) */
    anima(t, dt, attento, colpito, sx = 0, sy = 0) {
      k += (attento - k) * min(1, dt * 2.6); colpo = colpito; const e = k * k * (3 - 2 * k), re = sin(t * 1.5);
      // la stoffa: l'orlo si muove col vento, il petto respira
      for (let i = 0; i < P.count; i++) { const x = P0[i * 3], y = P0[i * 3 + 1], giu = max(0, 1 - y / .62), su = y > .16 ? 1 : 0; P.array[i * 3] = x * (1 + .010 * re * max(0, 1 - abs(y - .75) * 3)) + su * giu * giu * (.014 * sin(t * 1.3 + y * 7) + .006 * sin(t * 3.1 + x * 14)); } P.needsUpdate = true;
      testa.position.y = .962 - .040 * (1 - e) + .0025 * re; testa.position.x = .010 * sin(t * .37) * (1 - e); testa.rotation.z = (.20 + .03 * sin(t * .43)) * (1 - e) + e * (.045 * sin(t * .5) + (sin(t * .31) > .965 ? .16 : 0)); testa.scale.set(1, 1 - .06 * (1 - e), 1);
      const bat = t % 5.3 < .12 || t % 13.1 < .10 ? .06 : 1, ap = (.30 + .70 * e) * bat; oc.metti(ap, .060 + .045 * e + colpito * .14 + .006 * sin(t * 9), sx * .012 * e, sy * .006 * e - .022 * (1 - e));
      sor.material.opacity = max(0, e - .55) * 2.2 * (.75 + .25 * sin(t * 2.1)); sor.position.x = sx * .008 * e;
      abbraccio.position.y = .735 + .0035 * re; con.rotation.z = .035 * sin(t * .6) + (t % 7.7 < .5 ? .05 * sin((t % 7.7) * 25) : 0); con.scale.set(1, 1 + .012 * sin(t * 3.4), 1); bra.scale.set(1 - .02 * e, 1 - .02 * e, 1);
      const sf = colpito * .05; corpo.position.x = (Math.random() - .5) * sf; mat.opacity = 1 - .45 * colpito;
    }
  };
}

/* ---------- IL GRANDE: gli stessi fogli, ma con le giunture. Di fronte, di spalle, o di lato (destra e sinistra) ----------
   S: quanto e' grande · tutto il resto lo decide ombra.js */
export function grande() {
  const mat = carta({ nebbia: true }), g = new T.Group(), F = new T.Group(), Lt = new T.Group(); g.add(F, Lt);
  const arti = (P, pre) => {
    const o = { gambe: [], braccia: [] }; o.corpo = foglio(pre + 'Corpo', mat, 6);
    for (const s of [-1, 1]) { const m = foglio(pre === 'g' ? 'gGamba' : 'lGamba', mat, 5); if (pre === 'g') { m.scale.x = -s; m.position.x = s * .052; } o.gambe.push(m); P.add(m); }
    P.add(o.corpo); o.testa = new T.Group(); o.testa.add(foglio(pre === 'g' ? 'testa' : 'lTesta', mat, 7)); P.add(o.testa);
    for (const s of [-1, 1]) { const b = new T.Group(), m = foglio('gBraccio', mat, pre === 'l' && s < 0 ? 4 : 8); m.scale.x = s; b.add(m); o.braccia.push(b); P.add(b); }
    o.con = foglio('appeso', mat, pre === 'l' ? 9 : 7.5); P.add(o.con); return o;
  };
  const f = arti(F, 'g'), l = arti(Lt, 'l'), of = occhi(.045, .128, .0135, 9), ol = occhi(.001, .128, .0120, 9); f.testa.add(of.g); ol.O[0].visible = ol.A[0].visible = false; ol.g.position.x = .082; l.testa.add(ol.g);
  g.traverse(o => { o.raycast = nullo; });
  return { g, F, L: Lt, f, l, of, ol, mat };
}
