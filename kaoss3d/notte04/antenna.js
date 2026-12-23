/* NOTTE 04 · I RIPETITORI (cinque uguali, un disegno solo) e gli altri pezzi ripetuti: li usano la citta'
   (notte.js) e il corridoio del bunker, che la citta' la guarda dal vetro (bunker-corridoio.js) */
import * as T from 'three';

export function creaIstanze(g, L) {
  const dorme = L.mat('ripetitori', /* glsl */`attribute vec4 aC; varying vec3 vP,vN; varying vec4 vC; varying vec2 vI; void main(){vec4 p=instanceMatrix*vec4(position,1.);vP=p.xyz;vN=mat3(instanceMatrix)*normal;vC=aC;vI=instanceColor.rg;gl_Position=projectionMatrix*modelViewMatrix*p;}`, /* glsl */`varying vec3 vP,vN; varying vec4 vC; varying vec2 vI;
    void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);vec3 c=vC.rgb*vC.rgb*(neon(vP,n)+cielo(n)*1.5)*1.4;float w=malato(vP.xz);float o=.65+.35*sin(uT*4.-vP.y*1.7);vec3 k=vI.y>.5?vec3(1.6,.9,.3):mix(vec3(.25,1.35,1.5),vec3(1.9,.10,.05),w);c+=k*vC.a*3.*o;c+=(luceQui(vP.xz+n.xz*2.).rgb+.05)*pw(1.-max(0.,-dot(V,n)),3.)*.5;gl_FragColor=vec4(aria(c,vP),1.);}`);
  const istanze = (pezzi, posti, tipo) => { const p = [], n = [], c = []; for (const [geo, x, y, z, col, em] of pezzi) { const q = geo.index ? geo.toNonIndexed() : geo; q.translate(x, y, z); p.push(...q.attributes.position.array); n.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) c.push(col[0] / 255, col[1] / 255, col[2] / 255, em); } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G.setAttribute('aC', new T.Float32BufferAttribute(c, 4)); const m = new T.InstancedMesh(G, dorme, posti.length), M = new T.Matrix4(); posti.forEach((q, i) => { m.setMatrixAt(i, M.makeTranslation(q.x, q.y, q.z)); m.setColorAt(i, new T.Color(0, tipo, 0)); }); m.frustumCulled = false; m.raycast = () => { }; m.layers.enable(1); g.add(m); return m; };
  return istanze;
}
export function creaAntenne(istanze, posti) {
  const A1 = [70, 74, 84], S1 = [34, 36, 44], z = [255, 255, 255], B = (w, h, d) => new T.BoxGeometry(w, h, d), pz = [[new T.CylinderGeometry(.75, 1.1, .7, 8), 0, .35, 0, A1, 0], [new T.CylinderGeometry(.16, .34, 8.4, 6), 0, 4.6, 0, S1, 0], [new T.TorusGeometry(1.5, .12, 6, 24).rotateX(1.57), 0, 5.2, 0, z, .8], [new T.TorusGeometry(1.05, .09, 6, 20).rotateX(1.57), 0, 6.7, 0, z, .8], [new T.SphereGeometry(.62, 14, 10), 0, 9.2, 0, z, .55], [new T.TorusGeometry(.95, .07, 6, 24), 0, 9.2, 0, A1, 0], [B(.7, .5, .1), 0, 1.25, .62, z, .5]]; for (let i = 0; i < 4; i++) { const a = i * 1.5708; pz.push([B(.12, 5, .12), Math.cos(a) * .62, 2.9, Math.sin(a) * .62, A1, 0], [B(.05, 3.4, .05), Math.cos(a) * .72, 2.7, Math.sin(a) * .72, z, .7]); }
  return istanze(pz, posti, 0);
}
