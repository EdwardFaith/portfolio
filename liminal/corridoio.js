/* ============================================================
   liminal.exe — il corridoio.
   Dietro l'accesso, dietro l'occhio e dietro le porte c'e' un corridoio che
   non finisce: muri scritti in caratteri, neon che saltano, il pavimento
   bagnato che riflette, porte socchiuse con qualcuno dentro. Scendendo nella
   pagina ci si cammina. E' uno shader solo (WebGL, niente librerie): due raggi
   per punto, quello che vedi e quello che rimbalza sull'acqua.
   Senza WebGL non c'e', e la pagina resta nera com'era.
     var c = LiminalCorridoio.monta(genitore)   // uno solo: si sposta da una schermata all'altra
     c.cammina(z)  dove sei (in metri)     c.corri()  la rincorsa     c.luce(k)  quanto e' acceso
     c.appendi(base)  carica i quadri e gli schermi della mostra     c.quadro({ n, x, y, z, l, rotto, a })  lo schermo davanti a te (z in metri, come cammina)
     c.lato(x)     sposta di lato il punto di fuga (-0.1 a sinistra, 0.1 a destra)
     c.fuga(y)     dove sta il punto di fuga (0 in cima, 1 in fondo)
   ============================================================ */
(function () {
  'use strict';
  if (window.LiminalCorridoio) return;
  var FS = [
    'precision highp float;',
    'uniform vec2 res, occhi; uniform float t, cz, luce, fuga, corsa, lato; uniform vec3 fig, qc; uniform vec4 qp, qs; uniform float mostra; uniform sampler2D glifi, quadri, schermi;',
    'float h1(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }',
    'float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
    'float no(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }',
    'const float LX = 1.45, SU = 1.35, GIU = -1.15, PASSO = 4.;',
    // il neon numero i: acceso, che salta, o rosso
    'float lamp(float i){ float h = h1(i * 7.3 + 2.); float s = h < .3 ? step(.35, h1(floor(t * 11.) + i * 3.)) : 1.; return h > .86 ? .0 : s * (.75 + .25 * h); }',
    'vec3 colo(float i){ return h1(i * 3.7) < .42 ? vec3(1., .1, .07) : vec3(.95, .9, .8); }',
    // la luce che arriva in un punto
    'vec3 arriva(vec3 p){ vec3 L = vec3(0.); float i = floor(p.z / PASSO + .5); for (int k = -1; k <= 1; k++) { float j = i + float(k); vec3 d = vec3(p.x, SU - p.y, p.z - j * PASSO); L += colo(j) * lamp(j) / (1. + dot(d, d) * 1.5); } vec3 e = p - vec3(qp.x, qs.z, qp.y); L += qc * qs.w * 1.5 / (1. + dot(e, e) * 1.3); return L; }',
    // un simbolo: u in caselle; lontano diventa il suo grigio medio
    'float simbolo(vec2 u, float dist, float vel){ vec2 c = floor(u), f = fract(u); float g = h2(c); float n = floor(fract(g + floor(t * vel * (g + .15)) * .137) * 64.); float a = texture2D(glifi, (vec2(mod(n, 8.), floor(n / 8.)) + vec2(f.x, f.y)) / 8.).r; return mix(a, .3, smoothstep(3., 9., dist)); }',
    'vec3 vedi(vec3 ro, vec3 rd, out vec3 p, out float d, out float lato){',
    '  float tx = (rd.x > 0. ? LX - ro.x : -LX - ro.x) / (abs(rd.x) < 1e-4 ? 1e-4 : rd.x), ty = (rd.y > 0. ? SU - ro.y : GIU - ro.y) / (abs(rd.y) < 1e-4 ? 1e-4 : rd.y);',
    '  d = min(tx, ty); lato = tx < ty ? 0. : (rd.y > 0. ? 1. : 2.); p = ro + rd * d; vec3 L = arriva(p), c;',
    '  if (lato < .5) {',   // i muri
    '    float s = sign(p.x), zz = p.z + (s > 0. ? 2. : 0.), i = floor(zz / PASSO), q = (fract(zz / PASSO) - .5) * PASSO, id = i * 2. + s; ',
    '    vec2 u = vec2(p.z * s, p.y) * vec2(13., 9.); float col = floor(u.x), g = simbolo(u, d, .5);',
    '    float scorre = fract(p.y * .25 + t * .06 * (h1(col) + .4) + h1(col * 1.7)); float r = h1(col * 5.1);',
    '    vec3 tinta = r < .3 ? vec3(1., .13, .08) : r < .36 ? vec3(.3, 1., .42) : vec3(.88, .82, .74);',
    '    float zoc = smoothstep(-.42, -.44, p.y); c = tinta * g * (.35 + 1.1 * pow(1. - scorre, 3.)) * L * mix(1.15, .5, zoc) + L * mix(.035, .012, zoc);',
    '    c += vec3(1., .12, .08) * smoothstep(.012, .0, abs(p.y + .43)) * L * .8;',                                    // la riga rossa
    // fra una porta e l'altra, un quadro con la sua lampada
    '    float iq = floor(zz / PASSO + .5), qq = (fract(zz / PASSO + .5) - .5) * PASSO; vec2 b = abs(vec2(qq, p.y - .22)) - vec2(.86, .53); float bq = max(b.x, b.y);',
    '    if (mostra > 0.) { float n = floor(mod(iq * 7. + (s > 0. ? 3. : 0.), 16.)); vec3 op = vec3(0.);',
    '      c += vec3(1., .82, .6) * .16 * exp(-max(bq, 0.) * 5.) * smoothstep(-.9, .9, p.y) * mostra;',
    '      if (bq < .075) { vec2 w = vec2(.5 - qq * s / 1.72, (p.y - .22) / 1.06 + .5); if (bq < 0.) { op = texture2D(quadri, (vec2(mod(n, 4.), 3. - floor(n / 4.)) + clamp(w, .006, .994)) / 4.).rgb; op = op * op * (.75 + .6 * smoothstep(-.4, .75, p.y)) * (1. + L * .6); }',
    '        else op = vec3(.09, .055, .03) * (.6 + 2.2 * step(.05, bq)) * (.7 + L); c = mix(c, op, mostra); } }',
    '    float porta = step(abs(q), .46) * step(p.y, .72), stip = step(abs(q), .54) * step(p.y, .8) - porta;',
    '    c = mix(c, L * vec3(.22, .19, .17), stip);',
    '    if (porta > .5) { float hh = h1(id * 9.1), ap = hh < .55 ? .05 + .2 * h1(id) : 0.; float x = q + .46;',
    '      vec3 anta = L * vec3(.05, .042, .04) * (1. + .6 * step(.0, sin(p.y * 9.)) * step(.1, abs(q))); c = anta;',
    '      if (x < ap) { vec3 dentro = h1(id * 2.3) < .6 ? vec3(1., .07, .04) : vec3(.5, 1., .6); float e = .55 + .45 * no(vec2(t * 2., id));',
    '        float g2 = simbolo(vec2(q, p.y) * vec2(30., 20.), d, 2.); c = dentro * (.45 + 1.3 * g2) * e * 1.5;',
    '        vec2 v = vec2(x - ap * .5, p.y - .2); float te = length(v * vec2(1., .8)) - .1, co = max(abs(v.x) - .13, abs(p.y + .55) - .58); if (hh < .3 && min(te, co) < 0.) { c *= .03; float bt = step(.04, fract(t * .23 + hh)); c += vec3(1., .95, .85) * smoothstep(.016, .006, length(vec2(abs(v.x) - .035, v.y))) * bt; } } }',
    '  } else if (lato < 1.5) {',   // il soffitto e i neon
    '    float j = floor(p.z / PASSO + .5), q = p.z - j * PASSO; vec2 b = abs(vec2(p.x, q)) - vec2(.13, .85); float s = max(b.x, b.y); vec2 u = fract(vec2(p.x + .3, p.z) / .6) - .5; float gr = step(.47, max(abs(u.x), abs(u.y)));',
    '    c = L * (.05 + .05 * no(p.xz * 3.)) * (1. - gr * .8); c += colo(j) * lamp(j) * (s < 0. ? 2.4 : .5 * exp(-s * 7.));',
    '  } else {',   // il pavimento: a scacchi, e una luce che esce dalle porte
    '    float k = mod(floor(p.x / .48 + .5) + floor(p.z / .48), 2.); c = L * mix(.012, .09, k) * (.6 + .7 * no(p.xz * 5.));',
    '    for (int m = 0; m < 2; m++) { float s = m == 0 ? 1. : -1., zz = p.z + (s > 0. ? 2. : 0.), i = floor(zz / PASSO), q = (fract(zz / PASSO) - .5) * PASSO, id = i * 2. + s; if (h1(id * 9.1) < .55) { vec3 dn = h1(id * 2.3) < .6 ? vec3(1., .07, .04) : vec3(.5, 1., .6); float x = LX - p.x * s; float w = .07 + x * .28; c += dn * smoothstep(w, w * .4, abs(q + .38 - x * .3)) * exp(-x * 1.3) * .3; } }',
    '  }',
    // la figura: una sagoma ferma in fondo, con gli occhi. Si vede e poi non c'e' piu'
    '  if (fig.z > 0.) { float tf = (fig.y - ro.z) / rd.z; if (tf > 0. && tf < d) { vec3 q = ro + rd * tf; vec2 v = vec2(q.x - fig.x, q.y); float te = length((v - vec2(0., .42)) * vec2(1., .82)) - .125, sp = max(abs(v.x) - (.23 - .1 * smoothstep(.0, .3, v.y)), max(v.y - .27, -1.15 - v.y)); float gambe = step(v.y, -.45) * step(abs(v.x), .03); if (min(te, sp) < 0. && gambe < .5) { c = mix(c, vec3(.004), fig.z); c += fig.z * vec3(1., .1, .06) * smoothstep(.02, .008, length(vec2(abs(v.x) - .045, v.y - .44))); d = tf; } } }',
    // lo schermo della sezione: appeso in mezzo al corridoio. Quando ci entri si sbriciola in caratteri
    '  if (qs.w > 0.) { float tf = (qp.y - ro.z) / rd.z; if (tf > .02 && tf < d) { vec3 q = ro + rd * tf; vec2 v = vec2(q.x - qp.x, q.y - qs.z), b2 = abs(v) - qs.xy; float bb = max(b2.x, b2.y);',
    '      if (bb < 0.) { vec2 w = v / qs.xy * .5 + .5, ce = floor(w * vec2(96., 48.)), wc = (ce + .5) / vec2(96., 48.); float di = qp.w * 1.6 - length(wc - .5) * .55; float va = step(di, h2(ce));',
    '        float sal = step(.985, h1(floor(t * 9.) * .7)) * (h2(vec2(floor(w.y * 30.), floor(t * 20.))) - .5) * .12; vec2 wt = vec2(fract(w.x + sal), w.y); vec2 o = vec2(mod(qp.z, 2.), 3. - floor(qp.z / 2.)), m2 = vec2(2., 4.);',
    '        vec3 im; float sf = .0025 + abs(sal) * .1; im.r = texture2D(schermi, (o + clamp(wt + vec2(sf, 0.), .004, .996)) / m2).r; im.gb = texture2D(schermi, (o + clamp(wt - vec2(sf, 0.), .004, .996)) / m2).gb; im *= im;',
    '        float gl = simbolo(w * vec2(96., 48.), 0., 2.5), cod = smoothstep(.02, .3, qp.w); vec3 ic = texture2D(schermi, (o + wc) / m2).rgb; im = mix(im * (.92 + .08 * sin(w.y * 520.)), ic * ic * (.15 + 2.4 * gl), max(cod, smoothstep(3.6, 6.2, tf)));',
    '        if (va > .5) { c = mix(c, im * 1.75, qs.w); d = tf; } }',
    '      else if (bb < .03) { c = mix(c, mix(vec3(.015), vec3(1., .12, .07) * 1.3, step(.018, bb)), qs.w * (1. - smoothstep(.1, .5, qp.w))); d = mix(d, tf, step(qp.w, .3)); }',
    '      else { c += qc * .22 * exp(-bb * 5.) * qs.w; float ca = step(abs(abs(v.x) - qs.x * .82), .008) * step(0., v.y); if (ca > .5) { c = mix(c, vec3(.004), qs.w); } } } }',
    '  c *= exp(-d * .085); c += vec3(.16, .008, .004) * (1. - exp(-d * .035)) * (.6 + .4 * sin(t * .7));',
    '  return c; }',
    'void main(){',
    '  vec2 uv = (gl_FragCoord.xy - vec2(.5 + lato, 1. - fuga) * res) / min(res.y, res.x * 1.5);',
    '  float zoom = 1.25 - corsa * .5; float r2 = dot(uv, uv); vec3 rd = normalize(vec3(uv * (1. + r2 * (.18 + corsa * .8)), zoom * .62));',
    '  float a = sin(t * .23) * .012 + occhi.x * .03 + corsa * sin(t * 3.) * .05; rd.xy = mat2(cos(a), -sin(a), sin(a), cos(a)) * rd.xy; rd.x += occhi.x * .05; rd.y -= occhi.y * .03;',
    '  vec3 ro = vec3(occhi.x * .28, .02 + sin(cz * 3.1) * .018, cz), p, p2; float d, l, d2, l2;',
    '  vec3 c = vedi(ro, rd, p, d, l);',
    '  if (l > 1.5) { float ac = smoothstep(.34, .62, no(p.xz * .9) * .7 + no(p.xz * 3.1) * .3); vec2 o = (vec2(no(p.xz * 11. + t * .25), no(p.xz * 11. + 40. - t * .2)) - .5) * mix(.1, .02, ac);',
    '    vec3 rr = normalize(vec3(rd.x + o.x, -rd.y, rd.z + o.y)); float fr = mix(.12, 1., pow(1. - abs(rd.y), 3.)) * mix(.3, 1., ac); vec3 q = vedi(p + vec3(0., .001, 0.), rr, p2, d2, l2); c = c * (1. - fr * .5) + q * fr * exp(-d * .085); }',
    '  c *= luce * 1.5; c *= 1. - smoothstep(.3, 1.2, r2) * .7; c = c * 1.5 / (1. + c * .55); c = pow(max(c, 0.), vec3(.4545 * 1.55));',
    '  c += (h2(gl_FragCoord.xy + fract(t) * 91.) - .5) * .03; gl_FragColor = vec4(c, 1.); }'
  ].join('\n');

  var uno = null, calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
  function crea() {
    var cv = document.createElement('canvas'); cv.className = 'lm-corr'; cv.setAttribute('aria-hidden', 'true');
    var g = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!g) return null;
    function sh(tipo, src) { var s = g.createShader(tipo); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) { console.warn('corridoio', g.getShaderInfoLog(s)); return null; } return s; }
    var U = {}, vivo = true, IM = {}, MEDIE = [], moS = 0;
    /* le tavole della mostra (liminal/mostra, fatte da tools/mostra-liminal.py): 1 i quadri, 2 gli schermi */
    function carica(n) {
      g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, 1); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, IM[n]); g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      var an = g.getExtension('EXT_texture_filter_anisotropic'); if (an) g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, g.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    }
    function appendi(base) {
      if (appendi.fatto) return; appendi.fatto = true; var m = matchMedia('(pointer:coarse)').matches ? 1024 : 2048;
      ['quadri', 'schermi'].forEach(function (nome, i) { var im = new Image(); im.onload = function () {
        IM[i + 1] = im; if (vivo) carica(i + 1);
        if (i) { var c = document.createElement('canvas'); c.width = 2; c.height = 4; var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, 2, 4); var d = x.getImageData(0, 0, 2, 4).data; for (var k = 0; k < 8; k++) { var a = [d[k * 4] / 255, d[k * 4 + 1] / 255, d[k * 4 + 2] / 255], mx2 = Math.max(a[0], a[1], a[2], 0.02); MEDIE[k] = a.map(function (v) { return Math.pow(v / mx2, 1.6) * 0.9; }); } }   // la luce che fa ogni schermo
      }; im.src = base + 'liminal/mostra/' + nome + '-' + m + '.webp?v=1'; });
    }
    var qd = null;
    function prepara() {
      var a = sh(g.VERTEX_SHADER, 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }'), b = sh(g.FRAGMENT_SHADER, FS); if (!a || !b) return false;
      var pr = g.createProgram(); g.attachShader(pr, a); g.attachShader(pr, b); g.bindAttribLocation(pr, 0, 'p'); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return false; g.useProgram(pr);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
      ['res', 'occhi', 't', 'cz', 'luce', 'fuga', 'lato', 'corsa', 'fig', 'glifi', 'quadri', 'schermi', 'mostra', 'qp', 'qs', 'qc'].forEach(function (n) { U[n] = g.getUniformLocation(pr, n); });
      // i 64 simboli, 8 per 8
      var c = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#fff'; x.font = '700 54px Consolas,"Lucida Console",monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
      var S = '01EBKAOSS<>/\\|{}[]#%&$=+*;:?!NONUSCIRE0333liminal.exe10ABCDF789'; for (var i = 0; i < 64; i++) x.fillText(S.charAt(i % S.length), (i % 8) * 64 + 32, (i / 8 | 0) * 64 + 34);
      g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, 1); g.texImage2D(g.TEXTURE_2D, 0, g.LUMINANCE, g.LUMINANCE, g.UNSIGNED_BYTE, c); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.uniform1i(U.glifi, 0); g.uniform1i(U.quadri, 1); g.uniform1i(U.schermi, 2); [1, 2].forEach(function (n) { if (IM[n]) carica(n); else { g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, 1, 1, 0, g.RGB, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0])); } }); return true;
    }
    if (!prepara()) return null;
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); vivo = false; });
    cv.addEventListener('webglcontextrestored', function () { vivo = prepara(); W = 0; });
    var W = 0, H = 0, q = 1, media = 0, meta = 0, z = 0, k = 0, kM = 1, fu = 0.5, fuM = 0.5, la = 0, laM = 0, corsa = 0, corre = 0, mx = 0, my = 0, tx = 0, ty = 0, passi = 0, ult = 0, T0 = performance.now(), fig = [0, 0, 0], figT = 6;
    function misura() {
      var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return false;
      var max = matchMedia('(pointer:coarse)').matches ? 330000 : 820000, s = Math.min(Math.min(window.devicePixelRatio || 1, 1.5), Math.sqrt(max / (w * h))) * q;
      var a = Math.max(2, Math.round(w * s)), b = Math.max(2, Math.round(h * s)); if (a !== W || b !== H) { W = cv.width = a; H = cv.height = b; g.viewport(0, 0, W, H); } return true;
    }
    addEventListener('pointermove', function (e) { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
    function giro(ora) {
      requestAnimationFrame(giro);
      if (!vivo || !cv.isConnected || document.hidden || ora - ult < 24) return;
      var r = cv.getBoundingClientRect(); if (r.bottom < 4 || r.top > innerHeight || !r.width) { ult = ora; return; }
      var dt = Math.min(0.1, (ora - ult) / 1000); ult = ora; if (!misura()) return;
      // se il dispositivo fatica, si disegna piu' in piccolo (mai sotto la meta')
      media += (dt - media) * 0.08; if (++passi > 50 && media > 0.055 && q > 0.55) { q *= 0.8; passi = 0; } 
      var t = (ora - T0) / 1000, f = Math.min(1, dt * 5);
      passiAvanti(dt, f, t);
      g.uniform2f(U.res, W, H); g.uniform2f(U.occhi, mx, my); g.uniform1f(U.t, calmo ? 1 : t % 600); g.uniform1f(U.cz, z % 400); g.uniform1f(U.luce, k); g.uniform1f(U.fuga, fu); g.uniform1f(U.lato, la); g.uniform1f(U.corsa, corsa); g.uniform3f(U.fig, fig[0], fig[1], fig[2]);
      moS += ((IM[1] ? 1 : 0) - moS) * f * 0.4; g.uniform1f(U.mostra, moS);
      if (qd && IM[2] && MEDIE.length) { g.uniform4f(U.qp, qd.x, z % 400 + (qd.z + piano - z), qd.n, qd.rotto); g.uniform4f(U.qs, qd.l, qd.l * 0.5625, qd.y, qd.a); g.uniform3fv(U.qc, MEDIE[qd.n]); } else { g.uniform4f(U.qs, 1, 1, 0, 0); g.uniform3f(U.qc, 0, 0, 0); }
      g.drawArrays(g.TRIANGLES, 0, 3);
    }
    var piano = 0;
    function passiAvanti(dt, f, t) {
      mx += (tx - mx) * f * 0.6; my += (ty - my) * f * 0.6; k += (kM - k) * f * 0.5; fu += (fuM - fu) * f; la += (laM - la) * f * 0.7;
      corsa += ((corre > 0 ? 1 : 0) - corsa) * Math.min(1, dt * 3.5); if (corre > 0) corre -= dt;
      if (!calmo) piano += dt * ((qd ? 0 : 0.16) + corsa * 13); z += (meta + piano - z) * Math.min(1, dt * 6);
      figT -= dt; if (qd) fig[2] = 0; else if (figT < 0) { if (fig[2] > 0) { fig[2] = 0; figT = 9 + Math.random() * 12; } else if (!calmo) { fig = [(Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 0.3), (z % 400) + 4.5 + Math.random() * 3, 1]; figT = 1.6 + Math.random() * 2.4; } }
      if (fig[2] > 0 && fig[1] - z % 400 < 2.2) { fig[2] = 0; figT = 8; }   // se ti avvicini, non c'e' piu'
    }
    requestAnimationFrame(giro);
    return { el: cv, cammina: function (m) { meta = m; }, corri: function (s) { corre = s || 1; }, luce: function (v) { kM = v; }, fuga: function (v) { fuM = v; }, lato: function (v) { laM = v; },
      appendi: appendi, quadro: function (o) { qd = o; } };
  }
  window.LiminalCorridoio = {
    monta: function (genitore) { if (uno === null) { try { uno = crea() || false; } catch (e) { uno = false; } } if (uno) genitore.appendChild(uno.el); return uno || null; }
  };
})();
