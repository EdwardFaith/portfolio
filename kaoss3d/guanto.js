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

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), CUOIO = [.036, .030, .027], CUOIO2 = [.017, .015, .014], PELLE = [.42, .235, .155], UNGHIA = [.56, .37, .28], CUCITO = [.16, .12, .085], LANA = [.060, .050, .042], LANA2 = [.034, .028, .024], ROSSO = [.17, .022, .017], FERRO = [.20, .18, .15];

/* il materiale: colore sul vertice, grana fatta nello shader, un filo di luce sui bordi (le stanze sono buie) */
let MAT = null;
export function pelleGuanto() {
  if (MAT) return MAT; MAT = new T.MeshStandardMaterial({ vertexColors: true, roughness: .56, metalness: .02, side: T.DoubleSide });
  MAT.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vLoc;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc=position;');
    s.fragmentShader = `varying vec3 vLoc;float hG(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float nG(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hG(i),hG(i+vec3(1,0,0)),f.x),mix(hG(i+vec3(0,1,0)),hG(i+vec3(1,1,0)),f.x),f.y),mix(mix(hG(i+vec3(0,0,1)),hG(i+vec3(1,0,1)),f.x),mix(hG(i+vec3(0,1,1)),hG(i+vec3(1,1,1)),f.x),f.y),f.z);}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float gr=nG(vLoc*420.)*.6+nG(vLoc*130.)*.4,us=nG(vLoc*vec3(38.,9.,38.)+7.)*step(vColor.r,.0405);diffuseColor.rgb*=.62+.62*gr;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*2.1+.012,smoothstep(.62,.85,us)*.5);`)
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

/* ---- la manica: lunga 1 lungo y. Non e' un tubo: la stoffa si ammucchia sopra il polso, gira in diagonale attorno al
   braccio e si tende al gomito; nelle pieghe sta il buio (il colore si scurisce dove la stoffa rientra). Sopra il polsino
   della camicia, l'orlo del cappotto col cinturino e il bottone; a meta' una fascia di tela stretta con la corda ---- */
let MAN = null;
const BENDA = [.150, .128, .096], BENDA2 = [.074, .060, .044], CORDA = [.034, .024, .017], mescola = (a, b, k) => a.map((q, i) => q + (b[i] - q) * Math.max(0, Math.min(1, k)));
function maniche() {
  if (MAN) return MAN;
  /* una piega: cresta tonda, solco stretto. Torna 0 (solco) .. 1 (cresta) */
  const piega = u => 1 - Math.pow(Math.abs(Math.sin(u)), .55), chiude = (y, a, b) => { const t = Math.max(0, Math.min(1, (y - a) / (b - a))); return t * t * (3 - 2 * t); };
  const stoffa = (y, t, fitte) => {   // quanto rientra la stoffa in quel punto: 0 liscia, 1 in fondo al solco
    const a = piega(y * 25 + Math.sin(t + .6) * 1.25 + Math.sin(t * 2 + y * 6) * .5) * fitte, d = piega(y * 10.5 - t * .5 + Math.sin(t * 2 - y * 9) * .55) * .62, e = piega(y * 7 + t * 1.0 + 1.7) * .34; return Math.min(1, a * .75 + d + e);
  };
  const manica = (y0, y1, n, lati, raggio, fitte, amp) => { const B = sacco(), an = []; for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n, r = raggio(y), k = fitte(y); an.push({ c: V(0, y, 0), u: V(r, 0, 0), v: V(0, 0, r * .93), f: t => 1 + amp * (.42 - stoffa(y, t, k)) + .018 * Math.sin(t * 3 + y * 11), colf: t => mescola(LANA, LANA2, stoffa(y, t, k) * 1.25 - .12) }); } B.pelle(an, lati, false); return B; };
  const A = manica(.150, 1, 58, 26, y => .0390 + .0095 * chiude(y, .12, .75) + .0045 * Math.exp(-Math.pow((y - .24) * 9, 2)), y => 1.15 - .75 * chiude(y, .2, .8), .150);
  const giro = (L, n = 22, f) => A.pelle(L.map(([y, r, col, z = 0]) => ({ c: V(0, y, z), u: V(r, 0, 0), v: V(0, 0, r * .93), col, f })), n, false);
  giro([[-.03, .0268, ROSSO], [-.026, .0312, ROSSO], [.012, .0322, ROSSO], [.030, .0318, mescola(ROSSO, LANA2, .5)], [.034, .0290, LANA2]]);   // il polsino della camicia
  giro([[.030, .0330, LANA2], [.032, .0402, LANA2], [.040, .0418, LANA], [.112, .0424, LANA], [.119, .0410, LANA2], [.122, .0388, LANA2], [.128, .0402, LANA2], [.152, .0398, LANA]]);   // l'orlo del cappotto, risvoltato
  giro([[.062, .0420, CUOIO2], [.064, .0446, CUOIO2], [.092, .0448, CUOIO2], [.094, .0420, CUOIO2]]); A.palla(V(.0395, .078, .021), V(.005, 0, .009), V(0, .0088, 0), V(.004, 0, -.002), FERRO, 9);   // il cinturino, e il bottone di ferro
  for (let i = 0; i < 5; i++) { const y = .405 + i * .034, r = .0482 + .0016 * Math.sin(i * 2.3); const o = i * .9; A.pelle([-.021, -.017, .015, .020].map((q, j) => ({ c: V(0, y + q, 0), u: V(r * (j % 3 ? 1 : .955), 0, 0), v: V(0, 0, r * .93 * (j % 3 ? 1 : .955)), f: t => 1 + .012 * Math.sin(t * 5 + o * 3), colf: t => mescola(BENDA, BENDA2, (j % 3 ? 0 : 1) + .55 * Math.max(0, Math.sin(t * 2 + o * 2.1)) - .1) })), 22, false); }   // la fascia, un giro sull'altro
  giro([[.443, .0496, CORDA], [.446, .0518, CORDA], [.452, .0518, CORDA], [.455, .0496, CORDA]]); giro([[.502, .0496, CORDA], [.505, .0516, CORDA], [.511, .0516, CORDA], [.514, .0496, CORDA]]);   // la corda che la tiene
  const O = manica(0, 1, 30, 22, y => .0500 + .0150 * y, () => .55, .11), G = sacco(); G.palla(V(), V(.0512, 0, 0), V(0, 0, .0492), V(0, .0505, 0), LANA, 18);
  MAN = { avambraccio: A.fine(), omero: O.fine(), gomito: G.fine() }; return MAN;
}

/* dove nascono le braccia, visti dagli occhi (metri: x a destra, y in alto, z indietro). Quello sinistro sta piu' avanti e piu' in basso:
   cosi' l'avambraccio entra dal bordo di sotto e arriva alla canna, invece di partire dalla faccia e coprire mezzo schermo */
const SPALLA_S = [-.150, -.520, -.390], SPALLA_D = [.270, -.470, .040], POLO_S = [-.80, -1.00, .10], POLO_D = [.85, -1.10, .20];
const Y = V(0, 1, 0), s = V(), w = V(), e = V(), d = V(), pol = V(), q0 = new T.Quaternion(), q1 = new T.Quaternion();
/* il braccio dietro a una mano: f.W il polso, f.dir da che parte va la mano */
function braccio(g, M, f, sinistra) {
  const man = maniche(); const av = new T.Mesh(man.avambraccio, M), om = new T.Mesh(man.omero, M), go = new T.Mesh(man.gomito, M); g.add(av, om, go);
  /* due ossa: la spalla sta nel corpo, il gomito in basso e in fuori. Se l'arma e' lontana il braccio si allunga un po' e basta */
  const BA = .30, BB = .275, dirP = f.dir.clone().negate();
  g.userData.segui = camera => {
    s.set(...(sinistra ? SPALLA_S : SPALLA_D)); camera.localToWorld(s); g.worldToLocal(s); w.copy(f.W); d.subVectors(s, w); const L = Math.max(.05, d.length()), al = Math.max(1, L / ((BA + BB) * .985)), a = BB * al, b = BA * al; d.divideScalar(L);
    pol.set(...(sinistra ? POLO_S : POLO_D)); camera.localToWorld(pol); e.set(0, 0, 0); camera.localToWorld(e); g.worldToLocal(pol); g.worldToLocal(e); pol.sub(e); pol.addScaledVector(d, -pol.dot(d)).normalize();
    const c = Math.max(-1, Math.min(1, (a * a + L * L - b * b) / (2 * a * L))), h = Math.sqrt(1 - c * c); e.copy(w).addScaledVector(d, a * c).addScaledVector(pol, a * h);
    // l'avambraccio parte dal polso; il primo tratto segue la mano
    d.subVectors(e, w); av.position.copy(w).addScaledVector(dirP, .002); av.scale.set(1, d.length(), 1); q0.setFromUnitVectors(Y, d.normalize()); av.quaternion.copy(q0); go.position.copy(e); d.subVectors(s, e); om.position.copy(e); om.scale.set(1, d.length(), 1); om.quaternion.copy(q1.setFromUnitVectors(Y, d.normalize()));
  };
}

/* ---- le due mani sulla pistola: scolpite a parte (mani/scolpisci-mani.mjs), arrivano in un file solo.
   parte: 'destra' (impugna) | 'sinistra' (chiude davanti, e va a prendere il caricatore) ---- */
const FILE = {};
const scolpite = (file = 'pistola.bin?v=2') => FILE[file] ||= fetch(new URL('./mani/' + file, import.meta.url)).then(r => { if (!r.ok) throw new Error('mani: ' + r.status); return r.arrayBuffer(); }).then(b => {
  const h = new DataView(b).getUint32(0, true), F = {}; let o = 4 + h; const quattro = n => (n + 3) & ~3;
  for (const q of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h)))) {
    const ge = new T.BufferGeometry(), P = new Int16Array(b, o, q.n * 4), p = new Float32Array(q.n * 3); o += q.n * 8; for (let i = 0; i < q.n; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = P[i * 4 + k] / 32767 * .2;
    const N = new Int8Array(b, o, q.n * 4); o += q.n * 4; const C = new Uint8Array(b, o, q.n * 4), c = new Float32Array(q.n * 3); o += q.n * 4; for (let i = 0; i < q.n; i++) for (let k = 0; k < 3; k++) c[i * 3 + k] = (C[i * 4 + k] / 255) ** 2;
    const I = new Uint16Array(b, o, q.i); o += quattro(q.i * 2); ge.setAttribute('position', new T.BufferAttribute(p, 3)); ge.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(N, 4), 3, 0, true)); ge.setAttribute('color', new T.BufferAttribute(c, 3)); ge.setIndex(new T.BufferAttribute(I, 1)); F[q.nome] = ge;
  } return F;
}).catch(e => { delete FILE[file]; console.warn(e.message); return {}; });
const POLSI = { destra: [V(.030, -.074, .1121), V(.0005, .044, -.0828)], sinistra: [V(-.051, -.086, .1031), V(.0135, .042, -.0743)] };
export function manoPistola(parent, x, y, z, parte) {
  const M = pelleGuanto(), g = new T.Group(), sinistra = parte === 'sinistra'; g.position.set(x, y, z); parent.add(g); g.name = 'impugnatura in prima persona';
  const mano = new T.Mesh(new T.BufferGeometry(), M); mano.visible = false; g.add(mano); scolpite().then(F => { if (F[parte]) { mano.geometry = F[parte]; mano.visible = true; } });
  braccio(g, M, { W: POLSI[parte][0], dir: POLSI[parte][1].normalize() }, sinistra); g.userData.premi = () => { }; return g;
}
/* ---- LE ALTRE PRESE, scolpite anche loro (mani/prese.bin): grilletto · pugno · sotto. Nel file e' sempre una mano destra attorno a un
   manico che sale lungo y; la sinistra e' la stessa allo specchio. PRESE: il manico per cui sono nate, il polso, da che parte va la mano ---- */
const PRESE = {
  grilletto: { rs: .0185, rf: .0260, W: V(.03075, -.047, .105), dir: V(.0076, .4334, -.9012), grill: [0, .039, -.056] },
  stretta: { nome: 'pugno', rs: .0180, rf: .0190, W: V(.0315, -.042, .097), dir: V(-.0052, .4405, -.8977) },
  appoggio: { nome: 'sotto', rs: .0260, rf: .0280, W: V(.063, -.069, .068), dir: V(-.2031, .7787, -.5936) }
};
export const GRILLETTO = PRESE.grilletto.grill;
/* tipo come presaArma; opz: rx, rz del manico. La mano si allarga quel poco che serve */
export function manoArma(parent, x, y, z, tipo, lato = 1, opz = {}) {
  const M = pelleGuanto(), P = PRESE[tipo], g = new T.Group(), sotto = tipo === 'appoggio'; g.position.set(x, y, z); parent.add(g); g.name = 'impugnatura in prima persona';
  const kx = Math.max(.86, Math.min(1.22, (opz.rx ?? P.rs) / P.rs)), kz = Math.max(.86, Math.min(1.22, (opz.rz ?? P.rf) / P.rf)), m = new T.Matrix4();
  if (sotto) m.set(0, 0, -kz * lato, 0, -kx, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 1); else m.makeScale(kx * lato, 1, kz);   // sotto: il palmo guarda in su, le dita salgono dall'altra parte
  const mano = new T.Mesh(new T.BufferGeometry(), M); mano.matrixAutoUpdate = false; mano.matrix.copy(m); mano.visible = false; g.add(mano); scolpite('prese.bin?v=1').then(F => { const q = F[P.nome || tipo]; if (q) { mano.geometry = q; mano.visible = true; } });
  braccio(g, M, { W: P.W.clone().applyMatrix4(m), dir: P.dir.clone().transformDirection(m) }, sotto ? lato > 0 : lato < 0); g.userData.premi = () => { }; return g;
}
export function presaArma(parent, x, y, z, tipo = 'stretta', lato = 1, _materiale, opz = {}) {
  const M = pelleGuanto(), f = forma(tipo, opz), sinistra = tipo === 'appoggio' ? lato > 0 : lato < 0, g = new T.Group(); g.position.set(x, y, z); g.scale.x = lato; parent.add(g); g.name = 'impugnatura in prima persona';
  const mano = new T.Mesh(f.mano, M); g.add(mano); let indice = null; if (f.indice) { indice = new T.Mesh(f.indice, M); indice.position.copy(f.perno); g.add(indice); }
  braccio(g, M, f, sinistra);
  g.userData.premi = t => { if (indice) { indice.rotation.y = .10 * t; indice.position.z = f.perno.z + .003 * t; } };
  return g;
}
