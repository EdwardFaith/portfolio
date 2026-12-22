import * as T from 'three';

// GIF originali eyes-in-the-sky/bulbi.gif e astronaut.gif. I fotogrammi
// sono già decodificati in due atlanti, condivisi da tutti i televisori.
export function nastri(){
  const loader=new T.TextureLoader();
  const crea=(nome,nx,ny,n,durata)=>{
    const map=loader.load(new URL('./'+nome+'.webp',import.meta.url).href);
    map.colorSpace=T.SRGBColorSpace;
    map.generateMipmaps=false; map.minFilter=T.LinearFilter;
    map.repeat.set(.99/nx,.99/ny);
    const mat=new T.MeshBasicMaterial({map,toneMapped:false});
    let ultimo=-1;
    return {mat,aggiorna(t){
      const i=Math.floor((t%durata)*n/durata);
      if(ultimo===i)return;
      ultimo=i;map.offset.set((i%nx+.005)/nx,(ny-1-Math.floor(i/nx)+.005)/ny);
    }};
  };
  const occhio=crea('occhio',10,6,60,5),orbita=crea('orbita',12,8,95,11.83);
  return {a:occhio.mat,b:orbita.mat,aggiorna(t){occhio.aggiorna(t);orbita.aggiorna(t);}};
}

// Sequenza originale in re minore. L'orologio audio scandisce gli ottavi
// indipendentemente dai fotogrammi. Il master del sito controlla anche la musica.
export function partitura(ac,out,rumore){
  const bus=ac.createGain(),eco=ac.createDelay(1),ritorno=ac.createGain();
  bus.gain.value=0;bus.connect(out);eco.delayTime.value=.36;
  ritorno.gain.value=.18;eco.connect(ritorno);ritorno.connect(bus);
  let attivo=false,pausa=false,prossimo=0,pulsazione=0,ultimo=-1;
  const accordi=[[0,7,12,15],[0,7,14,17],[-2,5,10,14],[-4,3,8,12]];
  function nota(t,hz,d,v,tipo='sine',fine=hz,riverbero=false){
    const o=ac.createOscillator(),gain=ac.createGain();
    o.type=tipo;o.frequency.setValueAtTime(hz,t);
    if(fine!==hz)o.frequency.exponentialRampToValueAtTime(fine,t+d*.65);
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(v,t+Math.min(.035,d*.12));
    gain.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(gain);gain.connect(bus);if(riverbero)gain.connect(eco);
    o.start(t);o.stop(t+d+.012);
  }
  function metallo(t,v){
    const n=ac.createBufferSource(),bp=ac.createBiquadFilter(),gain=ac.createGain();
    n.buffer=rumore;bp.type='bandpass';bp.frequency.value=2800;bp.Q.value=1.6;
    gain.gain.setValueAtTime(v,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.14);
    n.connect(bp);bp.connect(gain);gain.connect(bus);n.start(t);n.stop(t+.15);
  }
  function volume(){
    const t=ac.currentTime;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setTargetAtTime(attivo&&!pausa&&!document.hidden ? .7 : 0,t,.045);
    prossimo=t+.025;
  }
  document.addEventListener('visibilitychange',volume);
  return {
    avvia(si){attivo=si;pausa=false;pulsazione=0;ultimo=-1;volume();},
    pausa(si){pausa=si;volume();},
    aggiorna(stato,onda,vita){
      if(!attivo||pausa||document.hidden||ac.state!=='running')return;
      const t=ac.currentTime,attacco=stato==='ondata',pericolo=vita<32;
      if(ultimo!==onda&&attacco){
        ultimo=onda; pulsazione=0; prossimo=t+.03;
        nota(t,220,.72,.095,'triangle',110,true);nota(t+.16,146.83,.9,.085,'triangle',73.42,true);
      }
      if(prossimo<t)prossimo=t+.01;
      while(prossimo<t+.13){
        const i=pulsazione%16, a=accordi[Math.floor(pulsazione/16)%4],q=prossimo;
        const freq=k=>73.416*2**(k/12);
        if(i%8===0){
          nota(q,freq(a[0]),2.25,.115,'triangle');
          nota(q,freq(a[1])*1.004,2.1,.075);
        }
        if(i===3||i===10||attacco&&i%4===1){
          const f=freq(a[(i+onda)%4])*2;
          nota(q,f,.61,.062,'sine',f,true);nota(q,f*2.01,.22,.022);
        }
        if(attacco){
          if(i%4===0||i===11)nota(q,129,.23,.23,'sine',43);
          if(i%4===2||i===15)metallo(q,.08);
          if(i%2===0)nota(q,freq(a[i===6?1:0]),.155,.09,'triangle');
        }
        if(pericolo&&vita>0&&(i%4===0||i%4===1))nota(q,84,.18,.17,'sine',47);
        prossimo+=attacco ? .25 : .36; pulsazione++;
      }
    }
  };
}
