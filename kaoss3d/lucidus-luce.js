/* LA LUCE DI LUCIDUS: quello che rende bello il labirinto senza aggiungere luci vere.
   - bagna(mat): i pavimenti hanno le pozze, e nelle pozze si specchiano i neon del soffitto, le insegne e le teste
     accese degli uomini lampadina. Il riflesso e' calcolato nello shader (il raggio che rimbalza sul pavimento e
     va a cercare la lampada): niente seconda passata, costa pochissimo.
   - vernicia(mat, tema): i muri hanno lo zoccolo colorato del reparto, la riga, l'ombra negli angoli.
   - fasci: il volume di luce sotto i neon piu' vicini. morbido(mat): i coni dei nemici senza bordi netti.
   Lo usa gioco2.js. Le misure (stanze da 8 m, soffitto a 3.2) sono le sue. */
import * as THREE from 'three';
import { GLSL as BUCHE } from './lucidus-suolo.js?v=2';   // il pavimento coi buchi

export const REPARTI = {   // neon, zoccolo, riga
  atrio: [0xf2ffe6, 0x1f6a3a, 0xe8d9a0], mercato: [0xf2ffe6, 0x1f6a3a, 0xe8d9a0], studio: [0x93a8ff, 0x5a1a3a, 0xc8a0c0],
  clinica: [0xa8ffdc, 0x1f7a72, 0xd8f0e0], uffici: [0xffdda0, 0x8a5a1e, 0x3a2412], magazzino: [0xffa850, 0x3a4048, 0xe0a020],
  crollo: [0xff6a3c, 0x4a3a30, 0x4a3a30], carne: [0xff3a2a, 0, 0]
};

export function luceLucidus({ Y, hi, NL, soffitto }) {
  const NP = hi ? 8 : 4, NB = hi ? 16 : 8, BU = BUCHE(NB);
  const U = {
    luY: { value: Y }, luHC: { value: soffitto - 0.04 },
    luN: { value: Array.from({ length: NL }, () => new THREE.Vector4()) }, luNc: { value: Array.from({ length: NL }, () => new THREE.Color(0)) },   // neon: x, z, girato, -
    luP: { value: Array.from({ length: NP }, () => new THREE.Vector4()) }, luPc: { value: Array.from({ length: NP }, () => new THREE.Color(0)) }, luB: { value: Array.from({ length: NB }, () => new THREE.Vector4()) }, luC: { value: Array.from({ length: NB }, () => new THREE.Vector2()) }    // punti accesi: x, y, z, raggio
  };
  const VERT = `
    { vec4 lq = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        lq = instanceMatrix * lq;
      #endif
      vLu = (modelMatrix * lq).xyz; }`;
  const COMUNE = `
    varying vec3 vLu; uniform float luY;
    float luH(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
    float luNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(luH(i), luH(i+vec2(1,0)), f.x), mix(luH(i+vec2(0,1)), luH(i+vec2(1,1)), f.x), f.y); }
    // quanto manca al muro della stanza (il supermercato e' una sala sola di quattro stanze)
    bool luMerc(vec2 p){ return p.x > -4. && p.x < 12. && p.y > -12. && p.y < 4.; }
    vec4 luSala(vec2 p){ return luMerc(p) ? vec4(4., -4., 8., 8.) : vec4(floor((p + 4.) / 8.) * 8., 4., 4.); }`;
  function innesta(m, chiave, uniformi, testa, diffuso, rugoso, emesso) {
    const prima = m.onBeforeCompile, k0 = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
    m.onBeforeCompile = (sh, r) => {
      if (prima) prima.call(m, sh, r);
      Object.assign(sh.uniforms, uniformi);
      sh.vertexShader = 'varying vec3 vLu;\n' + sh.vertexShader.replace('#include <project_vertex>', VERT + '\n#include <project_vertex>');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + COMUNE + testa)
        .replace('#include <map_fragment>', '#include <map_fragment>\n' + diffuso)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rugoso)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emesso);
    };
    m.customProgramCacheKey = () => k0 + chiave; return m;
  }

  /* il pavimento: k = quanta acqua (0 moquette, 1 allagato) */
  function bagna(m, k) {
    return innesta(m, 'bagna' + NL + NP + 'b' + NB, { ...U, luK: { value: k } }, `
      ${BU.testa}
      uniform float luK, luHC; uniform vec4 luN[${NL}]; uniform vec3 luNc[${NL}]; uniform vec4 luP[${NP}]; uniform vec3 luPc[${NP}];
      float luAcqua(vec2 p){ float n = luNoise(p * .55) * .62 + luNoise(p * 1.7 + 9.) * .28 + luNoise(p * 6.) * .1; return smoothstep(.62 - luK * .22, .72 - luK * .18, n) * min(1., luK * 1.6); }`,
      BU.corpo + `vec3 luQ = vLu; luQ.y -= luY; float luW = luAcqua(luQ.xz);
       { vec4 s = luSala(luQ.xz); vec2 b = s.zw - abs(luQ.xz - s.xy); float v = min(b.x, b.y);
         diffuseColor.rgb *= mix(.45, 1., smoothstep(.1, .9, v)) * mix(1., 1.45, luNoise(luQ.xz * .33 + 4.)) * mix(1., .6, luW); }`,
      `roughnessFactor = mix(roughnessFactor, .1, luW);`,
      `{ vec3 V = normalize(vLu - cameraPosition); float cz = clamp(-V.y, .02, 1.);
         vec2 onda = (vec2(luNoise(luQ.xz * 9.), luNoise(luQ.xz * 9. + 31.)) - .5) * mix(.09, .018, luW);
         vec3 R = normalize(vec3(V.x + onda.x, -V.y, V.z + onda.y));
         float fr = mix(.12, 1., pow(1. - cz, 3.)) * mix(.3 * luK, 1.25, luW);
         vec4 s = luSala(luQ.xz); float t = luHC / max(R.y, .02); vec2 h = luQ.xz + R.xz * t;
         vec2 f = max(abs(h - s.xy) - s.zw, 0.); float vis = exp(-dot(f, f) * 2.);
         float soft = mix(.75, .1, luW) * (1. + t * .06); vec3 L = vec3(0.);
         if (vis > .01) for (int i = 0; i < ${NL}; i++) {
           vec2 d = abs(h - luN[i].xy); if (luN[i].z > .5) d = d.yx; d = max(d - vec2(.62, .09), 0.);
           float q = length(d) / soft; L += luNc[i] * (exp(-q * q) + .12 * exp(-q * .7)) * vis; }
         for (int i = 0; i < ${NP}; i++) {
           if (luP[i].w <= 0.) continue; vec3 v = luP[i].xyz - luQ; float a = max(dot(v, R), 0.); vec3 e = v - R * a;
           // sul bagnato i riflessi si allungano verso chi guarda
           float ra = luP[i].w * (1. + a * .1) * mix(1.7, 1., luW); float q = (dot(e.xz, e.xz) + e.y * e.y * .22) / (ra * ra);
           vec2 fu = max(abs(luP[i].xz - s.xy) - s.zw, 0.);   // le luci delle altre stanze stanno dietro il muro
           L += luPc[i] * exp(-q - dot(fu, fu) * 5.) * 1.2; }
         totalEmissiveRadiance += L * fr; }`);
  }

  /* i muri: lo zoccolo dipinto, la riga, l'ombra in basso e in alto, le macchie grandi (cosi' non si vede che la tela si ripete) */
  function vernicia(m, tema) {
    const [, z, l] = REPARTI[tema] || REPARTI.crollo, liscio = tema !== 'crollo', strisce = tema === 'magazzino';
    return innesta(m, 'vern' + (liscio ? 1 : 0) + (strisce ? 1 : 0), { luY: U.luY, luZ: { value: new THREE.Color(z) }, luL: { value: new THREE.Color(l) } }, 'uniform vec3 luZ, luL;',
      `float luYY = vLu.y - luY, luU = vLu.x + vLu.z, luD = 0.;
       { vec2 q = vec2(luU, luYY); float g = dot(diffuseColor.rgb, vec3(.333)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .41, .38), .35);
         float mc = luNoise(q * vec2(.45, .7)) * .6 + luNoise(q * vec2(1.6, 1.1) + 7.) * .4; diffuseColor.rgb *= mix(.62, 1.3, mc);
         ${liscio ? `float scr = step(.72, luNoise(q * vec2(5., 7.)) * .55 + luNoise(q * 17.) * .3 + luNoise(q * .8) * .3);   // la vernice scrostata
         luD = step(luYY, 1.16) * (1. - scr); vec3 v = luZ * mix(.7, 1.25, g * 1.6);
         diffuseColor.rgb = mix(diffuseColor.rgb, v, luD * .92);
         float riga = step(1.16, luYY) * step(luYY, 1.23) * (1. - scr);
         ${strisce ? 'vec3 lin = mix(vec3(.02), luL, step(.5, fract((luU + luYY) * 3.2)));' : 'vec3 lin = luL;'}
         diffuseColor.rgb = mix(diffuseColor.rgb, lin, riga * .85);
         diffuseColor.rgb *= mix(.22, 1., smoothstep(.11, .125, luYY));` : ''}
         float col = pow(luNoise(vec2(luU * 7., 2.)), 5.) * smoothstep(.4, 3.2, luYY); diffuseColor.rgb *= 1. - col * .8;   // le colature dal soffitto
         diffuseColor.rgb *= mix(.4, 1., smoothstep(0., .7, luYY)) * mix(.35, 1., smoothstep(3.25, 2.5, luYY)); }`,
      `roughnessFactor = mix(roughnessFactor, .34, luD);`, '');
  }

  /* i volumi di luce: visti di taglio svaniscono, vicino agli occhi pure */
  const VF = `varying vec3 vFn, vFp;
`, VV = `{ vFn = normalize(normalMatrix * normal); vFp = -(modelViewMatrix * vec4(transformed, 1.0)).xyz; }`;
  function morbido(m) {
    m.onBeforeCompile = sh => {
      sh.vertexShader = VF + sh.vertexShader.replace('#include <project_vertex>', VV + '\n#include <project_vertex>');
      sh.fragmentShader = VF + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= pow(abs(dot(normalize(vFn), normalize(vFp))), 2.2) * 1.9 * smoothstep(.6, 3., length(vFp));');
    };
    m.customProgramCacheKey = () => 'morbido'; return m;
  }
  /* gli uomini lampadina: la loro stessa luce gli orla i vestiti, cosi' si staccano dal buio */
  function orlo(m, col) {
    m.onBeforeCompile = sh => { sh.uniforms.luO = { value: new THREE.Color(col) };
      sh.vertexShader = 'varying vec3 vSt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSt = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform vec3 luO; varying vec3 vSt;
        float sH(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
        float sN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(sH(i), sH(i+vec3(1,0,0)), f.x), mix(sH(i+vec3(0,1,0)), sH(i+vec3(1,1,0)), f.x), f.y), mix(mix(sH(i+vec3(0,0,1)), sH(i+vec3(1,0,1)), f.x), mix(sH(i+vec3(0,1,1)), sH(i+vec3(1,1,1)), f.x), f.y), f.z); }
        // la stoffa: le pieghe tirate di traverso, quelle fini, la trama
        float sP(vec3 p){ p.y += sN(p * 9.) * .05; return sN(vec3(p.x * 9., p.y * 34., p.z * 9.)) * .7 + sN(p * 46.) * .3; }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        float sPi = sP(vSt); diffuseColor.rgb *= mix(.42, 1.45, sPi) * mix(.55, 1.15, sN(vSt * 7. + 5.));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .015, .01), smoothstep(.66, .78, sN(vSt * 11. + 20.)) * .8);   // le macchie
        diffuseColor.rgb *= .9 + .2 * step(.5, fract((vSt.x + vSt.y + vSt.z) * 130.));`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); float hx = dFdx(sPi) * .02, hy = dFdy(sPi) * .02; vec3 r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1);
          normal = normalize(abs(dt) * normal - sign(dt) * (hx * r1 + hy * r2)); }`)
        .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        { float o = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.); totalEmissiveRadiance += luO * pow(o, 3.4) * .3 * (.3 + .7 * clamp(normal.y * .5 + .6, 0., 1.)) * mix(.3, 1.2, sPi); }`); };
    m.customProgramCacheKey = () => 'orlo'; return m;
  }
  const gruppo = new THREE.Group(), fg = new THREE.CylinderGeometry(0.2, 1.75, soffitto - 0.1, 24, 1, true); fg.translate(0, (soffitto - 0.1) / 2, 0);
  const fasci = Array.from({ length: hi ? NL : 2 }, () => {
    const m = new THREE.Mesh(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, k: { value: 0 } },
      vertexShader: 'varying vec3 n, p; varying float y; void main(){ n = normalize(normalMatrix * normal); vec4 q = modelViewMatrix * vec4(position, 1.); p = -q.xyz; y = uv.y; gl_Position = projectionMatrix * q; }',
      fragmentShader: 'uniform vec3 c; uniform float k; varying vec3 n, p; varying float y; void main(){ float a = pow(abs(dot(normalize(n), normalize(p))), 2.4) * y * y * smoothstep(.3, 2.5, length(p)) * k; gl_FragColor = vec4(c * a, 1.); }' }));
    m.raycast = () => { }; m.renderOrder = 3; m.visible = false; gruppo.add(m); return m;
  });

  const tinta = new THREE.Color();
  return {
    bagna, vernicia, morbido, orlo, gruppo,
    /* le voragini piu' vicine a chi guarda: le altre sono lontane, nel buio */
    buche(L, cam) { const v = U.luB.value, q = L.length > v.length ? L.slice().sort((a, b) => Math.hypot(a.x - cam.x, a.z - cam.z) - Math.hypot(b.x - cam.x, b.z - cam.z)) : L; v.forEach((u, i) => { const o = q[i]; o ? u.set(o.x, o.z, o.R, o.seme) : u.set(0, 0, 0, 0); U.luC.value[i].set(o ? o.R0 || o.R : 0, o ? o.oro || 0 : 0); }); },
    neon(i, n) {   // il neon i-esimo piu' vicino (o niente)
      const v = U.luN.value[i], c = U.luNc.value[i], f = fasci[i];
      if (!n) { c.setRGB(0, 0, 0); if (f) f.visible = false; return; }
      v.set(n.x, n.z, n.girato ? 1 : 0, 0); c.setHex(n.colore).multiplyScalar(2.6 * n.lv);
      if (f) { f.visible = n.lv > 0.1; f.position.set(n.x, 0.05, n.z); f.scale.set(n.girato ? 0.75 : 1.25, 1, n.girato ? 1.25 : 0.75); f.material.uniforms.c.value.setHex(n.colore); f.material.uniforms.k.value = 0.11 * n.lv; }
    },
    // le cose accese ad altezza d'uomo, le piu' vicine: { x, y, z, col, k, r }
    punti(lista, cam) {
      lista.forEach(p => { p.d2 = (p.x - cam.x) ** 2 + (p.z - cam.z) ** 2; }); lista.sort((a, b) => a.d2 - b.d2);
      for (let i = 0; i < NP; i++) { const p = lista[i], v = U.luP.value[i]; if (!p || p.d2 > 260) { v.w = 0; continue; } v.set(p.x, p.y, p.z, p.r || 0.2); U.luPc.value[i].copy(p.col.isColor ? p.col : tinta.setHex(p.col)).multiplyScalar(p.k === undefined ? 1.6 : p.k); }
    }
  };
}

/* il frigorifero acceso, disegnato: i ripiani, le bottiglie in controluce, la brina, la maniglia */
export function frigoTela(tela) {
  const W = 256, H = 512, c = tela(W, H), f = c.getContext('2d'); let s = 91; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const g = f.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f4ffff'); g.addColorStop(0.5, '#a8dcf0'); g.addColorStop(1, '#4a90b8'); f.fillStyle = g; f.fillRect(0, 0, W, H);
  const COL = ['#c8281e', '#e8e4d8', '#1e6a3a', '#e0a020', '#244a9a', '#7a2a5a', '#d86a1a'];
  for (let p = 0; p < 5; p++) {
    const y = 96 + p * 98; f.fillStyle = 'rgba(10,40,60,.28)'; f.fillRect(0, y - 92, W, 12);
    for (let x = 16; x < W - 24;) { const col = COL[(r() * COL.length) | 0], n = 2 + (r() * 3 | 0), alta = r() < 0.6;
      for (let q = 0; q < n && x < W - 30; q++, x += 25) { const h = alta ? 66 : 44; if (r() < 0.1) continue; f.fillStyle = col; f.globalAlpha = 0.92;
        f.beginPath(); if (alta) { f.roundRect(x, y - h + 16, 20, h - 16, 4); f.rect(x + 6, y - h, 8, 20); } else f.roundRect(x, y - h, 21, h, 3); f.fill();
        f.globalAlpha = 1; f.fillStyle = 'rgba(255,255,255,.75)'; f.fillRect(x + 2, y - h * 0.5, 17, 11); f.fillStyle = 'rgba(255,255,255,.35)'; f.fillRect(x + 3, y - h + 18, 3, h - 22); } }
    f.fillStyle = '#dff4ff'; f.fillRect(0, y, W, 5); f.fillStyle = '#e8c43a'; f.fillRect(0, y + 5, W, 8); f.fillStyle = '#1a1a1a'; for (let x = 10; x < W; x += 38) f.fillRect(x, y + 7, 18, 4);
  }
  for (const [x0, x1] of [[0, 46], [W, W - 46]]) { const b = f.createLinearGradient(x0, 0, x1, 0); b.addColorStop(0, 'rgba(255,255,255,.75)'); b.addColorStop(1, 'rgba(255,255,255,0)'); f.fillStyle = b; f.fillRect(0, 0, W, H); }
  f.strokeStyle = '#0c1418'; f.lineWidth = 14; f.strokeRect(5, 5, W - 10, H - 10); f.fillStyle = '#c8d0d4'; f.fillRect(W - 34, 190, 9, 130);
  f.fillStyle = 'rgba(255,255,255,.13)'; f.beginPath(); f.moveTo(40, 0); f.lineTo(110, 0); f.lineTo(20, H); f.lineTo(0, H); f.lineTo(0, 200); f.fill();
  return c;
}
/* le insegne a scatola luminosa dei reparti */
export function insegnaTela(tela, testo, sotto, col, fondo) {
  const c = tela(512, 160), f = c.getContext('2d'); f.fillStyle = fondo; f.fillRect(0, 0, 512, 160);
  const g = f.createRadialGradient(256, 80, 20, 256, 80, 280); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); f.fillStyle = g; f.fillRect(0, 0, 512, 160);
  f.strokeStyle = col; f.lineWidth = 5; f.strokeRect(12, 12, 488, 136); f.fillStyle = col; f.textAlign = 'center'; f.textBaseline = 'middle'; f.shadowColor = col; f.shadowBlur = 14;
  f.font = '900 66px "Arial Black", Arial, sans-serif'; f.fillText(testo, 256, 68, 460); f.shadowBlur = 0; f.font = '700 22px Inconsolata, Consolas, monospace'; f.fillText(sotto, 256, 122, 460); return c;
}
