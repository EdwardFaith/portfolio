/* ============================================================
   liminal.exe — IL MONDO DIETRO LE SCRITTE.
   Un posto solo, dall'accensione alla storia: l'occhio, che da vicino e'
   un pozzo fatto di codice, il nero in fondo alla pupilla, e il
   corridoio coi disegni appesi, in cui si cammina scorrendo.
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
     c.pozzo(m)    l'occhio di codice: m dice dove sta l'occhio vero nella pagina (cx, cy, k mezza larghezza, cs la casella, vw, vh: pixel)
   Misure: metri. Il corridoio e' largo 3, alto 2.7, il pavimento sta a y = -1.4 e comincia a z = -14. L'occhio sta a 9 metri
   da ALTURA (la z da cui si parte): li' lo schermo e' alto 8.4, con 50 gradi.
   Senza WebGL2 non c'e' niente da montare: monta() torna null, e la pagina si vede lo stesso (classe senza-gl in viaggio.js).
   ============================================================ */
(function () {
  'use strict';
  if (window.LiminalCorridoio) return;
  var BASE = (document.currentScript && document.currentScript.src || '').replace(/liminal\/corridoio\.js.*$/, ''), V = '?v=3';
  var calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches), uno = null;
  var PAV = -1.4, INIZIO = -14, PEZZO = 8, NPEZZI = 9, ALTURA = 42, FONDO = 1 / 0.3;   // FONDO: l'iride finisce sulla pupilla, tre volte e un terzo piu' lontano

  /* ---------------- gli shader ---------------- */
  var COMUNE = '#version 300 es\nprecision highp float; precision highp sampler2D;\n' +
    'float h1(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }' +
    'float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }' +
    'float no(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }';
  // l'aria: il lontano si perde nel rosso scuro. uLume e' la luce di tutto
  var ARIA = 'uniform vec3 uOcchio; uniform float uLume, uT; uniform vec3 uNebbia;' +
    'vec3 aria(vec3 c, float d){ float f = exp(-max(d - 2., 0.) * uNebbia.x); return c * f + vec3(.055, .0075, .005) * uNebbia.y * (1. - f); }';
  /* L'ARIA FRA LE LAMPADE. Ogni neon accende la polvere che gli sta intorno: per le quattro lampade davanti a chi guarda si somma la luce
     lungo lo sguardo (il conto esatto, un arcotangente, non tanti passi). Cosi' il corridoio ha una profondita' che si vede */
  var FASCI = 'vec3 fasci(vec3 o, vec3 p, float vy){ vec3 v = p - o; float l = length(v); v /= l; vec3 s = vec3(0.); float zz = -(o.z - (' + INIZIO.toFixed(1) + ')), q0 = floor((zz + 1.) / 4.); vec3 w = accese(vy);' +
    ' for (int i = 0; i < 5; i++) { float q = q0 + float(i); if (q < 0. && uBocca < 1e5) continue; vec3 c = vec3(0., 1.12, ' + INIZIO.toFixed(1) + ' - (2. + 4. * q)) - o; float t0 = dot(c, v), h = sqrt(max(dot(c, c) - t0 * t0, .0) + .030), k = (atan((l - t0) / h) + atan(t0 / h)) / h;' +
    '  s += (mod(q, 2.) < .5 ? vec3(1., .82, .62) * w.r : vec3(1., .11, .055) * w.g) * k * exp(-float(i) * .22); } return s * .0125; }';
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
  var FS_CORR = COMUNE + ARIA + LUCI + FASCI + 'in vec3 vP; in vec2 vUv, vQ; in vec4 vC; flat in float vT; in float vY; uniform float uGiu; out vec4 O;' +
    'void main(){ vec3 V = uOcchio - vP; if (uGiu > .5) V.y = uOcchio.y - (2. * (' + PAV.toFixed(1) + ') - vP.y); float d = length(V); vec3 c;' +
    ' if (vC.a > 50.) { vec3 w = accese(vY); float k = vC.a > 170. ? w.b * 2.4 : vC.a > 110. ? w.g * (vP.y > 1. ? 2.6 : 1.5) : w.r * 2.8; c = vC.rgb * k; if (vC.a > 110. && vC.a < 170. && vP.y < 1.) c *= .55 + .6 * smoothstep(-1.4, .6, vP.y); }' +
    ' else { vec3 X = dFdx(vP), Y = dFdy(vP), N = normalize(cross(X, Y)); if (dot(N, uOcchio - vP) < 0.) N = -N;' +
    '  vec3 t = texture(uTrama, vQ).rgb; float tr = vT < .5 ? 1. : vT < 1.5 ? t.r : vT < 2.5 ? t.g : t.b; vec3 L = lume(vUv, vY) + schermi(vP, N) * 1.4; vec3 a = vC.rgb; vec3 vv = normalize(uOcchio - vP); float ra = 1. - max(dot(N, vv), 0.); if (vT > .5 && vT < 1.5) {' +   // la carta: il fondo e' raso scuro, la figura velluto rosso, che di taglio si accende sull'orlo
    '   float fg = smoothstep(.50, .66, t.r), al = smoothstep(-.6, 1.3, vP.y), um = no(vec2(vP.z * .55, vP.y * .35) + 7.) * .6 + no(vec2(vP.z * 2.1, vP.y * .8)) * .4; tr = .35 + t.r * .95; a = mix(a * vec3(.70, .60, .54), a * vec3(1.18, .34, .27), fg * mix(.45, 1., smoothstep(.72, .40, um))); a *= mix(.62, 1.08, al) * mix(1., .50, smoothstep(.52, .78, um + (.35 - al) * .25)); a += vec3(.11, .012, .010) * fg * pow(ra, 3.) + vec3(.030, .024, .018) * (1. - fg) * pow(ra, 4.); }' +
    // la grana ha rilievo: la luce viene dall'alto e la segna
    '  float ril = vT > .5 ? clamp(dFdy(vT < 1.5 ? t.r : vT < 2.5 ? t.g : t.b) * -2.2, -.35, .35) : 0.; ril *= smoothstep(9., 2., d); c = a * tr * L * (1.32 + ril * 2.);' +
    // lo sporco dove le superfici si toccano: in fondo al muro, sotto il soffitto
    '  c *= mix(.42, 1., smoothstep(-1.42, -1.12, vP.y)) * mix(.55, 1., smoothstep(1.34, 1.10, vP.y) + step(1.27, vP.y)) ;' +
    '  if (vC.a > 1.5) {' +   // legno lucido e ottone: ci si specchiano i neon
    '   vec3 v = normalize(uOcchio - vP), R = reflect(-v, N); if (R.y > .02) { vec3 h = vP + R * ((1.24 - vP.y) / R.y); float zz = -(h.z - (' + INIZIO.toFixed(1) + ')); float m = mod(zz - 2. + 2., 4.) - 2.; float largo = .10 + .10 * (1.24 - vP.y); float s = smoothstep(largo, .0, abs(h.x)) * smoothstep(.95, .5, abs(m)); float q = floor((zz) / 4.); vec3 w = accese(vY); vec3 cl = mod(q, 2.) < .5 ? vec3(1., .9, .74) * w.r : vec3(1., .10, .05) * w.g; c += cl * s * (.05 + .55 * pow(1. - max(dot(N, v), 0.), 4.)) * (.5 + .7 * tr); } }' +
    '  if (vC.a > .5 && vC.a < 1.5) c += vec3(.55, .48, .42) * pow(1. - max(dot(N, normalize(uOcchio - vP)), 0.), 3.) * L * .35; }' +   // i cavi: gomma nera, un filo di luce sull'orlo
    ' if (vP.y > 1.32 && uOcchio.z > uBocca - 1.) c *= 0.;' +   // da fuori non si vede cosa c'e' sopra il soffitto
    ' c = (aria(c, d) + (uGiu > .5 ? vec3(0.) : fasci(uOcchio, vP, vY))) * smoothstep(uBocca, uBocca - 4.5, vP.z); O = vec4(c * uLume, 1.); }';
  // il pavimento: le mattonelle, l'acqua sopra, e nell'acqua il corridoio alla rovescia
  var FS_PAV = COMUNE + ARIA + LUCI + FASCI + 'in vec3 vP; in vec2 vUv, vQ; in vec4 vC; flat in float vT; in float vY; uniform sampler2D uSotto; uniform vec2 uRis; out vec4 O;' +
    'void main(){ vec3 V = uOcchio - vP; float d = length(V); V /= d; float t = texture(uTrama, vQ).g; vec2 w = vP.xz;' +
    ' float pz = no(w * .62 + 3.) * .62 + no(w * 1.7 + 9.) * .28 + no(w * 5.) * .10; float ac = smoothstep(.40, .56, pz + (t - .55) * .06);' +
    ' float e = 1. / (1. + d * .35); vec2 o = vec2(no(w * 7. + vec2(uT * .45, 0.)) - .5, no(w * 7. + vec2(20., -uT * .4)) - .5) * .030 * ac + (vec2(no(w * 38.), no(w * 38. + 50.)) - .5) * .034 * (1. - ac); vec2 q = gl_FragCoord.xy / uRis + o * vec2(.7, 1.6) * e * 1.6;' +
    ' vec3 s = textureLod(uSotto, q, (1. - ac) * 3.).rgb; float fr = .05 + .95 * pow(1. - max(V.y, 0.), 4.); vec3 L = lume(vUv, vY) + schermi(vP, vec3(0., 1., 0.));' +
    ' vec3 c = vC.rgb * t * L * mix(1.15, .45, ac); c = (aria(c, d) + fasci(uOcchio, vP, vY)) * uLume; c = c * (1. - fr * .6 * ac) * smoothstep(uBocca, uBocca - 4.5, vP.z) + s * mix(.10 + .35 * fr, .42 + .58 * fr, ac) * 1.05; O = vec4(c, 1.); }';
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
  /* IL POZZO. L'occhio della pagina, casella per casella, rifatto nello spazio: da dove si parte e' uguale identico a quello
     piatto (ogni casella sta sul suo raggio: piu' lontana, piu' grande), ma l'iride e' un tubo che va giu' fino alla pupilla.
     Cosi' avvicinandosi ci si cade dentro. aA.w dice che cos'e': 0 il bianco, 1 l'iride, 2 i segni sulle pareti del tubo,
     3 quelli che galleggiano nel nero, 4 quelli che colano sotto l'occhio */
  var VS_O = COMUNE + 'layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; layout(location=2) in vec4 aS;' +
    'uniform mat4 uVP; uniform vec3 uOcchio; uniform vec4 uE; uniform vec2 uGz; uniform vec4 uK; uniform float uT, uGoc, uLung; out vec2 vG, vQ; out vec3 vC; out vec2 vA;' +
    'const vec2 IR = vec2(.04, -.03); const float RI = .47;' +
    'vec3 raggio(vec2 e, float f){ return vec3(uE.x + e.x * uE.z, uE.y - e.y * uE.z, -9.) * f; }' +
    'vec2 bordi(float x){ float q = max(0., 1. - x * x); return vec2(-.56 * pow(q, .85) - .04 * x, .44 * pow(q, 1.05) + .03 * x); }' +
    'void main(){ vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) - .5; vec3 X = vec3(1, 0, 0), Y = vec3(0, 1, 0), p; float t = aA.w, m = uE.w, a = 1., pieno = 0.; vec3 c = aB.rgb; vC = c;' +
    ' if (t < 1.5) { vec2 e = aA.xy, ic = IR + uGz; if (t > .5) e += uGz; vec2 b = bordi(e.x); float vs = (e.y - b.x) / max(.01, b.y - b.x), cc = clamp(min(vs, 1. - vs) / .32, 0., 1.) * clamp((1. - abs(e.x)) / .3, 0., 1.); cc = cc * cc * (3. - 2. * cc);' +
    '  if (t < .5 && distance(e, ic) < RI) cc = 0.; if (t > .5) cc = mix(cc, 1., uK.y); a = cc * clamp((uK.x * 1.7 - (1. - cc) - .2 * aS.z) / .5, 0., 1.); vC *= a; a = min(1., a * 1.3); p = raggio(e, aA.z); m *= aA.z; pieno = 1.; if (t < .5) a *= 1. - uK.y; }' +
    ' else if (t < 2.5) { float f = 1.02 + mod(aA.z - uT * .035, 3.5), an = aA.x; vec2 d = vec2(cos(an), sin(an)); p = raggio(IR + uGz + d * RI / f, f); X = vec3(-d.y, -d.x, 0.); Y = vec3(0., 0., -1.); m *= 1.15; q.y *= 1.5;' +
    '  float rr = 1. / f, fi = .5 + .5 * sin(an * 95. + rr * 7.), f2 = .5 + .5 * sin(an * 37. - rr * 11.), bo = .58 + .07 * sin(an * 17.) + .04 * sin(an * 29. + 1.); vC = rr > bo ? vec3(.25 + .2 * f2, .5 + .2 * f2, .3 + .08 * f2) * (.55 + .45 * fi) : rr > .34 ? vec3(.95, .5 + .15 * f2, .12) * (.6 + .4 * fi) : vec3(.45, .16, .05); a = uK.z * smoothstep(1.02, 1.2, f) * smoothstep(4.45, 3.1, f) * (.35 + .65 * fi); }' +
    ' else if (t < 3.5) { p = aA.xyz + vec3(sin(uT * .13 + aS.z * 40.), cos(uT * .11 + aS.z * 70.), 0.) * .35 - vec3(0., 0., ' + ALTURA.toFixed(1) + '); m = .115 * (.6 + aS.z); a = uK.w; }' +
    ' else { float x = IR.x + aA.x * uE.w / uE.z, y = bordi(x).y + aA.y * uE.w / uE.z, L = aA.z, te = mod(uT * aS.y * 4. + aS.z * 90., L + 26.), d = te - aA.y; p = raggio(vec2(x, y), 1.); a = uGoc * (d < 0. ? 0. : d < 1. ? 1. : .62 * exp(-d * .14)) * smoothstep(L, L * .55, aA.y) * smoothstep(-1., 2., aA.y); vC = d < 1.2 ? vec3(.95, 1., .9) : c; }' +
    ' p.z += ' + ALTURA.toFixed(1) + '; float di = uOcchio.z - p.z; a *= smoothstep(.15, 1.1, di); if (t > 1.5 && t < 3.5) a *= smoothstep(30., 9., di); if (a < .004) { gl_Position = vec4(2., 2., 2., 1.); return; }' +
    ' p += (X * q.x + Y * q.y) * m; gl_Position = uVP * vec4(p, 1.); float gi = floor(mod(aS.x + floor(uT * aS.y + aS.z * 7.), uLung)); vQ = q; vG = (vec2(mod(gi, 10.), floor(gi / 10.)) + vec2(q.x + .5, .5 - q.y / (t > 1.5 && t < 2.5 ? 1.5 : 1.))) / 10.; vA = vec2(a * aB.a * mix(1., 1.18, pieno), pieno * a * (1. - smoothstep(.0, .55, uK.y))); }';
  var FS_O = COMUNE + 'in vec2 vG, vQ; in vec3 vC; in vec2 vA; uniform sampler2D uAt; uniform float uLume; out vec4 O; void main(){ float g = texture(uAt, vG).r; vec3 c = pow(vC * min(1.1, g * vA.x + .24 * vA.y), vec3(2.2)); O = vec4(c * 2.3 * uLume, 0.); }';
  /* CHI ASPETTA IN FONDO. Un'ombra in piedi in mezzo al corridoio, dove non arriva la luce. Non fa niente. Quando ti avvicini saltano i neon, e non c'e' piu' */
  var FS_G = COMUNE + 'in vec2 vU; in vec3 vP; uniform float uT, uLume; uniform vec2 uV; out vec4 O; float cap(vec2 p, vec2 a, vec2 b, float r0, float r1){ vec2 q = p - a, d = b - a; float k = clamp(dot(q, d) / dot(d, d), 0., 1.); return length(q - d * k) - mix(r0, r1, k); }' +
    'void main(){ vec2 p = vec2((vU.x - .5) * 1.1, vU.y * 2.2); p.x += .006 * sin(uT * .8 + p.y * 2.); vec2 t = p - vec2(.035, 1.92); float a = .30, d = length(mat2(cos(a), -sin(a), sin(a), cos(a)) * t / vec2(.088, .125)) * .1 - .1;' +
    ' d = min(d, cap(p, vec2(.01, 1.82), vec2(0., 1.66), .034, .05)); d = min(d, cap(p, vec2(-.17, 1.60), vec2(.17, 1.63), .055, .055)); d = min(d, cap(p, vec2(0., 1.60), vec2(.005, .98), .155, .11)); d = min(d, cap(p, vec2(-.205, 1.59), vec2(-.245, 1.05), .042, .030)); d = min(d, cap(p, vec2(-.245, 1.05), vec2(-.215, .46), .030, .020)); d = min(d, cap(p, vec2(.205, 1.62), vec2(.240, 1.06), .042, .030)); d = min(d, cap(p, vec2(.240, 1.06), vec2(.225, .44), .030, .020)); d = min(d, cap(p, vec2(-.062, 1.), vec2(-.075, .03), .080, .045)); d = min(d, cap(p, vec2(.066, 1.), vec2(.080, .03), .080, .045));' +
    ' float k = smoothstep(.012, -.012, d) * uV.x; if (k < .01) discard; float oc = exp(-pow(length((t - vec2(-.030, .012)) * vec2(1., 1.6)) / .010, 2.)) + exp(-pow(length((t - vec2(.040, -.010)) * vec2(1., 1.6)) / .010, 2.)); O = vec4(vec3(.004, .0015, .0015) * k + vec3(.75, .42, .26) * oc * uV.y * uLume * k, k); }';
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
    // la scheda video puo' dire di no la prima volta (e' occupata, o si sta riprendendo): si chiede in altri modi prima di rinunciare
    var g = null; ['high-performance', 'default', 'low-power'].some(function (pp) { return (g = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: pp })); }); if (!g) return null;
    /* SI COMPARE SUBITO. Finche' forma, luce e shader non sono pronti la tela e' trasparente e sotto si vede la foto ferma del
       corridoio (la mette avvio.js); poi la tela ci sfuma sopra. Gli shader si compilano tutti insieme, senza fermare la pagina */
    cv.style.opacity = '0'; cv.style.transition = 'opacity .7s';
    var KHR = g.getExtension('KHR_parallel_shader_compile'), acceso = false;
    var tel = matchMedia('(pointer:coarse)').matches, P = {}, T = {}, G = null, vivo = true, W = 0, H = 0, q = 1, B = {}, chi = null, visto = true, svegli = [];
    function prog(vs, fs) {
      var p = g.createProgram(); [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]].forEach(function (a) { var s = g.createShader(a[0]); g.shaderSource(s, a[1]); g.compileShader(s); g.attachShader(p, s); });
      g.linkProgram(p); return { p: p, U: null };
    }
    /* sono pronti? si chiede senza aspettare: chi compila lavora per conto suo */
    function pronti() {
      if (P.ok) return true; var k, q;
      if (KHR) for (k in P) if (!g.getProgramParameter(P[k].p, KHR.COMPLETION_STATUS_KHR)) return false;
      for (k in P) { q = P[k]; if (!g.getProgramParameter(q.p, g.LINK_STATUS)) { if (!g.isContextLost()) console.warn('corridoio', k, g.getProgramInfoLog(q.p), g.getAttachedShaders(q.p).map(function (s) { return g.getShaderInfoLog(s); }).join(' ')); vivo = false; return false; }
        q.U = {}; for (var i = 0, n = g.getProgramParameter(q.p, g.ACTIVE_UNIFORMS); i < n; i++) { var u = g.getActiveUniform(q.p, i); q.U[u.name.replace('[0]', '')] = g.getUniformLocation(q.p, u.name); } }
      Object.defineProperty(P, 'ok', { value: true }); return true;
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
    var C3 = null, PZ = null, pm = null;
    /* le caselle dell'occhio: i colori li da' la pittura di bocca.js, la griglia e' quella dell'occhio vero (stesse caselle, stesso posto) */
    function pozzo(m) {
      var Bo = window.LiminalBocca && LiminalBocca.pittura; if (!Bo || !m || !m.k) return; pm = m; var M = 8.4 / m.vh, chiave = [(m.cs / m.k).toFixed(5), (m.fx || 0).toFixed(2), (m.fy || 0).toFixed(2), Math.round(m.vh / 90)].join();
      if (!PZ || PZ.chiave !== chiave) {
        var d = [], c = m.cs / m.k, NG = Bo.GLIFI.length, x, y, i, j, k, P, r = Math.random, x0 = -Math.ceil(1.1 / c), y0 = -Math.ceil(0.66 / c), fx = (m.fx || 0) * c, fy = (m.fy || 0) * c;
        function metti(a, b, e, t, R, V, Bl, f, vel, h) { d.push(a, b, e, t, Math.min(1, R), Math.min(1, V), Math.min(1, Bl), Math.min(1, f), (r() * NG) | 0, vel === undefined ? 0.3 + r() * 2.2 : vel, h === undefined ? r() : h, r()); }
        for (j = y0; j <= -y0; j++) for (i = x0; i <= -x0; i++) {
          x = i * c + fx; y = j * c + fy; if (Math.abs(x) > 1 || y < -0.6 || y > 0.5) continue; k = r();
          P = Bo.dentro(x, y, k, 9); if (P[3] > 0.02) metti(x, y, 1 + 0.16 * x * x, 0, P[0], P[1], P[2], P[3], undefined, k);
          var rr = Math.hypot(x - 0.04, y + 0.03) / 0.47; if (rr < 1.02 && rr > 0.27) { P = Bo.dentro(x, y, k, 0); if (P[3] > 0.02) metti(x, y, Math.min(FONDO, 1 / Math.max(0.3, Math.min(1, rr))), 1, P[0], P[1], P[2], P[3], undefined, k); }
        }
        var giro = 96, file = tel ? 30 : 42; for (j = 0; j < file; j++) for (i = 0; i < giro; i++) if (r() < 0.62) metti((i + (j % 2) * 0.5) / giro * Math.PI * 2, 0, (j + r() * 0.3) / file * 3.5, 2, 1, 1, 1, 0.35 + r() * 0.65);
        for (i = 0; i < (tel ? 180 : 320); i++) { var an = r() * 6.283, ra = 2.3 + 6 * Math.sqrt(r()); metti(Math.cos(an) * ra * 1.35, Math.sin(an) * ra * 0.8, -9 + r() * 24, 3, 0.62, 0.56, 0.46, 0.22 + r() * 0.4, 0.2 + r()); }
        [-7, -4, -1, 2, 6].forEach(function (col, n) { var L = [22, 34, 46, 30, 18][n] * Math.max(0.6, 0.012 / Math.max(0.006, m.cs / m.vh)), v = 1.6 + r() * 1.4, h = r(); for (j = 0; j < L; j++) metti(col, j + 0.6, L, 4, 0.36, 0.80, 0.42, 0.9, v, h); });
        var vv = PZ ? PZ.v : g.createVertexArray(), bb = PZ ? PZ.b : g.createBuffer(); g.bindVertexArray(vv); g.bindBuffer(g.ARRAY_BUFFER, bb); g.bufferData(g.ARRAY_BUFFER, new Float32Array(d), g.STATIC_DRAW);
        for (i = 0; i < 3; i++) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 4, g.FLOAT, false, 48, i * 16); g.vertexAttribDivisor(i, 1); } g.bindVertexArray(null);
        if (!PZ) { // i segni: gli stessi dell'occhio, in una tavola di dieci per dieci
          var q = 72, cv2 = document.createElement('canvas'), z = cv2.getContext('2d'); cv2.width = cv2.height = q * 10; z.fillStyle = '#000'; z.fillRect(0, 0, q * 10, q * 10); z.fillStyle = '#fff'; z.textAlign = 'center'; z.textBaseline = 'middle'; z.font = '700 ' + Math.round(q * 1.05) + 'px Consolas,"DejaVu Sans Mono","Lucida Console",monospace';
          for (i = 0; i < NG; i++) { z.save(); z.beginPath(); z.rect((i % 10) * q + 2, ((i / 10) | 0) * q + 2, q - 4, q - 4); z.clip(); z.fillText(Bo.GLIFI[i], (i % 10) * q + q / 2, ((i / 10) | 0) * q + q * 0.55); z.restore(); }
          var at = g.createTexture(); g.bindTexture(g.TEXTURE_2D, at); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, cv2); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); PZ = { at: at, ng: NG };
        }
        PZ.v = vv; PZ.b = bb; PZ.chiave = chiave; PZ.n = d.length / 12;
      }
      PZ.e = [(m.cx - m.vw / 2) * M, (m.vh / 2 - m.cy) * M, m.k * M, m.cs * M];
    }
    function prepara() {
      P = { corr: prog(VS_CORR, FS_CORR), pav: prog(VS_CORR, FS_PAV), q: prog(VS_Q, FS_Q), g: prog(VS_Q, FS_G), o: prog(VS_O, FS_O), p: prog(VS_P, FS_P), sf: prog(VS_F, FS_SF), fin: prog(VS_F, FS_FIN) }; G = g.createVertexArray(); B = {}; W = 0; PZ = null; C3 = null;
      T = { luce: trama('corridoio-luce.webp' + V), trama: trama('corridoio-trama.webp' + V, true), quadri: trama('quadri.webp' + V), siti: (T.siti || []).map(function (s) { return trama(s.u, false, true); }).map(function (o, i) { o.u = T.siti[i].u; return o; }) };
      forma('corridoio', function (b) { var d = new DataView(b), n = d.getUint32(4, true), m = d.getUint32(8, true); C3 = { n: m, secco: d.getUint32(12, true), v: vao([[3, g.SHORT, false, 0], [2, g.UNSIGNED_BYTE, false, 6], [2, g.UNSIGNED_SHORT, true, 8], [4, g.UNSIGNED_BYTE, true, 12]], 16, new Uint8Array(b, 16, n * 16), new Uint16Array(b.slice(16 + n * 16))) }; });
      if (pm) pozzo(pm);
    }
    function foglio(w, h, prof, lin, mip) { var t = g.createTexture(), f = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, mip || 1, g.RGBA8, w, h); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach(function (a) { g.texParameteri(g.TEXTURE_2D, a, g.CLAMP_TO_EDGE); });
      g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); var o = { t: t, f: f, w: w, h: h, r: [] }; if (prof) { var r = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, r); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT16, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, r); o.r.push(r); } return o; }
    function via(o) { if (!o) return; if (o.t) g.deleteTexture(o.t); g.deleteFramebuffer(o.f); o.r.forEach(function (r) { g.deleteRenderbuffer(r); }); }
    function misura() {
      var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return false;
      var s = Math.min(Math.min(window.devicePixelRatio || 1, 2), Math.sqrt((tel ? 1150000 : window.Peso ? { forte: 1700000, debole: 900000, senza: 300000 }[Peso.classe] || 1700000 : 1700000) / (w * h))) * q, a = Math.max(2, Math.round(w * s)), b = Math.max(2, Math.round(h * s)); if (a === W && b === H) return true;
      W = cv.width = a; H = cv.height = b; via(B.ms); via(B.a); via(B.sotto); via(B.s1); via(B.s2);
      B.a = foglio(W, H); B.sotto = foglio(Math.max(2, W >> 1), Math.max(2, H >> 1), true, true, 5); B.s1 = foglio(Math.max(2, W >> 2), Math.max(2, H >> 2)); B.s2 = foglio(Math.max(2, W >> 2), Math.max(2, H >> 2));
      var f = g.createFramebuffer(), c = g.createRenderbuffer(), d = g.createRenderbuffer(), n = Math.min(window.Peso && Peso.leggero ? 2 : 4, g.getParameter(g.MAX_SAMPLES)); g.bindFramebuffer(g.FRAMEBUFFER, f);
      g.bindRenderbuffer(g.RENDERBUFFER, c); g.renderbufferStorageMultisample(g.RENDERBUFFER, n, g.RGBA8, W, H); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, c);
      g.bindRenderbuffer(g.RENDERBUFFER, d); g.renderbufferStorageMultisample(g.RENDERBUFFER, n, g.DEPTH_COMPONENT24, W, H); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, d); B.ms = { f: f, r: [c, d] }; return true;
    }

    /* ---------------- lo stato: chi guida lo riempie ---------------- */
    var S = { x: 0, y: 0, z: INIZIO - 6, yaw: 0, pitch: 0, rol: 0, fov: 1.08, chi: null, sx: 0, sy: 0, occhio: 0, vis: 1, gx: 0, gy: 0, dentro: 0, muro: 0, polvere: 0, gocce: 0, corridoio: 1, buio: 0, siti: [], infinito: true }, VP = null, lume = 0, lumeM = 1, corsa = 0, cammino = 0, mx = 0, my = 0, tx = 0, ty = 0;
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
    /* l'ombra in fondo: S.chi = [z, quanto c'e'] la mette chi guida; camminando da soli (l'accesso) compare solo quando salta la luce */
    function ombra(giu, t) {
      var q = S.chi; if (!q || q[1] < 0.02) return; var U = usa(P.g); aria(U, t, 0); g.uniform1f(U.uGiu, giu); g.uniform3f(U.uC, q[2] || 0, PAV + 1.1, q[0]); g.uniform3f(U.uU, 1.1, 0, 0); g.uniform3f(U.uS, 0, 2.2, 0); g.uniform2f(U.uV, q[1], 0.35 + 0.65 * Math.max(0, Math.sin(t * 0.9)));
      g.bindVertexArray(G); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.depthMask(true); g.disable(g.BLEND);
    }
    var fatica = 0, nR = 0;   // fatica: quanto il dispositivo e' in affanno. L'acqua si rifa' un fotogramma si' e uno no prima di togliere altra nitidezza
    function disegna(t) {
      var asp = W / H, bob = calmo ? 0 : 1; mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
      var c = { x: S.x + mx * 0.10 * bob, y: S.y - my * 0.06 * bob, z: S.z, yaw: S.yaw - mx * 0.035 * bob, pitch: S.pitch - my * 0.02 * bob, rol: S.rol }; VP = per(proietta(S.fov, asp, 0.06, 80, -S.sx, -S.sy), vista(c));
      var corr = C3 && T.luce.ok && T.trama.ok && S.corridoio > 0.01, neb = 0.062, U;
      g.enable(g.DEPTH_TEST); g.disable(g.BLEND); g.clearColor(0, 0, 0, 1);
      if (corr && S.z < INIZIO + 16 && !(fatica && nR++ & 1)) {   // il corridoio alla rovescia, per l'acqua
        g.bindFramebuffer(g.FRAMEBUFFER, B.sotto.f); g.viewport(0, 0, B.sotto.w, B.sotto.h); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.CULL_FACE); g.cullFace(g.FRONT);
        U = usa(P.corr); aria(U, t, neb); corridoioDisegna(U, 0, C3.secco, 1, t); g.disable(g.CULL_FACE); quadriDisegna(1, t); ombra(1, t); g.bindTexture(g.TEXTURE_2D, B.sotto.t); g.generateMipmap(g.TEXTURE_2D);
      }
      g.bindFramebuffer(g.FRAMEBUFFER, B.ms.f); g.viewport(0, 0, W, H); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      if (corr) {
        g.enable(g.CULL_FACE); g.cullFace(g.BACK); U = usa(P.corr); aria(U, t, neb); corridoioDisegna(U, 0, C3.secco, 0, t); g.disable(g.CULL_FACE); quadriDisegna(0, t);
        U = usa(P.pav); aria(U, t, neb); attacca(U, 'uSotto', B.sotto.t, 2); g.uniform2f(U.uRis, W, H); corridoioDisegna(U, C3.secco, C3.n - C3.secco, 0, t); ombra(0, t);
      }
      U = usa(P.p); aria(U, t, 0); g.uniform1f(U.uPx, H * 0.034); g.bindVertexArray(G); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.depthMask(false); g.drawArrays(g.POINTS, 0, tel ? 90 : 170);
      if (PZ && S.occhio > 0) { U = usa(P.o); aria(U, t, 0); attacca(U, 'uAt', PZ.at, 0); g.uniform4fv(U.uE, PZ.e); g.uniform2f(U.uGz, S.gx, S.gy); g.uniform4f(U.uK, S.vis, S.dentro, S.muro, S.polvere); g.uniform1f(U.uGoc, S.gocce); g.uniform1f(U.uLung, PZ.ng); g.bindVertexArray(PZ.v); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, PZ.n); }
      g.depthMask(true); g.disable(g.BLEND); g.disable(g.DEPTH_TEST);
      // si raccoglie, si fa l'alone, si stampa
      g.bindFramebuffer(g.READ_FRAMEBUFFER, B.ms.f); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, B.a.f); g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.COLOR_BUFFER_BIT, g.NEAREST);
      U = usa(P.sf); [[B.a, B.s1, 1 / W, 1 / H, 1], [B.s1, B.s2, 1 / B.s1.w, 0, 0], [B.s2, B.s1, 0, 1 / B.s1.h, 0], [B.s1, B.s2, 2.4 / B.s1.w, 0, 0], [B.s2, B.s1, 0, 2.4 / B.s1.h, 0]].forEach(function (a) { g.bindFramebuffer(g.FRAMEBUFFER, a[1].f); g.viewport(0, 0, a[1].w, a[1].h); attacca(U, 'uA', a[0].t, 0); g.uniform3f(U.uD, a[2], a[3], a[4]); g.drawArrays(g.TRIANGLES, 0, 3); });
      g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, H); U = usa(P.fin); attacca(U, 'uA', B.a.t, 0); attacca(U, 'uB', B.s1.t, 1); g.uniform1f(U.uT, t % 97); g.uniform1f(U.uAlone, S.alone === undefined ? 0.95 : S.alone); g.uniform2f(U.uV, S.vign === undefined ? 0.72 : S.vign, 0); g.drawArrays(g.TRIANGLES, 0, 3);
    }

    /* ---------------- il tempo ---------------- */
    var ult = 0, T0 = performance.now(), lenti = 0, conto = 0, fermo = false, riposo = false, ritmo = 0, freno = 0, giroPrima = 0, appena = false;
    function giro(ora) {
      requestAnimationFrame(giro); if (!vivo || riposo || !cv.isConnected || document.hidden || !visto) { ult = ora; return; }
      // dietro un velo (l'accesso) basta che si muova ogni tanto; se un disegno solo inceppa la pagina, ancora piu' di rado
      if (ritmo && acceso) { var salto = ora - giroPrima; giroPrima = ora; if (appena && salto > 45) freno = Math.min(4000, salto * 7); appena = false; if (ora - ult < Math.max(ritmo, freno)) return; appena = true; }
      if (!pronti() || !misura()) { ult = ora; return; }
      var dt = Math.min(0.1, Math.max(0.001, (ora - ult) / 1000)); ult = ora; if (!ritmo) conto += (dt - conto) * 0.06;
      // se il dispositivo fatica si disegna piu' in piccolo, e presto: sotto i 25 fotogrammi sul telefono, sotto i 42 sul computer
      if (conto > (tel ? 0.040 : 0.024) && ++lenti > (tel ? 45 : 20) && (q > 0.5 || !fatica)) { if (!fatica && q < 0.8) fatica = 1; else q = Math.max(0.5, q * (conto > 0.05 ? 0.7 : 0.84)); lenti = 0; conto = 0.016; }
      if (conto < (tel ? 0.036 : 0.021)) lenti = Math.max(0, lenti - 1);
      var t = (ora - T0) / 1000; if (corsa > 0) corsa -= dt; lume += (lumeM * (C3 && T.luce.ok || PZ ? 1 : 0) - lume) * Math.min(1, dt * 2.2);
      if (chi) chi(S, ora, dt); else cammina(dt, t); disegna(calmo ? 3 : t); fermo = true;
      if (!acceso && (C3 && T.luce.ok && T.trama.ok || S.occhio > 0)) { acceso = true; cv.style.opacity = '1'; }
    }
    function cammina(dt, t) { var v = corsa > 0 ? 9 : 0.85; cammino += (v - cammino) * Math.min(1, dt * 2.5); if (!calmo) S.z -= cammino * dt; if (S.z < INIZIO - 800) S.z += 640; var p = -S.z * 2.1; S.x = calmo ? 0 : Math.sin(p * 0.5) * 0.03; S.y = 0.12 + (calmo ? 0 : Math.abs(Math.sin(p * 0.75)) * 0.022); S.yaw = S.pitch = 0; S.fov = (H > W ? 1.42 : 1.12) + (cammino > 1 ? (cammino - 1) * 0.05 : 0); S.sx = 0; S.sy = 0; S.occhio = 0; S.alone = 0.95; S.corridoio = 1; S.buio = 0; S.siti = []; S.infinito = true; S.vign = 0.72; var h = Math.sin(t * 0.61) * Math.sin(t * 0.37 + 1); S.chi = calmo ? null : [S.z - 15, h > 0.62 && Math.sin(t * 41) > -0.4 ? 1 : 0, 0.5]; }
    function sveglia() { svegli = svegli.filter(function (f) { return !f(api); }); }
    prepara(); addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); vivo = false; }); cv.addEventListener('webglcontextrestored', function () { vivo = true; try { prepara(); } catch (e) { vivo = false; } });
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { visto = e[e.length - 1].isIntersecting; }, { rootMargin: '20%' }).observe(cv);
    /* quello che si vede adesso, in piccolo (w per h, righe dal basso): serve alla storia, che scompone il corridoio in caratteri */
    var CP = null;
    function campione(w, h) {
      if (!vivo || !P.ok || !B.a) return null;
      if (!CP || CP.w !== w || CP.h !== h) { via(CP); CP = foglio(w, h); CP.d = new Uint8Array(w * h * 4); }
      g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.bindVertexArray(G); g.bindFramebuffer(g.FRAMEBUFFER, CP.f); g.viewport(0, 0, w, h); var U = usa(P.fin); attacca(U, 'uA', B.a.t, 0); attacca(U, 'uB', B.s1.t, 1); g.uniform1f(U.uT, 1); g.uniform1f(U.uAlone, 0.95); g.uniform2f(U.uV, 0.4, 0); g.drawArrays(g.TRIANGLES, 0, 3);
      g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, CP.d); g.bindFramebuffer(g.FRAMEBUFFER, null); return CP.d;
    }
    var api = { el: cv, stato: S, campione: campione, vai: function () { }, luce: function (k) { lumeM = k; }, riposa: function (k) { riposo = !!k; }, ritmo: function (ms) { ritmo = ms || 0; }, corri: function (s) { corsa = s || 1; },
      guida: function (f) { chi = f; if (!f) S.z = INIZIO - 6; }, pozzo: pozzo,
      siti: function (u) { if (T.siti.length) return; T.siti = u.map(function (x) { var o = trama(x, false, true); o.u = x; return o; }); },
      misure: function () { return [cv.clientWidth, cv.clientHeight]; },
      dove: function (x, y, z) { if (!VP) return null; var w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15]; if (w < 0.05) return null; return [(VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w * 0.5 + 0.5, 0.5 - (VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w * 0.5, w]; } };
    requestAnimationFrame(giro); return api;
  }
  window.LiminalCorridoio = { INIZIO: INIZIO, PEZZO: PEZZO, ALTURA: ALTURA, FONDO: FONDO, monta: function (genitore) {
    if (!uno) { try { uno = crea() || false; } catch (e) { console.warn(e); uno = false; } } if (!uno) return null;   // se prima non c'era riuscito, ci riprova
    if (uno.el.parentNode !== genitore || genitore.firstChild !== uno.el) genitore.insertBefore(uno.el, genitore.firstChild); return uno; } };
})();
