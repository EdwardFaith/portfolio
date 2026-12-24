/* =========================================================
   L'ASCENSORE — dietro la porta V, Codice.
   Una cabina vecchia: acciaio spazzolato e graffiato, il pavimento
   di gomma consumata, il corrimano, una plafoniera al neon che
   sfarfalla, sopra le porte il display rosso del piano.
   La pulsantiera ha sei bottoni: ognuno porta a un gioco 3D.
   Per ora c'è il primo, IL FANCIULLO: le porte si chiudono, la cabina
   trema, il display scende fino a ∞, e quando si riaprono c'è la
   landa. Gli altri cinque: in lavorazione.
   Dalle porte aperte si torna nel corridoio.
   ========================================================= */
import * as THREE from 'three';
import { canvas, toTex, rng, torn } from '../stanza/tex.js';
import { FONT } from '../stanza/graffiti.js';

export const Y = -240;
const X0 = -1.25, X1 = 1.25, Z0 = -1.25, Z1 = 1.25, H = 2.6;

const GIOCHI = [
  { n: 1, nome: 'lucidus', modulo: 'gioco2', vivo: true },
  { n: 2, nome: 'il fanciullo', modulo: 'gioco1', vivo: true }, { n: 3, nome: '· · ·' }, { n: 4, nome: '· · ·' }, { n: 5, nome: '· · ·' }, { n: 6, nome: '· · ·' }
];

function acciaio(seed, w, h) {
  const r = rng(seed), c = canvas(w, h), f = c.getContext('2d');
  const gr = f.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8a8c90'); gr.addColorStop(1, '#6a6c70'); f.fillStyle = gr; f.fillRect(0, 0, w, h);
  for (let i = 0; i < h * 1.5; i++) { const y = r() * h, v = 90 + r() * 90 | 0; f.fillStyle = `rgba(${v},${v},${v + 4},${0.06 + r() * 0.1})`; f.fillRect(0, y, w, 1); }
  // graffi, ditate, ruggine agli angoli
  f.strokeStyle = 'rgba(30,30,32,.35)'; for (let i = 0; i < 60; i++) { f.lineWidth = 0.5 + r(); f.beginPath(); const x = r() * w, y = r() * h; f.moveTo(x, y); f.lineTo(x + (r() - 0.5) * 120, y + (r() - 0.5) * 40); f.stroke(); }
  f.strokeStyle = 'rgba(220,220,225,.25)'; for (let i = 0; i < 30; i++) { f.lineWidth = 0.6; f.beginPath(); const x = r() * w, y = r() * h; f.moveTo(x, y); f.lineTo(x + (r() - 0.5) * 80, y + (r() - 0.5) * 20); f.stroke(); }
  for (let i = 0; i < 14; i++) { f.fillStyle = `rgba(110,60,30,${0.08 + r() * 0.15})`; torn(f, r, r() < 0.5 ? r() * 60 : w - r() * 60, r() < 0.5 ? h - r() * 80 : r() * h, 20 + r() * 50, 20 + r() * 60, 0.6, 20); f.fill(); }
  return toTex(c);
}
function gomma(seed) {
  const r = rng(seed), c = canvas(512, 512), f = c.getContext('2d');
  f.fillStyle = '#1c1c1e'; f.fillRect(0, 0, 512, 512);
  for (let x = 16; x < 512; x += 32) for (let y = 16; y < 512; y += 32) { f.fillStyle = 'rgba(70,70,74,.9)'; f.beginPath(); f.arc(x + ((y / 32) % 2) * 16, y, 7, 0, 7); f.fill(); }
  for (let i = 0; i < 20; i++) { f.fillStyle = `rgba(120,110,90,${0.06 + r() * 0.1})`; torn(f, r, r() * 512, r() * 512, 20 + r() * 80, 15 + r() * 50, 0.6, 20); f.fill(); }
  return toTex(c);
}

export async function buildAscensore(scene, ctx) {
  const { view, say } = ctx;
  const g = new THREE.Group(); g.position.y = Y; scene.add(g);
  const cabina = new THREE.Group(); g.add(cabina);   // trema quando scende
  const interact = [], nodes = [];
  const at = (x, y, z) => [x, Y + y, z];

  // le pareti d'acciaio, il pavimento di gomma, il soffitto
  const pareteM = (seed) => new THREE.MeshStandardMaterial({ map: acciaio(seed, 512, 512), metalness: 0.75, roughness: 0.42 });
  const piano = (w, h, m, x, y, z, rx, ry) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx || 0, ry || 0, 0); p.receiveShadow = true; cabina.add(p); return p; };
  piano(X1 - X0, H, pareteM(1501), 0, H / 2, Z0, 0, 0);
  piano(Z1 - Z0, H, pareteM(1502), X0, H / 2, 0, 0, Math.PI / 2);
  piano(Z1 - Z0, H, pareteM(1503), X1, H / 2, 0, 0, -Math.PI / 2);
  const gm = gomma(1504); gm.wrapS = gm.wrapT = THREE.RepeatWrapping;
  piano(X1 - X0, Z1 - Z0, new THREE.MeshStandardMaterial({ map: gm, roughness: 0.85 }), 0, 0, 0, -Math.PI / 2, 0);
  piano(X1 - X0, Z1 - Z0, new THREE.MeshStandardMaterial({ color: 0x3a3a3e, roughness: 0.7 }), 0, H, 0, Math.PI / 2, 0);
  // il corrimano
  const cromo = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, metalness: 0.95, roughness: 0.2 });
  const barra = (len, x, z, ry) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, len, 12), cromo); b.rotation.z = Math.PI / 2; b.rotation.y = ry; b.position.set(x, 0.95, z); cabina.add(b); };
  barra(2.2, 0, Z0 + 0.07, 0); barra(2.2, X1 - 0.07, 0, Math.PI / 2);
  // la plafoniera al neon
  const plM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf0f4ff, emissiveIntensity: 1.4 });
  const pl = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.5), plM); pl.position.set(0, H - 0.03, 0); cabina.add(pl);
  const luce = new THREE.PointLight(0xe8eeff, 6, 5, 1.6); luce.position.set(0, H - 0.3, 0); cabina.add(luce);
  const fioca = new THREE.HemisphereLight(0xb0b8c8, 0x202024, 0.4); g.add(fioca);

  // le porte: due ante d'acciaio che scorrono, e oltre il buio verde del corridoio
  const portaM = new THREE.MeshStandardMaterial({ map: acciaio(1505, 256, 512), metalness: 0.8, roughness: 0.35 });
  const ante = [-1, 1].map(k => { const a = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.15, 0.04), portaM); a.position.set(k * 0.31, 1.075, Z1 + 0.02); cabina.add(a); return { a, k }; });
  // oltre le porte: la hall dell'hotel, la moquette e la luce rosa del neon (prima era un buco nero e la porta non si vedeva)
  const hc = canvas(256, 448), hf = hc.getContext('2d');
  { const gr = hf.createLinearGradient(0, 0, 0, 448); gr.addColorStop(0, '#2a0e1c'); gr.addColorStop(0.55, '#4a1a2a'); gr.addColorStop(0.56, '#3a1010'); gr.addColorStop(1, '#1a0606'); hf.fillStyle = gr; hf.fillRect(0, 0, 256, 448);
    hf.fillStyle = 'rgba(255,58,160,.55)'; hf.shadowColor = '#ff3aa0'; hf.shadowBlur = 18; hf.fillRect(40, 60, 176, 6); hf.shadowBlur = 0;
    hf.fillStyle = 'rgba(255,200,150,.18)'; hf.beginPath(); hf.moveTo(128, 70); hf.lineTo(20, 448); hf.lineTo(236, 448); hf.fill();
    hf.fillStyle = '#ffd8b0'; hf.font = `bold 30px ${FONT}`; hf.textAlign = 'center'; hf.fillText('HALL', 128, 150); hf.font = `18px ${FONT}`; hf.fillText('← torna all\'hotel', 128, 182); }
  const fuori = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 2.15), new THREE.MeshBasicMaterial({ map: toTex(hc), toneMapped: false })); fuori.position.set(0, 1.075, Z1 + 0.25); fuori.rotation.y = Math.PI; cabina.add(fuori);
  const telaio = new THREE.MeshStandardMaterial({ color: 0x3a3a3e, metalness: 0.6, roughness: 0.5 });
  piano(0.6, H, telaio, -0.95, H / 2, Z1, 0, Math.PI); piano(0.6, H, telaio, 0.95, H / 2, Z1, 0, Math.PI); piano(1.3, H - 2.15, telaio, 0, 2.15 + (H - 2.15) / 2, Z1, 0, Math.PI);
  let apertura = 1, tOra = 0, aperteFinoA = 2.2, uscita = false;   // 1 = aperte. Arrivando si aprono, poi si richiudono: la porta si vede
  // accanto alle porte, il bottone della hall: acceso, si vede da lontano
  const hb = canvas(128, 256), hbf = hb.getContext('2d');
  hbf.fillStyle = '#1a1a1c'; hbf.fillRect(0, 0, 128, 256); hbf.fillStyle = '#9dff3a'; hbf.font = `bold 26px ${FONT}`; hbf.textAlign = 'center'; hbf.fillText('HALL', 64, 70); hbf.font = `bold 40px ${FONT}`; hbf.fillText('◄ ►', 64, 150); hbf.font = `16px ${FONT}`; hbf.fillStyle = '#d8d0c0'; hbf.fillText('apri', 64, 210);
  const bottoneHall = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.48), new THREE.MeshBasicMaterial({ map: toTex(hb), toneMapped: false }));
  bottoneHall.position.set(-0.92, 1.3, Z1 - 0.012); bottoneHall.rotation.y = Math.PI; cabina.add(bottoneHall);
  // il display del piano, sopra le porte
  const dc = canvas(256, 96), df = dc.getContext('2d'), dTex = toTex(dc);
  const display = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.16), new THREE.MeshBasicMaterial({ map: dTex, toneMapped: false })); display.position.set(0, 2.36, Z1 - 0.01); display.rotation.y = Math.PI; cabina.add(display);
  let piano_ = 'V';
  const disegnaDisplay = (t) => { df.fillStyle = '#100404'; df.fillRect(0, 0, 256, 96); df.fillStyle = '#ff2a1a'; df.shadowColor = '#ff2a1a'; df.shadowBlur = 14; df.font = `bold 64px ${FONT}`; df.textAlign = 'center'; df.textBaseline = 'middle'; df.fillText(piano_, 128, 50); df.shadowBlur = 0; df.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < 96; y += 3) df.fillRect(0, y, 256, 1); dTex.needsUpdate = true; };

  // la pulsantiera, sul fianco sinistro
  const pan = new THREE.Group(); pan.position.set(X0 + 0.02, 1.2, -0.25); pan.rotation.y = Math.PI / 2; cabina.add(pan);
  const placca = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 0.02), new THREE.MeshStandardMaterial({ color: 0x9a9ca0, metalness: 0.9, roughness: 0.25 })); pan.add(placca);
  // la targa e' 0,36 x 0,9 m = 320 x 800 px; il bottone i sta a y = 0,36 - 0,144·i, cioe' a 80 + 128·i px: la scritta e' sulla stessa riga
  const BY = i => 0.36 - 0.144 * i;
  const tc = canvas(320, 800), tf = tc.getContext('2d');
  tf.fillStyle = '#1a1a1c'; tf.fillRect(0, 0, 320, 800); tf.textAlign = 'left'; tf.textBaseline = 'middle';
  GIOCHI.forEach((gi, i) => { tf.fillStyle = gi.vivo ? '#e8e0cc' : '#6a6460'; tf.font = `bold 20px ${FONT}`; tf.fillText(gi.n + ' · ' + gi.nome, 114, 80 + i * 128); });
  tf.fillStyle = '#9a8a6a'; tf.font = `15px ${FONT}`; tf.fillText('CAPIENZA 1 VISITATORE', 30, 778);
  const targhe = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.9), new THREE.MeshStandardMaterial({ map: toTex(tc), roughness: 0.6 })); targhe.position.z = 0.012; pan.add(targhe);
  const nPannello = { id: 'bottoni', label: 'i bottoni', view: view(at(X0 + 0.85, 1.6, -0.25), at(X0, 1.2, -0.25)) }; nodes.push(nPannello);
  const bottoni = GIOCHI.map((gi, i) => {
    const anello = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.008, 8, 24), cromo); anello.position.set(-0.11, BY(i), 0.015); pan.add(anello);
    const m = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, emissive: gi.vivo ? 0x7aff5a : 0x3a3430, emissiveIntensity: gi.vivo ? 0.6 : 0.2, roughness: 0.4 });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.018, 24), m); b.rotation.x = Math.PI / 2; b.position.copy(anello.position); b.position.z = 0.022; pan.add(b);
    interact.push({ mesh: b, label: gi.n + ' · ' + (gi.vivo ? gi.nome : 'in lavorazione'), view: nPannello.view, action: () => premi(gi, m, b) });
    interact.push({ mesh: anello, label: gi.n + ' · ' + (gi.vivo ? gi.nome : 'in lavorazione'), view: nPannello.view, action: () => premi(gi, m, b) });
    return { m, b, gi };
  });
  interact.push({ mesh: targhe, label: 'i giochi', view: nPannello.view, action: () => say('scegli un bottone: ogni bottone è un gioco') });

  const consolePiani = document.createElement('nav');
  consolePiani.setAttribute('aria-label','Selezione giochi');
  consolePiani.id = 'rk-piani';
  consolePiani.hidden = true;
  consolePiani.innerHTML = `
    <style>
    #rk-piani{position:fixed;z-index:16;top:calc(10px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(490px,68vw);color:#e4e6d9;font:11px/1.2 Consolas,monospace;letter-spacing:2px;pointer-events:none}
    #rk-piani header{display:flex;align-items:center;justify-content:space-between;padding:6px 12px;background:#0b0e11ec;border-top:1px solid #9aaba9}
    #rk-piani output{color:#ffd590;letter-spacing:1px}
    #rk-piani section{display:flex;gap:2px}
    #rk-piani button{flex:1;display:grid;grid-template-columns:auto 1fr;gap:2px 12px;text-align:left;align-items:center;background:linear-gradient(115deg,#231619fa,#0a0c10ef);color:#f5efdd;padding:10px 12px;border:0;border-bottom:2px solid var(--ink);cursor:pointer;pointer-events:auto;touch-action:manipulation;transition:background .2s}
    #rk-piani button+button{background:linear-gradient(115deg,#202018fa,#0a0c10ef)}
    #rk-piani button:is(:hover,:focus-visible,[aria-pressed=true]){background:#343435;outline:1px solid var(--ink)}
    #rk-piani button:disabled{opacity:.55;cursor:default}
    #rk-piani button[aria-pressed=true]{opacity:1}
    #rk-piani strong{font:600 clamp(14px,2.4vw,20px)/1.1 Georgia,serif}
    #rk-piani svg{grid-row:span 2;width:32px;color:var(--ink)}
    #rk-piani small{font:10px monospace;letter-spacing:1px;color:var(--ink)}
    #rk-piani i{display:block;background:#ffca87;height:2px;transform-origin:left;transform:scaleX(0)}
    @media(max-width:650px){#rk-piani{top:calc(52px + env(safe-area-inset-top));width:94vw}#rk-piani button{padding:7px;gap:3px 6px}#rk-piani small{letter-spacing:0}}
    @media(max-height:480px) and (min-width:651px){#rk-piani button{padding:6px 10px}#rk-piani{top:calc(4px + env(safe-area-inset-top))}}
    </style>
    <header>HOTEL / V <output>SELEZIONA IL PIANO</output></header>
    <section>
      <button style="--ink:#ffcd72"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 28C15 22 9 21 9 14a11 11 0 1 1 22 0c0 7-6 8-6 14ZM15 32h10m-8 4h6M18 28l-3-13 5 4 5-4-3 13M2 14h4m28 0h4M4 3l4 4m24 0 4-4"/></svg><strong>Lucidus</strong><small>01 / DIFESA</small></button>
      <button style="--ink:#ff9482"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20 0v12M14 18L6 10 5 4M14 21L4 18 1 11M14 24L4 26 1 34M16 27L9 33 9 39M26 18L34 10 35 4M26 21L36 18 39 11M26 24L36 26 39 34M24 27L31 33 31 39"/><ellipse cx="20" cy="21" rx="6" ry="9"/><circle cx="20" cy="21" r="2" fill="currentColor"/></svg><strong>Il Fanciullo</strong><small>02 / FUGA</small></button>
    </section><i></i>`;
  document.body.append(consolePiani);
  const tastiPiano = [...consolePiani.querySelectorAll('button')], barraPiani = consolePiani.querySelector('i'), indicatore = consolePiani.querySelector('output');
  function seleziona(i) {
    if (consolePiani.hidden || ctx.pausa || viaggio || uscita || ctx.caricando) return;
    const {gi,m,b} = bottoni[i]; premi(gi,m,b);
  }
  tastiPiano.forEach((btn,i) => btn.onclick = () => seleziona(i));
  for (const tipo of ['pointerdown','mousedown','touchstart','click']) consolePiani.addEventListener(tipo,e=>e.stopPropagation());
  addEventListener('keydown', e => {
    if (!e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey && /^(Digit|Numpad)[12]$/.test(e.code)) seleziona(Number(e.code.slice(-1))-1);
  });
  function resetPiani() {
    if (viaggio) viaggio.m.emissiveIntensity = 0.6;
    viaggio = null; piano_ = 'V'; cabina.position.set(0,0,0);
    tastiPiano.forEach(btn=>{btn.disabled=false;btn.removeAttribute('aria-pressed');});
    indicatore.textContent = 'SELEZIONA IL PIANO'; barraPiani.style.transform='scaleX(0)';
  }
  let viaggio = null;   // la corsa in corso
  const blocca = nome => {
    let w = document.getElementById('corr-lavori');
    if (!w) { w = document.createElement('div'); w.id = 'corr-lavori'; w.className = 'ostacolo'; document.body.appendChild(w); }
    w.innerHTML = '<b>in lavorazione</b><span>' + nome + ' · il gioco non è ancora costruito</span>';
    w.hidden = false; clearTimeout(w._t); w._t = setTimeout(() => { w.hidden = true; }, 2600);
  };
  function premi(gi, m, b) {
    if (viaggio) return;
    b.position.z = 0.014; setTimeout(() => { b.position.z = 0.022; }, 180);
    if (!gi.vivo) { m.emissive.set(0xff2a1a); m.emissiveIntensity = 1; setTimeout(() => { m.emissive.set(0x3a3430); m.emissiveIntensity = 0.2; }, 900); blocca('il gioco ' + gi.n); try { navigator.vibrate && navigator.vibrate(40); } catch (e) { } return; }
    m.emissiveIntensity = 1.6;
    say(gi.url ? 'si scende · ' + gi.nome : 'si scende');
    viaggio = { t: 0, gi, m };
    ctx.anticipa?.(gi.modulo);
    tastiPiano.forEach((btn,i)=>{ btn.disabled=true; btn.setAttribute('aria-pressed',String(i===gi.n-1)); });
  }
  /* un gioco 2D (lucidus) a tutta vista sopra la cabina: «esci ✕», Esc o «indietro» e si torna qui */
  let finestra = null;
  function apriGioco(gi) {
    if (finestra) return;
    const w = document.createElement('div');
    w.style.cssText = 'position:fixed;inset:0;z-index:30;background:#000;display:flex;flex-direction:column';
    w.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;padding:calc(6px + env(safe-area-inset-top,0px)) 14px 6px;font:18px Consolas,monospace;color:#ebe4d1;background:#0a0808"><span>' + gi.n + ' · ' + gi.nome + '</span><button type="button" style="font:inherit;color:#ebe4d1;background:none;border:1px solid rgba(235,228,209,.35);padding:4px 14px;cursor:pointer;touch-action:manipulation">esci ✕</button></div><iframe src="' + gi.url + '" style="flex:1;width:100%;border:0" allow="autoplay; fullscreen; gamepad" allowfullscreen title="' + gi.nome + '"></iframe>';
    document.body.appendChild(w);
    if (document.pointerLockElement) document.exitPointerLock();
    ctx.onWindowOpen && ctx.onWindowOpen();
    const voce = window.Storia ? window.Storia.apri(() => chiudiGioco(true)) : null;
    const esc = e => { if (e.key === 'Escape') chiudiGioco(); };
    addEventListener('keydown', esc);
    finestra = { w, voce, esc };
    w.querySelector('button').addEventListener('click', () => chiudiGioco());
    setTimeout(() => { const f = w.querySelector('iframe'); if (f) f.focus(); }, 300);
  }
  function chiudiGioco(daStoria) {
    if (!finestra) return;
    const { w, voce, esc } = finestra; finestra = null;
    removeEventListener('keydown', esc);
    if (voce && daStoria !== true && window.Storia) window.Storia.chiuso(voce);
    w.remove(); ctx.onWindowClose && ctx.onWindowClose();
    aperteFinoA = tOra + 2.2; say('di nuovo nell\'ascensore');
  }
  // le porte riportano nella hall: si aprono, poi si esce
  const allaHall = () => {
    if (viaggio || uscita) return;
    uscita = true; aperteFinoA = tOra + 3; say('le porte si aprono · la hall');
    setTimeout(() => { uscita = false; ctx.allaHall ? ctx.allaHall() : ctx.entra && ctx.entra('codice'); }, apertura > 0.8 ? 150 : 900);
  };
  ante.forEach(({ a }) => interact.push({ mesh: a, label: 'la porta · torna all\'hotel', view: null, action: allaHall }));
  interact.push({ mesh: fuori, label: 'la hall · torna all\'hotel', view: null, action: allaHall });
  interact.push({ mesh: bottoneHall, label: 'la porta · torna all\'hotel', view: null, action: allaHall });

  const entry = view(at(0.35, 1.6, Z1 - 0.55), at(X0, 1.3, -0.6));
  const PIANI = ['V', 'IV', 'III', '-1', '-2', '-7', '-13', '-40', '-99', '∞'];
  let fr = 0;
  return {
    Y, group: g, interact, nodes, entry, colliders: [],
    benvenuto: 'l\'ascensore. ogni bottone è un gioco',
    bounds: { x0: X0 + 0.3, x1: X1 - 0.3, z0: Z0 + 0.3, z1: Z1 - 0.3 },
    attiva(si) { consolePiani.hidden = !si; resetPiani(); if (si) aperteFinoA = tOra + 2.2; else chiudiGioco(); },
    update(t, dt) {
      tOra = t;
      if (!g.visible) return;
      // la plafoniera ronza e ogni tanto salta
      const k = (Math.sin(t * 13) > 0.85 && Math.sin(t * 0.5) > 0.3) || Math.random() < 0.01 ? 0.15 : 1;
      luce.intensity = 6 * k; plM.emissiveIntensity = 1.4 * k;
      if (viaggio) {
        if (viaggio.t0 == null) viaggio.t0 = t;   // il tempo vero: la corsa dura uguale anche su un telefono lento
        const vt = t - viaggio.t0;
        barraPiani.style.transform = 'scaleX('+ Math.min(1,vt/4.6) +')';
        const testo = viaggio.gi.nome.toUpperCase()+' ↓ '+piano_;
        if (indicatore.textContent!==testo) indicatore.textContent=testo;
        apertura = Math.max(0, 1 - vt / 0.9);                                      // le porte si chiudono
        if (vt > 1.0 && vt < 4.4) { const peso = Math.sin(Math.PI*(vt-1)/3.4);
          if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
            cabina.position.x = Math.sin(vt*13)*0.004*peso;
            cabina.position.y = 0.028*Math.sin((vt-1)*Math.PI*2/3.4)*peso;
          } piano_ = PIANI[Math.min(PIANI.length - 1, Math.floor((vt - 1.0) / 3.4 * PIANI.length))]; }
        else cabina.position.set(0, 0, 0);
        if (vt > 4.6 && !viaggio.via) { viaggio.via = true; piano_ = '∞'; if (viaggio.gi.url) apriGioco(viaggio.gi); else ctx.entra && ctx.entra(viaggio.gi.modulo); }
        if (vt > 6.5) resetPiani();
      } else { const vuole = t < aperteFinoA ? 1 : 0; apertura += Math.sign(vuole - apertura) * Math.min(Math.abs(vuole - apertura), dt * 1.2); }
      ante.forEach(({ a, k }) => { a.position.x = k * (0.31 + apertura * 0.6); });
      if ((fr++ & 3) === 0) disegnaDisplay(t);
    }
  };
}
