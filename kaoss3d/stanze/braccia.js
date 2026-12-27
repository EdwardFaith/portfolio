/* =========================================================
   LE BRACCIA DEL FANCIULLO — due braccia vere, con le ossa: il polso, il pollice, quattro dita da tre falangi.
   Il modello e' mani/braccia.bin (scolpito da mani/scolpisci-braccia.mjs): e' il destro; il sinistro e' lo stesso
   allo specchio, percio' qui sotto si ragiona sempre «come se fosse il destro»: x positiva = in fuori.

   Una posa della mano e' fatta di: p  dove sta il pugno (metri, davanti agli occhi: x in fuori, y in su, z negativa = avanti)
                                    a  da che parte punta quello che stringe (la punta esce dalla parte del pollice)
                                    f  da che parte vanno le nocche (il verso dell'avambraccio)
                                    m  le dita: il nome di una MANO qui sotto
   Le mosse (MOSSE) sono pose una dopo l'altra, col tempo. Sopra ci va quello che si somma sempre: il respiro, il passo,
   il ritardo quando giri la testa, il colpo quando atterri o ti fai male, il tremito quando lui e' vicino.
   ========================================================= */
import * as T from 'three';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { sin, cos, min, max, abs, PI, exp } = Math, lim = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, dolce = t => t * t * (3 - 2 * t);

/* ---- le dita: per ognuna [nocca, falange, falangina, quanto si allarga]; il pollice [chiude, attraversa, gira, falange, punta] ---- */
const D4 = (a, b, c, s = 0, sc = 0) => [0, 1, 2, 3].map(i => [a + sc * (i - 1.5), b, c, s * (1.5 - i) * .11]);
export const MANO = {
  riposo: { d: [[.35, .50, .30, .02], [.42, .56, .32, 0], [.48, .60, .34, 0], [.52, .62, .34, -.02]], p: [0, 0, 0, .15, .20] },
  aperta: { d: D4(.02, .12, .08, 1.3), p: [-.35, -.28, 0, -.10, -.10] },
  tesa: { d: D4(-.12, .22, .16, 1.0), p: [-.25, -.30, 0, .05, .10] },
  pugno: { d: [[1.02, 1.62, .92, .02], [1.10, 1.66, .95, 0], [1.16, 1.66, .95, -.02], [1.22, 1.62, .92, -.05]], p: [.30, .42, .10, .62, .70] },
  manico: { d: [[.86, 1.38, .80, .02], [.96, 1.48, .82, 0], [1.04, 1.50, .84, -.02], [1.12, 1.46, .84, -.05]], p: [.20, .34, .10, .42, .55] },
  corda: { d: [[.98, 1.55, .86, 0], [1.06, 1.60, .9, 0], [1.12, 1.60, .9, 0], [1.18, 1.56, .9, 0]], p: [.32, .36, .10, .50, .30] },
  palla: { d: D4(.40, .62, .46, 1.1), p: [.10, -.05, 0, .30, .35] },
  bordo: { d: D4(.10, .95, .70, .7), p: [-.15, -.10, 0, .10, .20] },
  grilletto: { d: [[.52, .92, .50, .03], [1.0, 1.48, .84, 0], [1.08, 1.50, .85, -.02], [1.14, 1.46, .84, -.05]], p: [.18, .30, .08, .40, .45] },
  coppa: { d: [[.62, 1.02, .55, 0], [.70, 1.08, .58, 0], [.76, 1.10, .58, 0], [.80, 1.06, .56, 0]], p: [.05, .10, 0, .10, .05] },
  sotto: { d: [[.50, .86, .60, .04], [.56, .92, .62, 0], [.62, .94, .62, 0], [.66, .90, .60, -.04]], p: [-.10, -.15, 0, .18, .20] },
  pizzico: { d: [[.78, .92, .55, -.02], [.86, 1.0, .6, 0], [1.0, 1.3, .8, 0], [1.05, 1.35, .8, 0]], p: [.32, .30, .05, .30, .35] }
};
const piatta = m => [...m.d.flat(), ...m.p];
const PIATTE = Object.fromEntries(Object.entries(MANO).map(([k, m]) => [k, piatta(m)]));

/* ---- la pelle ---- */
let MAT = null; export const forteP = { value: 1 }, sangueP = { value: 0 };   // quanta luce si fanno da sole · quanto sono sporche di sangue (i pugni, mischia.js)
export function materiaPelle() {
  if (MAT) return MAT; MAT = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0 });
  MAT.onBeforeCompile = s => {
    s.uniforms.uLuce = forteP; s.uniforms.uSangue = sangueP;
    s.vertexShader = 'attribute float tipo;varying float vTipo;varying vec3 vLoc;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc=position;vTipo=tipo;');
    s.fragmentShader = `varying float vTipo;varying vec3 vLoc;uniform float uLuce,uSangue;float hG(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float nG(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hG(i),hG(i+vec3(1,0,0)),f.x),mix(hG(i+vec3(0,1,0)),hG(i+vec3(1,1,0)),f.x),f.y),mix(mix(hG(i+vec3(0,0,1)),hG(i+vec3(1,0,1)),f.x),mix(hG(i+vec3(0,1,1)),hG(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float lana=0.,benda=0.,carne=0.,unghia=0.,grana=0.;\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      lana=1.-smoothstep(.10,.20,vTipo);unghia=smoothstep(.88,.97,vTipo);benda=smoothstep(.18,.30,vTipo)*(1.-smoothstep(.42,.60,vTipo));carne=max(0.,1.-lana-benda-unghia);
      grana=nG(vLoc*900.)*.55+nG(vLoc*300.)*.45;float trama=.5+.5*sin(vLoc.z*5200.)*sin((vLoc.x+vLoc.y)*5200.);
      diffuseColor.rgb*=mix(.74,.56,carne);diffuseColor.rgb*=mix(1.,.80+.36*grana,carne)*mix(1.,.72+.5*trama*grana+.12,benda)*mix(1.,.55+.9*nG(vLoc*vec3(700.,700.,260.)),lana);
      if(uSangue>.01){float sg=smoothstep(.62-.40*uSangue,.80-.30*uSangue,nG(vLoc*46.)*.6+nG(vLoc*140.)*.4+.25*smoothstep(-.03,-.11,vLoc.z))*uSangue*(1.-lana);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.006,.005),sg*.92);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.50+.22*grana,.92,max(lana,benda)),.24,unghia);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {float fr=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.08,.96,.88)*.085*uLuce+carne*diffuseColor.r*vec3(.085,.014,.006)*pow(fr,1.5)+(diffuseColor.rgb*.30+.004)*pow(fr,3.);}`)
      .replace('#include <opaque_fragment>', `{float L=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));outgoingLight/=1.+max(0.,L-.20)*2.1;}\n#include <opaque_fragment>`);
  }; MAT.customProgramCacheKey = () => 'braccia-ossa2'; MAT.userData.opaco = true;   // niente riflessi del museo: la pelle diventava verde
  return MAT;
}

/* ---- il modello, una volta sola ---- */
let FILE = null; const scarica = () => FILE ||= fetch(new URL('../mani/braccia.bin?v=1', import.meta.url)).then(r => { if (!r.ok) throw new Error('braccia: ' + r.status); return r.arrayBuffer(); }).then(b => {
  const h = new DataView(b).getUint32(0, true), Q = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h))), n = Q.n, G = new T.BufferGeometry(); let o = 4 + h;
  const P = new Int16Array(b, o, n * 4), p = new Float32Array(n * 3); o += n * 8; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = P[i * 4 + k] / 32767 * Q.scala;
  const N = new Int8Array(b, o, n * 4); o += n * 4; const C = new Uint8Array(b, o, n * 4), c = new Float32Array(n * 3), t = new Float32Array(n); o += n * 4; for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) c[i * 3 + k] = (C[i * 4 + k] / 255) ** 2; t[i] = C[i * 4 + 3] / 255; }
  const I = new Uint8Array(b, o, n * 4); o += n * 4; const W = new Uint8Array(b, o, n * 4); o += n * 4;
  G.setAttribute('position', new T.BufferAttribute(p, 3)); G.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(N, 4), 3, 0, true)); G.setAttribute('color', new T.BufferAttribute(c, 3)); G.setAttribute('tipo', new T.BufferAttribute(t, 1));
  G.setAttribute('skinIndex', new T.BufferAttribute(I, 4)); G.setAttribute('skinWeight', new T.BufferAttribute(W, 4, true)); G.setIndex(new T.BufferAttribute(new Uint16Array(b, o, Q.i), 1)); G.computeBoundingSphere(); return { G, Q };
}).catch(e => { FILE = null; console.warn(e.message); return null; });

const PRESA = V(-.004, -.0275, -.0800);   // il centro del pugno, visto dal polso
export const SPALLA = V(.190, -.550, -.070), POLO = V(.35, -1, .12), LA = .285, LB = .290;
const bx = V(), by = V(), bz = V(), m4 = new T.Matrix4(), q0 = new T.Quaternion(), s = V(), d = V(), e = V(), pol = V(), w = V();
/* la mano da due versi: a = dove punta la cosa stretta (dalla parte del pollice, -x), f = dove vanno le nocche (-z) */
export function verso(a, f, q = new T.Quaternion()) { bx.copy(a).normalize().negate(); bz.copy(f).negate(); bz.addScaledVector(bx, -bz.dot(bx)).normalize(); by.crossVectors(bz, bx); return q.setFromRotationMatrix(m4.makeBasis(bx, by, bz)); }

/* ---- un braccio ---- */
export function creaBraccio(lato = 1, { spalla = SPALLA, polo = POLO } = {}) {
  const g = new T.Group(); g.scale.x = lato; g.name = 'braccio'; const os = Array.from({ length: 17 }, () => new T.Bone()), [av, ma] = os; g.add(av, ma);
  const presa = new T.Group(); presa.position.copy(PRESA); ma.add(presa);   // qui si attaccano le cose: x negativa = la punta
  let mesh = null, polB = null;
  const dita = new Float32Array(21), polso = V(), quat = new T.Quaternion();
  const pronto = scarica().then(R => {
    if (!R) return; const { G, Q } = R, K = Q.piega;
    Q.dita.forEach((D, i) => { const [a, b, c] = [5 + i * 3, 6 + i * 3, 7 + i * 3].map(j => os[j]); a.rotation.order = 'YXZ'; ma.add(a); a.add(b); b.add(c); a.position.set(...D.k); b.position.set(0, 0, -D.l[0]); c.position.set(0, 0, -D.l[1]); a.userData.y = D.y; a.rotation.set(-K[0], D.y, 0); b.rotation.x = -K[1]; c.rotation.x = -K[2]; });
    const p = Q.pollice.p.map(v => V(...v)), B = [0, 1, 2].map(i => { const z = p[i].clone().sub(p[i + 1]).normalize(), y = V(...Q.pollice.su[i]), x = V().crossVectors(y, z).normalize(); y.crossVectors(z, x); return new T.Matrix4().makeBasis(x, y, z).setPosition(p[i]); });
    let padre = ma, inv = new T.Matrix4(); polB = [2, 3, 4].map((j, i) => { const b = os[j]; padre.add(b); inv.multiply(B[i]).decompose(b.position, b.quaternion, b.scale); inv = B[i].clone().invert(); padre = b; return b.quaternion.clone(); });
    ma.position.set(0, 0, 0); ma.quaternion.identity(); av.position.set(0, 0, 0); av.quaternion.identity(); const sc = g.scale.x; g.scale.x = 1; const gp = g.parent, gm = g.matrixWorld.clone(); g.matrixAutoUpdate = true; g.parent = null; g.position.set(0, 0, 0); g.updateMatrixWorld(true);
    mesh = new T.SkinnedMesh(G, materiaPelle()); mesh.frustumCulled = false; mesh.renderOrder = 10; mesh.raycast = () => { }; g.add(mesh); mesh.updateMatrixWorld(true); const sk = new T.Skeleton(os); mesh.bind(sk); g.scale.x = sc; g.parent = gp; g.matrixWorld.copy(gm); metti();
  });
  const eu = new T.Euler(), qe = new T.Quaternion();
  function metti() {   // le dita al loro posto
    if (!polB) return; for (let i = 0; i < 4; i++) { const a = os[5 + i * 3], k = i * 4; a.rotation.x = -dita[k]; a.rotation.y = a.userData.y + dita[k + 3]; os[6 + i * 3].rotation.x = -dita[k + 1]; os[7 + i * 3].rotation.x = -dita[k + 2]; }
    os[2].quaternion.copy(polB[0]).multiply(qe.setFromEuler(eu.set(-dita[16], dita[17], dita[18]))); os[3].quaternion.copy(polB[1]).multiply(qe.setFromEuler(eu.set(-dita[19], 0, 0))); os[4].quaternion.copy(polB[2]).multiply(qe.setFromEuler(eu.set(-dita[20], 0, 0)));
  }
  /* pugno: dove sta il centro della presa · q: come e' girata la mano */
  function aggiorna(pugno, q, D) {
    dita.set(D); metti(); quat.copy(q); polso.copy(PRESA).applyQuaternion(q).negate().add(pugno); ma.position.copy(polso); ma.quaternion.copy(q); av.position.copy(polso);
    // due ossa: la spalla nel corpo, il gomito in basso e in fuori. Se e' troppo lontano la spalla si sporge
    s.copy(spalla); d.subVectors(s, polso); let L = d.length(); const M = (LA + LB) * .985; if (L > M) { s.copy(polso).addScaledVector(d, M / L); d.subVectors(s, polso); L = M; } d.divideScalar(L || 1); pol.copy(polo).addScaledVector(d, -polo.dot(d)).normalize(); const c = lim((LA * LA + L * L - LB * LB) / (2 * LA * L), -1, 1); e.copy(d).multiplyScalar(c).addScaledVector(pol, Math.sqrt(1 - c * c));
    // il polso non si spezza: se l'avambraccio va troppo di traverso rispetto alla mano, la segue
    w.set(0, 0, 1).applyQuaternion(q); const an = e.angleTo(w); if (an > 1.05) e.lerp(w, (an - 1.05) / an).normalize(); if (e.y > -.22) { e.y = -.22; e.normalize(); }   // e il gomito non sale mai sopra la mano
    bz.copy(e).normalize(); bx.set(1, 0, 0).applyQuaternion(q).addScaledVector(pol, .0); bx.addScaledVector(bz, -bx.dot(bz)).normalize(); by.crossVectors(bz, bx); av.quaternion.setFromRotationMatrix(m4.makeBasis(bx, by, bz));
  }
  /* se si sa dove sta il polso e non il pugno (mischia.js) */
  const daPolso = (w0, q, D) => aggiorna(pg.copy(PRESA).applyQuaternion(q).add(w0), q, D), pg = V();
  return { g, presa, pronto, aggiorna, daPolso, os, get mesh() { return mesh; } };
}
export { V as vet, PIATTE, dolce, lim };

/* =========================================================
   LE MANI IN SCENA — tutte e due, con quello che tengono, e le mosse.
   ========================================================= */
/* a riposo */
const RIPOSO = {
  D: { p: [.180, -.155, -.540], a: [-.46, .54, -.70], f: [-.25, .66, -.71], m: 'manico' },      // lo stuzzicadenti, puntato avanti e in dentro
  S: { p: [.185, -.168, -.520], a: [-.22, .86, -.46], f: [-.28, .62, -.73], m: 'manico' }       // l'amo
};
const CORSA = { D: { p: [.195, -.200, -.470], a: [-.70, .56, -.44], f: [-.22, .72, -.66], m: 'pugno' }, S: { p: [.200, -.212, -.455], a: [-.52, .80, -.30], f: [-.22, .70, -.68], m: 'pugno' } };
/* le mosse: t in secondi. L'ultima posa e' sempre il riposo (null) */
const MOSSE = {
  affondo: { D: [[.085, { p: [.225, -.150, -.420], a: [-.22, .16, -.96], f: [-.28, .60, -.75], m: 'pugno' }], [.165, { p: [.035, -.105, -.690], a: [-.05, .10, -1], f: [-.14, .62, -.77], m: 'pugno' }], [.235, { p: [.028, -.112, -.705], a: [-.06, .06, -1], f: [-.14, .62, -.77], m: 'pugno' }], [.430, null]], S: [[.12, { p: [.215, -.205, -.450], a: [-.30, .86, -.40], f: [-.26, .64, -.72], m: 'pugno' }], [.40, null]], colpisce: .13 },
  taglio: { D: [[.090, { p: [.270, -.050, -.470], a: [.48, .80, -.36], f: [-.14, .72, -.68], m: 'pugno' }], [.175, { p: [.045, -.125, -.620], a: [-.62, .30, -.72], f: [-.30, .74, -.60], m: 'pugno' }], [.250, { p: [-.085, -.185, -.540], a: [-.93, -.05, -.36], f: [-.34, .74, -.58], m: 'pugno' }], [.450, null]], S: [[.14, { p: [.225, -.215, -.440], a: [-.18, .88, -.42], f: [-.26, .64, -.72], m: 'pugno' }], [.42, null]], colpisce: .14 },
  rovescio: { D: [[.090, { p: [-.060, -.110, -.500], a: [-.86, .46, -.22], f: [-.42, .72, -.55], m: 'pugno' }], [.175, { p: [.110, -.095, -.620], a: [.10, .38, -.92], f: [-.26, .74, -.62], m: 'pugno' }], [.250, { p: [.285, -.120, -.520], a: [.78, .50, -.38], f: [-.12, .72, -.68], m: 'pugno' }], [.450, null]], S: [[.14, { p: [.210, -.205, -.455], a: [-.26, .88, -.38], f: [-.26, .64, -.72], m: 'pugno' }], [.42, null]], colpisce: .14 },
  /* l'amo: su dietro la spalla, giu' con tutto il braccio, e la mano si apre */
  lancia: { S: [[.100, { p: [.285, .000, -.255], a: [.10, .95, .30], f: [-.12, .80, -.55], m: 'pugno' }], [.180, { p: [.120, -.035, -.600], a: [-.10, .35, -.93], f: [-.20, .45, -.87], m: 'manico' }], [.215, { p: [.090, -.080, -.650], a: [-.12, .10, -.98], f: [-.20, .28, -.94], m: 'aperta' }], [.330, { p: [.120, -.135, -.560], a: [-.10, .10, -.98], f: [-.30, .25, -.92], m: 'tesa' }], [.450, null]], D: [[.12, { p: [.225, -.195, -.470], a: [-.36, .70, -.60], f: [-.25, .66, -.71], m: 'pugno' }], [.45, null]], evento: .185 },
  /* il gomitolo: la sinistra sparisce in tasca, torna col gomitolo, lo lancia da sotto */
  gomitolo: { S: [[.090, { p: [.250, -.480, -.300], a: [-.20, .80, -.50], f: [-.20, -.30, -.93], m: 'aperta' }], [.110, { p: [.250, -.470, -.300], a: [-.90, .10, -.40], f: [-.30, .30, -.90], m: 'palla' }], [.230, { p: [.200, -.115, -.420], a: [-.75, .30, .55], f: [.10, .92, -.36], m: 'palla' }], [.300, { p: [.095, -.060, -.590], a: [-.90, .20, -.36], f: [-.25, .75, -.60], m: 'palla' }], [.340, { p: [.070, -.120, -.650], a: [-.93, .05, -.36], f: [-.25, .10, -.96], m: 'aperta' }], [.460, { p: [.200, -.420, -.340], a: [-.50, .70, -.50], f: [-.20, -.10, -.96], m: 'riposo' }], [.640, null]], evento: .305 },
  /* su' un bordo: le due mani lo afferrano, spingono, si torna in piedi */
  sale: { S: [[.10, { p: [.165, .015, -.430], a: [-1, .05, -.06], f: [-.06, .35, -.93], m: 'bordo' }], [.24, { p: [.175, -.120, -.420], a: [-1, .02, -.10], f: [-.10, .10, -.99], m: 'bordo' }], [.42, { p: [.205, -.330, -.330], a: [-1, 0, -.18], f: [-.16, -.25, -.95], m: 'tesa' }], [.66, null]], D: [[.10, { p: [.170, -.005, -.440], a: [-.96, .16, -.22], f: [-.05, .35, -.93], m: 'pugno' }], [.24, { p: [.180, -.140, -.430], a: [-.97, .10, -.22], f: [-.10, .08, -.99], m: 'pugno' }], [.42, { p: [.215, -.340, -.340], a: [-.94, .10, -.30], f: [-.15, -.25, -.95], m: 'pugno' }], [.66, null]] },
  /* si china a raccogliere */
  raccoglie: { S: [[.13, { p: [.130, -.330, -.500], a: [-.95, -.05, -.30], f: [-.25, -.65, -.72], m: 'aperta' }], [.20, { p: [.120, -.345, -.500], a: [-.95, -.05, -.30], f: [-.25, -.65, -.72], m: 'pizzico' }], [.34, { p: [.205, -.250, -.330], a: [-.70, .55, -.40], f: [-.30, .10, -.95], m: 'pugno' }], [.52, null]] },
  /* ti fai male: le braccia si chiudono davanti */
  male: { S: [[.06, { p: [.120, -.085, -.430], a: [-.62, .76, .10], f: [-.42, .78, -.46], m: 'pugno' }], [.20, { p: [.140, -.120, -.450], a: [-.56, .80, 0], f: [-.40, .74, -.54], m: 'pugno' }], [.46, null]], D: [[.06, { p: [.135, -.095, -.440], a: [-.66, .72, -.10], f: [-.40, .78, -.48], m: 'pugno' }], [.20, { p: [.155, -.125, -.465], a: [-.60, .74, -.20], f: [-.38, .74, -.55], m: 'pugno' }], [.46, null]] },
  /* gira lo stuzzicadenti fra le dita, quando non succede niente */
  gioca: { D: [[.30, { p: [.165, -.125, -.500], a: [-.70, .56, -.44], f: [-.34, .70, -.62], m: 'pizzico' }], [.62, { p: [.160, -.115, -.495], a: [-.95, .12, -.28], f: [-.38, .76, -.52], m: 'pizzico' }], [.95, { p: [.165, -.120, -.500], a: [-.56, .78, -.28], f: [-.34, .70, -.62], m: 'pizzico' }], [1.35, null]] },
  prende: { D: [[.01, { p: [.260, -.480, -.260], a: [-.30, .60, -.74], f: [-.20, .60, -.77], m: 'pugno' }], [.34, null]], S: [[.01, { p: [.270, -.500, -.260], a: [-.10, .80, -.60], f: [-.20, .60, -.77], m: 'pugno' }], [.40, null]] }
};
const copia = q => ({ p: V(...q.p), a: V(...q.a).normalize(), f: V(...q.f).normalize(), d: Float32Array.from(PIATTE[q.m]) }), vuota = () => ({ p: V(), a: V(0, 1, 0), f: V(0, 0, -1), d: new Float32Array(21) });
const segui = (o, q) => { o.p.copy(q.p); o.a.copy(q.a); o.f.copy(q.f); o.d.set(q.d); return o; }, sfuma = (o, q, k) => { o.p.lerp(q.p, k); o.a.lerp(q.a, k).normalize(); o.f.lerp(q.f, k).normalize(); for (let i = 0; i < 21; i++) o.d[i] += (q.d[i] - o.d[i]) * k; return o; };
for (const k in MOSSE) for (const l of ['D', 'S']) if (MOSSE[k][l]) MOSSE[k][l] = MOSSE[k][l].map(([t, q]) => ({ t, q: q && copia(q) }));

/* una molla: insegue e rimbalza un poco */
const molla = (o, k, dt, forza = 150, freno = 15) => { o.v += (-o.x * forza - o.v * freno) * dt; o.x += o.v * dt; };

export function creaMani({ camera, spada, amo, palla }) {
  const g = new T.Group(); g.name = 'le braccia'; g.visible = false; camera.add(g);
  const cassa = new T.Group(); g.add(cassa);   // l'obiettivo: come in guerra.js, le braccia si guardano a 50 gradi
  const L = {}; for (const l of ['D', 'S']) { const b = creaBraccio(l === 'D' ? 1 : -1); cassa.add(b.g); L[l] = { b, r: copia(RIPOSO[l]), c: copia(CORSA[l]), ora: vuota(), da: vuota(), base: vuota(), tmp: vuota(), mossa: null, t: 0, segue: null, w: 0, q: new T.Quaternion(), ev: null }; segui(L[l].ora, L[l].r); }
  spada.rotation.set(0, 0, PI / 2); L.D.b.presa.add(spada); amo.rotation.set(0, 0, PI / 2); L.S.b.presa.add(amo); L.S.b.presa.add(palla); palla.position.set(0, -.030, -.004); palla.visible = false;
  const giu = { x: 0, v: 0 }, rin = { x: 0, v: 0 }, botta = { x: 0, v: 0 }; let fase = 0, moto = 0, corre = 0, yaw0 = null, pit0 = 0, gx = 0, gy = 0, aria = 0, noia = 0, ultima = 0, fermo = 0, colpi = 0, quando = -9, tempo = 0;
  const e1 = new T.Euler(), q1 = new T.Quaternion(), v1 = V(), v2 = V(), M1 = new T.Matrix4();

  function gioca(nome, poi) {
    const M = MOSSE[nome]; if (!M) return; for (const l of ['D', 'S']) if (M[l]) { const X = L[l]; if (X.ev && !poi) continue;    X.mossa = M[l]; X.nome = nome; X.t = 0; segui(X.da, X.ora); X.ev = null; }
    if (poi) { const X = M.S && nome !== 'affondo' && nome !== 'taglio' && nome !== 'rovescio' ? L.S : L.D; X.ev = { t: M.evento ?? M.colpisce ?? 0, f: poi }; } noia = 0;
  }
  /* i colpi si alternano: affondo, taglio, rovescio; se aspetti si ricomincia dall'affondo */
  function colpo(poi) { if (tempo - quando > .95) colpi = 0; quando = tempo; gioca(['affondo', 'taglio', 'rovescio'][colpi++ % 3], poi); }
  /* a che punto e' la mossa: fra due pose si passa con una curva morbida che non si ferma in mezzo (Hermite) */
  function mossa(X, dt) {
    X.t += dt; const M = X.mossa, n = M.length; if (X.ev && X.t >= X.ev.t) { const f = X.ev.f; X.ev = null; f(); if (X.mossa !== M) return; } if (X.t >= M[n - 1].t) { if (X.ev) { X.ev.f(); X.ev = null; } if (X.mossa === M) X.mossa = null; segui(X.tmp, X.base); return; }
    let i = 0; while (X.t > M[i].t) i++; const P = j => j < 0 ? X.da : M[min(n - 1, j)].q || X.base, Q = j => j < 0 ? 0 : M[min(n - 1, j)].t, a = P(i - 1), b = P(i), ta = Q(i - 1), tb = Q(i), h = tb - ta || 1e-3, u = (X.t - ta) / h, u2 = u * u, u3 = u2 * u, h1 = 2 * u3 - 3 * u2 + 1, h2 = u3 - 2 * u2 + u, h3 = -2 * u3 + 3 * u2, h4 = u3 - u2, z = P(i - 2), c = P(i + 1), da = i > 0 ? h / (tb - Q(i - 2)) : 0, db = i < n - 1 ? h / (Q(i + 1) - ta) : 0;
    for (const k of ['p', 'a', 'f']) for (const s of ['x', 'y', 'z']) X.tmp[k][s] = a[k][s] * h1 + (b[k][s] - z[k][s]) * da * h2 + b[k][s] * h3 + (c[k][s] - a[k][s]) * db * h4; X.tmp.a.normalize(); X.tmp.f.normalize(); const w = dolce(u); for (let j = 0; j < 21; j++) X.tmp.d[j] = a.d[j] + (b.d[j] - a.d[j]) * w;
  }
  /* una mano segue qualcosa (la corda, la balestra): q = posa, o null per lasciare */
  function porta(l, q) { L[l].segue = q; }
  const specchio = (l, v) => { if (l === 'S') v.x = -v.x; return v; };
  /* la posa di una mano che stringe un punto dell'arma: nodo { p, a, f } nello spazio del modello */
  function suArma(l, vm, modello, nodo, m, o = L[l].arma ||= vuota()) { M1.multiplyMatrices(vm.matrix, modello.matrix); o.p.copy(nodo.p).applyMatrix4(M1); o.a.copy(nodo.a).transformDirection(M1); o.f.copy(nodo.f).transformDirection(M1); specchio(l, o.p); specchio(l, o.a); specchio(l, o.f); o.d.set(PIATTE[m]); return o; }

  function aggiorna(dt, t, S) {
    forteP.value = 1;
    dt = min(dt, .05); tempo = t; const dy = yaw0 === null ? 0 : Math.atan2(sin(S.yaw - yaw0), cos(S.yaw - yaw0)), dp = S.pitch - pit0; yaw0 = S.yaw; pit0 = S.pitch;
    gx += (lim(dy / max(dt, .004) * .016, -.10, .10) - gx) * min(1, dt * 9); gy += (lim(dp / max(dt, .004) * .014, -.07, .07) - gy) * min(1, dt * 9); moto += ((S.vel > .25 && !S.aria ? 1 : 0) - moto) * min(1, dt * 7); corre += ((S.vel > 2.05 && !S.aria ? 1 : 0) - corre) * min(1, dt * 5); aria += ((S.aria ? 1 : 0) - aria) * min(1, dt * 8); fase += dt * (5.4 + 3.2 * corre) * (S.vel > .25 ? 1 : 0);
    molla(giu, 0, dt, 130, 13); molla(rin, 0, dt, 210, 17); molla(botta, 0, dt, 160, 12);
    noia = S.vel > .25 || S.armato || S.paura > .25 || L.D.mossa ? 0 : noia + dt; if (noia > 7) { noia = -4; gioca('gioca'); }
    const cam = camera, kL = max(1, Math.tan(cam.fov * PI / 360) / Math.tan(PI * 50 / 360)); cassa.scale.set(kL, kL, 1); const pr = min(1, cam.aspect * .92), stretto = 1 - pr;
    for (const l of ['D', 'S']) {
      const X = L[l], sg = l === 'D' ? 1 : -1, B = X.base; segui(B, X.r); if (corre > .01) sfuma(B, X.c, corre); if (S.arma && S.arma[l]) segui(B, S.arma[l]);
      if (X.mossa) mossa(X, dt); else segui(X.tmp, B);
      // la corda, il filo: la mano va dove deve, morbida
      X.w += ((X.segue && !(X.mossa && X.nome !== 'lancia') ? 1 : 0) - X.w) * min(1, dt * 14); if (X.segue) { segui(X.ult ||= vuota(), X.segue); } if (X.w > .01 && X.ult) sfuma(X.tmp, X.ult, dolce(min(1, X.w)));
      const O = X.ora; if (S.arma && S.arma[l] && !X.mossa && X.w < .02) segui(O, X.tmp); else sfuma(O, X.tmp, X.mossa ? 1 : 1 - exp(-dt * 26));
      // quello che si somma sempre
      const a = S.arma ? 0 : 1, f = fase + (l === 'D' ? 0 : PI), p = v1.copy(O.p); if (S.arma && S.arma[l] && !X.mossa) { X.b.aggiorna(p, verso(O.a, O.f, X.q), O.d); continue; }
      p.x += a * (.0045 * sin(f) * moto * (1 + corre) + sg * gx * .75) + .0014 * sin(t * 1.1 + sg); p.y += a * (-.0085 * abs(cos(f)) * moto * (1 + 1.2 * corre) + .004 * moto) + .0032 * sin(t * 1.65 + sg * .5) + gy * .8 + giu.x * .9 + aria * .030 - rin.x * .3; p.z += a * (.016 * sin(f) * moto * (1 + 2.6 * corre)) + rin.x + abs(gx) * .25 + botta.x * .5;
      if (S.paura > .15) { const k = (S.paura - .15) * .0034; p.x += k * sin(t * 47 + sg * 2); p.y += k * sin(t * 53 + sg); }
      if (S.preso) { p.x += .030 * sin(t * 13 + sg); p.y += .045 * sin(t * 17 + sg * 2) + .05; p.z += .035 * sin(t * 15 - sg); for (let i = 0; i < 16; i++) O.d[i] += .22 * sin(t * 19 + i); }
      p.x *= 1 - stretto * .62; p.y -= stretto * .045; p.z -= stretto * .10;
      e1.set(gy * 1.1 + giu.x * .8 + a * .025 * sin(fase * 2) * moto - rin.x * 2.2, sg * -gx * 1.0, sg * (-gx * .9 + a * .020 * sin(fase) * moto) + botta.x * 1.5 * sg); q1.setFromEuler(e1); verso(O.a, O.f, X.q).premultiply(q1); X.b.aggiorna(p, X.q, O.d);
    }
  }
  return {
    g, L, gioca, colpo, porta, suArma, aggiorna, specchio, amo, palla, spada, get occupata() { return L.S.mossa; },
    atterra(k = 1) { giu.v -= 1.5 * k; }, rincula(k = 1) { rin.v += 1.9 * k; }, urta(k = 1) { botta.v += 2.2 * k; }, posa: (q) => copia(q),
    /* dove sta la mano nel mondo: da li' parte il filo */
    pugno: (l, o = V()) => { L[l].b.presa.updateWorldMatrix(true, false); return o.setFromMatrixPosition(L[l].b.presa.matrixWorld); }
  };
}
