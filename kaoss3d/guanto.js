/* =========================================================
   LE BRACCIA DEL PERSONAGGIO — la mano che impugna, l'avambraccio,
   il gomito, l'omero. Un modello solo per tutte le armi del sito.
   · le dita non sono messe a occhio: tre falangi vere che girano
     attorno all'impugnatura (un'ellisse grande quanto quella
     dell'arma) e la toccano; l'indice va al suo grilletto
   · guanto di cuoio senza punte: i polpastrelli e le unghie sono
     pelle; le nocche hanno la placca, il polso il cinturino
   · la manica e' quella del cappotto (corpo.js); la spalla sta nel
     corpo e il gomito si trova da solo (due ossa)
   presaArma(padre, x,y,z, tipo, lato, materiale, opzioni)
     tipo   'grilletto' | 'stretta' | 'appoggio' (sotto la canna) |
            'coppa' (l'altra mano sopra la prima, per la pistola)
     lato   1 destra, -1 sinistra
     opz    rx, rz  mezza larghezza e mezza profondita' del manico
            grill   [x,y,z] del grilletto, nello spazio della mano
   ========================================================= */
import * as T from 'three';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), CUOIO = [.058, .036, .023], CUOIO2 = [.032, .021, .015], PELLE = [.42, .235, .155], UNGHIA = [.56, .37, .28], CUCITO = [.16, .12, .085], LANA = [.060, .050, .042], LANA2 = [.034, .028, .024], ROSSO = [.17, .022, .017], FERRO = [.20, .18, .15];

/* il materiale: colore sul vertice, grana fatta nello shader, un filo di luce sui bordi (le stanze sono buie) */
let MAT = null;
export function pelleGuanto() {
  if (MAT) return MAT; MAT = new T.MeshStandardMaterial({ vertexColors: true, roughness: .68, metalness: .02, side: T.DoubleSide });
  MAT.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vLoc;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc=position;');
    s.fragmentShader = `varying vec3 vLoc;float hG(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float nG(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hG(i),hG(i+vec3(1,0,0)),f.x),mix(hG(i+vec3(0,1,0)),hG(i+vec3(1,1,0)),f.x),f.y),mix(mix(hG(i+vec3(0,0,1)),hG(i+vec3(1,0,1)),f.x),mix(hG(i+vec3(0,1,1)),hG(i+vec3(1,1,1)),f.x),f.y),f.z);}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float gr=nG(vLoc*420.)*.6+nG(vLoc*130.)*.4,us=nG(vLoc*vec3(38.,9.,38.)+7.)*step(vColor.r,.0585);diffuseColor.rgb*=.62+.62*gr;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*2.1+.012,smoothstep(.62,.85,us)*.5);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {float fr=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);totalEmissiveRadiance+=diffuseColor.rgb*.13+(diffuseColor.rgb*.5+vec3(.010,.010,.011))*pow(fr,2.6)*.5;}`)
      .replace('#include <opaque_fragment>', `{float L=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));outgoingLight/=1.+max(0.,L-.16)*2.2;}\n#include <opaque_fragment>`);
  }; MAT.customProgramCacheKey = () => 'braccia2'; return MAT;
}

/* ---- la geometria: anelli cuciti uno dopo l'altro ---- */
function sacco() {
  const p = [], c = [], ix = [];
  /* anelli: { c centro, u,v assi (gia' lunghi quanto il raggio), col, q esponente (2 tondo, 3 squadrato) } */
  function pelle(an, n = 12, chiudi = true) {
    const b = p.length / 3; an.forEach(a => { for (let i = 0; i < n; i++) { const t = i / n * 6.28318, e = 2 / (a.q || 2), C = Math.cos(t), S = Math.sin(t), cu = Math.sign(C) * Math.pow(Math.abs(C), e), sv = Math.sign(S) * Math.pow(Math.abs(S), e), k = a.f ? a.f(t) : 1; p.push(a.c.x + (a.u.x * cu + a.v.x * sv) * k, a.c.y + (a.u.y * cu + a.v.y * sv) * k, a.c.z + (a.u.z * cu + a.v.z * sv) * k); const q = a.colf ? a.colf(t) : a.col; c.push(...q); } });
    for (let j = 0; j < an.length - 1; j++) for (let i = 0; i < n; i++) { const a = b + j * n + i, d = b + j * n + (i + 1) % n; ix.push(a, d, a + n, d, d + n, a + n); }
    if (chiudi) for (const [j, s] of [[0, -1], [an.length - 1, 1]]) { const o = p.length / 3, a = an[j]; p.push(a.c.x, a.c.y, a.c.z); c.push(...(a.col || a.colf(0))); for (let i = 0; i < n; i++) { const x = b + j * n + i, y = b + j * n + (i + 1) % n; s > 0 ? ix.push(x, y, o) : ix.push(y, x, o); } }
  }
  /* un dito: la linea dei punti, arrotondata, coi raggi; la punta tonda. nudo: da quale quota e' pelle. dorso: dove guarda l'unghia */
  function dito(P, r0, nudo, dorso, n = 10) {
    const cu = new T.CatmullRomCurve3(P, false, 'centripetal'), N = 20, an = []; const w = dorso.clone();
    for (let i = 0; i <= N; i++) { const t = i / N, o = cu.getPoint(t), d = cu.getTangent(t); const v = w.clone().addScaledVector(d, -w.dot(d)).normalize(), u = V().crossVectors(d, v); const nodo = .10 * Math.exp(-Math.pow((t - .42) * 11, 2)) + .08 * Math.exp(-Math.pow((t - .74) * 12, 2)); let r = r0 * (1.06 - .24 * t + nodo) * (t < nudo && nudo - t < .07 ? 1.10 : t < nudo ? 1.05 : .95); if (t > .93) r *= Math.sqrt(Math.max(.06, 1 - Math.pow((t - .93) / .075, 2) * .93)); const co = t < nudo ? (nudo - t < .07 ? CUCITO : CUOIO) : PELLE; an.push({ c: o, u: u.multiplyScalar(r), v: v.multiplyScalar(r * .94), col: co }); w.copy(v).normalize(); }
    pelle(an, n);
    if (nudo < .9) { const t = .915, o = cu.getPoint(t), d = cu.getTangent(t), v = w.clone().addScaledVector(d, -w.dot(d)).normalize(), u = V().crossVectors(d, v), r = r0 * .8; o.addScaledVector(v, r * .80); pelle([-1, -.5, .4, 1].map((k, i) => ({ c: o.clone().addScaledVector(d, k * r * .72).addScaledVector(v, -Math.abs(k) * r * .10), u: u.clone().multiplyScalar(r * [.52, .66, .66, .45][i]), v: v.clone().multiplyScalar(r * .15), col: UNGHIA })), 8); }
  }
  function palla(o, a, b, e, col, n = 10) { const an = []; for (let i = 0; i <= 8; i++) { const t = -1.45 + i / 8 * 2.9, k = Math.cos(t); an.push({ c: o.clone().addScaledVector(e, Math.sin(t)), u: a.clone().multiplyScalar(k), v: b.clone().multiplyScalar(k), col }); } pelle(an, n); }
  const fine = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  return { pelle, dito, palla, fine };
}

/* ---- la mano, attorno a un'ellisse. Assi: A = lungo il manico (dalla parte dell'indice), S = dove sta il palmo, F = da che parte girano le dita ---- */
const forme = new Map();
function forma(tipo, opz) {
  const k = tipo + JSON.stringify(opz); if (forme.has(k)) return forme.get(k);
  const sotto = tipo === 'appoggio', coppa = tipo === 'coppa', A = sotto ? V(0, 0, -1) : V(0, 1, 0), S = sotto ? V(0, -1, 0) : V(1, 0, 0), F = sotto ? V(1, 0, 0) : V(0, 0, -1);
  const rs = opz.rx ?? (sotto ? .026 : .017), rf = opz.rz ?? (sotto ? .029 : .024), R = .0098, B = sacco();
  const giro = (a, h, off = 0) => { const x = Math.cos(a), y = Math.sin(a), q = 1 / Math.pow(Math.pow(Math.abs(x), 2.6) + Math.pow(Math.abs(y), 2.6), 1 / 2.6); return V().addScaledVector(S, x * q * (rs + R + off)).addScaledVector(F, y * q * (rf + R + off)).addScaledVector(A, h); };   // un punto sulla pelle del manico, quota h
  const lungo = (a, h, L) => { const o = giro(a, h); let b = a; for (let i = 0; i < 260; i++) { b += .02; if (giro(b, h).distanceTo(o) >= L) break; } return b; };   // l'angolo dove finisce una falange lunga L
  const alto = [.0315, .0105, -.0105, -.0305], LU = [.96, 1.06, 1, .82], a0 = sotto ? -.05 : .10;
  const nocche = [];
  for (let i = 0; i < 4; i++) {
    const h = alto[i], K = giro(a0 - .05 * i, h, .004); nocche.push(K); if (i === 0 && tipo === 'grilletto') continue;
    let a = a0 - .05 * i; const P = [K], h2 = h * (sotto ? .97 : .93); for (const [L, o] of [[.043, .0028], [.028, .0012], [.021, 0]]) { const b = lungo(a, h2, L * LU[i]); P.push(giro((a + b) / 2, h2, o + .002), giro(b, h2, .0004)); a = b; } B.dito(P, R * (i === 3 ? .92 : 1.03), .60, K.clone().addScaledVector(A, -K.dot(A)).normalize());
    // la placca sulla nocca
    const so = K.clone().addScaledVector(A, -K.dot(A)).normalize(); B.palla(K.clone().addScaledVector(so, R * .82).addScaledVector(F, .003), A.clone().multiplyScalar(.0088), so.clone().multiplyScalar(.0045), F.clone().multiplyScalar(.0105), CUOIO2, 8);
  }
  // il polso: dietro il palmo; il dorso della mano va dal polso alle nocche
  const cN = nocche.reduce((q, n) => q.add(n), V()).multiplyScalar(.25), W = sotto ? V(-.052, -rs - .030, .068) : coppa ? V(rs + .022, -.034, rf + .050) : V(rs * .45 + .017, -.036, rf + .052);
  const dir = cN.clone().sub(W), lun = dir.length(); dir.normalize(); const largo = A.clone().addScaledVector(dir, -A.dot(dir)).normalize(), spesso = V().crossVectors(dir, largo).normalize(); if (spesso.dot(S) < 0) spesso.negate();
  const an = [[0, .0265, .0205, 2.2], [.12, .0275, .0195, 2.3], [.32, .0335, .0185, 2.5], [.56, .0395, .0175, 2.8], [.80, .0425, .0160, 2.9], [1, .0415, .0128, 2.8], [1.07, .036, .0085, 2.4]].map(([t, w, sp, q]) => { const c = W.clone().addScaledVector(dir, lun * t).addScaledVector(spesso, .0055 * Math.sin(Math.min(1, t) * 3.1)); return { c, u: largo.clone().multiplyScalar(w), v: spesso.clone().multiplyScalar(sp), q, colf: a => Math.sin(a) > .55 && Math.abs(Math.cos(a)) < .5 && t > .15 && t < .85 ? CUOIO2 : CUOIO }; }); B.pelle(an, 16);
  for (let i = 0; i < 3; i++) { const a = W.clone().lerp(nocche[i], .38).lerp(W.clone().lerp(nocche[i + 1], .38), .5).addScaledVector(spesso, .021), b = nocche[i].clone().lerp(nocche[i + 1], .5).addScaledVector(spesso, .0085); B.dito([a, a.clone().lerp(b, .5).addScaledVector(spesso, .0025), b], .0021, 2, spesso, 5); }   // le cuciture sul dorso
  // il pollice: il muscolo alla base, poi abbraccia dall'altra parte e punta avanti
  if (sotto) {
    const b = V(-.034, -rs - .012, .030); B.palla(b.clone().add(V(.004, 0, -.004)), V(.018, .006, 0), V(-.004, .017, 0), V(0, .006, -.031), CUOIO);
    B.dito([b.clone().add(V(-.002, 0, .010)), V(-rf - .017, -rs * .55, .010), V(-rf - .0135, .002, -.012), V(-rf - .0115, .010, -.034), V(-rf - .0100, .013, -.050)], .0122, .62, V(-1, .25, 0));
  } else {
    const alz = coppa ? .010 : .021, b = V(rs * .2, alz - .010, rf + .018); B.palla(b.clone().add(V(.004, -.010, .006)), V(.0165, 0, .004), V(0, .024, .004), V(-.006, .010, .017), CUOIO);
    const x = -rs - .0118; B.dito([b.clone().add(V(.006, -.008, .010)), V(-rs * .55 - .004, alz + .004, rf + .0125), V(x - .001, alz + .010, rf * .35), V(x - .001, alz + .011, -rf * .45), V(x + .001, alz + .008, -rf - .008)], .0122, .62, V(-1, .35, .1));
  }
  // il cinturino del polso con la fibbia
  { const C = W.clone().addScaledVector(dir, -.004), z = dir; B.pelle([-.008, -.007, .007, .008].map((q, i) => ({ c: C.clone().addScaledVector(z, q), u: largo.clone().multiplyScalar(i % 3 ? .0295 : .027), v: spesso.clone().multiplyScalar(i % 3 ? .0235 : .021), col: CUOIO2, q: 2.2 })), 16, false); const f = C.clone().addScaledVector(spesso, .0238); B.pelle([-.009, .009].map(q => ({ c: f.clone().addScaledVector(largo, q), u: dir.clone().multiplyScalar(.0085), v: spesso.clone().multiplyScalar(.0022), col: FERRO, q: 5 })), 8); }
  const mano = B.fine(); let indice = null, perno = null;
  if (tipo === 'grilletto') {   // l'indice: fuori dalla guardia, poi dentro sul grilletto
    const K = nocche[0], G = V(...(opz.grill || [0, .036, -.052])), I = sacco(); perno = K.clone(); const fx = Math.max(rs + .010, .021), pt = [K, V(fx + .004, K.y * .55 + G.y * .45, K.z * .5 + G.z * .5 + .003), V(fx - .001, G.y + .001, G.z + .006), V(.0065, G.y, G.z - .0075), V(-.007, G.y - .0005, G.z - .0065)].map(q => q.clone().sub(K)); I.dito(pt, .0100, .58, V(1, .15, -.2)); I.palla(V(.008, 0, .001), V(0, .0088, 0), V(.0045, 0, 0), V(0, 0, .0105), CUOIO2, 8); indice = I.fine();
  }
  const f = { mano, indice, perno, W, dir }; forme.set(k, f); return f;
}

/* ---- la manica: lunga 1 lungo y, coi segni delle pieghe ---- */
let MAN = null;
function maniche() {
  if (MAN) return MAN; const fa = (L, n) => { const B = sacco(); const an = L.map(([y, r, col, pie = 0]) => ({ c: V(0, y, 0), u: V(r, 0, 0), v: V(0, 0, r * .92), col, f: t => 1 + pie * Math.sin(t * 2 + y * 17) * .5 + pie * Math.sin(t * 3 - y * 29) * .4 })); B.pelle(an, n, false); return B.fine(); };
  const pieghe = (y0, y1, r0, r1, n, amp) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), y = y0 + (y1 - y0) * t, o = Math.sin(t * n * 1.75) * .3 + Math.sin(t * 23 + 1.3) * .45 + Math.sin(t * 9.1) * .45; return [y, (r0 + (r1 - r0) * t) * (1 + amp * o), LANA.map((q, j) => q + (LANA2[j] - q) * Math.max(0, Math.min(1, -o))), .075]; });
  MAN = {
    avambraccio: fa([[-.02, .0275, ROSSO], [.0, .0315, ROSSO], [.045, .0325, ROSSO], [.05, .030, LANA2], [.055, .0395, LANA2], [.06, .0425, LANA], [.115, .0435, LANA], [.12, .0405, LANA2], [.135, .0410, LANA], ...pieghe(.16, 1, .0415, .0575, 24, .038)], 20),
    omero: fa([...pieghe(0, 1, .060, .080, 14, .03)], 18), gomito: (() => { const B = sacco(); B.palla(V(), V(.0605, 0, 0), V(0, 0, .0585), V(0, .0600, 0), LANA, 16); return B.fine(); })()
  }; return MAN;
}

const Y = V(0, 1, 0), s = V(), w = V(), e = V(), d = V(), pol = V(), q0 = new T.Quaternion(), q1 = new T.Quaternion();
export function presaArma(parent, x, y, z, tipo = 'stretta', lato = 1, _materiale, opz = {}) {
  const M = pelleGuanto(), f = forma(tipo, opz), man = maniche(), sinistra = tipo === 'appoggio' ? lato > 0 : lato < 0, g = new T.Group(); g.position.set(x, y, z); g.scale.x = lato; parent.add(g); g.name = 'impugnatura in prima persona';
  const mano = new T.Mesh(f.mano, M); g.add(mano); let indice = null; if (f.indice) { indice = new T.Mesh(f.indice, M); indice.position.copy(f.perno); g.add(indice); }
  const av = new T.Mesh(man.avambraccio, M), om = new T.Mesh(man.omero, M), go = new T.Mesh(man.gomito, M); g.add(av, om, go);
  /* due ossa: la spalla sta nel corpo, il gomito in basso e in fuori. Se l'arma e' lontana il braccio si allunga un po' e basta */
  const BA = .30, BB = .275, k = sinistra ? -1 : 1, dirP = f.dir.clone().negate();
  g.userData.segui = camera => {
    s.set(k * .215, -.30, .10); camera.localToWorld(s); g.worldToLocal(s); w.copy(f.W); d.subVectors(s, w); const L = Math.max(.05, d.length()), al = Math.max(1, L / ((BA + BB) * .985)), a = BB * al, b = BA * al; d.divideScalar(L);
    pol.set(k * .75, -1.25, .25); camera.localToWorld(pol); e.set(0, 0, 0); camera.localToWorld(e); g.worldToLocal(pol); g.worldToLocal(e); pol.sub(e); pol.addScaledVector(d, -pol.dot(d)).normalize();
    const c = Math.max(-1, Math.min(1, (a * a + L * L - b * b) / (2 * a * L))), h = Math.sqrt(1 - c * c); e.copy(w).addScaledVector(d, a * c).addScaledVector(pol, a * h);
    // l'avambraccio parte dal polso; il primo tratto segue la mano
    d.subVectors(e, w); av.position.copy(w).addScaledVector(dirP, .002); av.scale.set(1, d.length(), 1); q0.setFromUnitVectors(Y, d.normalize()); av.quaternion.copy(q0); go.position.copy(e); d.subVectors(s, e); om.position.copy(e); om.scale.set(1, d.length(), 1); om.quaternion.copy(q1.setFromUnitVectors(Y, d.normalize()));
  };
  g.userData.premi = t => { if (indice) { indice.rotation.y = .10 * t; indice.position.z = f.perno.z + .003 * t; } };
  return g;
}
