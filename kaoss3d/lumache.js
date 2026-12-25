/* =========================================================
   LE LUMACHE — strisciano per terra e sui tavoli.
   Sono scolpite (lumache/scolpisci.mjs): guscio e corpo una pelle
   sola. Lente: l'onda del piede corre dalla coda alla testa, il corpo
   si allunga e si raccoglie, il guscio resta indietro di un soffio,
   le antenne cercano. Dietro lasciano una scia lucida di bava. Ognuna
   resta nel suo spazio: il pavimento, o il piano del suo tavolo.
   Da qui esce anche la pelle di quella della reception (hotel.js).
   ========================================================= */
import * as THREE from 'three';
import { rng } from '../stanza/tex.js';
import { bestia } from './bestie.js?v=2';

/* gli stessi numeri del guscio scolpito: centro, raggio, crescita, dove finisce */
const GUSCI = { piccola: [-.10, .425, .268, .172, -.42], grande: [.05, .945, .525, .172, -.46] };
const vuota = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(9), 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(new Float32Array(9), 3)); return g; };
const FORME = { piccola: vuota(), grande: vuota(), grande0: vuota() };
let arriva = null;
/* un file solo, una volta sola: le forme si riempiono quando arriva */
export const forme = () => arriva ||= fetch(new URL('./lumache/lumache.bin?v=1', import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => {
  const h = new DataView(b).getUint32(0, true); let o = 4 + h;
  for (const k of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h)))) {
    const A = new Uint16Array(b, o, k.n * 4); o += k.n * 8; const N = new Int8Array(b, o, k.n * 4); o += k.n * 4; const I = new Uint16Array(b, o, k.i); o += Math.ceil(k.i / 2) * 4;
    const G = FORME[k.nome]; if (!G) continue; const P = new Float32Array(k.n * 3), Q = new Float32Array(k.n * 3), M = new Float32Array(k.n * 3);
    for (let i = 0; i < k.n; i++) { for (let j = 0; j < 3; j++) { P[i * 3 + j] = k.lo[j] + A[i * 4 + j] / 65535 * k.gr; Q[i * 3 + j] = N[i * 4 + j] / 127; } M[i * 3] = (A[i * 4 + 3] & 255) >> 4; M[i * 3 + 1] = (A[i * 4 + 3] >> 8) / 255; M[i * 3 + 2] = N[i * 4 + 3] / 127; }
    G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); G.setAttribute('aM', new THREE.BufferAttribute(M, 3)); G.setIndex(new THREE.BufferAttribute(I, 1)); G.computeBoundingSphere(); G.computeBoundingBox();
  }
}).catch(e => { arriva = null; console.warn('le lumache non arrivano', e); });

/* la pelle: carne umida e rugosa, guscio con le fasce che seguono la spirale. carne, fascia chiara, fascia scura */
export function pelleLumaca(tipo, { carne = [.17, .135, .10], ventre = [.33, .27, .20], chiaro = [.50, .30, .13], scuro = [.085, .032, .018] } = {}) {
  const [cx, cy, r1, k, fe] = GUSCI[tipo], g = tipo === 'grande', n = a => a.map(v => v.toFixed(4)).join(',');
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .3, metalness: 0, clearcoat: g ? 1 : .8, clearcoatRoughness: .12 }), U = m.userData.U = { uOnda: { value: 0 }, uMuove: { value: 1 }, uTesta: { value: new THREE.Vector3() }, uFiato: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute vec3 aM; varying vec3 vLo,vMa; uniform float uOnda,uMuove,uFiato; uniform vec3 uTesta;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position; vLo=position; vMa=aM;
      ${g ? `float su=smoothstep(.55,2.,position.y)*step(.55,position.x+.12*position.y); transformed+=vec3(uTesta.x,uTesta.y,uTesta.z)*su*su;
      float gu=step(6.5,aM.x),carne=1.-gu; transformed+=normal*uFiato*.014*carne*(1.-su);
      transformed+=normal*.009*sin(position.x*13.-uOnda*2.2)*carne*smoothstep(.34,.05,position.y);`
      : `float gu=step(6.5,aM.x),pi=smoothstep(.22,.0,position.y);
      transformed.x+=(.030*sin(position.x*3.4-uOnda))*(1.-gu*.75)*uMuove; transformed.y+=.013*pi*(sin(position.x*15.-uOnda*3.)*.5+.5)*(1.-gu)*uMuove;
      transformed.y+=.012*sin(uOnda-.9)*gu*uMuove; transformed+=vec3(.05*sin(uOnda*.41),.018*sin(uOnda*.63),.10*sin(uOnda*.29+1.))*aM.z*aM.z;
      transformed.xz+=vec2(.05*sin(uOnda*.8+position.z*30.),.05*sin(uOnda*.67+position.z*22.))*smoothstep(.40,.74,position.y)*step(.5,aM.z);`}`);
    s.fragmentShader = `varying vec3 vLo,vMa; float hL(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float nL(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hL(i),hL(i+vec3(1,0,0)),f.x),mix(hL(i+vec3(0,1,0)),hL(i+vec3(1,1,0)),f.x),f.y),mix(mix(hL(i+vec3(0,0,1)),hL(i+vec3(1,0,1)),f.x),mix(hL(i+vec3(0,1,1)),hL(i+vec3(1,1,1)),f.x),f.y),f.z);}\n` + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      float gus=smoothstep(6.35,6.65,vMa.x),ao=vMa.y,sca=${g ? '1.' : '2.1'},n1=nL(vLo*9.*sca),n2=nL(vLo*31.*sca);
      vec2 dg=vLo.xy-vec2(${cx.toFixed(3)},${cy.toFixed(3)});float rg=length(dg),fg=atan(dg.y,dg.x),giro=(log(max(rg,.004)/${r1.toFixed(3)})/${k.toFixed(3)}+fg-(${fe.toFixed(2)}))/6.28318,w=(fract(giro+.5)-.5)*2.;
      vec3 cG=mix(vec3(${n(chiaro)}),vec3(${n(scuro)}),smoothstep(.42,1.,abs(w)));
      float fa=smoothstep(.10,.03,abs(w-.34+(n1-.5)*.05))+smoothstep(.055,.015,abs(w+.02+(n1-.5)*.03))*.8+smoothstep(.12,.04,abs(w+.42+(n1-.5)*.06));cG=mix(cG,vec3(${n(scuro)}),min(1.,fa)*.88);
      float cr=sin(fg*${g ? '118.' : '74.'}+n1*5.+w*2.);cG*=.80+.20*smoothstep(-.6,.5,cr)+.16*(n2-.5);cG=mix(cG,vec3(${n(chiaro)})*1.25,smoothstep(.62,.80,n1)*.25);
      vec3 cC=mix(vec3(${n(carne)}),vec3(${n(ventre)}),smoothstep(${g ? '.34,.03' : '.12,.01'},vLo.y)*.65+.35*smoothstep(.42,.72,n1));cC*=.62+.62*n2;cC=mix(cC,cC*vec3(.50,.42,.40),smoothstep(.52,.66,nL(vLo*vec3(5.,14.,14.)*sca)));
      diffuseColor.rgb=mix(cC,cG,gus);
      if(vMa.x>2.5&&vMa.x<3.5)diffuseColor.rgb=vec3(.006,.004,.004);else if(vMa.x>1.5&&vMa.x<2.5)diffuseColor.rgb=vec3(.62,.52,.38);else if(vMa.x>.5&&vMa.x<1.5)diffuseColor.rgb=vec3(.055,.006,.006);
      diffuseColor.rgb*=.16+.84*ao*ao;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.22+.30*n2,.26+.34*n1,gus);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {float hh=mix(nL(vLo*vec3(52.,40.,52.)*sca)*.55+n2*.45,cr*.22+n2*.25,gus);vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),R1=cross(dy,normal),R2=cross(normal,dx);float de=dot(dx,R1);vec3 gr=sign(de)*(dFdx(hh)*R1+dFdy(hh)*R2);normal=normalize(abs(de)*normal-${g ? '.0030' : '.0009'}*gr);}`);
  };
  m.customProgramCacheKey = () => 'lumaca' + tipo + n(carne) + n(chiaro); return m;
}
export function lumacaGrande(hi, mat) { forme(); const m = new THREE.Mesh(FORME[hi ? 'grande' : 'grande0'], mat); m.frustumCulled = false; return m; }

const PELLI = [{}, { carne: [.10, .095, .085], ventre: [.26, .24, .19], chiaro: [.36, .055, .032], scuro: [.055, .010, .010] }, { carne: [.15, .12, .085], ventre: [.30, .25, .17], chiaro: [.58, .44, .25], scuro: [.12, .055, .028] }];
export function snail(seed) {
  forme(); const g = new THREE.Group(), r = rng(seed), s = 0.09 + r() * 0.05;
  const body = new THREE.Mesh(FORME.piccola, pelleLumaca('piccola', PELLI[seed % PELLI.length])); body.scale.setScalar(s); body.castShadow = body.receiveShadow = true; g.add(body);
  const o = { g, body, s, onda: r() * 10, muove: 1, U: body.material.userData.U };
  bestia(g, { r: s * .75, y: s * .4, sangue: 'bava', nome: 'lumaca' });
  return o;
}

/* aree: [x0, x1, z0, z1, y] — il pavimento o il piano di un tavolo */
/* evita: rettangoli { x, z, w, d } dove le lumache non entrano (mobili, casse, porte) */
export function buildLumache(scene, areas, count = 10, evita = []) {
  const list = [], r = rng(808);
  const trailMat = new THREE.LineBasicMaterial({ color: 0xcfd8d0, transparent: true, opacity: 0.35 });
  for (let i = 0; i < count; i++) {
    const area = areas[i % areas.length];
    const sn = snail(900 + i);
    sn.area = area;
    let px, pz, tent = 0;
    do { px = area[0] + r() * (area[1] - area[0]); pz = area[2] + r() * (area[3] - area[2]); tent++; } while (tent < 20 && area[4] < 0.05 && evita.some(c => Math.abs(px - c.x) < c.w / 2 + 0.1 && Math.abs(pz - c.z) < c.d / 2 + 0.1));
    sn.g.position.set(px, area[4] + 0.002, pz);
    sn.heading = r() * Math.PI * 2; sn.speed = 0.012 + r() * 0.01; sn.phase = r() * 10;
    scene.add(sn.g);
    const pts = new Float32Array(160 * 3), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3)); geo.setDrawRange(0, 0);
    sn.trail = new THREE.Line(geo, trailMat); sn.trail.frustumCulled = false; sn.trailN = 0; sn.lastDrop = 0;
    scene.add(sn.trail);
    list.push(sn);
  }
  return (t, dt) => {
    list.forEach(sn => {
      const a = sn.area, p = sn.g.position, m = 0.06;
      // gira piano, e torna indietro dai bordi. Ogni tanto si ferma a sentire l'aria
      sn.heading += (Math.sin(t * 0.13 + sn.phase) * 0.25) * dt;
      const nx = p.x + Math.cos(sn.heading) * 0.4, nz = p.z - Math.sin(sn.heading) * 0.4;
      const dentro = a[4] < 0.05 && evita.some(c => Math.abs(nx - c.x) < c.w / 2 + 0.05 && Math.abs(nz - c.z) < c.d / 2 + 0.05);
      if (nx < a[0] + m || nx > a[1] - m || nz < a[2] + m || nz > a[3] - m || dentro) sn.heading += dt * 1.2;
      const vuole = Math.sin(t * 0.21 + sn.phase * 3) > -0.72 ? 1 : 0; sn.muove += (vuole - sn.muove) * Math.min(1, dt * 1.2);
      sn.onda += dt * (0.5 + 1.9 * sn.muove); sn.U.uOnda.value = sn.onda; sn.U.uMuove.value = sn.muove;
      const v = sn.speed * (0.55 + 0.75 * (0.5 + 0.5 * Math.sin(sn.onda))) * sn.muove;   // avanza quando l'onda arriva davanti
      p.x += Math.cos(sn.heading) * v * dt; p.z -= Math.sin(sn.heading) * v * dt;
      sn.g.rotation.y = sn.heading;
      // la bava
      if (t - sn.lastDrop > 0.6 && sn.muove > .3) {
        sn.lastDrop = t;
        const arr = sn.trail.geometry.attributes.position.array;
        if (sn.trailN >= 160) { arr.copyWithin(0, 3); sn.trailN = 159; }
        arr[sn.trailN * 3] = p.x; arr[sn.trailN * 3 + 1] = p.y + 0.002; arr[sn.trailN * 3 + 2] = p.z;
        sn.trailN++;
        sn.trail.geometry.setDrawRange(0, sn.trailN); sn.trail.geometry.attributes.position.needsUpdate = true;
      }
    });
  };
}
