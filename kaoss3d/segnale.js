import * as T from 'three';

// Un segnale comune a tutti i CRT, a 12 fotogrammi/s. I due solidi di
// rivoluzione vengono proiettati sulla neve senza un secondo contesto WebGL.
export function nastri(){
  const c=document.createElement('canvas');c.width=160;c.height=120;
  const f=c.getContext('2d'),id=f.createImageData(160,120),p=id.data;
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
  const mat=new T.MeshBasicMaterial({map:tex,toneMapped:false});
  const profili=[
    [[0,-46,10],[4,-34,6],[9,-19,2],[13,-6,0],[20,5,0],[21,18,-1],[17,28,0],[9,36,3],[0,45,5]],
    [[0,-44],[6,-43],[8,-38],[13,-37],[13,-23],[17,-17],[26,-4],[29,7],[27,19],[20,29],[10,34],[0,35]]
  ];
  const modelli=profili.map((filo,k)=>{
    const vertici=[],facce=[],n=16;
    filo.forEach(([r,y,x=0],j)=>{
      for(let i=0;i<n;i++){
        const a=i*Math.PI*2/n;
        vertici.push(new T.Vector3(x+Math.cos(a)*r,y,Math.sin(a)*r*(k?1:.66)));
        const b=j*n+i,d=j*n+(i+1)%n;
        if(j)facce.push({ids:[b-n,d-n,d,b],base:k&&j<5?87:212});
      }
    });
    return {vertici,facce,v:vertici.map(()=>new T.Vector3())};
  });
  const a=new T.Vector3(),b=new T.Vector3(),rot=new T.Euler();
  function apparizione(k,t){
    const {v,vertici,facce}=modelli[k];
    rot.set(.22*Math.cos(t*2),t*1.7,.32*Math.sin(t*2));
    vertici.forEach((q,i)=>v[i].copy(q).applyEuler(rot));
    for(const q of facce) q.z=q.ids.reduce((s,i)=>s+v[i].z,0);
    facce.sort((x,y)=>x.z-y.z);
    f.save();f.translate(80+Math.random()*2,60);f.scale(1,-1);
    for(const q of facce){
      const [i,j,h,l]=q.ids;
      a.subVectors(v[j],v[i]).cross(b.subVectors(v[l],v[i])).normalize();
      if(a.z>0)continue;
      const luce=Math.floor(q.base*(.32+Math.max(0,.52*a.x-.35*a.y-.66*a.z)));
      f.fillStyle='rgb('+luce+','+(luce+11)+','+(luce+8)+')';
      f.beginPath();for(const m of q.ids)f.lineTo(v[m].x,v[m].y);f.closePath();f.fill();
    }
    f.restore();
  }
  let frame=-1;
  function disegna(t){
    const tick=Math.floor(t*12);if(tick===frame)return;frame=tick;
    const fase=tick%108, mostra=fase>76&&fase!==82&&fase!==99;
    for(let i=0;i<p.length;i+=4){
      const v=12+Math.random()*(mostra?70:170);
      p[i]=v;p[i+1]=v+7;p[i+2]=v+10;p[i+3]=255;
    }
    f.putImageData(id,0,0);
    if(mostra)apparizione(Math.floor(tick/108)%2,t);
    f.fillStyle='#06131468';for(let y=0;y<120;y+=3)f.fillRect(0,y,160,1);
    f.fillStyle='#e2ffff36';f.fillRect(0,tick*5%120,160,3);
  }
  disegna(0);
  return {a:mat,b:mat,aggiorna(t){const prima=frame;disegna(t);if(frame!==prima)tex.needsUpdate=true;}};
}

// Tre tracce sincronizzate: aria e metallo, percussioni delle ondate,
// pulsazione di emergenza. La cadenza non dipende dal frame rate.
export function partitura(ac,out){
  const bus=ac.createGain();bus.gain.value=0;bus.connect(out);
  const tracce=[],sr=22050,N=sr*12;
  let attivo=false,pausa=false,stato='',allarme=false;
  function componi(){
    if(tracce.length)return;
    for(let i=0;i<3;i++){
      const buffer=ac.createBuffer(1,N,sr),volume=ac.createGain();
      volume.gain.value=0;volume.connect(bus);
      tracce.push({buffer,volume,d:buffer.getChannelData(0)});
    }
    const [aria,ritmo,cuore]=tracce.map(v=>v.d);
    const tau=Math.PI*2;let lenta=0,veloce=0;
    for(let i=0;i<N;i++){
      const t=i/sr,rum=Math.random()*2-1;
      lenta+=.012*(rum-lenta);veloce+=.19*(rum-veloce);
      const coda=Math.min(1,i/320,(N-1-i)/320);
      aria[i]=coda*(lenta*.21+.029*Math.sin(tau*49*t+.33*Math.sin(tau*t/6))+.017*Math.sin(tau*73.5*t)+.012*Math.sin(tau*98.25*t));
      const b=t%.75,h=(t+.42)%.75;
      ritmo[i]=.22*Math.sin(tau*(49*b+2.6*(1-Math.exp(-45*b))))*Math.exp(-14*b)
        +.11*veloce*Math.exp(-32*h)+.026*(rum-veloce)*Math.exp(-57*(t%.1875));
      const u=b<.17?b:b-.17;
      cuore[i]=(b<.17 ? .20:.13)*Math.sin(tau*(71*u-62*u*u))*Math.exp(-24*u);
    }
    // Risonanze inarmoniche di tubi e lamiere, con due echi corti.
    for(const [t,hz] of [[.33,294],[3.25,220],[5.41,196],[8.65,147],[9.4,220]]){
      for(const rit of [0,.16,.37]){
        const j=Math.round((t+rit)*sr);
        for(let i=0;i<sr*1.8;i++){
          const u=i/sr,w=tau*hz*u;
          aria[j+i]+=.054*Math.exp(-rit*7-u*3.6)*Math.min(1,u*75)*(Math.sin(w)+.31*Math.sin(w*2.013)+.17*Math.sin(w*3.73));
        }
      }
    }
  }
  function regola(){
    const t=ac.currentTime;
    bus.gain.setTargetAtTime(attivo&&!pausa&&!document.hidden ? .78:0,t,.045);
    const livelli=[stato==='ondata' ? .64:1,stato==='ondata' ? .85:0,allarme ? .85:0];
    tracce.forEach((tr,i)=>tr.volume.gain.setTargetAtTime(livelli[i],t,i===1 ? .26:.14));
  }
  document.addEventListener('visibilitychange',regola);
  return {
    avvia(si){
      if(attivo===si)return;
      attivo=si;pausa=false;allarme=false;stato='';
      if(si){
        componi();const t=ac.currentTime+.02;
        for(const tr of tracce){
          const n=ac.createBufferSource();n.buffer=tr.buffer;n.loop=true;n.connect(tr.volume);n.start(t);tr.n=n;
        }
      }else for(const tr of tracce){tr.n.stop(ac.currentTime+.2);tr.n=null;}
      regola();
    },
    pausa(si){pausa=si;regola();},
    aggiorna(s,onda,vita){
      const rischio=vita>0&&vita<32;
      if(stato!==s||allarme!==rischio){stato=s;allarme=rischio;regola();}
    }
  };
}
