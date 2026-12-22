import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Una geometria per il palmo e le dita piegate attorno al calcio.
// L'indice rimane separato e segue il grilletto.
const forme = new Map();
const cuoio = new T.MeshStandardMaterial({color:0x493835,roughness:.72});
const stoffa = new T.MeshStandardMaterial({color:0x242631,roughness:.9});
const bordo = new T.MeshStandardMaterial({color:0x823822,roughness:.6});
function profilo(p){
  return new T.LatheGeometry(p.map(([r,y])=>new T.Vector2(r,y)),12);
}
function culla(parti,base,tubo){
  base(-.012,-.041,.009,.035,.017,.05);
  base(-.033,-.034,.016,.018,.024,.042);
  for(let i=0;i<4;i++){
    const z=(i-1.5)*.021, x=.032-i*.001, y=.01-i*.004, r=.0108-i*.0005;
    parti.push(tubo([[-.022,-.042,z],[.011,-.038,z],[x,-.029,z],[x+.005,-.011,z],[x,y,z-.003]],r));
    base(x,y,z-.003,r,r,r);
    base(x,-.027,z,r*1.14,r*1.17,r);
  }
  parti.push(tubo([[-.035,-.035,.035],[-.043,-.014,.012],[-.039,.006,-.013],[-.035,.012,-.039]],.012));
  base(-.035,.012,-.039,.012,.012,.012);
  base(-.037,-.045,.04,.031,.023,.026);
}
function forma(tipo){
  if(forme.has(tipo))return forme.get(tipo);
  const imp=tipo==='grilletto', parti=[];
  const base=(x,y,z,rx,ry,rz)=>parti.push(new T.SphereGeometry(1,14,9).scale(rx,ry,rz).translate(x,y,z));
  if(tipo!=='appoggio'){
  base(.024,-.003,.009,.019,.045,.036);
  base(.009,-.013,.032,.029,.037,.021);
  }
  const tubo=(p,r)=>new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v=>new T.Vector3(...v))),12,r,7,false);
  if(tipo==='appoggio')culla(parti,base,tubo);
  else {
  for(let i=imp?1:0;i<4;i++){
    const y=.031-i*.020, d=.032-(i===3?.005:0),r=.0104-i*.0005;
    parti.push(tubo([[.029,y,.006],[.025,y,-.021],[.011,y,-d],[-.016,y,-d+.002],[-.024,y,-.008]],r));
    base(-.024,y,-.008,r,r,r);base(.029,y,-.012,r*1.3,r,r*1.2);
  }
  parti.push(tubo([[.012,.003,.035],[-.017,.02,.031],[-.029,.025,.01],[-.028,.018,-.012]],.012));
  base(-.028,.018,-.012,.012,.012,.012);
  }
  const f={palmo:mergeGeometries(parti),
    indice:tubo([[.028,.031,.003],[.029,.034,-.025],[.019,.034,-.052],[.002,.033,-.059]],.0095),
    manica:profilo([[.03,0],[.035,.067],[.043,.08],[.045,.11],[.041,.14],[.047,.17],[.046,.23],[.055,.4],[.064,.69],[.06,1]]),
    polso:profilo([[.03,0],[.036,.006],[.036,.01],[.034,.011],[.035,.024],[.038,.026],[.038,.031],[.033,.032]])};
  forme.set(tipo,f);return f;
}
export function presaArma(parent,x,y,z,tipo='stretta',lato=1,materiale=cuoio){
  const g=new T.Group(),f=forma(tipo);g.position.set(x,y,z);g.scale.x=lato;parent.add(g);
  g.name='impugnatura in prima persona';
  g.add(new T.Mesh(f.palmo,materiale),new T.Mesh(f.manica,stoffa),new T.Mesh(f.polso,bordo));
  const [,manica,polso]=g.children;
  manica.position.set(.009,-.013,.029); polso.position.copy(manica.position);
  if(tipo==='appoggio'){
    manica.position.set(-.04,-.045,.044);
    polso.position.copy(manica.position);
  }
  const asse=new T.Vector3(0,1,0), gomito=new T.Vector3();
  // Il tessuto segue il polso ma il gomito resta al fianco durante il fendente.
  g.userData.segui=camera=>{
    if(tipo==='appoggio')gomito.set(-.29,-.435,-.03);
    else gomito.set(lato*.34,-.53,-.035);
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
