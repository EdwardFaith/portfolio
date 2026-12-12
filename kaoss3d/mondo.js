/* =========================================================
   IL MONDO VIVO, FUORI — la moneta, il negozio, la canzone.
   · le TESTE DI MARGHERITA: chi muore (margherite, banditi) lascia
     una testa di margherita per terra. Si raccolgono passandoci
     vicino. Sono la moneta della citta'.
   · il ROBOT GENTILE della piazza e' il tuo negozio: F (o toccalo).
     Vende torrette, sacchi, droni, robot che camminano con te,
     l'allaccio alla corrente (due droni in dotazione, torrette piu'
     veloci), armi, cure.
   · le cose da mettere: V le mette davanti a te, B cambia (sul
     telefono un tasto solo: tocca = metti, tieni premuto = cambia).
   · la CANZONE: si compra dal robot. La metti tu quando sei nei
     guai (N, sul telefono ♪): si fa notte e le margherite ballano
     invece di attaccare. Poi si ricarica per mezz'ora.
   ========================================================= */
import * as THREE from 'three';
import { COLORI } from './guerra.js';

const SALVA = 'kaoss/fuori-mondo';

export function mondoVivo(ctx, D) {
  const { g, A, E, O, M, stanza, colliders, ostacoli, interact, say, hi, telefono, aloneT, fioreT, terra, libero, negoziante, banditi, disco } = D;
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const tmp = V3(), tmp2 = V3(), cam = V3();
  const stato = { teste: 0, corrente: false };
  try { Object.assign(stato, JSON.parse(localStorage.getItem(SALVA) || '{}')); } catch (e) { }
  delete stato.bonificati; delete stato.conti;   // i salvataggi della vecchia bonifica automatica: non servono piu'
  let salvaT = 0; const salva = () => { salvaT = 0.6; };
  const scrivi = () => { try { localStorage.setItem(SALVA, JSON.stringify(stato)); } catch (e) { } };
  let attivo = false;
  let seme = 7000 + ((Math.random() * 900) | 0);   // i semi delle margherite che nascono qui (l'allarme delle casseforti)
  const RICARICA = 30 * 60 * 1000;   // la canzone: una volta ogni mezz'ora (tempo vero: anche se ricarichi la pagina)
  const restaCanzone = () => Math.max(0, (stato.canzoneT || 0) + RICARICA - Date.now());

  /* ---------------- il cartellino in alto: le teste, la canzone, le cose da mettere ---------------- */
  const hud = document.createElement('div');
  hud.style.cssText = 'position:fixed;left:max(14px,env(safe-area-inset-left));top:calc(env(safe-area-inset-top) + 54px);z-index:13;display:none;font:600 13px Inconsolata,Consolas,monospace;color:#f4ecd8;text-shadow:0 1px 3px #000;pointer-events:none;line-height:1.5';
  if (telefono) { hud.style.fontSize = "11px"; hud.style.maxWidth = "calc(100vw - 205px)"; }
  document.body.appendChild(hud);
  const toast = document.createElement('div');
  toast.style.cssText = 'position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:15;display:none;text-align:center;font:700 26px Inconsolata,Consolas,monospace;color:#9aff7a;text-shadow:0 2px 10px #000;pointer-events:none;letter-spacing:.08em';
  document.body.appendChild(toast);
  let toastT = 0;
  const annuncia = (a, b) => { toast.innerHTML = a + (b ? `<div style="font-size:14px;color:#f4ecd8;letter-spacing:0;margin-top:6px">${b}</div>` : ''); toast.style.display = 'block'; toastT = 4; };
  let guadT = 0, guadTxt = '';
  const guadagno = s => { guadTxt = s; guadT = 1.6; disegnaHud(); };
  function disegnaHud() {
    if (!inv[scelta] && (inv.torretta || inv.sacchi)) scelta = inv.torretta ? 'torretta' : 'sacchi';
    const rc = restaCanzone();
    hud.innerHTML = `🌼 <b style="color:#ffe27a">${stato.teste}</b> teste di margherita${guadT > 0 ? ` <span style="color:#9aff7a">${guadTxt}</span>` : ''}`
      + (stato.corrente ? '<br><span style="opacity:.75">⚡ allacciato</span>' : '')
      + (stato.canzone ? `<br><span style="color:${disco.attiva ? '#ff9ae0' : rc ? '#a8a090' : '#ffb0f0'}">♪ canzone: ${disco.attiva ? 'suona' : rc ? 'tra ' + Math.ceil(rc / 60000) + ' min' : 'pronta (' + (telefono ? '♪' : 'N') + ')'}</span>` : '')
      + (inv.torretta || inv.sacchi ? `<br><span style="color:#9aff7a">${telefono ? 'METTI' : modo ? '🔨 V' : 'B cantiere · V'}: ${scelta === 'sacchi' ? 'sacchi' : 'torretta'} ×${inv[scelta] || 0}</span>` : '');
  }

  /* ---------------- le teste di margherita: cadono, si raccolgono ---------------- */
  const testaM = new THREE.SpriteMaterial({ map: fioreT, transparent: true, alphaTest: 0.3 });
  const testaAloneM = new THREE.SpriteMaterial({ map: aloneT, color: 0xffe27a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const cadute = [];
  function lasciaTesta(x, z, n = 1) {
    for (let k = 0; k < n; k++) {
      const s = new THREE.Sprite(testaM); s.scale.setScalar(0.42); const al = new THREE.Sprite(testaAloneM); al.scale.setScalar(2.2); s.add(al);
      const y0 = terra(x, z); s.position.set(x, y0 + 0.9, z); s.raycast = () => { }; al.raycast = () => { }; g.add(s);
      cadute.push({ s, y0, v: V3((Math.random() - 0.5) * 2.4, 3.2, (Math.random() - 0.5) * 2.4), t: 0, fermo: false });
    }
  }
  function aggiornaTeste(dt, t) {
    for (let i = cadute.length - 1; i >= 0; i--) {
      const o = cadute[i], p = o.s.position; o.t += dt;
      const dx = cam.x - p.x, dz = cam.z - p.z, dy = (cam.y - 1.0) - p.y, d = Math.hypot(dx, dy, dz);
      if (o.t > 0.6 && d < 3.2) { const k = Math.min(1, dt * 7); o.v.x += (dx / d * 9 - o.v.x) * k; o.v.y += (dy / d * 9 - o.v.y) * k; o.v.z += (dz / d * 9 - o.v.z) * k; o.fermo = false; p.addScaledVector(o.v, dt); }
      else if (!o.fermo) { o.v.y -= 9.8 * dt; p.addScaledVector(o.v, dt); const yt = terra(p.x, p.z) + 0.25; if (p.y < yt) { p.y = yt; o.v.y = Math.abs(o.v.y) * 0.3; o.v.x *= 0.5; o.v.z *= 0.5; if (o.v.y < 0.5) o.fermo = true; } }
      else p.y = terra(p.x, p.z) + 0.3 + Math.sin(t * 3 + i) * 0.05;
      if (d < 0.75) { stato.teste++; salva(); guadagno('+1'); A.suono('carrello', 0.25); g.remove(o.s); cadute.splice(i, 1); }
      else if (o.t > 120) { g.remove(o.s); cadute.splice(i, 1); }
    }
  }

  /* ---------------- chi muore lascia teste di margherita ---------------- */
  const morteO = (n, p) => { lasciaTesta(p.x, p.z, 1); };
  const morteB = b => { lasciaTesta(b.x, b.z, 2); };

  /* ---------------- la canzone: la compri, la metti tu quando sei nei guai ---------------- */
  let guaiDetto = -99;
  function canzone() {
    if (!attivo || aperto) return;
    if (!stato.canzone) { say('la canzone si compra dal robot della piazza: quando la metti, le margherite ballano invece di attaccare'); return; }
    if (disco.attiva) { disco.ferma(); say('la musica si ferma. la prossima fra mezz\'ora'); disegnaHud(); return; }
    const r = restaCanzone(); if (r > 0) { say('la canzone si ricarica: ancora ' + Math.ceil(r / 60000) + ' minuti'); A.suono('vuoto', 0.4); return; }
    stato.canzoneT = Date.now(); scrivi(); disco.avvia(); disegnaHud();
  }

  /* ---------------- i bersagli di chi ti aiuta ---------------- */
  // margherite vive e vicine, banditi in piedi, droni e robot nemici
  function bersagli(da, R) {
    const l = [];
    O.nemici.forEach(n => { if (n.morto || n.lontana || n.preso || n.volo) return; const p = n.g.position; if (Math.hypot(p.x - da.x, p.z - da.z) < R) l.push({ p, parti: n.parti }); });
    banditi().forEach(b => { if (b.morto || b.stato === 'nascosto' || b.stato === 'dorme') return;   // chi dorme non lo svegliano i tuoi droni: il covo e' roba tua
 if (Math.hypot(b.x - da.x, b.z - da.z) < R) l.push({ p: V3(b.x, b.q, b.z), parti: b.parti }); });
    M.droni.forEach(d => { if (d.morto) return; const p = d.g.position; if (p.distanceTo(da) < R) l.push({ p, parti: d.parti, volo: true }); });
    M.robot.forEach(s => { if (s.morto || s.gentile) return; const p = s.g.position; if (Math.hypot(p.x - da.x, p.z - da.z) < R) l.push({ p, parti: s.parti }); });
    // il boss di ferro (giganti.js): grosso, lo si vede da piu' lontano
    const GG = window.__giganti, B = GG && GG.boss;
    if (B && B.stato === 'cammina' && B.parti.length && Math.hypot(B.x - da.x, B.z - da.z) < R + 14) l.push({ p: V3(B.x, da.y, B.z), parti: B.parti, boss: true });
    return l;
  }
  const rayV = new THREE.Raycaster();
  function libera(a, b) {   // nessun muro fra a e b (coordinate locali)
    tmp.copy(a); g.localToWorld(tmp); tmp2.copy(b); g.localToWorld(tmp2); const dd = tmp2.clone().sub(tmp), L = dd.length();
    rayV.set(tmp, dd.multiplyScalar(1 / L)); rayV.far = L - 0.5; return !rayV.intersectObjects(ostacoli, false).length;
  }
  const tracM = new THREE.LineBasicMaterial({ color: 0xffd070, transparent: true, opacity: 0.9 }), tracce = [];
  for (let i = 0; i < 10; i++) { const ge = new THREE.BufferGeometry().setFromPoints([V3(), V3()]); const l = new THREE.Line(ge, tracM); l.visible = false; l.frustumCulled = false; l.raycast = () => { }; g.add(l); tracce.push({ l, t: 0 }); }
  let trI = 0;
  function spara(da, bers, forza) {
    const part = bers.parti.find(m => (m.userData.parte === 'busto' || m.userData.parte === 'torso') && !m.userData.via) || bers.parti.find(m => !m.userData.via); if (!part) return false;
    part.getWorldPosition(tmp); const pw = tmp.clone(), pl = g.worldToLocal(tmp.clone());
    if (!libera(da, pl)) return false;
    const tr = tracce[trI]; trI = (trI + 1) % tracce.length; const pa = tr.l.geometry.attributes.position; pa.setXYZ(0, da.x, da.y, da.z); pa.setXYZ(1, pl.x, pl.y, pl.z); pa.needsUpdate = true; tr.l.visible = true; tr.t = 0.06;
    stanza.colpisci(part, pw, pl.clone().sub(da).normalize(), forza);
    if (da.distanceTo(cam) < 20) A.suono('pistola', 0.1);
    return true;
  }

  /* ---------------- i modelli: torretta, sacchi, drone, robot ---------------- */
  const ferroM = new THREE.MeshStandardMaterial({ color: 0x4a4e52, metalness: 0.8, roughness: 0.4 }), scuroM = new THREE.MeshStandardMaterial({ color: 0x1e2022, metalness: 0.6, roughness: 0.5 });
  const verdeM = new THREE.MeshBasicMaterial({ color: 0x8aff6a, toneMapped: false }), bluM = new THREE.MeshBasicMaterial({ color: 0x6ac8ff, toneMapped: false });
  const sacchiM = new THREE.MeshStandardMaterial({ color: 0x8a7a52, roughness: 0.95 }), robotM = new THREE.MeshStandardMaterial({ color: 0x8a8e84, metalness: 0.7, roughness: 0.4 });
  function modello(tipo) {
    const m = new THREE.Group();
    if (tipo === 'torretta') {
      for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + Math.PI / 6, z = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.95, 8), ferroM); z.position.set(Math.cos(a) * 0.2, 0.44, Math.sin(a) * 0.2); z.rotation.set(Math.sin(a) * 0.42, 0, -Math.cos(a) * 0.42); m.add(z); }
      const testa = new THREE.Group(); testa.position.y = 1.0; m.add(testa);
      testa.add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.42), ferroM));
      const scudo = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.03), scuroM); scudo.position.set(0, 0.06, 0.24); testa.add(scudo);
      const canna = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.5, 10), scuroM); canna.rotation.x = Math.PI / 2; canna.position.set(0, 0.02, 0.5); testa.add(canna);
      const occ = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), verdeM); occ.position.set(0.1, 0.15, 0.13); testa.add(occ);
      const cono = new THREE.Mesh(new THREE.CircleGeometry(2.6, 24, -Math.PI / 2 - 1.15, 2.3), new THREE.MeshBasicMaterial({ color: 0x5aff4a, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide })); cono.rotation.x = -Math.PI / 2; cono.position.y = 0.03; cono.raycast = () => { }; m.add(cono);
      m.userData.testa = testa; m.userData.occ = occ;
    } else if (tipo === 'sacchi') {
      [[5, 0.14, 0], [4, 0.42, 0.2], [3, 0.7, 0.4]].forEach(([n, y, o]) => { for (let k = 0; k < n; k++) { const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.24, 3, 8), sacchiM); s.rotation.z = Math.PI / 2; s.scale.set(1, 1, 0.8); s.position.set(-0.8 + o + k * 0.4, y, 0); m.add(s); } });
    } else if (tipo === 'drone') {
      const corpo = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), scuroM); corpo.scale.set(1.2, 0.55, 1.2); m.add(corpo);
      const eliche = [];
      for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.PI / 4, br = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.03), scuroM); br.position.set(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15); br.rotation.y = -a; m.add(br); const el = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.004, 0.025), new THREE.MeshBasicMaterial({ color: 0x9aa0a4, transparent: true, opacity: 0.55 })); el.position.set(Math.cos(a) * 0.27, 0.03, Math.sin(a) * 0.27); m.add(el); eliche.push(el); }
      const luce = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), verdeM); luce.position.set(0, -0.02, 0.13); m.add(luce);
      m.userData.eliche = eliche;
    } else if (tipo === 'robot') {
      const busto = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.32, 4, 12), robotM); busto.scale.z = 0.75; busto.position.y = 1.02; m.add(busto);
      const petto = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.02), verdeM); petto.position.set(0, 1.08, 0.17); m.add(petto);
      const t2 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), robotM); t2.scale.set(1, 0.85, 0.95); t2.position.y = 1.5; m.add(t2);
      const vis = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.06), verdeM); vis.position.set(0, 1.51, 0.12); m.add(vis);
      m.userData.gambe = [-1, 1].map(k => { const pv = new THREE.Group(); pv.position.set(k * 0.12, 0.72, 0); m.add(pv); const co = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.36, 10), robotM); co.position.y = -0.18; pv.add(co); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 8), scuroM); st.position.y = -0.5; pv.add(st); const pd = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.2), scuroM); pd.position.set(0, -0.69, 0.03); pv.add(pd); return pv; });
      const ar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 10), scuroM); ar.rotation.x = Math.PI / 2; ar.position.set(0.3, 1.05, 0.18); m.add(ar);
    }
    m.traverse(o => { if (o.isMesh) o.castShadow = !!hi; });
    return m;
  }

  /* ---------------- le cose messe e chi ti segue ---------------- */
  const cose = [];   // { tipo, gr, x, z, y, ... }
  const inv = { torretta: 0, sacchi: 0 };
  let scelta = 'torretta';
  /* IL CANTIERE (come in Lucidus): B lo accende e sceglie cosa mettere (torretta, sacchi, poi si spegne); davanti a te
     si vede il fantasma di dove andra', verde se ci sta e rosso se no; V (sul telefono il tasto METTI) lo mette.
     F su una cosa messa: se e' rotta la ripari (2 teste), se no la riprendi. Le cose messe hanno la vita (la barra
     sopra): le rompono le esplosioni e i robot dell'assedio che ci passano addosso. */
  let modo = false;
  const fantM = new THREE.MeshBasicMaterial({ color: 0x8aff6a, transparent: true, opacity: 0.2, depthWrite: false });
  const fantCM = new THREE.MeshBasicMaterial({ color: 0x8aff6a, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide });   // il cono di tiro, appena accennato
  const fantasmi = {}, camW = V3(), nulla = () => { };
  const fantasma = tipo => { if (!fantasmi[tipo]) { const m = modello(tipo); m.traverse(q => { if (q.isMesh) { q.material = q.geometry.type === 'CircleGeometry' ? fantCM : fantM; q.castShadow = false; q.raycast = nulla; } }); m.visible = false; g.add(m); fantasmi[tipo] = m; } return fantasmi[tipo]; };
  const dove = () => { const yaw = ctx.viaggio.st.yaw, d = scelta === 'sacchi' ? 1.8 : 1.6; return { yaw, x: cam.x - Math.sin(yaw) * d, z: cam.z - Math.cos(yaw) * d }; };
  const ciSta = (x, z) => libero(x, z) && !cose.some(o => !o.segue && Math.hypot(o.x - x, o.z - z) < 0.9);
  const barraG = new THREE.PlaneGeometry(0.6, 0.06), barraBM = new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.7, depthWrite: false }), barraVM = new THREE.MeshBasicMaterial({ color: 0x8aff6a, toneMapped: false }), barraRM = new THREE.MeshBasicMaterial({ color: 0xff4a3a, toneMapped: false });
  const barra = y => { const b = new THREE.Group(); b.position.y = y; const fondo = new THREE.Mesh(barraG, barraBM), pieno = new THREE.Mesh(barraG, barraVM); pieno.position.z = 0.002; [fondo, pieno].forEach(m => { m.raycast = nulla; m.userData.barra = true; b.add(m); }); b.userData.pieno = pieno; b.visible = false; return b; };
  const nomeC = o => o.tipo === 'sacchi' ? 'i sacchi' : 'la torretta';
  const etichetta = o => o.hp < o.max ? `${nomeC(o)} · riparala (2 teste) · ${Math.ceil(o.hp / o.max * 100)}%` : `${nomeC(o)} · riprendila`;
  const registra = o => { o.voci = []; o.gr.traverse(m => { if (m.isMesh && !m.userData.barra && m.geometry.type !== 'CircleGeometry') { const v = { mesh: m, view: {}, get label() { return etichetta(o); }, action: () => tocca(o) }; interact.push(v); o.voci.push(v); } }); };
  function togli(o, riprendi) {
    if (o.gr.parent) o.gr.parent.remove(o.gr);
    (o.voci || []).forEach(v => { const i = interact.indexOf(v); if (i >= 0) interact.splice(i, 1); });
    if (o.col) { const i = colliders.indexOf(o.col); if (i >= 0) colliders.splice(i, 1); }
    o.gr.traverse(q => { const i = ostacoli.indexOf(q); if (i >= 0) ostacoli.splice(i, 1); });
    const i = cose.indexOf(o); if (i >= 0) cose.splice(i, 1);
    if (riprendi) { inv[o.tipo] = (inv[o.tipo] || 0) + 1; A.suono('carrello', 0.5); say(nomeC(o) + ': ripres' + (o.tipo === 'sacchi' ? 'i' : 'a') + ' (' + inv[o.tipo] + ')'); }
    else { E.emetti(V3(o.x, o.y + 0.6, o.z), V3(0, 1, 0), 40, 3, COLORI.SCINTILLA, 1.6); E.emetti(V3(o.x, o.y + 0.4, o.z), V3(0, 1, 0), 30, 2, COLORI.POLVERE, 1.4); A.suono('tonfo', 0.8); say(nomeC(o) + ': distrutt' + (o.tipo === 'sacchi' ? 'i' : 'a')); }
    disegnaHud();
  }
  function tocca(o) {
    if (o.hp < o.max) {
      if (stato.teste < 2) { say('per ripararla servono 2 teste di margherita'); return; }
      stato.teste -= 2; salva(); o.hp = o.max; A.suono('carrello', 0.6); E.emetti(V3(o.x, o.y + 0.8, o.z), V3(0, 1, 0), 18, 1.6, COLORI.SCINTILLA, 1.2); say(nomeC(o) + ': come nuov' + (o.tipo === 'sacchi' ? 'i' : 'a') + ' (−2 teste)'); disegnaHud(); return;
    }
    togli(o, true);
  }
  function dannoCose(x, z, R, danno) {
    for (const o of cose.slice()) { if (o.segue || o.hp == null) continue; const d = Math.hypot(o.x - x, o.z - z); if (d < R) { o.hp -= danno * (1 - d / R * 0.6); if (o.hp <= 0) togli(o, false); } }
  }
  const conta = tipo => cose.filter(o => o.tipo === tipo).length;
  function metti() {
    if (!inv[scelta]) scelta = inv.torretta ? 'torretta' : inv.sacchi ? 'sacchi' : scelta;
    if (!inv[scelta]) { say('non hai niente da mettere: il robot della piazza vende torrette e sacchi (per teste di margherita)'); return; }
    const { yaw, x, z } = dove();
    if (!ciSta(x, z)) { say('qui non ci sta'); A.suono('tonfo', 0.2); return; }
    const tipo = scelta, gr = modello(tipo), y = terra(x, z); gr.position.set(x, y, z); g.add(gr);
    const o = { tipo, gr, x, z, y, t: 0, cd: 0, mT: 0, bers: null, dir: yaw + Math.PI };
    if (tipo === 'torretta') gr.rotation.y = o.dir;
    else { const giro = Math.abs(Math.sin(yaw)) > 0.707; gr.rotation.y = giro ? Math.PI / 2 : 0; o.col = { x, z, w: giro ? 0.6 : 2.0, d: giro ? 2.0 : 0.6 }; colliders.push(o.col); gr.traverse(q => { if (q.isMesh) ostacoli.push(q); }); }
    o.hp = o.max = tipo === 'sacchi' ? 160 : 100; o.barra = barra(tipo === 'sacchi' ? 1.15 : 1.55); gr.add(o.barra); registra(o);
    cose.push(o); inv[tipo]--; A.suono('tonfo', 0.6);
    say(tipo === 'torretta' ? 'la torretta guarda dove guardavi tu' + (stato.corrente ? ' · con la corrente spara il doppio' : '') : 'i sacchi: le margherite ci girano intorno, i colpi si fermano');
    disegnaHud();
  }
  function cambia() {
    const tipi = ['torretta', 'sacchi'].filter(k => inv[k] > 0);
    if (telefono) { scelta = scelta === 'torretta' ? 'sacchi' : 'torretta'; say('da mettere: ' + (scelta === 'sacchi' ? 'sacchi di sabbia' : 'torretta') + ' (' + (inv[scelta] || 0) + ')'); disegnaHud(); return; }
    if (!tipi.length) { modo = false; say('non hai niente da mettere: il robot della piazza vende torrette e sacchi (per teste di margherita)'); return; }
    if (!modo) { modo = true; scelta = tipi.includes(scelta) ? scelta : tipi[0]; } else { const i = tipi.indexOf(scelta); if (i >= 0 && i + 1 < tipi.length) scelta = tipi[i + 1]; else modo = false; }
    say(modo ? `cantiere: ${scelta === 'sacchi' ? 'sacchi di sabbia' : 'torretta'} (${inv[scelta]}) · V la mette, B cambia` : 'cantiere chiuso'); disegnaHud();
  }
  function schiera(tipo, dotazione) {
    const gr = modello(tipo), a = Math.random() * 6.28, x = cam.x + Math.cos(a) * 1.2, z = cam.z + Math.sin(a) * 1.2;
    const o = { tipo, gr, x, z, y: tipo === 'drone' ? cam.y + 0.6 : terra(x, z), t: Math.random() * 9, cd: 0, mT: 0, bers: null, segue: true, k: conta(tipo), dotazione };
    gr.position.set(o.x, o.y, o.z); g.add(gr); cose.push(o);
    E.emetti(V3(o.x, o.y + 0.4, o.z), V3(0, 1, 0), 12, 1.4, COLORI.SCINTILLA, 1.1);
  }
  function mira(o, da, R, forza, cad, dt) {
    o.mT -= dt; if (o.bers && (o.bers.parti.every(m => m.userData.via))) o.bers = null;
    if (o.mT <= 0) { o.mT = 0.3; let best = null, bd = R; for (const b of bersagli(da, R)) { const d = b.p.distanceTo(da); if (d < bd && (!o.cono || Math.abs(Math.atan2(Math.sin(Math.atan2(b.p.x - o.x, b.p.z - o.z) - o.dir), Math.cos(Math.atan2(b.p.x - o.x, b.p.z - o.z) - o.dir))) < 1.15)) { bd = d; best = b; } } o.bers = best; }
    if (o.bers && o.cd <= 0) { o.cd = cad; if (!spara(da, o.bers, forza)) { o.bers = null; o.mT = 0; } }
  }
  let colpiT = 0;
  function aggiornaCose(dt, t) {
    const yaw = ctx.viaggio.st.yaw;
    /* i nemici rompono torrette e sacchi: banditi e margherite che ci arrivano addosso, il boss che ci passa vicino */
    colpiT -= dt; if (colpiT <= 0) { colpiT = 0.5;
      const GG = window.__giganti, B = GG && GG.boss && GG.boss.stato === 'cammina' ? GG.boss : null;
      for (const o of cose.slice()) { if (o.segue || o.hp == null) continue; let dn = 0;
        banditi().forEach(b => { if (!b.morto && b.stato !== 'nascosto' && b.stato !== 'dorme' && Math.hypot(b.x - o.x, b.z - o.z) < 1.8) dn += 7; });
        O.nemici.forEach(n => { if (!n.morto && !n.lontana && Math.hypot(n.g.position.x - o.x, n.g.position.z - o.z) < 1.3) dn += 4; });
        if (B && Math.hypot(B.x - o.x, B.z - o.z) < 7) dn += 45;
        if (dn) { o.hp -= dn; if (o.hp <= 0) togli(o, false); }
      }
    }
    for (const o of cose) {
      o.t += dt; o.cd -= dt;
      if (o.tipo === 'torretta') {
        o.cono = true; const da = V3(o.x, o.y + 1.02, o.z);
        mira(o, da, 16, 0.32, stato.corrente ? 0.26 : 0.42, dt);
        const tst = o.gr.userData.testa, vuole = o.bers ? Math.atan2(Math.sin(Math.atan2(o.bers.p.x - o.x, o.bers.p.z - o.z) - o.dir), Math.cos(Math.atan2(o.bers.p.x - o.x, o.bers.p.z - o.z) - o.dir)) : Math.sin(o.t * 0.7) * 0.9;
        tst.rotation.y += (vuole - tst.rotation.y) * Math.min(1, dt * (o.bers ? 10 : 1.5));
        o.gr.userData.occ.material = stato.corrente ? bluM : verdeM;
      } else if (o.tipo === 'drone') {
        const lato = [1, -1, 0][o.k % 3], rx = Math.cos(yaw), rz = -Math.sin(yaw), bx = Math.sin(yaw), bz = Math.cos(yaw);
        const tx = cam.x + rx * 0.9 * lato + bx * (lato ? 0.4 : 0.8), tz = cam.z + rz * 0.9 * lato + bz * (lato ? 0.4 : 0.8), ty = cam.y + (lato ? 0.55 : 0.9) + Math.sin(o.t * 2.6 + o.k) * 0.07;
        const k = Math.min(1, dt * 3); o.x += (tx - o.x) * k; o.z += (tz - o.z) * k; o.y += (ty - o.y) * k; o.gr.position.set(o.x, o.y, o.z);
        o.gr.userData.eliche.forEach((e2, i) => { e2.rotation.y += dt * (40 + i * 3); });
        mira(o, o.gr.position, 15, 0.5, 0.36, dt);
        const want = o.bers ? Math.atan2(o.bers.p.x - o.x, o.bers.p.z - o.z) : yaw + Math.PI; let da = want - o.gr.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); o.gr.rotation.y += da * Math.min(1, dt * 7);
      } else if (o.tipo === 'robot') {
        const dC = Math.hypot(cam.x - o.x, cam.z - o.z), ferma = o.bers ? 5 : 2.6;
        if (dC > ferma) { const sp = 2.4 * dt, ux = (cam.x - o.x) / dC, uz = (cam.z - o.z) / dC, nx = o.x + ux * sp, nz = o.z + uz * sp; if (libero(nx, nz)) { o.x = nx; o.z = nz; } else if (libero(nx, o.z)) o.x = nx; else if (libero(o.x, nz)) o.z = nz; else if (dC > 25) { o.x = cam.x - Math.sin(yaw) * -1.5; o.z = cam.z - Math.cos(yaw) * -1.5; } o.gr.userData.gambe.forEach((q, i) => { q.rotation.x = Math.sin(o.t * 9 + i * Math.PI) * 0.5; }); }
        if (dC > 40) { o.x = cam.x + 1; o.z = cam.z + 1; }   // rimasto indietro (una scala, un tombino): ti raggiunge
        o.y = terra(o.x, o.z); o.gr.position.set(o.x, o.y, o.z);
        const tx = o.bers ? o.bers.p.x : cam.x, tz = o.bers ? o.bers.p.z : cam.z; o.gr.rotation.y = Math.atan2(tx - o.x, tz - o.z);
        mira(o, V3(o.x, o.y + 1.05, o.z), 13, 0.7, 0.42, dt);
      }
    }
    tracce.forEach(tr => { if (tr.t > 0) { tr.t -= dt; if (tr.t <= 0) tr.l.visible = false; } });
  }

  /* ---------------- il negozio del robot gentile ---------------- */
  const MERCE = [
    { id: 'torretta', nome: 'Torretta', desc: 'spara da sola davanti a sé. V la mette dove guardi (sul telefono METTI)', prezzo: 8 },
    { id: 'sacchi', nome: 'Sacchi di sabbia ×3', desc: 'una barricata: le margherite ci girano intorno, i colpi si fermano', prezzo: 3 },
    { id: 'drone', nome: 'Drone', desc: 'ti vola alla spalla e spara a chi ti viene addosso. massimo 3', prezzo: 10 },
    { id: 'robot', nome: 'Robot', desc: 'cammina con te e spara. massimo 2', prezzo: 16 },
    { id: 'corrente', nome: 'Allaccio alla corrente', desc: 'la rete della città: due droni in dotazione, le torrette sparano il doppio', prezzo: 14, una: true },
    { id: 'canzone', nome: 'La canzone ♪', desc: 'la metti tu quando sei nei guai: si fa notte e le margherite ballano invece di attaccare. poi si ricarica per mezz’ora', prezzo: 20, una: true },
    { id: 'cura', nome: 'Cura', desc: '+60 vita', prezzo: 3 },
    { id: 'mitra', nome: 'Mitra', desc: 'trenta colpi a raffica', prezzo: 12, arma: true },
    { id: 'carabina', nome: 'Carabina', desc: 'col cannocchiale: trapassa', prezzo: 14, arma: true },
    { id: 'mazza', nome: 'Mazza', desc: 'spacca tutto, anche le teste', prezzo: 6, arma: true },
    { id: 'lanciagranate', nome: 'Lanciagranate', desc: 'per le strade della Edward', prezzo: 22, arma: true }
  ].filter(it => !it.arma || A.armi[it.id]);
  const neg = document.createElement('div');
  neg.style.cssText = 'position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;background:rgba(6,8,6,.62);font-family:Inconsolata,Consolas,monospace';
  neg.innerHTML = '<div style="width:min(560px,94vw);max-height:86vh;overflow:auto;background:rgba(14,18,14,.96);border:1px solid rgba(140,255,150,.35);border-radius:10px;padding:16px 16px 12px;color:#e8f0d8;box-shadow:0 10px 40px #000"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><b style="font-size:18px;letter-spacing:.06em;color:#9aff7a">IL ROBOT · NEGOZIO</b><span data-k="teste" style="color:#ffe27a"></span></div><div data-k="voce" style="opacity:.75;font-size:12.5px;margin:4px 0 12px;font-style:italic"></div><div data-k="lavoro"></div><div data-k="lista" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"></div><div data-k="chiudi" style="margin-top:12px;text-align:center;padding:10px;border:1px solid rgba(200,230,200,.3);border-radius:8px;cursor:pointer">chiudi (F)</div></div>';
  document.body.appendChild(neg);
  const $n = k => neg.querySelector(`[data-k="${k}"]`);
  let aperto = false;
  // il robot spiega solo la premessa: nient'altro (niente lavori, niente incarichi)
  const PREMESSA = 'Edward White ha ucciso Dio. da quel giorno la realtà ha smesso di apparire com’era. Dio è morto, ed Edward è scomparso. bzz';
  const VOCI = [PREMESSA, 'Dio è morto. Edward è scomparso. le cose non sembrano più quelle che sono. bzz', 'da quando Edward White ha ucciso Dio, niente appare più com’era. bzz', 'Edward è sparito il giorno stesso. Dio no: Dio è morto. bzz'];
  let premessaDetta = false;
  function disegna() {
    $n('teste').textContent = '🌼 ' + stato.teste + ' teste';
    if (api.lavori) api.lavori($n('lavoro'), voce); else $n('lavoro').innerHTML = '';   // i lavori del robot (missioni.js), in cima
    const L = $n('lista'); L.innerHTML = '';
    MERCE.forEach(it => {
      const fatto = (it.una && stato[it.id]) || (it.arma && A.armi[it.id] && A.armi[it.id].presa), caro = stato.teste < it.prezzo;
      const b = document.createElement('button');
      b.style.cssText = `text-align:left;font:13px Inconsolata,Consolas,monospace;color:#e8f0d8;background:${fatto ? 'rgba(80,255,110,.12)' : 'rgba(255,255,255,.035)'};border:1px solid ${fatto ? 'rgba(120,255,140,.55)' : 'rgba(200,230,200,.3)'};padding:10px 12px;cursor:pointer;touch-action:manipulation;display:flex;flex-direction:column;gap:3px;border-radius:6px`;
      b.innerHTML = `<span style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:14px">${it.nome}</b><span style="color:${caro && !fatto ? '#c46a5a' : '#ffe27a'}">${fatto ? 'preso' : it.prezzo + ' 🌼'}</span></span><span style="opacity:.7;font-size:11.5px">${it.desc}</span>`;
      b.addEventListener('click', e => { e.stopPropagation(); compra(it); });
      L.appendChild(b);
    });
  }
  const voce = s => { $n('voce').textContent = '«' + s + '»'; };
  function compra(it) {
    if ((it.una && stato[it.id]) || (it.arma && A.armi[it.id].presa)) { voce('ce l\'hai già. bzz'); return; }
    if (stato.teste < it.prezzo) { voce('ti mancano ' + (it.prezzo - stato.teste) + ' teste. le margherite le hanno ancora attaccate al collo'); return; }
    if (it.id === 'drone' && conta('drone') - cose.filter(o => o.dotazione).length >= 3) { voce('tre droni bastano. bzz'); return; }
    if (it.id === 'robot' && conta('robot') >= 2) { voce('due robot. di più si pestano i piedi'); return; }
    stato.teste -= it.prezzo; scrivi(); A.suono('carrello', 0.5);
    if (it.id === 'torretta') { inv.torretta++; scelta = 'torretta'; voce('la torretta: ' + (telefono ? 'METTI' : 'V') + ' per metterla dove guardi'); }
    else if (it.id === 'sacchi') { inv.sacchi += 3; scelta = 'sacchi'; voce('tre sacchi. ' + (telefono ? 'METTI' : 'V') + ' per metterli, ' + (telefono ? 'tieni premuto METTI' : 'B') + ' per cambiare'); }
    else if (it.id === 'drone') { schiera('drone'); voce('il drone è tuo. ti segue'); }
    else if (it.id === 'robot') { schiera('robot'); voce('un fratello. ti segue e spara'); }
    else if (it.id === 'corrente') { stato.corrente = true; scrivi(); dotazione(); voce('sei allacciato alla rete. due droni in dotazione, e le torrette vanno a corrente'); }
    else if (it.id === 'canzone') { stato.canzone = true; scrivi(); voce('è tua. quando sei nei guai mettila: ' + (telefono ? 'il tasto rosa ♪' : 'N') + '. poi si ricarica per mezz’ora'); }
    else if (it.id === 'cura') { A.vita = Math.min(100, A.vita + 60); A.hud && A.hud(); voce('mangiala piano'); }
    else if (it.arma) { A.armi[it.id].presa = false; A.prendi(it.id); voce('ottima scelta. bzz'); }
    disegna(); disegnaHud();
  }
  function dotazione() { if (!stato.corrente) return; const n = cose.filter(o => o.dotazione).length; for (let k = n; k < 2; k++) schiera('drone', true); }
  function apri() {
    if (aperto || !attivo) return; aperto = true;
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { }
    A.grilletto = false; A.stanza = null; ctx.viaggio.enable(false);
    neg.style.display = 'flex'; voce(premessaDetta ? VOCI[(Math.random() * VOCI.length) | 0] : PREMESSA); premessaDetta = true; disegna();
    if (window.Tutorial3D) window.Tutorial3D.cosa('negozio-fuori', telefono, ctx);
  }
  function chiudi() { if (!aperto) return; aperto = false; neg.style.display = 'none'; ctx.viaggio.enable(true); A.stanza = stanza; A.hud && A.hud(); }
  $n('chiudi').addEventListener('click', e => { e.stopPropagation(); chiudi(); });
  neg.addEventListener('click', e => { if (e.target === neg) chiudi(); });
  negoziante.parti.forEach(m => interact.push({ mesh: m, label: 'il robot · il negozio', view: null, action: apri }));

  /* ---------------- IL MINIGIOCO DELLE CASE: la cassaforte (nelle botteghe, la cassa) ----------------
     Sul quadrante gira una lancetta: quando passa sullo spicchio verde, premi (F, spazio, clic, tocco).
     Tre scatti giusti e si apre: teste di margherita. Ogni scatto lo spicchio si stringe, la lancetta
     accelera e cambia verso. Uno sbagliato e scatta l'allarme: arrivano le margherite dalla porta, e la
     serratura si blocca per un minuto e mezzo. */
  const sc = document.createElement('div');
  sc.style.cssText = 'position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;flex-direction:column;gap:10px;background:rgba(6,5,4,.55);font-family:Inconsolata,Consolas,monospace;color:#f0e8d8;touch-action:none;user-select:none;-webkit-user-select:none';
  sc.innerHTML = '<b data-k="tit" style="font-size:17px;letter-spacing:.1em"></b><canvas data-k="q" width="280" height="280" style="width:min(280px,70vw);height:min(280px,70vw)"></canvas><div data-k="sotto" style="font-size:13px;opacity:.85;text-align:center;max-width:86vw"></div>';
  document.body.appendChild(sc);
  const $s = k => sc.querySelector(`[data-k="${k}"]`), qc = $s('q').getContext('2d');
  let scasso = null;
  const dAng = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  function scassina(casa) {
    if (!attivo || aperto || scasso) return;
    const cassa = casa.tipo === 'bottega';
    if (casa.aperta) { say(cassa ? 'la cassa è vuota: l\'hai già aperta' : 'la cassaforte è aperta, e vuota'); return; }
    const resta = (casa.bloccata || 0) - performance.now(); if (resta > 0) { say('la serratura è bloccata: riprova fra ' + Math.ceil(resta / 1000) + ' secondi'); A.suono('vuoto', 0.5); return; }
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { }
    A.grilletto = false; A.stanza = null; ctx.viaggio.enable(false);
    scasso = { casa, cassa, passo: 0, a: Math.random() * 6.28, v: 2.3, b: 0, largo: 0.95, esito: null, fine: 0, lampo: 0 };
    scasso.b = scasso.a + Math.PI * (0.7 + Math.random() * 0.6);
    $s('tit').textContent = cassa ? 'LA CASSA' : 'LA CASSAFORTE';
    $s('sotto').textContent = (telefono ? 'tocca' : 'F, spazio o clic') + ' quando la lancetta è sul verde · tre scatti · uno sbagliato fa scattare l\'allarme';
    sc.style.display = 'flex';
  }
  function scatto() {
    const s = scasso; if (!s || s.esito) return;
    if (Math.abs(dAng(s.a, s.b)) < s.largo / 2) {
      s.passo++; s.lampo = 0.25; A.suono('caricatore', 0.7);
      if (s.passo >= 3) {
        s.esito = 'aperta'; s.fine = 1.3; s.casa.aperta = true; A.suono('pompa', 0.7);
        const n = s.cassa ? 4 + ((Math.random() * 3) | 0) : 6 + ((Math.random() * 4) | 0);
        lasciaTesta(s.casa.cx, s.casa.cz, n); $s('sotto').textContent = 'aperta! ' + n + ' teste di margherita';
      } else { s.largo *= 0.72; s.v = -Math.sign(s.v) * Math.abs(s.v) * 1.3; s.b = s.a + Math.PI * (0.6 + Math.random() * 0.8) * (Math.random() < 0.5 ? 1 : -1); }
    } else {
      s.esito = 'allarme'; s.fine = 1.3; s.casa.bloccata = performance.now() + 90000; A.suono('urlo', 0.8); A.suono('vuoto', 0.8);
      $s('sotto').textContent = 'scatta l\'allarme! arrivano dalla porta';
      // le margherite che l'allarme chiama: dalla strada, davanti alla porta
      const p = s.casa.porta; if (p) for (let k = 0; k < 2 + ((Math.random() * 2) | 0); k++) { const x = p.x + (Math.random() - 0.5) * 2, z = p.z + (Math.random() - 0.5) * 2; if (libero(x, z)) O.nuova(seme++, { x, z }, 'scatto', { scatto: 0.8 + k * 0.3 }); }
      O.allarme && O.allarme();
    }
  }
  function chiudiScasso() { if (!scasso) return; scasso = null; sc.style.display = 'none'; ctx.viaggio.enable(true); A.stanza = stanza; A.hud && A.hud(); }
  function disegnaScasso(dt) {
    const s = scasso; if (!s) return;
    if (s.esito) { s.fine -= dt; if (s.fine <= 0) { chiudiScasso(); return; } } else s.a += s.v * dt;
    if (s.lampo > 0) s.lampo -= dt;
    const f = qc, R = 110; f.clearRect(0, 0, 280, 280); f.save(); f.translate(140, 140);
    // il quadrante: acciaio, le tacche, i numeri
    const gr = f.createRadialGradient(-30, -30, 10, 0, 0, R + 14); gr.addColorStop(0, '#6a6e70'); gr.addColorStop(1, '#1c1e20'); f.fillStyle = gr; f.beginPath(); f.arc(0, 0, R + 12, 0, 7); f.fill();
    f.strokeStyle = '#0c0c0c'; f.lineWidth = 3; f.stroke();
    // lo spicchio giusto (rosso se e' scattato l'allarme)
    f.fillStyle = s.esito === 'allarme' ? 'rgba(255,60,40,.75)' : s.lampo > 0 ? 'rgba(200,255,160,.95)' : 'rgba(90,230,90,.7)';
    f.beginPath(); f.moveTo(0, 0); f.arc(0, 0, R, s.b - s.largo / 2 - Math.PI / 2, s.b + s.largo / 2 - Math.PI / 2); f.closePath(); f.fill();
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2 - Math.PI / 2, l = i % 5 ? 8 : 16; f.strokeStyle = i % 5 ? 'rgba(230,230,220,.5)' : '#e8e4d8'; f.lineWidth = i % 5 ? 1.5 : 2.5; f.beginPath(); f.moveTo(Math.cos(a) * (R - l), Math.sin(a) * (R - l)); f.lineTo(Math.cos(a) * R, Math.sin(a) * R); f.stroke(); }
    f.fillStyle = '#e8e4d8'; f.font = 'bold 14px Consolas,monospace'; f.textAlign = 'center'; f.textBaseline = 'middle'; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2; f.fillText(String(i * 10), Math.cos(a) * (R - 30), Math.sin(a) * (R - 30)); }
    // la manopola, la lancetta
    f.fillStyle = '#2a2c2e'; f.beginPath(); f.arc(0, 0, 34, 0, 7); f.fill(); f.strokeStyle = '#8a8e90'; f.lineWidth = 2; f.stroke();
    f.rotate(s.a); f.strokeStyle = '#ffd24a'; f.lineWidth = 5; f.lineCap = 'round'; f.beginPath(); f.moveTo(0, 10); f.lineTo(0, -R + 6); f.stroke(); f.restore();
    // i tre scatti
    for (let i = 0; i < 3; i++) { f.fillStyle = i < s.passo ? '#8aff6a' : 'rgba(255,255,255,.2)'; f.beginPath(); f.arc(140 + (i - 1) * 22, 273, 5, 0, 7); f.fill(); }
  }
  sc.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); scatto(); });

  /* ---------------- i tasti: V mette, B cambia; sul telefono un tasto solo ---------------- */
  addEventListener('keydown', e => {
    if (!attivo) return;
    if (scasso) { e.stopImmediatePropagation(); e.preventDefault(); if (e.code === 'Escape') chiudiScasso(); else if (e.code === 'KeyF' || e.code === 'Space' || e.code === 'Enter') scatto(); return; }
    if (aperto) { if (e.code === 'KeyF' || e.code === 'Escape') { e.stopImmediatePropagation(); chiudi(); } return; }
    if (e.code === 'KeyV') metti();
    else if (e.code === 'KeyB') cambia();
    else if (e.code === 'KeyN') canzone();
  }, true);
  const tasto = document.createElement('div');
  tasto.style.cssText = 'position:fixed;left:max(18px,env(safe-area-inset-left));bottom:max(190px,calc(env(safe-area-inset-bottom) + 190px));z-index:14;display:none;padding:11px 14px;border-radius:10px;font:600 12px Inconsolata,Consolas,monospace;color:#e8ffe0;background:rgba(40,120,30,.32);border:1.5px solid rgba(160,255,140,.55);touch-action:none;user-select:none;-webkit-user-select:none;text-align:center';
  document.body.appendChild(tasto);
  let premT = 0, premuto = false;
  tasto.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); premuto = true; premT = performance.now(); clearTimeout(tasto._t); tasto._t = setTimeout(() => { if (premuto) { premuto = false; cambia(); } }, 420); });
  tasto.addEventListener('pointerup', e => { e.stopPropagation(); e.preventDefault(); if (premuto) { premuto = false; clearTimeout(tasto._t); metti(); } });
  tasto.addEventListener('pointercancel', () => { premuto = false; clearTimeout(tasto._t); });
  const nota = document.createElement('div');
  nota.style.cssText = 'position:fixed;left:max(18px,env(safe-area-inset-left));bottom:max(250px,calc(env(safe-area-inset-bottom) + 250px));z-index:14;display:none;width:58px;height:58px;border-radius:50%;align-items:center;justify-content:center;flex-direction:column;font:700 22px Inconsolata,Consolas,monospace;color:#ffe0f6;background:radial-gradient(circle at 35% 30%,rgba(255,120,220,.45),rgba(120,30,110,.4));border:1.5px solid rgba(255,170,240,.7);box-shadow:0 0 14px rgba(255,90,200,.45);touch-action:none;user-select:none;-webkit-user-select:none';
  nota.innerHTML = '<span>♪</span><span style="font-size:8px;letter-spacing:.08em;margin-top:-2px">CANZONE</span>';
  document.body.appendChild(nota);
  nota.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); canzone(); });

  /* ---------------- ogni fotogramma ---------------- */
  let hudT = 0, vicinoDetto = 0;
  function update(t, dt, camL) {
    if (!attivo) return;
    cam.copy(camL);
    aggiornaTeste(dt, t); aggiornaCose(dt, t); disegnaScasso(dt);
    { const vuole = (telefono ? (inv.torretta || inv.sacchi) : modo) && !aperto && !scasso && inv[scelta] > 0 && !A.morto; for (const k in fantasmi) fantasmi[k].visible = false;
      if (vuole) { const f = fantasma(scelta), p = dove(); f.visible = true; f.position.set(p.x, terra(p.x, p.z), p.z); f.rotation.y = scelta === 'torretta' ? p.yaw + Math.PI : (Math.abs(Math.sin(p.yaw)) > 0.707 ? Math.PI / 2 : 0); fantM.color.setHex(ciSta(p.x, p.z) ? 0x8aff6a : 0xff4a3a); fantCM.color.copy(fantM.color); }
      ctx.camera.getWorldPosition(camW); for (const o of cose) if (o.barra) { const r = Math.max(0, o.hp / o.max); o.barra.visible = r < 0.999; if (o.barra.visible) { const p = o.barra.userData.pieno; p.scale.x = Math.max(0.001, r); p.position.x = -(1 - r) * 0.3; p.material = r < 0.35 ? barraRM : barraVM; o.barra.lookAt(camW); } } }
    // sei nei guai e la canzone e' pronta: te lo ricorda (una volta ogni tanto)
    if (stato.canzone && A.vita < 35 && !A.morto && !disco.attiva && !restaCanzone() && t - guaiDetto > 45) { guaiDetto = t; say('sei nei guai: metti la canzone (' + (telefono ? 'tasto ♪' : 'N') + '). le margherite ballano e smettono di attaccare'); }
    const pronta = stato.canzone && (disco.attiva || !restaCanzone());
    nota.style.display = telefono && !aperto && pronta ? 'flex' : 'none'; if (pronta) nota.firstChild.textContent = disco.attiva ? '■' : '♪';
    if (salvaT > 0) { salvaT -= dt; if (salvaT <= 0) scrivi(); }
    if (guadT > 0) { guadT -= dt; if (guadT <= 0) disegnaHud(); }
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) toast.style.display = 'none'; }
    tasto.style.display = telefono && !aperto && (inv.torretta || inv.sacchi) ? 'block' : 'none';
    if (telefono) tasto.textContent = 'METTI ' + (scelta === 'sacchi' ? 'SACCHI' : 'TORRETTA') + ' ×' + (inv[scelta] || 0);
    // vicino al robot: come si apre il negozio
    const np = negoziante.g.position, dR = Math.hypot(np.x - cam.x, np.z - cam.z);
    if (dR < 3.2 && t - vicinoDetto > 25) { vicinoDetto = t; say(!premessaDetta ? 'il robot: «Edward White ha ucciso Dio. da quel giorno la realtà ha smesso di apparire com’era. Dio è morto, ed Edward è scomparso.» · ' + (telefono ? 'toccalo' : 'F') + ': il negozio' : (telefono ? 'il robot gentile: toccalo, è il negozio (paghi in teste di margherita)' : 'il robot gentile: F, è il negozio (paghi in teste di margherita)')); premessaDetta = true; }
    hudT -= dt; if (hudT <= 0) { hudT = 1; disegnaHud(); }
  }
  function attiva(v) {
    attivo = v; hud.style.display = v ? 'block' : 'none';
    if (!v) { chiudi(); chiudiScasso(); tasto.style.display = 'none'; nota.style.display = 'none'; toast.style.display = 'none'; scrivi(); }
    else { disegnaHud(); setTimeout(dotazione, 1500); }
    if (!v) { modo = false; for (const k in fantasmi) fantasmi[k].visible = false; }
  }
  const api = { update, attiva, canzone, scassina, dannoCose, premio: (a, b) => { scrivi(); annuncia(a, b); A.suono('carrello', 0.7); disegnaHud(); }, morteO, morteB, apri, chiudi, stato, cose, inv, lasciaTesta, get aperto() { return aperto || scasso != null; },
    salva: scrivi, aggiorna: () => disegnaHud(), ridisegna: () => { if (aperto) disegna(); }, hudRect: () => (hud.style.display === 'none' ? null : hud.getBoundingClientRect()), lavori: null };
  return api;
}
