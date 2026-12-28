/* ============================================================
   MUSEO — gli shader.
   Tre passaggi, tutti in GLSL ES 3.00:
     CRT      un monitor a tubo catodico: curvatura, fosfori,
              aberrazione, banda che scorre, accensione a punto.
     MERGE    scenografia + schermi + nebbia volumetrica fbm +
              coni di luce additivi.
     COMPOSIT il velo VHS su tutto: aberrazione radiale, scanline,
              grana, polvere, strappi, vignetta — e il pavimento
              bagnato, che restituisce la stanza a rovescio.
     CODICE   la faccia di Charles, o un disegno animato, riscritti
              in caratteri: un rettangolo per monitor (monitor.js).
     ALONE    il chiarore attorno alle luci: un quarto di schermo,
              due sfocature, e si somma.
   Le luci sono un array di 8: (x, y, raggio, intensità) in uv.
   ============================================================ */
(function (root) {
  "use strict";
  var M = root.MUSEO || (root.MUSEO = {});
  var FX = M.FX = { ok: false };

  var HASH = `
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++){ v += a * vnoise(p); p *= 2.02; a *= 0.5; }
  return v;
}
/* la stessa nebbia con tre strati: a occhio è uguale, e costa la metà */
float fbm3(vec2 p){ return 0.52 * vnoise(p) + 0.27 * vnoise(p * 2.02) + 0.17 * vnoise(p * 4.08); }`;

  /* ---- CRT: il vetro del monitor ------------------------------ */
  var CRT = `#version 300 es
precision highp float;
in vec2 vUV; out vec4 o;
uniform sampler2D uTex;
uniform vec2 uRes; uniform float uTime, uPower, uBright, uNoise, uCurve, uWarm;
uniform vec3 uTint;
${HASH}
vec2 curve(vec2 uv, float k){
  uv = uv * 2.0 - 1.0;
  vec2 off = abs(uv.yx) / vec2(5.0, 3.6);
  uv += uv * off * off * k;
  return uv * 0.5 + 0.5;
}
void main(){
  vec2 uv = curve(vUV, uCurve);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) { o = vec4(0.0,0.0,0.0,1.0); return; }
  // accensione: l'immagine si apre da una riga orizzontale
  float openY = clamp(uPower * 1.6, 0.0, 1.0);
  float cy = 0.5 + (uv.y - 0.5) / max(openY, 0.001);
  if (cy < 0.0 || cy > 1.0) { o = vec4(0.02,0.02,0.025,1.0); return; }
  uv.y = cy;
  // aberrazione: si allarga verso i bordi, come un tubo vero
  float ab = 0.0009 + 0.0022 * pow(length(uv - 0.5) * 1.6, 2.0);
  vec3 c;
  c.r = texture(uTex, uv + vec2(ab, 0.0)).r;
  c.g = texture(uTex, uv).g;
  c.b = texture(uTex, uv - vec2(ab, 0.0)).b;
  // i fosfori: tre bande verticali
  float m = mod(floor(uv.x * uRes.x), 3.0);
  c *= vec3(m == 0.0 ? 1.06 : 0.90, m == 1.0 ? 1.06 : 0.90, m == 2.0 ? 1.06 : 0.90);
  // scanline + banda che scorre (leggere: il contenuto deve restare leggibile)
  float sl = 0.90 + 0.10 * sin(uv.y * uRes.y * 3.14159);
  float roll = smoothstep(0.0, 0.12, abs(fract(uv.y * 0.5 - uTime * 0.06) - 0.5));
  c *= sl * (0.88 + 0.12 * roll);
  c += (h(uv * uRes + uTime * 60.0) - 0.5) * uNoise;
  c *= uBright * uTint;
  // contrasto dei fosfori: i neri restano neri, i mezzi toni si staccano
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.30) * 1.10;
  // vignetta del tubo
  vec2 q = uv * (1.0 - uv.yx);
  float vig = pow(clamp(q.x * q.y * 18.0, 0.0, 1.0), 0.22);
  c *= 0.78 + 0.42 * vig;
  c += uWarm * vec3(0.05, 0.03, 0.015) * vig;
  o = vec4(c, 1.0);
}`;

  /* ---- MERGE: scena + schermi + foschia + luci ----------------- */
  var MERGE = `#version 300 es
precision highp float;
in vec2 vUV; out vec4 o;
uniform sampler2D uScene, uScreens;
uniform vec2 uRes; uniform float uTime;
uniform vec3 uFogCol; uniform float uFog, uFlick, uLuce;
uniform vec4 uLights[8]; uniform vec3 uLightCol[8]; uniform int uLightN;
${HASH}
void main(){
  vec2 uv = vUV;
  vec3 scene = texture(uScene, uv).rgb;
  vec4 scr = texture(uScreens, uv);

  // coni di luce: alone additivo, come fari nella polvere
  vec3 glow = vec3(0.0);
  /* il rilievo: la pendenza del disegno fa da forma, e le luci la
     accendono di lato — muro, cavi e cornici smettono di essere piatti */
  vec2 e1 = 1.6 / uRes;
  vec3 kl = vec3(0.35, 0.45, 0.20);
  vec2 slope = vec2(dot(texture(uScene, uv + vec2(e1.x, 0.0)).rgb - texture(uScene, uv - vec2(e1.x, 0.0)).rgb, kl),
                    dot(texture(uScene, uv + vec2(0.0, e1.y)).rgb - texture(uScene, uv - vec2(0.0, e1.y)).rgb, kl));
  vec3 nrm = normalize(vec3(-slope * 5.0, 1.0));
  vec3 lit = vec3(0.0);
  for (int i = 0; i < 8; i++){
    if (i >= uLightN) break;
    vec4 L = uLights[i];
    vec2 d = (uv - L.xy) * vec2(uRes.x / max(uRes.y, 1.0), 1.0);
    float f = pow(clamp(1.0 - length(d) / max(L.z, 0.001), 0.0, 1.0), 2.4);
    glow += uLightCol[i] * f * L.w;
    vec3 ld = normalize(vec3(-d, 0.22));
    float f2 = pow(clamp(1.0 - length(d) / max(L.z * 1.35, 0.001), 0.0, 1.0), 1.5);
    lit += uLightCol[i] * f2 * L.w * max(dot(nrm, ld), 0.0);
  }
  /* niente latte: l'additivo si comprime sui mezzi toni invece di
     sommarsi fino al bianco quando le luci si sovrappongono */
  vec3 g = glow * 0.42;
  vec3 add = g / (1.0 + g);

  // nebbia volumetrica: due strati di fbm che scorrono, più densa in basso
  float fogN = fbm3(vec2(uv.x * 2.6 + uTime * 0.02, uv.y * 1.7 - uTime * 0.035));
  float drift = vnoise(vec2(uv.x * 6.0 - uTime * 0.06, uv.y * 4.0 + uTime * 0.01));
  float dens = uFog * (0.55 + 0.45 * fogN) * (0.5 + 0.6 * (1.0 - uv.y));
  vec3 fogc = uFogCol * (0.6 + 0.4 * drift);

  /* la foschia è nell'aria, non dentro al vetro: i monitor la
     prendono solo per un quinto, altrimenti si leggeva il nulla */
  if (uLuce >= 0.0) {
    vec3 ql = lit * 3.4 * uLuce;
    scene *= 0.86 + ql / (1.0 + ql * 0.62);
    add *= mix(1.0, uLuce, 0.8);
  }
  scene = mix(scene, fogc, clamp(dens, 0.0, 0.64)) + add;
  vec3 glass = mix(scr.rgb, fogc, clamp(dens * 0.2, 0.0, 0.18)) + add * 0.55;

  vec3 c = mix(scene, glass, scr.a);

  // la polvere che si vede solo dentro ai fasci
  float motes = step(0.9994, h(floor(uv * uRes * 0.5) + floor(uTime * 12.0))) * length(glow);
  c += motes * 0.9;
  c *= 1.0 - 0.06 * uFlick;
  o = vec4(c, 1.0);
}`;

  /* ---- COMPOSIT: il velo VHS su tutto -------------------------- */
  var COMP = `#version 300 es
precision highp float;
in vec2 vUV; out vec4 o;
uniform sampler2D uTex;
uniform sampler2D uAlone;
uniform vec2 uRes; uniform float uTime, uDamage, uScan, uGrain, uVig, uDesat, uZoom, uBloom, uSuolo, uLucido, uPasso;
uniform vec3 uOmbra, uChiaro;
${HASH}
void main(){
  vec2 uv = vUV;
  // curvatura del vetro di ripresa
  vec2 cc = uv * 2.0 - 1.0;
  cc += cc * dot(cc, cc) * 0.016;
  uv = cc * 0.5 + 0.5;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0){ o = vec4(0.0,0.0,0.0,1.0); return; }

  // strappo di nastro: una riga che salta ogni tanto
  float band = floor(uv.y * 26.0 + uTime * 3.0);
  float tear = step(0.996, h(vec2(band, floor(uTime * 2.0)))) * uDamage;
  uv.x = fract(uv.x + tear * (h(vec2(band, 9.0)) - 0.5) * 0.16);

  // aberrazione radiale: i tre tubi non sono allineati
  vec2 dir = normalize(uv - 0.5 + 1e-5);
  float r = length(uv - 0.5);
  float ab = (0.0007 + 0.003 * r * r) * (1.0 + uDamage * 1.4);
  vec3 c;
  c.r = texture(uTex, uv + dir * ab).r;
  c.g = texture(uTex, uv).g;
  c.b = texture(uTex, uv - dir * ab).b;

  /* il pavimento bagnato: sotto la riga del suolo si vede la stanza a
     testa in giù, mossa, sfocata sempre di più, e più forte vicino al
     muro. Il disegno del pavimento la rompe: dove è chiaro specchia */
  if (uLucido > 0.0 && uv.y < uSuolo){
    float dg = uSuolo - uv.y;
    float on = vnoise(vec2(uv.x * 34.0 + uPasso * 34.0, dg * 190.0)) - 0.5;
    float on2 = vnoise(vec2(uv.x * 9.0 + uPasso * 9.0, dg * 26.0 - uTime * 0.12)) - 0.5;
    vec2 mu = vec2(uv.x + on * (0.002 + dg * 0.05) + on2 * 0.006, uSuolo + dg * 1.25);
    float sf = 0.002 + dg * 0.085;
    vec3 rif = texture(uTex, mu).rgb * 0.40 + texture(uTex, mu + vec2(0.0, sf)).rgb * 0.24
             + texture(uTex, mu - vec2(0.0, min(sf, dg))).rgb * 0.20 + texture(uAlone, mu).rgb * 1.1;
    float pozza = smoothstep(0.30, 0.72, fbm3(vec2(uv.x * 3.2 + uPasso * 3.2, dg * 9.0)));
    c = c * (1.0 - 0.18 * uLucido) + rif * uLucido * (0.34 + 0.66 * pozza) * exp(-dg * 6.5);
  }
  // l'alone delle luci
  c += texture(uAlone, uv).rgb * uBloom;

  // un filo di bloom, per chi non ha l'alone (il pianeta, la spiaggia, la terza porta)
  if (uBloom <= 0.0) {
  vec3 bl = texture(uTex, uv + vec2(0.004, 0.0)).rgb + texture(uTex, uv - vec2(0.004, 0.0)).rgb
          + texture(uTex, uv + vec2(0.0, 0.004)).rgb + texture(uTex, uv - vec2(0.0, 0.004)).rgb;
  c += max(bl * 0.25 - 0.20, 0.0) * 0.55;
  }

  // scanline interlacciate e flicker di quadro
  c *= mix(1.0, 0.90 + 0.10 * sin(uv.y * uRes.y * 1.5708 + uTime * 2.0), uScan);
  c *= 0.98 + 0.02 * sin(uTime * 42.0);

  // grana e polvere sulla pellicola
  c += (h(uv * uRes + fract(uTime) * 91.0) - 0.5) * uGrain;
  float dust = step(0.99965, h(floor(uv * uRes * 0.6) + floor(uTime * 3.0)));
  c = mix(c, vec3(0.86, 0.84, 0.78), dust * 0.5 * uDamage);

  // la pasta della pellicola: ombre di un colore, luci di un altro
  if (uBloom > 0.0) {
  float lm = dot(c, vec3(0.299, 0.587, 0.114));
  c *= mix(uOmbra, uChiaro, smoothstep(0.02, 0.55, lm));
  c = mix(c, c * c * (3.0 - 2.0 * min(c, vec3(1.0))), 0.22);

  c -= max(c - 0.80, 0.0) * 0.45;      // la spalla: i bianchi non bruciano
  }

  // vignetta, neri alzati, un filo di desaturazione
  vec2 q = uv * (1.0 - uv.yx);
  float vig = pow(clamp(q.x * q.y * 16.0, 0.0, 1.0), uVig);
  c *= uBloom > 0.0 ? 0.42 + 0.78 * vig : 0.35 + 0.85 * vig;
  c = mix(c, vec3(dot(c, vec3(0.299, 0.587, 0.114))), uDesat);
  c = max(c, vec3(0.012, 0.012, 0.016));

  // lo zoom: il bordo si chiude come un obiettivo
  c *= 1.0 - 0.55 * uZoom * smoothstep(0.25, 0.75, r);
  o = vec4(c, 1.0);
}`;

  /* ---- OVER: il coniglio, sopra i monitor ---------------------- */
  var OVER = `#version 300 es
precision highp float;
in vec2 vUV; out vec4 o;
uniform sampler2D uTex;
void main(){
  vec4 c = texture(uTex, vUV);
  if (c.a < 0.004) discard;
  o = vec4(c.rgb * 0.80, c.a);   // un filo sotto: così la spalla del composito non gli mangia il muso
}`;

  /* ---- CODICE: un volto o un disegno, scritto a caratteri -------
     uVolti: 9 colonne (dove guarda) × 9 righe (3 altezze × 3 palpebre);
     oppure i disegni, 16 fotogrammi × 5 righe: uDisegno = (fotogramma, riga),
     con la riga sotto zero è Charles.
     uFont: una fila di lettere, dalla più vuota alla più piena. */
  var CODICE = `#version 300 es
precision highp float;
in vec2 vUV; out vec4 o;
uniform sampler2D uVolti, uFont;
uniform vec2 uRes, uGuarda, uSposta, uDisegno;
uniform float uTime, uPower, uLid, uCols, uZoom, uSeme, uGlifi;
${HASH}
vec3 foto(vec2 q, float c, float r){
  vec2 a = (vec2(c, r * 3.0 + uLid) + clamp(q, 0.012, 0.988)) / 9.0;
  return texture(uVolti, vec2(a.x, 1.0 - a.y)).rgb;
}
/* fra uno sguardo e l'altro si passa sfumando: gli occhi scorrono */
vec3 volto(vec2 q){
  float c = clamp(uGuarda.x * 0.5 + 0.5, 0.0, 1.0) * 8.0, r = clamp(uGuarda.y * 0.5 + 0.5, 0.0, 1.0) * 2.0;
  float c0 = min(floor(c), 7.0), r0 = min(floor(r), 1.0);
  float fc = smoothstep(0.25, 0.75, c - c0), fr = smoothstep(0.3, 0.7, r - r0);
  return mix(mix(foto(q, c0, r0), foto(q, c0 + 1.0, r0), fc), mix(foto(q, c0, r0 + 1.0), foto(q, c0 + 1.0, r0 + 1.0), fc), fr);
}
vec3 disegno(vec2 q){
  vec2 a = (uDisegno + clamp(q, 0.006, 0.994)) / vec2(16.0, 5.0);
  return texture(uVolti, vec2(a.x, 1.0 - a.y)).rgb;
}
void main(){
  bool dis = uDisegno.y >= 0.0;
  vec2 p = vec2(vUV.x, 1.0 - vUV.y);
  // il vetro bombato, con gli angoli tondi
  vec2 cv = p * 2.0 - 1.0; cv += cv * (cv.yx * cv.yx) * vec2(0.035, 0.05);
  vec2 px = abs(p * 2.0 - 1.0) * uRes * 0.5, ang = uRes * 0.5 - min(uRes.x, uRes.y) * 0.13;
  float bordo = length(max(px - ang, 0.0)) - min(uRes.x, uRes.y) * 0.13;
  float dentro = 1.0 - smoothstep(-1.5, 0.5, bordo);
  if (dentro <= 0.0) discard;
  p = cv * 0.5 + 0.5;
  // si accende da una riga
  float ap = clamp(uPower * 1.5, 0.0, 1.0);
  p.y = 0.5 + (p.y - 0.5) / max(ap * ap, 0.004);
  float fuori = step(0.0, p.y) * step(p.y, 1.0);
  // il nastro: ogni tanto una fascia di righe scivola di lato
  float fs = floor(uTime * 7.0 + uSeme * 13.0), fascia = floor(p.y * 9.0);
  float gl = step(0.93, h(vec2(fs * 0.37, uSeme))) * step(0.6, h(vec2(fascia, fs)));
  p.x += gl * (h(vec2(fs, fascia + 3.0)) - 0.5) * 0.22;

  float A = uRes.x / uRes.y;
  vec2 cel = vec2(uCols, max(6.0, floor(uCols * 0.6 / A)));
  vec2 id = floor(p * cel), in1 = fract(p * cel), mz = (id + 0.5) / cel;
  vec2 q = 0.5 + (mz - 0.5) * vec2(A, 1.0) / uZoom + uSposta;
  vec3 col = dis ? disegno(mz) : volto(q);
  // il pezzo di faccia sotto ogni lettera, a piena finezza: la lettera ne prende il segno, non solo il grigio medio
  vec3 fine = dis ? disegno(p) : volto(0.5 + (p - 0.5) * vec2(A, 1.0) / uZoom + uSposta);
  float lato = smoothstep(0.0, 0.07, q.x) * smoothstep(0.0, 0.07, 1.0 - q.x) * smoothstep(-0.01, 0.04, q.y) * smoothstep(-0.01, 0.03, 1.0 - q.y);
  if (!dis) { col *= lato; fine *= lato; }
  float l = dot(col, vec3(0.30, 0.59, 0.11));
  if (dis) l = mix(l, max(col.r, max(col.g, col.b)), 0.45);   // il rosso dei disegni conta: a occhio nudo e' chiaro
  if (!dis) l = max(l, min(0.8, col.r * 1.3) * smoothstep(0.22, 0.52, (col.r - max(col.g, col.b)) / max(col.r, 0.02)));   // il trucco rosso ha le sue lettere
  float v = pow(clamp((l - 0.07) / 0.80, 0.0, 1.0), 0.85);
  // tre inchiostri: nero, bianco, rosso. Rosso e' quello che nella foto e' molto piu' rosso del resto (iridi, bocca, naso)
  float ro = smoothstep(0.22, 0.52, (fine.r - max(fine.g, fine.b)) / max(fine.r, 0.02)) * step(0.10, fine.r);
  float lf = max(dot(fine, vec3(0.34, 0.33, 0.33)), min(1.0, fine.r * 1.4 + 0.05) * ro);
  float vf = pow(clamp((lf - 0.05) / 0.80, 0.0, 1.0), 0.9);
  vec3 INK = mix(vec3(1.0, 0.985, 0.95), vec3(1.35, 0.06, 0.05), ro);
  vec3 tinta = INK * (0.10 + 0.92 * vf);
  // dove la faccia non c'è piove codice
  float vc = 0.25 + 0.5 * h(vec2(id.x, uSeme)), sc = fract(h(vec2(id.x, uSeme + 5.0)) - (id.y / cel.y) * 0.8 + uTime * vc * 0.55);
  float pio = pow(sc, 7.0) * (1.0 - smoothstep(0.03, 0.18, l)) * (dis ? 0.45 : 1.0);
  tinta = mix(tinta, vec3(0.86, 0.10, 0.06), step(v, 0.02 + pio * 0.4) * step(0.02, pio));
  float caso = h(id + floor(uTime * (4.0 + 5.0 * h(id * 1.7))) * 0.13 + uSeme);
  float n = floor(v * (uGlifi - 1.0) + 0.5);
  n = mix(n, floor(4.0 + caso * (uGlifi - 5.0)), step(v, 0.02 + pio * 0.4) * step(0.02, pio));
  n += step(0.965, caso) * step(2.0, n) * (floor(h(id + 9.0) * 7.0) - 3.0);       // qualche lettera si sbaglia
  n = clamp(n, 0.0, uGlifi - 1.0);
  float lod = max(0.0, log2(32.0 * cel.y / uRes.y));
  vec2 gu = vec2((n + 0.06 + in1.x * 0.88) / uGlifi, 1.0 - in1.y);
  float g = textureLod(uFont, gu, min(lod, 3.0)).r * step(0.5, n);
  g = clamp(g * (1.25 + 0.35 * min(lod, 2.0)), 0.0, 1.0);
  float forza = max(v * 0.25 + 0.75, pio);
  vec3 c = tinta * g * forza * (0.42 + 0.58 * max(v, pio));
  c += INK * vf * vf * (dis ? 0.17 : 0.24);        // il fosforo sotto alle lettere: e' lui che tiene le ciglia e le rughe
  // righe, banda che scorre, neve
  c *= 0.86 + 0.14 * sin(vUV.y * uRes.y * 1.5708);
  c *= 0.93 + 0.12 * smoothstep(0.0, 0.16, abs(fract(vUV.y * 0.6 - uTime * 0.11 + uSeme) - 0.5));
  c += (h(vUV * uRes + fract(uTime) * 60.0) - 0.5) * (0.05 + gl * 0.12);
  c *= fuori;
  c += vec3(1.0, 0.86, 0.78) * (1.0 - smoothstep(0.0, 0.5, uPower)) * exp(-abs(vUV.y - 0.5) * 60.0) * step(0.01, uPower);
  // il vetro: ombra ai bordi, un riflesso in alto
  vec2 qv = vUV * (1.0 - vUV); c *= 0.55 + 0.62 * pow(clamp(qv.x * qv.y * 17.0, 0.0, 1.0), 0.28);
  float rfl = smoothstep(0.62, 0.98, vUV.y + (vUV.x - 0.5) * 0.35) * 0.055;
  c += rfl * vec3(0.8, 0.9, 1.0);
  o = vec4(max(c, vec3(0.006)), dentro);
}`;

  /* ---- ALONE: prima si tengono solo le luci, poi si sfoca ------- */
  var SOGLIA = `#version 300 es
precision mediump float;
in vec2 vUV; out vec4 o;
uniform sampler2D uTex; uniform vec2 uPx;
void main(){
  vec3 c = texture(uTex, vUV + uPx * vec2(1.0, 1.0)).rgb + texture(uTex, vUV + uPx * vec2(-1.0, 1.0)).rgb
         + texture(uTex, vUV + uPx * vec2(1.0, -1.0)).rgb + texture(uTex, vUV + uPx * vec2(-1.0, -1.0)).rgb;
  c *= 0.25;
  float m = max(c.r, max(c.g, c.b));
  o = vec4(c * smoothstep(0.34, 0.86, m), 1.0);
}`;
  var SFOCA = `#version 300 es
precision mediump float;
in vec2 vUV; out vec4 o;
uniform sampler2D uTex; uniform vec2 uPx;
void main(){
  vec3 c = texture(uTex, vUV).rgb * 0.20;
  c += (texture(uTex, vUV + uPx * 1.4).rgb + texture(uTex, vUV - uPx * 1.4).rgb) * 0.17;
  c += (texture(uTex, vUV + uPx * 3.4).rgb + texture(uTex, vUV - uPx * 3.4).rgb) * 0.12;
  c += (texture(uTex, vUV + uPx * 6.0).rgb + texture(uTex, vUV - uPx * 6.0).rgb) * 0.075;
  c += (texture(uTex, vUV + uPx * 9.5).rgb + texture(uTex, vUV - uPx * 9.5).rgb) * 0.035;
  o = vec4(c, 1.0);
}`;

  var pCrt = null, pMerge = null, pComp = null, pOver = null, pCod = null, pSog = null, pSfo = null, al1 = null, al2 = null;

  FX.init = function () {
    if (!M.GL || !M.GL.ok) return false;
    pCrt = M.GL.program("crt", CRT);
    pMerge = M.GL.program("merge", MERGE);
    pComp = M.GL.program("comp", COMP);
    pOver = M.GL.program("over", OVER);
    pCod = M.GL.program("codice", CODICE);
    pSog = M.GL.program("soglia", SOGLIA);
    pSfo = M.GL.program("sfoca", SFOCA);
    FX.ok = !!(pCrt && pMerge && pComp && pOver);
    return FX.ok;
  };

  /* quali shader sono stati compilati davvero (per la diagnosi) */
  FX.progs = function () {
    return { crt: !!pCrt, merge: !!pMerge, comp: !!pComp, over: !!pOver, codice: !!pCod, alone: !!(pSog && pSfo) };
  };

  /* ---- mergia: scena + schermi + foschia ---------------------- */
  var LB = new Float32Array(32), LC = new Float32Array(24);

  FX.merge = function (target, sceneTex, screensTex, opt) {
    var GL = M.GL, p = pMerge;
    GL.use(p);
    GL.bind(target);
    GL.blendOff();
    GL.u1i(p, "uScene", 0); GL.texture(0, sceneTex);
    GL.u1i(p, "uScreens", 1); GL.texture(1, screensTex);
    GL.u2f(p, "uRes", GL.w, GL.h);
    GL.u1f(p, "uTime", opt.time || 0);
    GL.u3f(p, "uFogCol", opt.fog[0], opt.fog[1], opt.fog[2]);
    GL.u1f(p, "uFog", opt.fogAmt);
    GL.u1f(p, "uFlick", opt.flick || 0);
    GL.u1f(p, "uLuce", opt.luce == null ? -1 : opt.luce);
    var n = Math.min(8, (opt.lights || []).length), i;
    for (i = 0; i < n; i++) {
      var L = opt.lights[i];
      LB[i * 4] = L.x; LB[i * 4 + 1] = L.y; LB[i * 4 + 2] = L.r; LB[i * 4 + 3] = L.i;
      LC[i * 3] = L.c[0]; LC[i * 3 + 1] = L.c[1]; LC[i * 3 + 2] = L.c[2];
    }
    GL.u1i(p, "uLightN", n);
    GL.u4fv(p, "uLights[0]", LB);
    GL.u3fv(p, "uLightCol[0]", LC);
    GL.blit();
  };

  /* ---- l'alone: un quarto di schermo, due passate di sfocatura -- */
  FX.alone = function (inputTex) {
    if (!pSog || !pSfo) return null;
    var GL = M.GL, w = GL.w / 4, h = GL.h / 4;
    al1 = GL.fitTarget(al1, w, h); al2 = GL.fitTarget(al2, w, h);
    GL.blendOff();
    GL.use(pSog); GL.bind(al1); GL.u1i(pSog, "uTex", 0); GL.texture(0, inputTex); GL.u2f(pSog, "uPx", 1 / GL.w, 1 / GL.h); GL.blit();
    GL.use(pSfo); GL.u1i(pSfo, "uTex", 0);
    var i, r = Math.max(1, al1.h / 200);
    for (i = 0; i < 2; i++) {
      GL.bind(al2); GL.texture(0, al1.tex); GL.u2f(pSfo, "uPx", r * (i ? 2 : 1) / al1.w, 0); GL.blit();
      GL.bind(al1); GL.texture(0, al2.tex); GL.u2f(pSfo, "uPx", 0, r * (i ? 2 : 1) / al1.h); GL.blit();
    }
    return al1.tex;
  };

  /* ---- un monitor, Charles o un disegno (x, y, w, h in pixel) --- */
  FX.codice = function (s, tx, time) {
    if (!pCod) return;
    var GL = M.GL, p = pCod;
    GL.use(p); GL.blendOff();
    var dis = tx.disegni && s.dis >= 0;
    GL.u1i(p, "uVolti", 0); GL.texture(0, dis ? tx.disegni : tx.volti);
    GL.u2f(p, "uDisegno", dis ? s.foto : 0, dis ? s.dis : -1);
    GL.u1i(p, "uFont", 1); GL.texture(1, tx.font);
    GL.u2f(p, "uRes", s.w, s.h);
    GL.u2f(p, "uGuarda", s.u, s.v);
    GL.u2f(p, "uSposta", s.ox, s.oy);
    GL.u1f(p, "uTime", time); GL.u1f(p, "uPower", s.on); GL.u1f(p, "uLid", s.lid);
    GL.u1f(p, "uCols", Math.round(Math.max(dis ? 46 : 42, Math.min(168, s.w / 4.1))));
    GL.u1f(p, "uZoom", s.zoom); GL.u1f(p, "uSeme", (s.seme * 0.6180339) % 1); GL.u1f(p, "uGlifi", tx.glifi);
    GL.rect(s.x, s.y, s.w, s.h);
    GL.texture(0, tx.volti);
  };

  /* ---- composito finale --------------------------------------- */
  FX.composite = function (inputTex, opt) {
    var GL = M.GL, p = pComp;
    GL.use(p);
    GL.bind(null);
    GL.u1i(p, "uAlone", 1); GL.texture(1, opt.alone || inputTex);
    GL.u1i(p, "uTex", 0); GL.texture(0, inputTex);
    GL.u2f(p, "uRes", GL.w, GL.h);
    GL.u1f(p, "uTime", opt.time || 0);
    GL.u1f(p, "uBloom", opt.alone ? (opt.bloom == null ? 0.6 : opt.bloom) : 0);
    GL.u1f(p, "uSuolo", opt.suolo || 0);
    GL.u1f(p, "uLucido", opt.alone ? (opt.lucido || 0) : 0);
    GL.u1f(p, "uPasso", opt.passo || 0);
    var om = opt.ombra || [1, 1, 1], ch = opt.chiaro || [1, 1, 1];
    GL.u3f(p, "uOmbra", om[0], om[1], om[2]); GL.u3f(p, "uChiaro", ch[0], ch[1], ch[2]);
    GL.u1f(p, "uDamage", opt.damage == null ? 0.5 : opt.damage);
    GL.u1f(p, "uScan", opt.scan == null ? 1 : opt.scan);
    GL.u1f(p, "uGrain", opt.grain == null ? 0.045 : opt.grain);
    GL.u1f(p, "uVig", opt.vig == null ? 0.28 : opt.vig);
    GL.u1f(p, "uDesat", opt.desat || 0);
    GL.u1f(p, "uZoom", opt.zoom || 0);
    GL.blit();
  };

  /* ---- il coniglio: sopra gli schermi, dentro il velo ----------
     Passa dopo il merge (quindi davanti a ogni monitor) ma prima del
     composito, così anche lui prende scanline e aberrazione: è nel
     mondo, non incollato sul vetro. */
  FX.overlay = function (target, tex) {
    var GL = M.GL, p = pOver;
    GL.use(p);
    GL.bind(target);
    GL.u1i(p, "uTex", 0);
    GL.texture(0, tex);
    GL.blendOver();
    GL.blit();
    GL.blendOff();
  };

  /* ---- un monitor --------------------------------------------- */
  FX.screen = function (x, y, w, h, tex, opt) {
    var GL = M.GL, p = pCrt;
    GL.use(p);
    GL.blendOff();
    GL.u1i(p, "uTex", 0); GL.texture(0, tex);
    GL.u2f(p, "uRes", w, h);
    GL.u1f(p, "uTime", opt.time || 0);
    GL.u1f(p, "uPower", opt.power == null ? 1 : opt.power);
    GL.u1f(p, "uBright", opt.bright == null ? 1 : opt.bright);
    GL.u1f(p, "uNoise", opt.noise == null ? 0.035 : opt.noise);
    GL.u1f(p, "uCurve", opt.curve == null ? 0.55 : opt.curve);
    GL.u1f(p, "uWarm", opt.warm == null ? 0.4 : opt.warm);
    var t = opt.tint || [1, 1, 1];
    GL.u3f(p, "uTint", t[0], t[1], t[2]);
    GL.rect(x, y, w, h);
  };
})(typeof window !== "undefined" ? window : globalThis);
