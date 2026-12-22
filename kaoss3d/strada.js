import * as T from 'three';

// Il disegno usa soltanto gli indici delle celle in vista. Le collisioni,
// i colpi e la linea di vista dell'IA interrogano la geometria intera.
const blocchi=new WeakMap();
export function indicizza(mesh,pezzi){
  const geo=mesh.geometry, n=geo.attributes.position.count;
  if(geo.index||n<540||pezzi.length<4||mesh.material.transparent)return;
  const gruppi=new Map();
  let start=0;
  for(const p of pezzi){
    const b=p.boundingBox, a=b.min, z=b.max;
    const lato=Math.max(z.x-a.x,z.z-a.z,z.y-a.y);
    const key=Math.floor((a.x+z.x)/20)+','+Math.floor((a.z+z.z)/20)+','+(lato<1?0:lato<5?1:2);
    let cell=gruppi.get(key);
    if(!cell){cell={box:new T.Box3(),ranges:[],active:false,size:0};gruppi.set(key,cell)}
    cell.box.union(b);cell.size=Math.max(cell.size,lato);
    const end=start+p.attributes.position.count;
    cell.ranges.push(start,end);start=end;
  }
  if(gruppi.size<2||start!==n)return;
  const idx=new T.BufferAttribute(n<65535?new Uint16Array(n):new Uint32Array(n),1).setUsage(T.DynamicDrawUsage);
  const ray=mesh.raycast;
  mesh.raycast=function(rc,hits){
    const index=geo.index,count=geo.drawRange.count;
    geo.index=null;geo.drawRange.count=Infinity;
    try{ray.call(this,rc,hits)}finally{geo.index=index;geo.drawRange.count=count}
  };
  blocchi.set(mesh,{cells:[...gruppi.values()],idx});
}

export function creaVista(tessere,hi){
  const fr=new T.Frustum(), vp=new T.Matrix4(), centro=new T.Vector3(), sfera=new T.Sphere();
  const liste=tessere.filter(m=>blocchi.has(m));
  let x=Infinity,z=0,ang=0,pitch=0,fov=0,aspect=0;
  return (cam,camera,mondo)=>{
    const a=camera.rotation.y,b=camera.rotation.x;
    if(Math.abs(x-cam.x)+Math.abs(z-cam.z)<1.1 && Math.abs(ang-a)+Math.abs(pitch-b)<.048 && fov===camera.fov && aspect===camera.aspect)return;
    x=cam.x;z=cam.z;ang=a;pitch=b;aspect=camera.aspect;fov=camera.fov;
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mondo.matrixWorld);
    fr.setFromProjectionMatrix(vp);centro.copy(cam);
    for(const mesh of liste){
      const {cells,idx}=blocchi.get(mesh);
      let dirty=!mesh.geometry.index;
      for(const cell of cells){
        const d=cell.box.distanceToPoint(centro);
        const limite=mesh.userData.lontano?195:cell.size<1?(hi?41:29):cell.size<5?(hi?73:54):(hi?128:95);
        cell.box.getBoundingSphere(sfera);sfera.radius+=2+d*.09;
        const show=d<limite&&(d<(hi?20:5)||fr.intersectsSphere(sfera));
        if(show!==cell.active){cell.active=show;dirty=true}
      }
      if(!dirty)continue;
      let j=0;
      for(const c of cells)if(c.active)for(let k=0;k<c.ranges.length;k+=2)
        for(let i=c.ranges[k];i<c.ranges[k+1];i++)idx.array[j++]=i;
      mesh.geometry.setIndex(idx);mesh.geometry.setDrawRange(0,j);
      if(j){idx.clearUpdateRanges();idx.addUpdateRange(0,j);idx.needsUpdate=true}
    }
  };
}

// Una sola texture per tutti i segnali in strada e una per i riflessi.
// Le stampe consumate si generano in memoria una sola volta.
export function segnaletica(g,terra,riflesso,fumo,ascolta){
  let seed=9321;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tela=document.createElement('canvas');tela.width=1024;tela.height=512;
  const f=tela.getContext('2d');
  f.fillStyle='#101d27';f.fillRect(0,0,1024,256);
  f.fillStyle='#77ffff';f.fillRect(6,7,1012,8);f.fillRect(6,241,1012,6);
  f.fillStyle='#ff923e';f.fillRect(20,26,190,204);f.fillStyle='#131b21';f.font='900 148px sans-serif';f.fillText('04',32,180);
  f.fillStyle='#a5ffff';f.font='bold 92px sans-serif';f.fillText('MANIFESTI',244,132);
  f.font='bold 36px monospace';f.fillText('PIAZZA    /    040 M',250,201);
  f.lineWidth=19;f.strokeStyle='#ffac51';f.beginPath();f.moveTo(848,120);f.lineTo(914,54);f.lineTo(980,120);f.moveTo(914,54);f.lineTo(914,203);f.stroke();
  f.fillStyle='#ffbd60';f.fillRect(0,265,1024,12);f.fillRect(0,490,1024,12);
  for(let i=0;i<1024;i+=94){f.beginPath();f.moveTo(i,288);f.lineTo(i+46,288);f.lineTo(i+5,374);f.lineTo(i-41,374);f.fill()}
  f.font='900 90px monospace';f.fillText('B U N K E R   0 4',42,466);
  f.globalCompositeOperation='destination-out';
  for(let i=0;i<7200;i++){f.globalAlpha=rand()*.84;f.fillRect(rand()*1024,rand()*512,rand()*20,rand()*6)}
  const tex=new T.CanvasTexture(tela);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const place=(m)=>{m.raycast=()=>{};g.add(m);return m};
  for(let i=0;i<2;i++){
    const geo=new T.PlaneGeometry(i?3.7:5.24,i?1.12:1.28),uv=geo.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setY(j,(uv.getY(j)*.49)+(i?.005:.505));
    const me=place(new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,transparent:true,opacity:i?.64:1,depthWrite:false,color:i?0xcca262:0xffffff})));
    if(i){me.rotation.x=-Math.PI/2;me.position.set(0,terra(0,46)+.037,46)}
    else me.position.set(0,4.52,42.85);
  }
  const lampi=[[-1.28,41.8,0x33efff],[1.23,41.7,0xff6829],[-1.6,34,0x41bfff],[1.34,26,0xff4920],[.5,46,0x43bfe8]];
  const rif=place(new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:riflesso,transparent:true,blending:T.AdditiveBlending,opacity:.65,depthWrite:false}),lampi.length));
  const obj=new T.Object3D();
  lampi.forEach(([x,z,c],i)=>{obj.position.set(x,terra(x,z)+.041,z);obj.scale.set(i<2?2.45:1.7,1,i<2?10:6);obj.updateMatrix();rif.setMatrixAt(i,obj.matrix);rif.setColorAt(i,new T.Color(c))});
  const vapore=place(new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:fumo,transparent:true,depthWrite:false,opacity:.18,blending:T.AdditiveBlending}),12));
  vapore.frustumCulled=false;
  const sfiati=[[-2,40],[1.9,27],[6,49],[-4,12],[-33,1],[19,49],[35,31],[0,-19],[-52,-2],[44,50]];
  return (t,cam,camera)=>{
    let n=0, best=64,dx=0,dz=0;
    for(const [x,z] of sfiati){
      const d=(x-cam.x)**2+(z-cam.z)**2;
      if(d<best){best=d;dx=x-cam.x;dz=z-cam.z}
      if((x-cam.x)**2+(z-cam.z)**2>25*25)continue;
      for(let j=0;j<3&&n<12;j++){
        const u=(t*.24+j/3+Math.abs(x))%1;
        obj.position.set(x+u*(.65+.25*Math.sin(t+x)),terra(x,z)+.15+u*1.7,z+.25*u);
        obj.quaternion.copy(camera.quaternion);obj.rotateZ(u*.84+j);
        obj.scale.setScalar(Math.sin(Math.PI*u)*(.65+u*1.65));
        obj.updateMatrix();vapore.setMatrixAt(n++,obj.matrix);
      }
    }
    ascolta(t,dx,dz,Math.sqrt(best));
    vapore.count=n;vapore.visible=n>0;if(n)vapore.instanceMatrix.needsUpdate=true;
  };
}

// A distanza il profilo dei personaggi segue ancora le singole ossa.
// Solo per la durata del render raggruppiamo le parti opache in due disegni.
export function folla(g,hi){
  const max=1024, esclusi=[], inv=new T.Matrix4(), m=new T.Matrix4(), forme=new WeakMap();
  const sf=new T.Sphere(), fr=new T.Frustum(), vp=new T.Matrix4();
  const mat=new T.MeshStandardMaterial({roughness:.8});
  const gruppi=[new T.IcosahedronGeometry(1,1),new T.BoxGeometry(2,2,2)].map(geo=>{
    const mesh=new T.InstancedMesh(geo,mat,max);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0,new T.Color());
    mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.raycast=()=>{};g.add(mesh);
    return mesh;
  });
  const col=new T.Color();
  function disegna(n,i,cam){
    const root=n.g;
    if(!root.visible||n.preso||n.volo||!root.parent)return;
    const d=Math.hypot(root.position.x-cam.x,root.position.z-cam.z);
    if(d<(hi?19:13))return;
    sf.center.copy(root.position);sf.center.y+=1;sf.radius=3;
    if(!fr.intersectsSphere(sf))return;
    root.updateWorldMatrix(true,true);
    const acc=gruppi[i];
    for(const o of n.parti){
      if(!o.visible||o.userData.via||o.children.length||!o.isMesh||acc.count>=max)continue;
      if(i===0&&!o.material.isMeshPhysicalMaterial)continue;
      if(i===1&&(o===n.sch||o===n.nucleo||o.material.transparent||o.material.isMeshBasicMaterial||o.material.map))continue;
      let p=o.parent;while(p&&p!==root&&p.visible)p=p.parent;
      if(p!==root)continue;
      const geo=o.geometry;
      let local=forme.get(geo);
      if(!local){
        if(!geo.boundingBox)geo.computeBoundingBox();
        const c=geo.boundingBox.getCenter(new T.Vector3()),s=geo.boundingBox.getSize(new T.Vector3());
        local=new T.Matrix4().makeScale(s.x*.51,s.y*.51,s.z*.51).setPosition(c);forme.set(geo,local);
      }
      m.multiplyMatrices(inv,o.matrixWorld).multiply(local);
      col.copy(o.material.color);if(o.material.emissive)col.add(o.material.emissive);
      acc.setMatrixAt(acc.count,m);acc.setColorAt(acc.count++,col);
      esclusi.push(o);o.visible=false;
    }
  }
  return {
    prima(camera,cam,nemici,banditi){
      camera.updateMatrixWorld();g.updateWorldMatrix(true,false);
      inv.copy(g.matrixWorld).invert();
      fr.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(g.matrixWorld));
      for(const o of gruppi)o.count=0;
      for(const n of nemici)disegna(n,0,cam);
      for(const b of banditi)disegna(b,1,cam);
      for(const o of gruppi){
        o.visible=!!o.count;
        if(!o.visible)continue;
        for(const a of [o.instanceMatrix,o.instanceColor]){
          a.clearUpdateRanges();a.addUpdateRange(0,o.count*a.itemSize);a.needsUpdate=true;
        }
      }
    },
    dopo(){
      for(const o of esclusi)o.visible=true;
      esclusi.length=0;
      for(const o of gruppi)o.visible=false;
    }
  };
}
