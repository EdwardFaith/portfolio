/* ============================================================
   liminal.exe — L'INFERNO DIETRO LO SCHERMO.
   La pagina delle scelte e' un computer acceso su una scrivania. Se
   stai fermo la camera si allontana: la stanza e' sventrata, e di
   fuori c'e' l'inferno. Un lago di lava, i palazzi che affondano, la
   fila di gente sulla lingua di roccia, il vulcano.
   Si sceglie anche da qui: i quattro siti stanno appesi a un nervo,
   davanti alla scrivania, e «Torna alla pagina» riporta dentro.
   Le immagini le fa Blender (tools/liminal-forgia/vista.py,
   scrivania.py, monta.py) e arrivano in liminal/scrivania/. Qui si
   muove tutto il resto, in WebGL2: la lava scorre, le nuvole vanno, i
   lampi, le braci, il fumo della sigaretta, la luce dello schermo.
   La pagina resta dov'e', sotto: la tela ha un buco grande quanto lo
   schermo del monitor, e la si vede da li'.
   Lo usa avvio.js:  LiminalInferno.avvia({ L, sezione, base, viaggio, porte })
   ============================================================ */
(function () {
  'use strict';
  if (window.LiminalInferno) return;
  var SANS = '"Segoe UI",system-ui,-apple-system,sans-serif';

  var CSS = '' +
    '#liminal canvas.inferno{position:fixed;inset:0;width:100%;height:100%;z-index:40;pointer-events:none;visibility:hidden}' +
    /* il vetro: le scritte, ferme mentre il mondo si allontana */
    '#liminal .inf-vetro{position:fixed;inset:0;z-index:45;pointer-events:none;visibility:hidden}#liminal .inf-vetro button{pointer-events:auto}' +
    '#liminal.lm-fuori{overflow:hidden!important;touch-action:none;cursor:default}#liminal.lm-fuori .inf-vetro{visibility:visible}#liminal.lm-fuori.sul-monitor{cursor:pointer}#liminal.lm-fuori .lm-prima .lm-testata{visibility:hidden}' +
    '#liminal .inf-vetro .lm-testata{position:absolute;box-sizing:border-box;margin:0}#liminal .inf-vetro .lm-testata .lm-nome,#liminal .inf-vetro .lm-testata .orolo{text-shadow:0 0 14px #050101,0 0 4px #050101}' +
    '#liminal .inf-buio{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(0deg,rgba(5,1,1,.92),rgba(5,1,1,.74) 46%,rgba(5,1,1,0))}' +
    '#liminal .inf-sotto{position:absolute;left:0;right:0;bottom:0;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:clamp(2px,1.1vh,14px);padding:0 clamp(20px,4.2vw,88px) calc(clamp(6px,2.2vh,26px) + env(safe-area-inset-bottom,0px))}' +
    /* i quattro siti, appesi a un nervo solo: ogni nome ha il suo nodo, e l'impulso ci corre sopra */
    '#liminal .inf-scelte{position:relative;display:grid;grid-template-columns:repeat(4,1fr);width:min(100%,1240px)}' +
    '#liminal .inf-scelte .scelta{position:relative;display:block;width:auto;min-width:0;min-height:clamp(52px,8.6vh,88px);margin:0;padding:clamp(14px,2.7vh,28px) 6px 6px;background:none;border:0;border-radius:4px;overflow:visible;backdrop-filter:none;-webkit-backdrop-filter:none;animation:none;color:#fff4e4;font:300 clamp(20px,min(2.25vw,4.3vh),42px)/1.1 ' + SANS + ';letter-spacing:-.025em;text-align:center;white-space:nowrap;text-shadow:0 0 16px #050101,0 0 5px #050101;cursor:pointer;transition:color .25s;-webkit-tap-highlight-color:transparent}' +
    '#liminal .inf-scelte .scelta::before{content:"";position:absolute;left:0;right:0;top:0;height:1px;background:rgba(255,92,66,.62);transition:background .25s,box-shadow .25s}#liminal .inf-scelte .scelta:first-child::before{background:linear-gradient(90deg,rgba(255,92,66,0),rgba(255,92,66,.62) 60%)}#liminal .inf-scelte .scelta:last-child::before{background:linear-gradient(270deg,rgba(255,92,66,0),rgba(255,92,66,.62) 60%)}' +
    '#liminal .inf-scelte .scelta::after{content:"";display:block;position:absolute;left:50%;top:0;right:auto;bottom:auto;width:9px;height:9px;margin:-4px 0 0 -4.5px;border-radius:50%;opacity:1;transform:none;background:#ff5a42;box-shadow:0 0 12px 2px rgba(255,70,48,.75);transition:transform .3s cubic-bezier(.2,.8,.2,1),background .2s,box-shadow .3s}' +
    '#liminal .inf-scelte .scelta:hover,#liminal .inf-scelte .scelta:focus-visible{background:none;color:#fff;outline:none;animation:none}#liminal .inf-scelte .scelta:hover::after,#liminal .inf-scelte .scelta:focus-visible::after{transform:scale(1.9);background:#ffd9c4;box-shadow:0 0 22px 6px rgba(255,80,52,.95)}#liminal .inf-scelte .scelta:focus-visible{box-shadow:inset 0 0 0 2px #fff4e4}' +
    '#liminal .inf-scelte>i{position:absolute;left:0;top:-1px;width:100%;height:3px;pointer-events:none;overflow:hidden}#liminal .inf-scelte>i::before{content:"";position:absolute;top:0;left:0;width:14%;height:3px;background:linear-gradient(90deg,rgba(255,150,110,0),#ffd2b4 70%,rgba(255,150,110,0));animation:infImp 5.2s linear infinite}@keyframes infImp{from{transform:translateX(-110%)}62%,to{transform:translateX(760%)}}' +
    '#liminal .inf-torna{display:flex;align-items:center;justify-content:center;gap:12px;min-height:44px;padding:0 18px;background:none;border:0;border-radius:4px;color:#f0dfcd;font:300 clamp(17px,min(1.35vw,2.9vh),25px)/1 ' + SANS + ';letter-spacing:-.005em;white-space:nowrap;cursor:pointer;text-shadow:0 0 12px #050101,0 0 4px #050101;transition:color .2s}' +
    '#liminal .inf-torna svg{width:1.05em;height:1.05em;color:#ff5a42;transition:transform .3s cubic-bezier(.2,.8,.2,1)}#liminal .inf-torna:hover,#liminal .inf-torna:focus-visible{color:#fff;outline:none}#liminal .inf-torna:hover svg,#liminal .inf-torna:focus-visible svg{transform:scale(.78)}#liminal .inf-torna:focus-visible{box-shadow:0 0 0 2px #fff4e4}' +
    '#liminal .inf-torna span{padding-bottom:5px;margin-top:5px;background:linear-gradient(#ff5a42,#ff5a42) 0 100%/100% 1px no-repeat;transition:background-size .3s}#liminal .inf-torna:hover span{background-size:100% 2px}' +
    /* il suono: nella testata, e nella storia in basso a sinistra (li' non c'e' niente da coprire) */
    '#liminal .inf-suono{width:34px;height:34px;padding:0;display:flex;align-items:center;justify-content:center;color:#f1ece4;background:rgba(8,3,3,.6);border:1px solid rgba(255,232,210,.5);border-radius:50%;cursor:pointer;transition:border-color .2s,background .2s,opacity .3s,visibility .3s}' +
    '#liminal .inf-suono::before{content:"";position:absolute;width:46px;height:46px}' +
    '#liminal .inf-suono svg{position:relative;width:17px;height:17px;display:block}#liminal .inf-suono[aria-pressed="false"] svg{opacity:.6}' +
    '#liminal .inf-suono:hover,#liminal .inf-suono:focus-visible{border-color:#fff;background:#c4211c;outline:none}' +
    '#liminal .inf-suono.basso{position:fixed;left:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:39;width:42px;height:42px;opacity:0;visibility:hidden}#liminal .inf-suono.basso.si{opacity:1;visibility:visible}' +
    /* in piedi: due e due */
    '@media (max-aspect-ratio:72/100){#liminal .inf-scelte{grid-template-columns:repeat(2,1fr);row-gap:clamp(4px,1.2vh,14px)}#liminal .inf-scelte .scelta{min-height:clamp(52px,6.6vh,84px);padding-top:clamp(13px,1.9vh,24px);font-size:clamp(21px,min(6.2vw,3.2vh),40px)}#liminal .inf-scelte .scelta:nth-child(odd)::before{background:linear-gradient(90deg,rgba(255,92,66,0),rgba(255,92,66,.62) 50%)}#liminal .inf-scelte .scelta:nth-child(even)::before{background:linear-gradient(270deg,rgba(255,92,66,0),rgba(255,92,66,.62) 50%)}#liminal .inf-torna{font-size:clamp(17px,min(4.8vw,2.5vh),27px)}}';

  function lim(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function liscio(a, b, x) { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); }
  function easeIO(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function easeQ(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }

  /* ---------------- le immagini di Blender ----------------
     Tutto si misura in «schermi»: 1 e' la larghezza dello schermo del monitor, e lo zero e' il suo centro.
     FORMATI: quanto si vede a sinistra e a destra, sopra e sotto (gli stessi numeri di scrivania.py e vista.py).
     La vista di fuori e' piu' larga di MARG e finisce a FONDO sotto lo zero: sotto c'e' la scrivania.
     BRACE: la punta della sigaretta, da dove sale il fumo */
  var FORMATI = { largo: [1.95, 1.05, 1.40], alto: [1.02, 1.25, 2.25] }, FONDO = 0.62, MARG = 1.10, BRACE = { largo: [1.358, -0.725], alto: [0.494, -0.92] }, V = '?v=1', foto = {};
  function nomi(fmt) { return ['vista', 'maschera', 'luce', 'monitor'].map(function (n) { return n + '-' + fmt; }); }
  function carica(base, fmt, fatto) { nomi(fmt).forEach(function (n) { if (foto[n]) return; var im = foto[n] = new Image(); im.onload = fatto; im.src = base + 'liminal/scrivania/' + n + '.webp' + V; }); }
  function pronta(fmt) { return nomi(fmt).every(function (n) { return foto[n] && foto[n].complete && foto[n].naturalWidth; }); }

  /* ---------------- dove sta ogni cosa ----------------
     U: quanti pixel e' largo lo schermo del monitor quando la camera e' arrivata. cx1, cy1: dove sta il suo centro.
     F: quanto diventa piccola la pagina per starci dentro. PIEDE: lo spazio per i nomi, sotto la tastiera */
  function geometria() {
    var W = innerWidth, H = innerHeight, G = { W: W, H: H }; G.alto = W / H < 0.95; G.fmt = G.alto ? 'alto' : 'largo'; var f = FORMATI[G.fmt], due = W / H < 0.72;
    G.piede = due ? Math.min(270, Math.max(176, H * 0.23)) : Math.min(270, Math.max(98, H * 0.205));
    G.U = Math.max(W / (2 * f[0]), H / (f[1] + f[2])); if (G.alto) G.U = Math.max(G.U, Math.min(0.78 * W / 1.22, (H - G.piede - 60) / 1.6));
    G.cx1 = W / 2; G.cy1 = Math.max(H - G.piede - (G.alto ? 1.05 : 0.90) * G.U, 0.52 * G.U); G.cy1 = Math.min(f[1] * G.U, Math.max(H - f[2] * G.U, G.cy1));
    G.F = Math.min(G.U / W, 0.75 * G.U / H); return G;
  }

  /* ---------------- quello che si disegna ---------------- */
  var CAPO = '#version 300 es\nprecision highp float;\n', NOI = 'float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\nfloat no(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }\nfloat fb(vec2 p){ return no(p) * .5 + no(p * 2.03 + 7.1) * .27 + no(p * 4.1 + 3.7) * .15 + no(p * 8.3) * .08; }\n';
  // uC: il centro del monitor sullo schermo (px, y in su), e quanti px e' largo. s: il punto in «schermi»
  var VS = CAPO + 'void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 0, 1); }';
  var VISTA = CAPO + NOI + `uniform sampler2D uA, uM; uniform vec4 uC, uF; uniform vec2 uR, uG; uniform float uT, uL, uX; out vec4 o;
const float OR = .27, UNI = .2442, LAGO = 15.;                                  // l'orizzonte, quanto e' grande uno «schermo», quanto sta sotto il lago
vec2 uv(vec2 s){ return vec2(s.x / (2. * uF.x * uF.w) + .5, (uF.y * uF.w - s.y) / ((uF.y + uF.z) * uF.w)); }
void main(){
  vec2 s = (gl_FragCoord.xy - uC.xy) / uC.w + uG; float giu = OR - s.y;
  // l'aria trema sopra la lava
  vec2 q = s; float tr = smoothstep(.75, .0, s.y) * smoothstep(-.7, .2, s.y); q.x += (no(vec2(s.x * 26., s.y * 34. - uT * 2.6)) - .5) * .0060 * tr; q.y += (no(vec2(s.x * 30. + 9., s.y * 30. - uT * 2.2)) - .5) * .0036 * tr;
  vec4 m = texture(uM, uv(q)); vec3 c = texture(uA, uv(q)).rgb;
  float f1 = fract(uT / 9.), f2 = fract(uT / 9. + .5), k = abs(2. * f1 - 1.);
  if (m.r > .5 && giu > .02) {                                                   // il lago: la crosta va alla deriva, le crepe pulsano
    float d = LAGO / (giu * UNI); vec2 P = vec2(q.x * UNI * d, d), v = vec2(.62, -.34) * 9.; vec3 cc[2]; float ok = 1.;
    for (int i = 0; i < 2; i++) { vec2 z = P - v * ((i == 0 ? f1 : f2) - .5); vec2 w = uv(vec2(z.x / (z.y * UNI), OR - LAGO / (z.y * UNI))); float g = texture(uM, w).r; cc[i] = mix(c, texture(uA, w).rgb, smoothstep(.6, 1., g)); }
    vec3 l = mix(cc[0], cc[1], k); float a = smoothstep(.25, .85, max(l.r, l.g)), b = fb(P * vec2(.05, .030) + vec2(uT * .05, uT * .09));
    l *= mix(1., .62 + b * .95, a); l += vec3(1., .30, .05) * pow(max(0., fb(P * .11 - uT * .11) - .52), 1.) * a * 1.1; c = mix(c, l, smoothstep(.5, .95, m.r));
  }
  c *= 1. + m.g * (no(vec2(q.x * 30., q.y * 46. + uT * 1.5)) - .42) * 1.0;        // le colate scendono
  if (m.b > .5) {                                                                // le nuvole vanno, e ogni tanto un lampo le accende da dentro
    vec2 v = vec2(.050, .012) * (1. + max(0., s.y)); vec3 n[2]; for (int i = 0; i < 2; i++) { vec2 w = uv(q - v * ((i == 0 ? f1 : f2) - .5) * 1.4); n[i] = mix(c, texture(uA, w).rgb, smoothstep(.7, 1., texture(uM, w).b)); }
    vec3 l = mix(n[0], n[1], k); l *= .90 + .22 * no(vec2(s.x * 2.2 - uT * .10, s.y * 3.)); float lu = dot(l, vec3(.4, .4, .2)); l += vec3(1., .70, .52) * (lu * 2.4 + .035) * uL * exp(-pow(length((s - vec2(uX, .72)) * vec2(1., 1.5)) * 1.5, 2.)); c = mix(c, l, smoothstep(.5, .95, m.b));
  }
  c *= 1. + uL * .22; vec2 p = gl_FragCoord.xy / uR - .5; c *= 1. - dot(p, p) * .55; o = vec4(c, 1.);
}`;
  var TAVOLO = CAPO + NOI + `uniform sampler2D uA, uM; uniform vec4 uC, uF; uniform vec2 uR; uniform float uT, uL, uS, uB, uH, uZ; out vec4 o;
void main(){
  vec2 s = (gl_FragCoord.xy - uC.xy) / uC.z, u = vec2(s.x / (2. * uF.x) + .5, (uF.y - s.y) / (uF.y + uF.z)); vec4 t = texture(uA, u); vec3 m = texture(uM, u).rgb;
  bool buco = abs(s.x) < .5 && abs(s.y) < .375; if (uB > .5 && !buco) discard;
  float fu = .93 + .16 * fb(vec2(uT * 1.1, 3.)) + uL * .30; vec3 c = t.rgb * fu; float a = t.a;
  c = c * a + m * uS * vec3(1., .80, .70); vec2 p = gl_FragCoord.xy / uR - .5; c *= 1. - dot(p, p) * .62;
  if (buco) {                                                                    // il vetro: le righe, il bordo che si scurisce, il riflesso della stanza
    vec2 b = s / vec2(.5, .375); float bo = smoothstep(.72, 1.05, max(abs(b.x), abs(b.y))) * .45 + dot(b, b) * .10, ri = .10 + .10 * sin(s.y * uC.z * 2.1);
    vec3 r = vec3(.060, .026, .018) * smoothstep(.55, .0, abs(s.x * .55 + s.y - .16 + .02 * sin(s.x * 7.))) + vec3(.030, .010, .006); r += vec3(1., .50, .36) * uH * (.05 + .10 * smoothstep(.7, 1., max(abs(b.x), abs(b.y))));
    c += r * (1. - a) * uZ; a = max(a, (bo + ri * .55) * uZ); }
  o = vec4(c, a);
}`;
  // le braci: ognuna sale, sbanda, si spegne
  var BRACI = CAPO + `uniform vec4 uC, uF; uniform vec2 uR, uG; uniform float uT, uP, uD; out float vL; flat out float vS;
float h(float n){ return fract(sin(n * 91.345) * 47453.5453); }
void main(){ float i = float(gl_VertexID) + uP * 500., v = .045 + h(i) * .10, k = fract(h(i + 3.) + uT * v * (1. + uP)), a = h(i + 7.); vec2 s = vec2((h(i + 1.) * 2. - 1.) * uF.x * 1.05, mix(-.62, uF.y + .1, k));
  s.x += sin(uT * (.5 + a) + a * 40.) * .05 + sin(uT * 1.7 + a * 90.) * .015 + k * (.25 + a * .3); s -= uG * (1. - uP); vec2 p = (uC.xy + s * (uP > .5 ? uC.z : uC.w)) / uR * 2. - 1.; gl_Position = vec4(p, 0, 1); vS = (uP > .5 ? .0085 + .012 * a : .0045 + .0055 * a * a) * uC.z; gl_PointSize = max(2., vS * 2.);
  vL = smoothstep(0., .08, k) * smoothstep(1., .45, k) * (.55 + .45 * sin(uT * (6. + a * 9.) + a * 60.)); }`, BRACIF = CAPO + `in float vL; flat in float vS; uniform float uP, uD; out vec4 o; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = uP > .5 ? smoothstep(1., .55, d) * .13 : exp(-d * d * 5.); o = vec4(vec3(1., .42, .12) * a * vL * uD + vec3(1., .8, .5) * pow(a, 4.) * vL * uD * (1. - uP), 0.); }`;
  // il fumo della sigaretta: due fili che si attorcigliano, poi si disfano
  var FUMO = CAPO + NOI + `uniform vec4 uC, uF; uniform vec2 uR, uG; uniform float uT, uD; out vec4 o;
float filo(vec2 p, float n){ float y = p.y, w = smoothstep(.02, .9, y); float x = sin(y * 9. - uT * .9 + n * 2.4) * .030 * w + sin(y * 21. - uT * 1.7 + n) * .010 * w + (no(vec2(y * 3.2 - uT * .42, n * 7. + uT * .05)) - .5) * .26 * w * w + .05 * y; float l = .0035 + .040 * w * w; float d = abs(p.x - x); return exp(-d * d / (l * l)) * (.0052 / (l + .0032)) * (.55 + .45 * no(vec2(p.x * 40., y * 13. - uT * 1.3))); }
void main(){ vec2 s = (gl_FragCoord.xy - uC.xy) / uC.z - uG; if (s.y < 0. || s.y > 1.15 || abs(s.x) > .32) discard; float f = (filo(s, 0.) + filo(s, 1.) * .7) * smoothstep(1.12, .30, s.y) * smoothstep(0., .015, s.y) * uD; f = clamp(f * .46, 0., .42); o = vec4(vec3(.66, .43, .33) * f, f * .8); }`;

  function creaScena(cv) {
    var g = cv.getContext('webgl2', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true }); if (!g) return null;
    var P = {}, T = {}, morta = false;
    function prog(vs, fs) {
      var p = g.createProgram(); [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]].forEach(function (a) { var s = g.createShader(a[0]); g.shaderSource(s, a[1]); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) console.warn('inferno', g.getShaderInfoLog(s)); g.attachShader(p, s); });
      g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error('inferno'); var u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var a = g.getActiveUniform(p, i); u[a.name] = g.getUniformLocation(p, a.name); } return { p: p, u: u };
    }
    function prepara() { P = { vista: prog(VS, VISTA), tavolo: prog(VS, TAVOLO), braci: prog(BRACI, BRACIF), fumo: prog(VS, FUMO) }; T = {}; g.bindVertexArray(g.createVertexArray()); }
    try { prepara(); } catch (e) { return null; }
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); morta = true; }); cv.addEventListener('webglcontextrestored', function () { try { prepara(); morta = false; } catch (e) { /* niente */ } });
    function trama(n) {
      if (T[n]) return T[n]; var t = T[n] = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, foto[n]); g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t;
    }
    /* s: { fmt, W, H, cx, cy (px della tela), U (px di uno schermo, qui), Ul (lo stesso per il lontano), gx, gy lo sguardo, t, z, lampo, lampoX, luce, sopra } */
    return { disegna: function (s) {
      if (morta) return; var f = FORMATI[s.fmt], W = cv.width, H = cv.height, u, b = BRACE[s.fmt]; g.viewport(0, 0, W, H); g.disable(g.BLEND);
      function usa(p, a, m) { g.useProgram(p.p); u = p.u; if (a) { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, trama(a + '-' + s.fmt)); g.uniform1i(u.uA, 0); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, trama(m + '-' + s.fmt)); g.uniform1i(u.uM, 1); } g.uniform4f(u.uC, s.cx, H - s.cy, s.U, s.Ul); g.uniform2f(u.uR, W, H); g.uniform1f(u.uT, s.t); }
      usa(P.vista, 'vista', 'maschera'); g.uniform4f(u.uF, f[0], f[1], FONDO, MARG); g.uniform2f(u.uG, s.gx, s.gy); g.uniform1f(u.uL, s.lampo); g.uniform1f(u.uX, s.lampoX); g.drawArrays(g.TRIANGLES, 0, 3);
      g.enable(g.BLEND); g.blendFuncSeparate(g.ONE, g.ONE, g.ZERO, g.ONE); usa(P.braci); g.uniform4f(u.uF, f[0], f[1], f[2], 1); g.uniform2f(u.uG, s.gx, s.gy); g.uniform1f(u.uP, 0); g.uniform1f(u.uD, 1); g.drawArrays(g.POINTS, 0, s.fmt === 'alto' ? 60 : 110);
      // la scrivania sopra alla vista; poi il buco dello schermo, che lascia vedere la pagina
      g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE_MINUS_SRC_ALPHA); usa(P.tavolo, 'luce', 'monitor'); g.uniform4f(u.uF, f[0], f[1], f[2], 1); g.uniform1f(u.uL, s.lampo); g.uniform1f(u.uS, s.luce); g.uniform1f(u.uH, s.sopra); g.uniform1f(u.uZ, s.vetro); g.uniform1f(u.uB, 0); g.drawArrays(g.TRIANGLES, 0, 3);
      g.disable(g.BLEND); g.uniform1f(u.uB, 1); g.drawArrays(g.TRIANGLES, 0, 3);
      g.enable(g.BLEND); g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_ALPHA, g.ZERO, g.ONE); usa(P.fumo); g.uniform2f(u.uG, b[0], b[1]); g.uniform1f(u.uD, 1); g.drawArrays(g.TRIANGLES, 0, 3);
      g.blendFuncSeparate(g.ONE, g.ONE, g.ZERO, g.ONE); usa(P.braci); g.uniform4f(u.uF, f[0], f[1], f[2], 1); g.uniform2f(u.uG, 0, 0); g.uniform1f(u.uP, 1); g.uniform1f(u.uD, s.vetro); g.drawArrays(g.POINTS, 0, s.fmt === 'alto' ? 9 : 16);
      g.disable(g.BLEND);
    } };
  }

  /* ---------------- il suono ---------------- */
  function creaSuono() {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    var ac; try { ac = new AC(); } catch (e) { return null; }
    var out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
    var comp = ac.createDynamicsCompressor(); comp.connect(out);
    var buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    function rumore(filtro, f, q, g) { var s = ac.createBufferSource(); s.buffer = buf; s.loop = true; var b = ac.createBiquadFilter(); b.type = filtro; b.frequency.value = f; b.Q.value = q; var gg = ac.createGain(); gg.gain.value = g; s.connect(b); b.connect(gg); gg.connect(comp); s.start(); return gg; }
    // il ronzio basso: tre seghe stonate sotto un passa-basso che respira
    var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 120; lp.Q.value = 6; var gD = ac.createGain(); gD.gain.value = 0.2; lp.connect(gD); gD.connect(comp);
    [36.7, 37.3, 55.1].forEach(function (fq) { var o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fq; o.connect(lp); o.start(); });
    var lfo = ac.createOscillator(); lfo.frequency.value = 0.06; var lg = ac.createGain(); lg.gain.value = 45; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    // la corrente: i 50 Hz e le armoniche
    var h = ac.createOscillator(); h.type = 'square'; h.frequency.value = 50; var hf = ac.createBiquadFilter(); hf.type = 'bandpass'; hf.frequency.value = 150; hf.Q.value = 3; var hg = ac.createGain(); hg.gain.value = 0.025; h.connect(hf); hf.connect(hg); hg.connect(comp); h.start();
    var fuoco = rumore('bandpass', 1400, 0.8, 0), lava = rumore('lowpass', 90, 0.7, 0.35), neve = rumore('highpass', 3500, 0.7, 0.012);
    var vivo = true;
    var tm = setInterval(function () {   // il fuoco crepita: piccoli scoppi sparsi
      if (!vivo) return; var t0 = ac.currentTime;
      for (var k = 0; k < 3; k++) if (Math.random() < 0.55) { var tt = t0 + Math.random() * 0.12; fuoco.gain.setValueAtTime(0.04 + Math.random() * 0.16, tt); fuoco.gain.exponentialRampToValueAtTime(0.0008, tt + 0.02 + Math.random() * 0.05); }
    }, 120);
    function ringhio() {   // il tuono: tre gole che scendono, distorte, una dopo l'altra
      if (!vivo) return; var t = ac.currentTime + 0.05;
      var ws = ac.createWaveShaper(), cu = new Float32Array(256); for (var j = 0; j < 256; j++) cu[j] = Math.tanh((j / 128 - 1) * 4); ws.curve = cu;
      var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; var g = ac.createGain(); g.gain.value = 0; ws.connect(f); f.connect(g); g.connect(comp);
      [0, 0.35, 0.8].forEach(function (dt, k) {
        var o = ac.createOscillator(), b = 58 + k * 9; o.type = 'sawtooth'; o.frequency.setValueAtTime(b * 1.4, t + dt); o.frequency.exponentialRampToValueAtTime(b * 0.8, t + dt + 1.8);
        var am = ac.createOscillator(), amg = ac.createGain(); am.frequency.value = 23 + k * 4; amg.gain.value = b * 0.15; am.connect(amg); amg.connect(o.frequency);
        o.connect(ws); o.start(t + dt); am.start(t + dt); o.stop(t + dt + 2.2); am.stop(t + dt + 2.2);
      });
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + 0.3); g.gain.setValueAtTime(0.3, t + 2.2); g.gain.exponentialRampToValueAtTime(0.001, t + 3.2);
      neve.gain.setValueAtTime(0.06, t + 0.1); neve.gain.exponentialRampToValueAtTime(0.012, t + 1.5);
      setTimeout(function () { try { ws.disconnect(); g.disconnect(); } catch (e) { } }, 4000);
    }
    var ultimo = -1;
    return {
      volume: function (v) { if (Math.abs(v - ultimo) < 0.01) return; ultimo = v; try { out.gain.setTargetAtTime(v, ac.currentTime, 0.3); } catch (e) { } },
      sveglia: function () { if (ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(function () { }); },
      ringhio: ringhio,
      ferma: function () { vivo = false; clearInterval(tm); try { out.gain.setTargetAtTime(0, ac.currentTime, 0.06); } catch (e) { } setTimeout(function () { try { ac.close(); } catch (e) { } }, 500); }
    };
  }

  /* ---------------- tutto insieme ---------------- */
  function avvia(o) {
    var L = o.L, sez = o.sezione, BASE = o.base || '', viaggio = o.viaggio;
    if (!L || !sez) return null;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var cv = document.createElement('canvas'); cv.className = 'inferno'; cv.setAttribute('aria-hidden', 'true'); L.appendChild(cv);
    var scena = creaScena(cv);   // senza WebGL2 l'inferno non c'e': resta la pagina, col suo suono
    var touch = matchMedia('(pointer:coarse)').matches, pagina = sez.parentNode;
    var cima = sez.querySelector('.lm-cima'), prima = sez.querySelector('.lm-prima'), filo = sez.querySelector('.lm-filo'), testata = sez.querySelector('.lm-testata');

    /* il suono: lo stesso tasto in tre posti (la testata della pagina, il vetro, in basso nella storia) */
    var CHIAVE = 'liminal/suono', suonoSi = true, bts = [];
    try { suonoSi = localStorage.getItem(CHIAVE) !== '0'; } catch (e) { }
    var CASSA = '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/>';
    var ONDE = '<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>';
    var MUTO = '<path d="M16 9l6 6M22 9l-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>';
    function scriviBt() {
      bts.forEach(function (b) {
        b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + CASSA + (suonoSi ? ONDE : MUTO) + '</svg>';
        b.setAttribute('aria-pressed', suonoSi ? 'true' : 'false');
        b.setAttribute('aria-label', suonoSi ? 'suono acceso: clicca per spegnere' : 'suono spento: clicca per accendere'); b.title = suonoSi ? 'suono acceso' : 'suono spento';
      });
    }
    function tastoSuono(dentro, cl) { var b = document.createElement('button'); b.type = 'button'; b.className = 'inf-suono' + (cl || ''); dentro.appendChild(b); bts.push(b); return b; }

    /* IL VETRO: la testata nello stesso identico posto, e davanti alla scrivania i quattro siti e «Torna alla pagina» */
    var vetro = document.createElement('div'); vetro.className = 'inf-vetro';
    vetro.innerHTML = '<div class="inf-buio"></div><div class="inf-sotto"><div class="inf-scelte" role="group" aria-label="scegli il sito">' + o.porte.map(function (p) { return '<button type="button" class="scelta" data-v="' + p.v + '">' + p.n + '</button>'; }).join('') + '<i></i></div>' +
      '<button type="button" class="inf-torna"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6" fill="none" stroke="currentColor" stroke-width="2.2"/></svg><span>Torna alla pagina</span></button></div>';
    var vTesta = testata.cloneNode(true), vBuio = vetro.querySelector('.inf-buio'), vSotto = vetro.querySelector('.inf-sotto'), vBarra = vetro.querySelector('.inf-scelte'), torna = vetro.querySelector('.inf-torna');
    vetro.appendChild(vTesta); L.appendChild(vetro);
    tastoSuono(sez.querySelector('.lm-suono-posto')); tastoSuono(vTesta.querySelector('.lm-suono-posto')); var btBasso = tastoSuono(L, ' basso'); scriviBt();

    var G, DPR = 1, stretto = 1, viva3 = false, calda = false;   // viva3: le immagini sono arrivate. calda: gia' disegnata una volta di nascosto, cosi' la partenza non scatta
    function arrivata() { if (viva3 || !G || !pronta(G.fmt)) return; prepara(); if (z > 0) ultimoDisegno = 0; else scalda(); }
    function scalda() { if (calda || !scena) return; calda = true; disegna(0, performance.now()); }
    // la posizione vera nella pagina, anche mentre la sezione e' rimpicciolita
    function dove(el) { var x = 0, y = 0, w = el.offsetWidth, h = el.offsetHeight; while (el && el !== prima) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return { x: x, y: y, w: w, h: h }; }
    function prepara() {
      G = geometria(); viva3 = !!scena && pronta(G.fmt); DPR = Math.min(window.devicePixelRatio || 1, touch ? 1.75 : 2, Math.sqrt((touch ? 1700000 : 3000000) / (G.W * G.H))) * stretto;
      var w = Math.round(G.W * DPR), h = Math.round(G.H * DPR); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      if (scena && !viva3) carica(BASE, G.fmt, arrivata);
      var t = dove(testata); vTesta.style.left = t.x + 'px'; vTesta.style.top = t.y + 'px'; vTesta.style.width = t.w + 'px'; vTesta.style.height = t.h + 'px'; vBuio.style.height = Math.round(G.piede * 1.55) + 'px';
      // l'occhio, nello schermo del monitor: al centro, e grande quanto ci sta
      var oc = sez.querySelector('.lm-schermo,.lm-posto'), ow = oc ? oc.offsetWidth : G.W; G.occhio = Math.max(1, Math.min(G.U / G.F * 0.94 / (ow * 0.80), 0.75 * G.U / G.F * 0.90 / (ow * 0.56)));
    }

    /* ---------------- la camera ----------------
       z: 0 e' la pagina, 1 e' la scrivania. La pagina si parte da due posti: in cima (l'occhio) o ai neuroni */
    var z = 0, zDa = 0, zA = 0, zT0 = 0, zDur = 1, zCurva = easeQ, anim = false, daNeuroni = false, Tz = 0;
    var S = 1, cx = 0, cy = 0, sgX = 0, sgY = 0, mirX = 0, mirY = 0;   // sg: dove guarda, mir: dove sta il cursore (-1..1)
    function camera() { S = Math.pow(G.F, z); var u = G.F < 1 ? (1 - S) / (1 - G.F) : 0; cx = G.W / 2 + (G.cx1 - G.W / 2) * u; cy = G.H / 2 + (G.cy1 - G.H / 2) * u; }
    var fuori = false;
    function applica() {
      camera();
      if (z <= 0.0005) {
        if (fuori) {
          fuori = false; pagina.inert = false; var ix = [].indexOf.call(vBarra.children, document.activeElement);
          ['transform', 'transformOrigin', 'clipPath', 'willChange'].forEach(function (p) { sez.style[p] = ''; }); cima.style.transform = filo.style.opacity = '';
          cv.style.visibility = ''; L.classList.remove('lm-fuori', 'sul-monitor'); viaggio.riposa(false); if (ix >= 0 && daNeuroni) sez.querySelectorAll('.lm-cellule .scelta')[ix].focus({ preventScroll: true });
        }
      } else {
        if (!fuori) {
          fuori = true; Tz = L.scrollTop; daNeuroni = Tz > G.H * 0.5; prima.classList.remove('nasce'); cv.style.visibility = 'visible'; L.classList.add('lm-fuori'); pagina.inert = true; if (!daNeuroni) viaggio.riposa(true);
          sez.style.transformOrigin = '0 0'; sez.style.willChange = 'transform';
        }
        var e = liscio(0, 0.9, z), T = Tz - sez.offsetTop, k = S * (daNeuroni ? 1 + (Math.min(G.U / G.F / G.W, 1.9) - 1) * e : 1), lato = daNeuroni ? 0 : -G.W;
        sez.style.clipPath = 'inset(' + Math.max(0, T) + 'px ' + lato + 'px ' + Math.max(0, sez.offsetHeight - T - G.H) + 'px ' + lato + 'px)';
        sez.style.transform = 'translate(' + (cx - k * G.W / 2).toFixed(2) + 'px,' + (cy - k * G.H / 2 + T * (1 - k)).toFixed(2) + 'px) scale(' + k.toFixed(5) + ')';
        if (!daNeuroni) { filo.style.opacity = lim(1 - z * 2.6).toFixed(3); cima.style.transform = 'scale(' + (1 + (G.occhio - 1) * e).toFixed(4) + ')'; }
        var vt = liscio(0.62, 0.95, z); vSotto.style.opacity = vBuio.style.opacity = vt.toFixed(3); vSotto.style.visibility = vt > 0.03 ? '' : 'hidden'; vSotto.style.transform = 'translateY(' + ((1 - vt) * 26).toFixed(1) + 'px)'; vTesta.style.opacity = daNeuroni ? vt.toFixed(3) : 1;
      }
      if (suono) suono.volume(suonoSi ? 0.09 * (0.3 + 0.7 * z) * (1 - 0.75 * Cora) : 0);   // un fondo appena sentito: l'ambiente non deve coprire niente
    }
    var vista = false;   // l'inferno si e' gia' visto almeno una volta
    function vaiA(t, ms, curva) { if (calmo || !scena) return; if (t === 1) vista = true; zDa = z; zA = t; zT0 = performance.now(); zDur = ms; zCurva = curva || easeQ; anim = true; giro(); }

    var tAvvio = performance.now(), ultimoDisegno = 0, inGiro = false, media = 16, lenti = 0;
    function giro() { if (!inGiro) { inGiro = true; requestAnimationFrame(passo); } }
    function passo(ora) {
      inGiro = false;
      if (!document.body.contains(L)) { chiudi(); return; }
      if (anim) { var p = lim((ora - zT0) / zDur); z = zDa + (zA - zDa) * zCurva(p); if (p >= 1) { z = zA; anim = false; } applica(); }
      if (z > 0) {
        if (!document.hidden) {
          var dt = ora - ultimoDisegno; if (dt < 200) media += (dt - media) * 0.05; if (media > 34 && ++lenti > 40 && stretto > 0.5) { stretto *= 0.8; lenti = 0; media = 20; prepara(); }   // se il dispositivo fatica si disegna piu' in piccolo
          ultimoDisegno = ora; disegna((ora - tAvvio) / 1000, ora);
        }
        giro();
      } else if (anim) giro();   // il primo fotogramma puo' cadere esattamente a zero
    }
    /* i lampi, dentro le nuvole: due o tre colpi, e il tuono */
    var lampoDa = -9, lampoPross = 7 + Math.random() * 6, lampoX = 0, sopraK = 0;
    function lampo(t) {
      if (t > lampoPross && z > 0.5) { lampoDa = t; lampoPross = t + 11 + Math.random() * 14; lampoX = (Math.random() < 0.6 ? 0.9 : -0.9) * (G.alto ? 0.6 : 1) + (Math.random() - 0.5) * 0.5; if (suono && suonoSi) setTimeout(function () { if (suono) suono.ringhio(); }, 700); }
      var d = t - lampoDa; if (d < 0 || d > 1.1) return 0; return Math.exp(-d * 5) * (0.55 + 0.45 * Math.sin(d * 46)) + (d > 0.34 ? Math.exp(-(d - 0.34) * 9) * 0.8 : 0);
    }
    function disegna(t, ora) {
      if (!viva3) return;
      if (touch) { mirX = Math.sin(t * 0.23) * 0.9; mirY = Math.sin(t * 0.17 + 1) * 0.7; }
      sgX += (mirX - sgX) * 0.04; sgY += (mirY - sgY) * 0.04; sopraK += ((sopraMonitor ? 1 : 0) - sopraK) * 0.14; camera();
      // q: quanto la camera e' ancora dentro. All'inizio il bordo del monitor sta appena fuori dalla finestra
      var q = S / G.F * (1 + 0.09 * (1 - liscio(0, 0.5, z))), entra = liscio(0.05, 0.6, z), a = (G.alto ? 0.075 : 0.085) * entra;
      scena.disegna({ fmt: G.fmt, cx: cx * DPR, cy: cy * DPR, U: G.U * q * DPR, Ul: G.U * Math.pow(q, 0.35) * DPR, gx: sgX * a, gy: -sgY * a * 0.45, t: t, lampo: lampo(t), lampoX: lampoX, luce: (0.86 + 0.10 * Math.sin(t * 7.3) * Math.sin(t * 2.1) + 0.04 * Math.sin(t * 61)) * 0.9, sopra: sopraK, vetro: liscio(0, 0.35, z) });
    }

    /* ---------------- chi guarda, chi tocca ---------------- */
    var calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    var Cora = 0, ultimaAzione = 0, ultimoMoto = performance.now(), sopraMonitor = false;
    var suono = calmo ? null : creaSuono();
    prepara(); if (viva3) scalda();
    function sveglia() { if (suono) suono.sveglia(); }
    function rientra(ms) { if ((z > 0 || anim) && !(anim && zA === 0)) vaiA(0, ms || (z > 0.5 ? 1300 : 650), easeQ); }
    function azione() { ultimaAzione = ultimoMoto = performance.now(); sveglia(); }
    function sulVetro(e) { return e.target.closest && e.target.closest('.inf-vetro button,.inf-suono'); }
    var su = [];
    function ascolta(el, tipo, fn, opz) { el.addEventListener(tipo, fn, opz); su.push([el, tipo, fn, opz]); }
    // da lontano: i tasti sul vetro funzionano (i siti li apre avvio.js); il monitor e tutto il resto riportano alla pagina
    ascolta(L, 'click', function (e) {
      if (torna.contains(e.target)) { e.stopPropagation(); rientra(); return; }
      if (sulVetro(e)) return;
      if (fuori) { e.preventDefault(); e.stopPropagation(); rientra(); }
    }, true);
    ascolta(L, 'pointerdown', function (e) { azione(); if (!sulVetro(e) && anim && zA === 1 && z < 0.3) rientra(); }, true);
    /* IL GESTO DELLO ZOOM, preso direttamente: non si aspetta che il browser cambi le misure della pagina.
       Rimpicciolire (Ctrl -, Ctrl + rotella giu', la pizzicata che si stringe): si torna in cima alla pagina (o si resta ai neuroni) e la camera
       si allontana, si vede l'inferno. Ingrandire o rimettere a posto (Ctrl +, Ctrl 0, rotella su, dita che si aprono):
       si rientra nello schermo. */
    function indietro() {
      if (L.querySelector('.crollo')) return;   // durante il crollo niente inferno
      // chi era sceso nel guasto torna in cima: le finestre d'errore e le scie si puliscono, non restano fuori dallo schermo
      if (!posto()) { L.scrollTop = 0; if (o.daCapo) o.daCapo(); }
      if (!(anim && zA === 1) && z < 0.98) vaiA(1, 2600, easeIO);
    }
    function avanti() { if (z > 0.5 || (anim && zA === 1)) rientra(); }
    ascolta(window, 'keydown', function (e) {
      if (e.ctrlKey || e.metaKey) {
        var k = e.key, cd = e.code;
        if (k === '-' || k === '_' || cd === 'Minus' || cd === 'NumpadSubtract') { indietro(); return; }
        if (k === '+' || k === '=' || k === '0' || cd === 'Equal' || cd === 'NumpadAdd' || cd === 'Digit0' || cd === 'Numpad0') { avanti(); return; }
      }
      // le altre scorciatoie del browser (Ctrl R...) e i tasti da soli non contano: l'inferno resta
      if (e.ctrlKey || e.metaKey || e.altKey || /^(Control|Meta|Alt|Shift|CapsLock|F\d+)$/.test(e.key)) return;
      azione();
      if (!fuori) return;
      if (e.key === 'Tab' || (/^(Enter| )$/.test(e.key) && vetro.contains(document.activeElement))) return;   // dalla tastiera si sceglie anche da qui
      if (/^(Enter| |Escape|Arrow|Page|Home|End)/.test(e.key)) e.preventDefault(); rientra();
    }, true);
    ascolta(window, 'wheel', function (e) { if (!e.ctrlKey) return; if (e.deltaY > 0) indietro(); else if (e.deltaY < 0) avanti(); }, { capture: true, passive: true });   // Ctrl + rotella, e la pizzicata del trackpad (che arriva cosi')
    var pinza = null, dito = null;
    function dita(t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); }
    ascolta(window, 'touchstart', function (e) { pinza = e.touches.length === 2 ? { d: dita(e.touches), fatto: false } : null; dito = e.touches.length === 1 ? e.touches[0].clientY : null; }, { capture: true, passive: true });
    ascolta(window, 'touchmove', function (e) {
      if (fuori && dito !== null && e.touches.length === 1 && Math.abs(e.touches[0].clientY - dito) > 34) { dito = null; rientra(); return; }   // chi prova a scorrere torna alla pagina
      if (!pinza || pinza.fatto || e.touches.length !== 2) return;
      var r = dita(e.touches) / Math.max(1, pinza.d);
      if (r < 0.85) { pinza.fatto = true; indietro(); } else if (r > 1.18) { pinza.fatto = true; avanti(); }   // le dita si stringono: si rimpicciolisce
    }, { capture: true, passive: true });
    ascolta(window, 'touchend', function () { pinza = null; }, { capture: true, passive: true });
    ascolta(L, 'wheel', function (e) { if (e.ctrlKey) return; azione(); if (fuori) { e.preventDefault(); rientra(); } }, { passive: false });   // Ctrl + rotella (o la pizzicata sul trackpad) e' lo zoom del browser
    ascolta(L, 'pointermove', function (e) {
      ultimoMoto = performance.now(); if (touch || !G) return;
      mirX = e.clientX / G.W * 2 - 1; mirY = e.clientY / G.H * 2 - 1;
      sopraMonitor = fuori && z > 0.9 && !sulVetro(e) && Math.abs(e.clientX - G.cx1) < G.U * 0.61 && e.clientY > G.cy1 - G.U * 0.48 && e.clientY < G.cy1 + G.U * 0.52; L.classList.toggle('sul-monitor', sopraMonitor);
    });
    bts.forEach(function (b) {
      ascolta(b, 'click', function (e) {
        e.stopPropagation(); suonoSi = !suonoSi; scriviBt();
        if (window.Sottofondo) window.Sottofondo.muto(!suonoSi);   // anche la musica di sottofondo
        try { localStorage.setItem(CHIAVE, suonoSi ? '1' : '0'); } catch (er) { }
        sveglia(); applica();
      });
    });
    // la finestra si allarga o si stringe (o il browser ingrandisce): si ridisegna subito alla misura nuova, e l'inferno resta
    var tR = 0, ridim = 0;
    /* LO ZOOM DEL BROWSER (Ctrl -, la pizzicata, Ctrl + rotella) e il ridimensionamento della finestra comandano la camera:
       rimpicciolisci la pagina e lo schermo si allontana, e si vede l'inferno intorno; la rimetti com'era e si rientra.
       Il rapporto dei pixel (devicePixelRatio) cambia solo con lo zoom, non con la finestra: cosi' i due si distinguono. */
    var baseD = window.devicePixelRatio || 1, lastD = baseD, ultW = innerWidth;
    function decidiZoom() {   // il rinforzo: se il gesto non e' passato di qui, lo si vede dalla misura che cambia
      var d = window.devicePixelRatio || 1, zoomCambiato = Math.abs(d - lastD) > 0.02, w = innerWidth;
      lastD = d;
      if (zoomCambiato && d < baseD * 0.93) indietro();                                  // rimpicciolito
      else if (zoomCambiato && d >= baseD * 0.97) avanti();                              // tornato com'era
      else if (!zoomCambiato && posto() && Math.abs(w / ultW - 1) > 0.08) indietro();   // la finestra cambia misura
      ultW = w;
    }
    var tZoom = setInterval(decidiZoom, 300);   // anche senza l'evento di ridimensionamento
    function rifai() { tR = 0; decidiZoom(); prepara(); applica(); if (z > 0 || anim) giro(); }
    ascolta(window, 'resize', function () { ridim = performance.now(); if (!tR) tR = requestAnimationFrame(rifai); });

    /* LA CAMERA SI ALLONTANA DA SOLA, quando sei fermo davanti all'occhio o ai neuroni. La prima volta dopo un momento: se
       nel frattempo hai cliccato o scorso si rimanda di poco, non si rinuncia. Poi ogni volta che resti fermo un po' */
    function posto() { var t = L.scrollTop; return t <= 4 || Math.abs(t - viaggio.scelta()) < G.H * 0.14; }
    var tOzio = setInterval(function () {
      if (anim || z > 0 || document.hidden || !viva3 || !posto() || L.querySelector('.crollo,.lm-schermo.grande')) return;   // ne' durante il crollo, ne' mentre va lo spot
      var ora = performance.now(), fermo = ora - Math.max(ultimaAzione, tAvvio, ultimoMoto || 0);
      if (fermo > (vista ? 20000 : 15000)) vaiA(1, vista ? 6000 : 5600, easeIO);   // davanti ci sono i quattro siti: si lascia il tempo di scegliere
    }, 300);
    applica();

    function chiudi() {
      clearInterval(tOzio); clearInterval(tZoom); if (tR) cancelAnimationFrame(tR);
      su.forEach(function (a) { a[0].removeEventListener(a[1], a[2], a[3]); }); su = [];
      if (suono) { suono.ferma(); suono = null; }
    }
    return {
      // lo scorrimento della pagina (avvio.js): scendendo si rientra subito nello schermo, e il suono cala col guasto
      scorri: function (top, C) {
        Cora = C || 0;
        if (fuori && Math.abs(top - Tz) > 4) {
          // ridimensionando, il browser sposta da solo lo scorrimento: non e' chi scorre, si torna li' e l'inferno resta
          if (performance.now() - ridim < 800) { Tz = daNeuroni ? viaggio.scelta() : 0; L.scrollTop = Tz; } else { anim = false; z = 0; }
        }
        if (top > 4) ultimaAzione = performance.now();
        btBasso.classList.toggle('si', top > sez.offsetTop + sez.offsetHeight - G.H * 0.45);   // il suono in basso: solo nella storia, dove non copre niente
        applica();
      },
      // si sceglie da qui: la camera si tuffa nel monitor (avvio.js intanto fa buio)
      tuffo: function () { if (!fuori) return false; vaiA(0, 820, function (p) { return p * p * p; }); return true; },
      ferma: chiudi
    };
  }

  window.LiminalInferno = { avvia: avvia };
})();
