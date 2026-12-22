import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Una geometria per il palmo e le dita piegate attorno al calcio.
// L'indice rimane separato e segue il grilletto.
const forme = new Map();
const cuoio = new T.MeshStandardMaterial({color:0x493835,roughness:.72});
const stoffa = new T.MeshStandardMaterial({color:0x242631,roughness:.9});
const bordo = new T.MeshStandardMaterial({color:0x823822,roughness:.6});
function segmento(a,b,r,s=r){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A);
  const ge=new T.CylinderGeometry(s,r,v.length(),10);
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
  const c=A.lerp(B,.5);
  return ge.applyQuaternion(q).translate(c.x,c.y,c.z);
}
function forma(tipo){
  if(forme.has(tipo))return forme.get(tipo);
  const imp=tipo==='grilletto', parti=[];
  const base=(x,y,z,rx,ry,rz)=>parti.push(new T.SphereGeometry(1,14,9).scale(rx,ry,rz).translate(x,y,z));
  base(.024,-.003,.009,.019,.045,.036);
  base(.009,-.013,.032,.029,.037,.021);
  const tubo=(p,r)=>new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v=>new T.Vector3(...v))),12,r,7,false);
  for(let i=imp?1:0;i<4;i++){
    const y=.031-i*.020, d=.032-(i===3?.005:0),r=.0104-i*.0005;
    parti.push(tubo([[.029,y,.006],[.025,y,-.021],[.011,y,-d],[-.016,y,-d+.002],[-.024,y,-.008]],r));
    base(-.024,y,-.008,r,r,r);base(.029,y,-.012,r*1.3,r,r*1.2);
  }
  parti.push(tubo([[.012,.003,.035],[-.017,.02,.031],[-.029,.025,.01],[-.028,.018,-.012]],.012));
  base(-.028,.018,-.012,.012,.012,.012);
  const f={palmo:mergeGeometries(parti),
    indice:tubo([[.028,.031,.003],[.029,.034,-.025],[.019,.034,-.052],[.002,.033,-.059]],.0095),
    manica:segmento([0,0,0],[0,1,0],.035,.061),
    polso:segmento([0,0,0],[0,.029,0],.036,.039)};
  forme.set(tipo,f);return f;
}
export function presaArma(parent,x,y,z,tipo='stretta',lato=1,materiale=cuoio){
  const g=new T.Group(),f=forma(tipo);g.position.set(x,y,z);g.scale.x=lato;parent.add(g);
  g.name='impugnatura in prima persona';
  g.add(new T.Mesh(f.palmo,materiale),new T.Mesh(f.manica,stoffa),new T.Mesh(f.polso,bordo));
  const [,manica,polso]=g.children;
  manica.position.set(.009,-.013,.029); polso.position.copy(manica.position);
  const asse=new T.Vector3(0,1,0), gomito=new T.Vector3();
  // Il tessuto segue il polso ma il gomito resta al fianco durante il fendente.
  g.userData.segui=camera=>{
    gomito.set(lato*.34,-.53,-.035);
    camera.localToWorld(gomito);g.worldToLocal(gomito).sub(manica.position);
    manica.scale.y=gomito.length();
    manica.quaternion.setFromUnitVectors(asse,gomito.normalize());
    polso.quaternion.copy(manica.quaternion);
  };
  const indice=new T.Mesh(f.indice,materiale);
  if(tipo==='grilletto')g.add(indice);
  g.userData.premi=k=>{indice.rotation.y=-.14*k; indice.position.z=.006*k;};
  return g;
}
