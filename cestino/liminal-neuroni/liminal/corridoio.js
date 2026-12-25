/* ============================================================
   liminal.exe — IL MONDO DIETRO LE SCRITTE.
   Un posto solo, dall'accensione alla storia: il nervo che scende
   dall'occhio, i quattro neuroni, e dietro di loro il corridoio coi
   disegni appesi, in cui si cammina scorrendo.
   La forma e la luce sono fatte in Blender (tools/liminal-forgia/):
   qui si disegna e basta, in WebGL2, senza librerie. La luce del
   corridoio e' in una tavola a tre colori (neon bianco, rossi,
   lampade dei quadri): cosi' ognuna sfarfalla per conto suo. Il
   pavimento e' bagnato: il corridoio si disegna una volta anche
   alla rovescia, e l'acqua lo increspa.

   LiminalCorridoio.monta(genitore) -> { el, corri(s), luce(k), guida(fn), pronto(fn), ... }
     c.corri(s)    di corsa per s secondi (quando si entra in un sito)
     c.luce(k)     quanta luce (0..1)
     c.guida(fn)   chi decide dove sta la camera: fn(S, ora, dt) riempie S (la usa viaggio.js). Con null si cammina da soli
     c.dove(x,y,z) dove cade sullo schermo un punto del mondo: [x, y, distanza]
   Misure: metri. Il corridoio e' largo 3, alto 2.7, il pavimento sta a y = -1.4 e comincia a z = -14; lo schermo davanti
   ai neuroni e' alto 8.4 (da 9 metri, con 50 gradi).
   Senza WebGL2 non c'e' niente da montare: monta() torna null, e la pagina si vede lo stesso (classe senza-gl in viaggio.js).
   ============================================================ */
(function () {
  'use strict';
  if (window.LiminalCorridoio) return;
  var BASE = (document.currentScript && document.currentScript.src || '').replace(/liminal\/corridoio\.js.*$/, ''), V = '?v=1';
  var calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches), uno = null;
  var PAV = -1.4, INIZIO = -14, PEZZO = 8, NPEZZI = 9;

  /* ---------------- gli shader ---------------- */
  var COMUNE = '#version 300 es\nprecision highp float; precision highp sampler2D;\n' +
    'float h1(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }' +
    'float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }' +
    'float no(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }';
  // l'aria: il lontano si perde nel rosso scuro. uLume e' la luce di tutto
  var ARIA = 'uniform vec3 uOcchio; uniform float uLume, uT; uniform vec3 uNebbia;' +
    'vec3 aria(vec3 c, float d){ float f = exp(-max(d - 2., 0.) * uNebbia.x); return c * f + vec3(.055, .0075, .005) * uNebbia.y * (1. - f); }';
  var VS_CORR = COMUNE + 'layout(location=0) in vec3 aP; layout(location=1) in vec2 aT; layout(location=2) in vec2 aUv; layout(location=3) in vec4 aC;' +
    'uniform mat4 uVP; uniform float uZ, uGiu; out vec3 vP; out vec2 vUv, vQ; out vec4 vC; flat out float vT; out float vY;' +
    'void main(){ vec3 p = aP / 4000. ; vY = -p.z; p.y += ' + PAV.toFixed(1) + '; p.z += uZ; vP = p; vUv = vec2(aUv.x, 1. - aUv.y); vT = aT.x; vC = vec4(aC.rgb * aC.rgb, aC.a * 255.);' +
    'vec3 q = p; q.y = p.y - (' + PAV.toFixed(1) + '); vQ = (aT.y < .5 ? vec2(p.z * sign(p.x), -q.y) : aT.y < 1.5 ? vec2(p.x + .7, p.z) : vec2(p.x, q.y)) / 1.6; if (vT > 2.5 && aT.y > .5 && aT.y < 1.5) vQ = vQ.yx; if (uGiu > .5) p.y = 2. * (' + PAV.toFixed(1) + ') - p.y; gl_Position = uVP * vec4(p, 1.); }';
  var LUCI = 'uniform sampler2D uLuce, uTrama; uniform vec3 uW[3]; uniform float uBocca; uniform vec4 uQ[2]; uniform vec3 uQc[2];' +
    // le tre luci del pezzo, prima, adesso, dopo: si passa dall'una all'altra senza salti
    'float tra(float a, float b, float c, float k){ return k < 0. ? mix(b, a, -k) : mix(b, c, k); }' +
    'vec3 accese(float y){ return vec3(tra(uW[0].r, uW[1].r, uW[2].r, (y - 2.) / 8.), tra(uW[0].g, uW[1].g, uW[2].g, (y - 6.) / 8.), tra(uW[0].b, uW[1].b, uW[2].b, (y - 4.) / 8.)); }' +
    'vec3 lume(vec2 uv, float y){ vec3 l = texture(uLuce, uv).rgb; l *= l * vec3(2.6, 2.6, 2.3); vec3 w = accese(y); return l.r * w.r * vec3(1., .86, .68) + l.g * w.g * vec3(1.25, .085, .045) + l.b * w.b * vec3(1., .60, .30); }' +
    // la luce che fanno le immagini dei siti sui muri
    'vec3 schermi(vec3 p, vec3 n){ vec3 c = vec3(0.); for (int i = 0; i < 2; i++) { vec3 d = vec3(uQ[i].x, .05, uQ[i].y + .1) - p; float r = dot(d, d); c += uQc[i] * uQ[i].z * max(dot(n, d) / sqrt(r) * .7 + .3, 0.) / (1. + r * 1.1); } return c; }';
  var FS_CORR = COMUNE + ARIA + LUCI + 'in vec3 vP; in vec2 vUv, vQ; in vec4 vC; flat in float vT; in float vY; uniform float uGiu; out vec4 O;' +
    'void main(){ vec3 V = uOcchio - vP; if (uGiu > .5) V.y = uOcchio.y - (2. * (' + PAV.toFixed(1) + ') - vP.y); float d = length(V); vec3 c;' +
    ' if (vC.a > 50.) { vec3 w = accese(vY); float k = vC.a > 170. ? w.b * 2.4 : vC.a > 110. ? w.g * (vP.y > 1. ? 2.6 : 1.5) : w.r * 2.8; c = vC.rgb * k; if (vC.a > 110. && vC.a < 170. && vP.y < 1.) c *= .55 + .6 * smoothstep(-1.4, .6, vP.y); }' +
    ' else { vec3 X = dFdx(vP), Y = dFdy(vP), N = normalize(cross(X, Y)); if (dot(N, uOcchio - vP) < 0.) N = -N;' +
    '  vec3 t = texture(uTrama, vQ).rgb; float tr = vT < .5 ? 1. : vT < 1.5 ? t.r : vT < 2.5 ? t.g : t.b; vec3 L = lume(vUv, vY) + schermi(vP, N) * 1.4; vec3 a = vC.rgb; if (vT > .5 && vT < 1.5) tr = pow(tr, 1.7) * 1.55; if (vT > .5 && vT < 1.5) { float alto = smoothstep(-.5, 1.3, vP.y); a *= mix(vec3(.72, .60, .52), vec3(1.), alto); a = mix(a, a * vec3(1.35, .55, .45), smoothstep(.62, .86, tr) * .45); }' +
    '  c = a * tr * L * 1.25;' +
    '  if (vC.a > 1.5) {' +   // legno lucido e ottone: ci si specchiano i neon
    '   vec3 v = normalize(uOcchio - vP), R = reflect(-v, N); if (R.y > .02) { vec3 h = vP + R * ((1.24 - vP.y) / R.y); float zz = -(h.z - (' + INIZIO.toFixed(1) + ')); float m = mod(zz - 2. + 2., 4.) - 2.; float largo = .10 + .10 * (1.24 - vP.y); float s = smoothstep(largo, .0, abs(h.x)) * smoothstep(.95, .5, abs(m)); float q = floor((zz) / 4.); vec3 w = accese(vY); vec3 cl = mod(q, 2.) < .5 ? vec3(1., .9, .74) * w.r : vec3(1., .10, .05) * w.g; c += cl * s * (.05 + .55 * pow(1. - max(dot(N, v), 0.), 4.)) * (.5 + .7 * tr); } }' +
    '  if (vC.a > .5 && vC.a < 1.5) {' +   // il nervo che striscia sul soffitto: ogni tanto ci passa un impulso
    '   float r = pow(1. - max(dot(N, normalize(uOcchio - vP)), 0.), 2.); c += vec3(.50, .10, .06) * r * (dot(L, vec3(.4)) + .06); float f = fract((-vP.z - uT * 5.2) / 13. + .2 * sin(vP.x * 3.)); c += vec3(1.5, .26, .10) * exp(-pow((f - .5) * 9., 2.)) * .9; } }' +
    ' c = aria(c, d) * smoothstep(uBocca, uBocca - 4.5, vP.z); O = vec4(c * uLume, 1.); }';
  // il pavimento: le mattonelle, l'acqua sopra, e nell'acqua il corridoio alla rovescia
  var FS_PAV = COMUNE + ARIA + LUCI + 'in vec3 vP; in vec2 vUv, vQ; in vec4 vC; flat in float vT; in float vY; uniform sampler2D uSotto; uniform vec2 uRis; out vec4 O;' +
    'void main(){ vec3 V = uOcchio - vP; float d = length(V); V /= d; float t = texture(uTrama, vQ).g; vec2 w = vP.xz;' +
    ' float pz = no(w * .62 + 3.) * .62 + no(w * 1.7 + 9.) * .28 + no(w * 5.) * .10; float ac = smoothstep(.40, .56, pz + (t - .55) * .06);' +
    ' float e = 1. / (1. + d * .35); vec2 o = vec2(no(w * 7. + vec2(uT * .45, 0.)) - .5, no(w * 7. + vec2(20., -uT * .4)) - .5) * .030 * ac + (vec2(no(w * 38.), no(w * 38. + 50.)) - .5) * .034 * (1. - ac); vec2 q = gl_FragCoord.xy / uRis + o * vec2(.7, 1.6) * e * 1.6;' +
    ' vec3 s = textureLod(uSotto, q, (1. - ac) * 3.).rgb; float fr = .05 + .95 * pow(1. - max(V.y, 0.), 4.); vec3 L = lume(vUv, vY) + schermi(vP, vec3(0., 1., 0.));' +
    ' vec3 c = vC.rgb * t * L * mix(1.15, .45, ac); c = aria(c, d) * uLume; c = c * (1. - fr * .6 * ac) * smoothstep(uBocca, uBocca - 4.5, vP.z) + s * mix(.10 + .35 * fr, .42 + .58 * fr, ac) * 1.05; O = vec4(c, 1.); }';
  // un rettangolo appeso: i disegni sui muri e le immagini dei siti
  var VS_Q = COMUNE + 'uniform mat4 uVP; uniform vec3 uC, uU, uS; uniform float uGiu; out vec2 vU; out vec3 vP; void main(){ vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)); vU = q; vec3 p = uC + uU * (q.x - .5) + uS * (q.y - .5); vP = p; if (uGiu > .5) p.y = 2. * (' + PAV.toFixed(1) + ') - p.y; gl_Position = uVP * vec4(p, 1.); }';
  var FS_Q = COMUNE + ARIA + 'in vec2 vU; in vec3 vP; uniform sampler2D uIm; uniform vec4 uR; uniform vec4 uCh; uniform vec2 uM; uniform float uGiu; out vec4 O;' +
    // uCh: tipo (0 disegno sul muro, 1 sito), luce, quanto si sbriciola, quanto e' scelto. uM: misura del bordo
    'void main(){ vec3 V = uOcchio - vP; if (uGiu > .5) V.y = uOcchio.y - (2. * (' + PAV.toFixed(1) + ') - vP.y); float d = length(V); vec3 c;' +
    ' if (uCh.x < .5) { vec2 g = vU * uR.zw + uR.xy; c = texture(uIm, g).rgb; c *= c; float l = exp(-pow((1. - vU.y) * 1.25, 2.)) * exp(-pow((vU.x - .5) * 1.5, 2.)); c = c * (.10 + 1.75 * l * uCh.y) + vec3(.9, .7, .45) * .020 * l * uCh.y; }' +
    ' else { vec2 u = (vU - .5) * (1. + 2. * uM) + .5; vec2 b = abs(u - .5) - .5; float bb = max(b.x / uM.x, b.y / uM.y);' +
    '  if (bb > 0.) { float s = abs(bb - .5) * 2.; c = mix(vec3(.10, .045, .022), vec3(.34, .19, .09), pow(1. - s, 2.)) * (.55 + .7 * vU.y); c += vec3(.9, .5, .25) * smoothstep(.16, .02, bb) * .55; c = mix(c, vec3(1.5, .20, .10) * (.4 + .6 * (1. - s)), uCh.w * .75); }' +
    '  else { vec2 ce = floor(u * vec2(56., 44.)), f = fract(u * vec2(56., 44.)); float rotto = uCh.z * 1.5 - length(ce / vec2(56., 44.) - .5) * .5; if (h2(ce) < rotto) discard; float sl = step(.986, h1(floor(uT * 9.) * .7 + floor(u.y * 26.))) * .05; vec2 q = vec2(clamp(u.x + sl, .002, .998), 1. - u.y); c = texture(uIm, q * uR.zw + uR.xy).rgb; c *= c; c *= (.90 + .10 * uCh.w) * 1.55; c += vec3(1., .85, .7) * .05 * smoothstep(.5, 1.1, u.x * .5 + u.y * .7) * (1. - smoothstep(1.1, 1.13, u.x * .5 + u.y * .7)); c = mix(c, c * vec3(1.3, .2, .12) + vec3(.5, .02, .0) * step(.55, h2(ce + 7.)), smoothstep(.05, .5, uCh.z)); c *= uCh.y; } }' +
    ' c = aria(c, d); O = vec4(c * uLume, 1.); }';
  // i neuroni: visti come al microscopio, scuri dentro e accesi sull'orlo; dentro ci corrono gli impulsi
  var VS_N = COMUNE + 'layout(location=0) in vec3 aP; layout(location=1) in float aS; layout(location=2) in vec3 aN; layout(location=3) in vec3 aC; uniform mat4 uVP; uniform vec4 uCorpo; uniform float uT, uLung; out vec3 vP, vN; out float vS, vA, vK; flat out float vC;' +
    'void main(){ vec3 p = aP / 1500.; vS = aS * uLung; vC = floor(aC.x * 255. + .5); vA = aC.y; vK = aC.z; float k = smoothstep(-14., -9., p.z); vec3 m = vec3(sin(uT * .50 + p.y * .8 + p.z), sin(uT * .43 + p.x * .7 + 2.), sin(uT * .37 + p.x * .5 + p.y * .6)) * .045 * k; p += m; p.xy = p.xy * mix(1., uCorpo.w, k); vP = p; vN = aN; gl_Position = uVP * vec4(p, 1.); }';
  var FS_N = COMUNE + ARIA + 'in vec3 vP, vN; in float vS, vA, vK; flat in float vC; uniform float uAcc[4]; uniform float uNeu; out vec4 O;' +
    'void main(){ vec3 V = uOcchio - vP; float d = length(V); V /= d; vec3 N = normalize(vN); float ac = vC < 3.5 ? uAcc[int(vC + .5)] : 0.;' +
    // la pelle: una grana fine, che si vede solo dove la luce striscia
    ' vec3 g = vec3(no(vP.xy * 17. + vP.z * 5.), no(vP.yz * 17. + 40.), no(vP.xy * 38. + 9.)) - .5; N = normalize(N + g * mix(.55, .30, vK)); float nv = max(dot(N, V), 0.), r = pow(1. - nv, 2.4);' +
    ' float su = max(dot(N, normalize(vec3(-.45, .85, .28))), 0.), giu = max(dot(N, normalize(vec3(.35, -.75, .10))), 0.); float ao = vA * vA;' +
    ' vec3 c = vec3(.020, .0035, .003) + vec3(.62, .36, .27) * su * su * .30 * ao + vec3(.55, .05, .025) * giu * .20 * ao; c *= .62 + .76 * (g.z + .5); c *= mix(1., mix(1.05, .34, smoothstep(.30, .95, nv)), vK);' +
    ' c += mix(vec3(1.05, .16, .08), vec3(1.15, .92, .76), smoothstep(-.35, .55, dot(N, vec3(-.45, .85, .0)))) * r * (.12 + .88 * ao) * 1.05;' +
    // l'impulso: parte dall'occhio, scende per il nervo, entra nelle cellule e arriva in fondo ai rami
    ' float f = 0.; for (int i = 0; i < 3; i++) { float x = vS - mod(uT * (3.2 + ac * 1.8) + float(i) * 13.7, 41.); f += exp(-x * x * (x > 0. ? 16. : 2.6)); }' +
    ' c += vec3(1.55, .30, .11) * f * mix(.30 + .55 * nv, .10 + .75 * r, vK); c += vec3(1.25, .10, .045) * ac * mix(.22 + .30 * r, .09 + .85 * r, vK);' +
    ' float lont = smoothstep(.35, -2.2, vP.z); c *= mix(1., .30, lont); c = aria(c, d * .5); O = vec4(c * uLume * uNeu, 1.); }';
  // la polvere
  var VS_P = COMUNE + 'uniform mat4 uVP; uniform vec3 uOcchio; uniform float uT, uPx; out float vA; void main(){ float i = float(gl_VertexID); vec3 q = vec3(h1(i * 1.3), h1(i * 2.7 + 5.), h1(i * 3.9 + 9.)); vec3 s = vec3(uOcchio.z < -12. ? 2.6 : 15., uOcchio.z < -12. ? 2.4 : 9., 11.); vec3 p = q * s + vec3(sin(uT * .21 + i) * .25, uT * -.045 * (.4 + q.x), cos(uT * .17 + i * 2.) * .25); p = mod(p - uOcchio + s * .5, s) - s * .5; p.z -= 5.2; vec3 w = p + uOcchio; if (uOcchio.z < -12.) w.xy = p.xy + vec2(0., -.05); gl_Position = uVP * vec4(w, 1.); float d = length(w - uOcchio); gl_PointSize = uPx * (.35 + h1(i * 7.) * .9) / d; vA = (.25 + .75 * h1(i)) * smoothstep(.4, 1.6, d) * smoothstep(10., 5., d) * (.6 + .4 * sin(uT * 1.3 + i)); }';
  var FS_P = COMUNE + 'uniform float uLume; in float vA; out vec4 O; void main(){ float r = length(gl_PointCoord - .5) * 2.; O = vec4(vec3(1., .52, .36) * vA * exp(-r * r * 4.) * .5 * uLume, 0.); }';
  // l'ultima mano: l'alone delle luci, il buio negli angoli, la pellicola
  var VS_F = COMUNE + 'out vec2 vU; void main(){ vec2 q = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vU = q; gl_Position = vec4(q * 2. - 1., 0., 1.); }';
  var FS_SF = COMUNE + 'in vec2 vU; uniform sampler2D uA; uniform vec3 uD; out vec4 O; void main(){ if (uD.z > .5) { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i & 1) - .5, float(i >> 1) - .5) * 2.; c += texture(uA, vU + o * uD.xy).rgb; } c *= .25; float m = max(c.r, max(c.g, c.b)); O = vec4(c * smoothstep(.36, .95, m), 1.); } else { vec3 c = texture(uA, vU).rgb * .204; c += (texture(uA, vU + uD.xy * 1.407).rgb + texture(uA, vU - uD.xy * 1.407).rgb) * .304; c += (texture(uA, vU + uD.xy * 3.294).rgb + texture(uA, vU - uD.xy * 3.294).rgb) * .094; O = vec4(c, 1.); } }';
  var FS_FIN = COMUNE + 'in vec2 vU; uniform sampler2D uA, uB; uniform float uT, uAlone; uniform vec2 uV; out vec4 O; void main(){ vec2 q = vU - .5; vec3 c = texture(uA, vU).rgb; float k = dot(q, q); c.r = mix(c.r, texture(uA, vU - q * .004).r, .8); c.b = mix(c.b, texture(uA, vU + q * .004).b, .8); c += texture(uB, vU).rgb * uAlone; c *= 1. - smoothstep(.16, .62, k) * uV.x; c = max(c, 0.); c = c * (1. + c * .22) / (1. + c * .72); c = pow(c, vec3(.4545)); c = mix(c, c * c * (3. - 2. * c), .34); c += (h2(gl_FragCoord.xy + fract(uT * 7.3) * 191.) - .5) * .022; O = vec4(c, 1.); }';

  /* ---------------- le matrici ---------------- */
  function proietta(fov, asp, n, f, sx, sy) { var t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[8] = sx; o[9] = sy; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
  function vista(c) { var a = Math.cos(c.yaw), b = Math.sin(c.yaw), p = Math.cos(c.pitch), q = Math.sin(c.pitch), r = Math.cos(c.rol || 0), s = Math.sin(c.rol || 0);
    var X = [a, 0, -b], Y = [b * q, p, a * q], Z = [b * p, -q, a * p], x = [0, 1, 2].map(function (i) { return X[i] * r + Y[i] * s; }), y = [0, 1, 2].map(function (i) { return Y[i] * r - X[i] * s; });
    function d(v) { return -(v[0] * c.x + v[1] * c.y + v[2] * c.z); } return new Float32Array([x[0], y[0], Z[0], 0, x[1], y[1], Z[1], 0, x[2], y[2], Z[2], 0, d(x), d(y), d(Z), 1]); }
  function per(a, b) { var o = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }

  function crea() {
    var cv = document.createElement('canvas'); cv.className = 'lm-corr'; cv.setAttribute('aria-hidden', 'true');
    if (!window.DecompressionStream) return null;
    var g = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!g) return null;
    var tel = matchMedia('(pointer:coarse)').matches, P = {}, T = {}, G = null, vivo = true, W = 0, H = 0, q = 1, B = {}, chi = null, visto = true, svegli = [];
    function prog(vs, fs) {
      var p = g.createProgram(); [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]].forEach(function (a) { var s = g.createShader(a[0]); g.shaderSource(s, a[1]); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) console.warn('corridoio', g.getShaderInfoLog(s)); g.attachShader(p, s); });
      g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error('corridoio'); var U = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var u = g.getActiveUniform(p, i); U[u.name.replace('[0]', '')] = g.getUniformLocation(p, u.name); } return { p: p, U: U };
    }
    function trama(nome, rip, n) {
      var t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      var o = { t: t, ok: false, m: [0.3, 0.2, 0.16] }, im = new Image(); im.onload = function () {
        if (!vivo) return; g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach(function (w) { g.texParameteri(g.TEXTURE_2D, w, rip ? g.REPEAT : g.CLAMP_TO_EDGE); });
        var an = g.getExtension('EXT_texture_filter_anisotropic'); if (an) g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, tel ? 4 : 8);
        if (n) { var c = document.createElement('canvas'); c.width = c.height = 1; var x = c.getContext('2d'); x.drawImage(im, 0, 0, 1, 1); var d = x.getImageData(0, 0, 1, 1).data; o.m = [0, 1, 2].map(function (i) { return Math.pow(d[i] / 255, 1.6); }); }
        o.ok = true; sveglia();
      }; im.src = BASE + 'liminal/' + nome; return o;
    }
    function forma(nome, fatto) { fetch(BASE + 'liminal/' + nome + '.bin' + V).then(function (r) { if (!r.ok) throw 0; return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then(function (b) { if (vivo) { fatto(b); sveglia(); } }).catch(function () { /* resta il buio */ }); }
    function vao(attr, passo, dati, ind) { var v = g.createVertexArray(); g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, dati, g.STATIC_DRAW); attr.forEach(function (a, i) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, a[0], a[1], a[2], passo, a[3]); }); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, ind, g.STATIC_DRAW); g.bindVertexArray(null); return v; }
    var C3 = null, NE = {}, formato = '';
    function neuroni(alto) {
      formato = alto ? 'alto' : 'largo'; if (NE[formato]) return; var f = formato; NE[f] = { ok: false };
      forma('neuroni-' + f, function (b) { var d = new DataView(b), n = d.getUint32(4, true), m = d.getUint32(8, true), cel = new Float32Array(b.slice(16, 96)), o = 96; NE[f] = { ok: true, lung: d.getFloat32(12, true), cel: [0, 1, 2, 3].map(function (i) { return [].slice.call(cel, i * 5, i * 5 + 5); }), n: m * 3, v: vao([[3, g.SHORT, false, 0], [1, g.UNSIGNED_SHORT, true, 6], [3, g.BYTE, true, 8], [3, g.UNSIGNED_BYTE, true, 11]], 16, new Uint8Array(b, o, n * 16), new Uint16Array(b.slice(o + n * 16))) }; });
    }
    function prepara() {
      P = { corr: prog(VS_CORR, FS_CORR), pav: prog(VS_CORR, FS_PAV), q: prog(VS_Q, FS_Q), n: prog(VS_N, FS_N), p: prog(VS_P, FS_P), sf: prog(VS_F, FS_SF), fin: prog(VS_F, FS_FIN) }; G = g.createVertexArray(); B = {}; W = 0; NE = {}; C3 = null;
      T = { luce: trama('corridoio-luce.webp' + V), trama: trama('corridoio-trama.webp' + V, true), quadri: trama('quadri.webp' + V), siti: (T.siti || []).map(function (s) { return trama(s.u, false, true); }).map(function (o, i) { o.u = T.siti[i].u; return o; }) };
      forma('corridoio', function (b) { var d = new DataView(b), n = d.getUint32(4, true), m = d.getUint32(8, true); C3 = { n: m, secco: d.getUint32(12, true), v: vao([[3, g.SHORT, false, 0], [2, g.UNSIGNED_BYTE, false, 6], [2, g.UNSIGNED_SHORT, true, 8], [4, g.UNSIGNED_BYTE, true, 12]], 16, new Uint8Array(b, 16, n * 16), new Uint16Array(b.slice(16 + n * 16))) }; });
      if (formato) neuroni(formato === 'alto');
    }
    function foglio(w, h, prof, lin, mip) { var t = g.createTexture(), f = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, mip || 1, g.RGBA8, w, h); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach(function (a) { g.texParameteri(g.TEXTURE_2D, a, g.CLAMP_TO_EDGE); });
      g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); var o = { t: t, f: f, w: w, h: h, r: [] }; if (prof) { var r = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, r); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT16, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, r); o.r.push(r); } return o; }
    function via(o) { if (!o) return; if (o.t) g.deleteTexture(o.t); g.deleteFramebuffer(o.f); o.r.forEach(function (r) { g.deleteRenderbuffer(r); }); }
    function misura() {
      var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return false;
      var s = Math.min(Math.min(window.devicePixelRatio || 1, 2), Math.sqrt((tel ? 1150000 : 2300000) / (w * h))) * q, a = Math.max(2, Math.round(w * s)), b = Math.max(2, Math.round(h * s)); if (a === W && b === H) return true;
      W = cv.width = a; H = cv.height = b; via(B.ms); via(B.a); via(B.sotto); via(B.s1); via(B.s2);
      B.a = foglio(W, H); B.sotto = foglio(Math.max(2, W >> 1), Math.max(2, H >> 1), true, true, 5); B.s1 = foglio(Math.max(2, W >> 2), Math.max(2, H >> 2)); B.s2 = foglio(Math.max(2, W >> 2), Math.max(2, H >> 2));
      var f = g.createFramebuffer(), c = g.createRenderbuffer(), d = g.createRenderbuffer(), n = Math.min(4, g.getParameter(g.MAX_SAMPLES)); g.bindFramebuffer(g.FRAMEBUFFER, f);
      g.bindRenderbuffer(g.RENDERBUFFER, c); g.renderbufferStorageMultisample(g.RENDERBUFFER, n, g.RGBA8, W, H); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, c);
      g.bindRenderbuffer(g.RENDERBUFFER, d); g.renderbufferStorageMultisample(g.RENDERBUFFER, n, g.DEPTH_COMPONENT24, W, H); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, d); B.ms = { f: f, r: [c, d] }; return true;
    }

    /* ---------------- lo stato: chi guida lo riempie ---------------- */
    var S = { x: 0, y: 0, z: INIZIO - 6, yaw: 0, pitch: 0, rol: 0, fov: 1.08, sx: 0, sy: 0, neuroni: 0, scala: 1, accese: [0, 0, 0, 0], corridoio: 1, buio: 0, siti: [], infinito: true }, VP = null, lume = 0, lumeM = 1, corsa = 0, cammino = 0, mx = 0, my = 0, tx = 0, ty = 0;
    // la luce di ogni pezzo: chi salta, chi e' quasi morto, chi sta fermo
    function sfarfalla(i, t) { function h(n) { var v = Math.sin((i * 12.9 + n * 78.2) + 4.1) * 43758.5453; return v - Math.floor(v); } var a = h(1) < 0.34 ? (Math.sin(t * 31 + h(2) * 9) + Math.sin(t * 13.7 + h(3) * 9) > -0.55 ? 1 : 0.12) : 1, b = h(4) < 0.4 ? (Math.sin(t * 23 + h(5) * 9) * Math.sin(t * 7.3 + i) > -0.35 ? 1 : 0.35) : 0.92 + 0.08 * Math.sin(t * 40); if (calmo) a = b = 1; return [a * (0.55 + 0.45 * h(6)), b, 0.92]; }
    function modulo(n, m) { return ((n % m) + m) % m; }
    function usa(p) { g.useProgram(p.p); return p.U; }
    function aria(U, t, neb) { g.uniform3f(U.uOcchio, S.x, S.y, S.z); g.uniform1f(U.uLume, lume * (1 - S.buio)); if (U.uT) g.uniform1f(U.uT, t % 900); if (U.uNebbia) g.uniform3f(U.uNebbia, neb, 1, 0); if (U.uVP) g.uniformMatrix4fv(U.uVP, false, VP); }
    function attacca(U, n, t, k) { g.activeTexture(g.TEXTURE0 + k); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(U[n], k); }
    function pezzi() { var o = [], da = Math.floor((INIZIO - S.z) / PEZZO), i; for (i = Math.max(S.infinito ? -1e9 : -1, da); i < da + (tel ? 5 : 6); i++) if (S.infinito || i < NPEZZI) o.push(i); return o; }
    function corridoioDisegna(U, da, n, giu, t) {
      g.bindVertexArray(C3.v); attacca(U, 'uLuce', T.luce.t, 0); attacca(U, 'uTrama', T.trama.t, 1); if (U.uGiu) g.uniform1f(U.uGiu, giu);
      var due = S.siti.map(function (s) { return s; }).sort(function (a, b) { return Math.abs(a.z - S.z + 1.5) - Math.abs(b.z - S.z + 1.5); }).slice(0, 2), Q = new Float32Array(8), Qc = new Float32Array(6); due.forEach(function (s, i) { var c = T.siti[s.n] ? T.siti[s.n].m : [0, 0, 0]; Q.set([s.x, s.z, 2.6 * (s.l === undefined ? 1 : s.l), 0], i * 4); Qc.set(c, i * 3); }); g.uniform4fv(U.uQ, Q); g.uniform3fv(U.uQc, Qc); g.uniform1f(U.uBocca, S.infinito ? 1e6 : INIZIO + PEZZO);
      pezzi().forEach(function (i) { var w = new Float32Array(9); for (var k = -1; k < 2; k++) w.set(sfarfalla(i + k, t).map(function (v) { return v * S.corridoio; }), (k + 1) * 3); g.uniform3fv(U.uW, w); g.uniform1f(U.uZ, INIZIO - i * PEZZO); g.drawElements(g.TRIANGLES, n, g.UNSIGNED_SHORT, da * 2); });
    }
    function quadriDisegna(giu, t) {
      var U = usa(P.q); aria(U, t, 0.05); g.uniform1f(U.uGiu, giu); g.bindVertexArray(G); g.activeTexture(g.TEXTURE0); g.uniform1i(U.uIm, 0); g.bindTexture(g.TEXTURE_2D, T.quadri.t); g.uniform2f(U.uM, 0, 0);
      pezzi().forEach(function (i) { var z = INIZIO - i * PEZZO; [[-1, 6], [1, 2]].forEach(function (a, k) { var n = modulo(i * 7 + k * 5 + 3, 16), s = a[0]; g.uniform3f(U.uC, s * 1.484, PAV + 1.62, z - a[1]); g.uniform3f(U.uU, 0, 0, s * 1.60); g.uniform3f(U.uS, 0, 0.99, 0); g.uniform4f(U.uR, (n % 4) / 4 + 0.002, ((n >> 2) + 1) / 4 - 0.002, 0.246, -0.246); g.uniform4f(U.uCh, 0, S.corridoio, 0, 0); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }); });
      S.siti.forEach(function (s) { var im = T.siti[s.n]; if (!im || s.z > S.z || s.z < S.z - 40) return; g.bindTexture(g.TEXTURE_2D, im.t); var b = 0.05; g.uniform3f(U.uC, s.x, s.y, s.z); g.uniform3f(U.uU, s.w * (1 + 2 * b / s.w), 0, 0); g.uniform3f(U.uS, 0, s.h * (1 + 2 * b / s.h), 0); g.uniform4fv(U.uR, s.r || [0, 0, 1, 1]); g.uniform4f(U.uCh, 1, s.l === undefined ? 1 : s.l, s.rotto || 0, s.su || 0); g.uniform2f(U.uM, b / s.w, b / s.h); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
        // i fili che lo tengono: due, rossi, dal soffitto
        g.uniform2f(U.uM, 1e4, 1e4); g.uniform4f(U.uCh, 1, 1, 0, 0); [-1, 1].forEach(function (k) { var y0 = s.y + s.h / 2 + 0.04, y1 = 1.24, dx = k * 0.10; g.uniform3f(U.uC, s.x + k * s.w * 0.36 + dx / 2, (y0 + y1) / 2, s.z); g.uniform3f(U.uU, 0.012, 0, 0); g.uniform3f(U.uS, dx, y1 - y0, 0); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }); });
    }
    function disegna(t) {
      var asp = W / H, bob = calmo ? 0 : 1; mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
      var c = { x: S.x + mx * 0.10 * bob, y: S.y - my * 0.06 * bob, z: S.z, yaw: S.yaw - mx * 0.035 * bob, pitch: S.pitch - my * 0.02 * bob, rol: S.rol }; VP = per(proietta(S.fov, asp, 0.06, 80, -S.sx, -S.sy), vista(c));
      var corr = C3 && T.luce.ok && T.trama.ok && S.corridoio > 0.01, neb = 0.062, U;
      g.enable(g.DEPTH_TEST); g.disable(g.BLEND); g.clearColor(0, 0, 0, 1);
      if (corr && S.z < INIZIO + 16) {   // il corridoio alla rovescia, per l'acqua
        g.bindFramebuffer(g.FRAMEBUFFER, B.sotto.f); g.viewport(0, 0, B.sotto.w, B.sotto.h); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.CULL_FACE); g.cullFace(g.FRONT);
        U = usa(P.corr); aria(U, t, neb); corridoioDisegna(U, 0, C3.secco, 1, t); g.disable(g.CULL_FACE); quadriDisegna(1, t); g.bindTexture(g.TEXTURE_2D, B.sotto.t); g.generateMipmap(g.TEXTURE_2D);
      }
      g.bindFramebuffer(g.FRAMEBUFFER, B.ms.f); g.viewport(0, 0, W, H); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      if (corr) {
        g.enable(g.CULL_FACE); g.cullFace(g.BACK); U = usa(P.corr); aria(U, t, neb); corridoioDisegna(U, 0, C3.secco, 0, t); g.disable(g.CULL_FACE); quadriDisegna(0, t);
        U = usa(P.pav); aria(U, t, neb); attacca(U, 'uSotto', B.sotto.t, 2); g.uniform2f(U.uRis, W, H); corridoioDisegna(U, C3.secco, C3.n - C3.secco, 0, t);
      }
      var N = NE[formato];
      if (S.neuroni > 0.01 && N && N.ok && S.z > INIZIO - 3) { g.enable(g.CULL_FACE); U = usa(P.n); aria(U, t, 0.05); g.uniform4f(U.uCorpo, 0, 0, 0, S.scala); g.uniform1f(U.uLung, N.lung); g.uniform1f(U.uNeu, S.neuroni); g.uniform1fv(U.uAcc, new Float32Array(S.accese)); g.bindVertexArray(N.v); g.drawElements(g.TRIANGLES, N.n, g.UNSIGNED_SHORT, 0); g.disable(g.CULL_FACE); }
      U = usa(P.p); aria(U, t, 0); g.uniform1f(U.uPx, H * 0.034); g.bindVertexArray(G); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.depthMask(false); g.drawArrays(g.POINTS, 0, tel ? 90 : 170); g.depthMask(true); g.disable(g.BLEND); g.disable(g.DEPTH_TEST);
      // si raccoglie, si fa l'alone, si stampa
      g.bindFramebuffer(g.READ_FRAMEBUFFER, B.ms.f); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, B.a.f); g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.COLOR_BUFFER_BIT, g.NEAREST);
      U = usa(P.sf); [[B.a, B.s1, 1 / W, 1 / H, 1], [B.s1, B.s2, 1 / B.s1.w, 0, 0], [B.s2, B.s1, 0, 1 / B.s1.h, 0], [B.s1, B.s2, 2.4 / B.s1.w, 0, 0], [B.s2, B.s1, 0, 2.4 / B.s1.h, 0]].forEach(function (a) { g.bindFramebuffer(g.FRAMEBUFFER, a[1].f); g.viewport(0, 0, a[1].w, a[1].h); attacca(U, 'uA', a[0].t, 0); g.uniform3f(U.uD, a[2], a[3], a[4]); g.drawArrays(g.TRIANGLES, 0, 3); });
      g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, H); U = usa(P.fin); attacca(U, 'uA', B.a.t, 0); attacca(U, 'uB', B.s1.t, 1); g.uniform1f(U.uT, t % 97); g.uniform1f(U.uAlone, 0.95); g.uniform2f(U.uV, S.vign === undefined ? 0.72 : S.vign, 0); g.drawArrays(g.TRIANGLES, 0, 3);
    }

    /* ---------------- il tempo ---------------- */
    var ult = 0, T0 = performance.now(), lenti = 0, conto = 0, fermo = false, riposo = false;
    function giro(ora) {
      requestAnimationFrame(giro); if (!vivo || riposo || !cv.isConnected || document.hidden || !visto || !misura()) { ult = ora; return; }
      var dt = Math.min(0.1, Math.max(0.001, (ora - ult) / 1000)); ult = ora; conto += (dt - conto) * 0.06;
      if (conto > 0.040 && ++lenti > 45 && q > 0.5) { q *= 0.8; lenti = 0; conto = 0.02; }   // se il dispositivo fatica si disegna piu' in piccolo
      if (conto < 0.036) lenti = Math.max(0, lenti - 1);
      var t = (ora - T0) / 1000; if (corsa > 0) corsa -= dt; lume += (lumeM * (C3 && T.luce.ok ? 1 : NE[formato] && NE[formato].ok ? 1 : 0) - lume) * Math.min(1, dt * 2.2);
      if (chi) chi(S, ora, dt); else cammina(dt, t); disegna(calmo ? 3 : t); fermo = true;
    }
    function cammina(dt, t) { var v = corsa > 0 ? 9 : 0.85; cammino += (v - cammino) * Math.min(1, dt * 2.5); if (!calmo) S.z -= cammino * dt; if (S.z < INIZIO - 800) S.z += 640; var p = -S.z * 2.1; S.x = calmo ? 0 : Math.sin(p * 0.5) * 0.03; S.y = 0.12 + (calmo ? 0 : Math.abs(Math.sin(p * 0.75)) * 0.022); S.yaw = S.pitch = 0; S.fov = (H > W ? 1.42 : 1.12) + (cammino > 1 ? (cammino - 1) * 0.05 : 0); S.sx = 0; S.sy = 0; S.neuroni = 0; S.corridoio = 1; S.buio = 0; S.siti = []; S.infinito = true; S.vign = 0.72; }
    function sveglia() { svegli = svegli.filter(function (f) { return !f(api); }); }
    prepara(); addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); vivo = false; }); cv.addEventListener('webglcontextrestored', function () { vivo = true; try { prepara(); } catch (e) { vivo = false; } });
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { visto = e[e.length - 1].isIntersecting; }, { rootMargin: '20%' }).observe(cv);
    var api = { el: cv, stato: S, vai: function () { }, luce: function (k) { lumeM = k; }, riposa: function (k) { riposo = !!k; }, corri: function (s) { corsa = s || 1; },
      guida: function (f) { chi = f; if (!f) S.z = INIZIO - 6; }, neuroni: neuroni, cellule: function () { var n = NE[formato]; return n && n.ok ? n.cel : null; },
      siti: function (u) { if (T.siti.length) return; T.siti = u.map(function (x) { var o = trama(x, false, true); o.u = x; return o; }); },
      misure: function () { return [cv.clientWidth, cv.clientHeight]; },
      dove: function (x, y, z) { if (!VP) return null; var w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15]; if (w < 0.05) return null; return [(VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w * 0.5 + 0.5, 0.5 - (VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w * 0.5, w]; } };
    requestAnimationFrame(giro); return api;
  }
  window.LiminalCorridoio = { INIZIO: INIZIO, PEZZO: PEZZO, monta: function (genitore) {
    if (uno === null) { try { uno = crea() || false; } catch (e) { console.warn(e); uno = false; } } if (!uno) return null;
    if (uno.el.parentNode !== genitore || genitore.firstChild !== uno.el) genitore.insertBefore(uno.el, genitore.firstChild); return uno; } };
})();
