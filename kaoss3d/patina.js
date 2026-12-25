/* =========================================================
   LA PATINA: una mano di vecchio sulle stanze del museo.
   Un solo rumore da 256 pixel, fatto dal codice, passato sopra i
   materiali che ci sono gia': lo sporco a macchie, le colature sui
   muri, il nero in basso, e per terra l'umido che riflette le luci.
   Le immagini e i colori delle stanze restano quelli. Su `opere`,
   schermi, vetri e cose che si muovono non mette niente.
   ========================================================= */
import * as THREE from 'three';

let rum = null; function rumore() {
  if (rum) return rum; const n = 256, d = new Uint8Array(n * n * 4), h = (x, y, s) => { const a = Math.imul(x * 374761393 ^ y * 668265263 ^ s * 91138233, 1274126177); return ((a ^ a >>> 15) >>> 0) / 4294967296; };
  const k = (x, y, p, s) => { x = x / n * p; y = y / n * p; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (i, j) => h((i + p) % p, (j + p) % p, s); return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4; d[o] = 255 * (k(x, y, 4, 1) * .5 + k(x, y, 8, 2) * .3 + k(x, y, 16, 3) * .2); d[o + 1] = 255 * (k(x, y, 32, 4) * .5 + k(x, y, 64, 5) * .3 + k(x, y, 128, 6) * .2); d[o + 2] = 255 * k(x, y, 24, 7); d[o + 3] = 255; }
  rum = new THREE.DataTexture(d, n, n); rum.wrapS = rum.wrapT = THREE.RepeatWrapping; rum.minFilter = THREE.LinearMipmapLinearFilter; rum.magFilter = THREE.LinearFilter; rum.generateMipmaps = true; rum.anisotropy = 4; rum.needsUpdate = true; return rum;
}

/* quanto: sporco, umido per terra */
const ZONE = { cinema: [1, .85], cucina: [.7, .25], cameretta: [.7, .45], hotel: [.7, .45], mostra: [.8, .9], live: [.8, .8], ascensore: [.8, .3], sala: [.8, .35] };

export function patina(gruppo, zona, hi) {
  const q = ZONE[zona]; if (!q) return; const visti = new Set(), box = new THREE.Box3(), dim = new THREE.Vector3(); gruppo.updateMatrixWorld(true);
  gruppo.traverse(o => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.geometry) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).getSize(dim); if (Math.max(dim.x, dim.y, dim.z) < 1.7) return;
    for (const m of [].concat(o.material)) {
      if (!m || visti.has(m) || !m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.transparent || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile || m.emissiveMap || m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > .25) continue;
      visti.add(m); m.onBeforeCompile = s => {
        s.uniforms.uPaR = { value: rumore() }; s.uniforms.uPa = { value: new THREE.Vector3(q[0], q[1], gruppo.position.y) };
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPa;').replace('#include <project_vertex>', '#include <project_vertex>\nvPa=(modelMatrix*vec4(transformed,1.)).xyz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPa;uniform sampler2D uPaR;uniform vec3 uPa;float paU,paH;')
          .replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 N=normalize(cross(dFdx(vPa),dFdy(vPa))),A=abs(N);float giu=vPa.y-uPa.z,pia=step(.72,A.y);vec2 q=pia>.5?vPa.xz:A.x>A.z?vPa.zy:vPa.xy;
  vec4 a=texture2D(uPaR,q*.085),b=texture2D(uPaR,q*.61);float ma=smoothstep(.47,.72,a.r*.74+b.g*.30);
  float col=${hi ? '(1.-pia)*smoothstep(.52,.74,texture2D(uPaR,vec2(q.x*.42,q.y*.021)).b)*smoothstep(.2,.7,a.r+.12)' : '0.'};
  float bas=(1.-pia)*smoothstep(.95,.0,giu-a.r*.5);
  diffuseColor.rgb*=mix(1.,(.96+.42*b.g)*(1.-.44*ma)*(1.-.42*col)*(1.-.45*bas),uPa.x);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.08,.96,.80),ma*.5*uPa.x);
  float terra=pia*step(giu,.35);paU=terra*uPa.y*smoothstep(.50,.62,a.r+.10*(b.r-.5));diffuseColor.rgb*=1.-.42*paU;paH=b.g*.6*(1.-paU)*uPa.x; }`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.13,paU);')
          .replace('#include <normal_fragment_maps>', hi ? `#include <normal_fragment_maps>
{ vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition),g=cross(Y,normal),h=cross(normal,X);float de=dot(X,g);vec3 gr=sign(de)*(dFdx(paH)*g+dFdy(paH)*h)*.012;normal=normalize(mix(abs(de)*normal-gr,normalize(vNormal)*sign(dot(normal,normalize(vNormal)))*abs(de),paU*.85)+1e-9); }` : '#include <normal_fragment_maps>');
      };
      m.customProgramCacheKey = () => 'patina' + (hi ? 1 : 0); m.needsUpdate = true;
    }
  });
  return visti.size;
}
