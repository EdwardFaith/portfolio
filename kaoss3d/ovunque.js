/* =========================================================
   LE ARMI OVUNQUE — in ogni stanza del museo puoi tirar fuori
   un'arma e sparare: i muri si bucano, gli schermi si crepano (e
   continuano a funzionare), le bestie scoppiano e dopo un po' ne
   arriva un'altra. A te non fa male niente.

   Computer: 1…9 e 0 (o la rotella) la prendono in mano, X la ripone.
   In basso a destra il tasto lo dice sempre. Se il mirino e' su una cosa da usare, da vicino, il clic la usa.
   Telefono: la scheda dell'arma in basso la prende, RIPONI accanto la
   mette via (comandi.js). Gli stessi tasti valgono in Lucidus e fuori.
   Anche nel fanciullo (gioco1): con l'arma in mano lo stuzzicadenti
   aspetta; riposta, torna. Li' i colpi sono contati (st.scorte). I ragni e le tele si sparano,
   al fanciullo no: e' un bambino.

   I giochi (gioco2, fuori) hanno le loro regole: qui si esce,
   e quello che prendi li' resta li'. Nel museo hai pistola, mitra e fucile, e l'occhio
   se l'hai vinto: arsenale.js.
   Chi si puo' colpire: bestie.js, e la vita della piazza (piazza.js).
   ========================================================= */
import * as T from 'three';
import { armeria, effetti, COLORI } from './guerra.js';
import { BESTIE } from './bestie.js?v=2';
import { tua, SUBITO } from './arsenale.js?v=3';
import { riflessiArma } from './notte04/riflessi.js?v=2';

const GIOCHI = new Set(['gioco2', 'gioco3', 'fuori']), RITORNO = 26;
const SANGUE = { ROSSO: COLORI.ROSSO, bava: [[.30, .42, .10], [.18, .26, .05], [.52, .56, .22], [.30, .02, .02]], nero: [[.05, .02, .04], [.10, .01, .03], [.02, .02, .02]], inchiostro: [[.012, .010, .012], [.03, .024, .026], [.006, .004, .006]] };

export function creaOvunque(ctx, { scene, camera, renderer, zona, stanza, puntata, touch }) {
  const hi = ctx.quality.high, v = new T.Vector3(), w = new T.Vector3(), q = new T.Quaternion(), su = new T.Vector3(0, 0, 1), m4 = new T.Matrix4(), UNO = new T.Vector3(1, 1, 1);
  let A = null, E = null, G = null, z = null, st = null, attivo = false, fuoriArma = false, prima = null, env = null, pronta = false, lista = [], listaT = -1, tempo = 0, carne = null, ariaT = 0;

  /* ---- si prepara una volta sola: l'armeria, gli schizzi, i buchi ---- */
  function prepara() {
    if (A) return; A = armeria(ctx); ctx.camera.remove(A.luce);   // il lampo dello sparo e' una luce vera: nei giochi si', qui no (una luce in piu' farebbe ricompilare ogni stanza)
    G = new T.Group(); G.name = 'armi ovunque'; E = effetti(G, hi); E.terra((x, zz) => st && st.quota ? st.quota(x, zz) : 0);
    G.add(buchi.m, crepe.m); carne = pezziDiCarne(); G.traverse(o => { o.layers.enable(1); });
  }
  /* i segni sui muri: un disegno solo per tutti */
  const tela = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const segni = (n, mat) => { const m = new T.InstancedMesh(new T.PlaneGeometry(1, 1), mat, n); m.count = 0; m.frustumCulled = false; m.raycast = () => { }; m.renderOrder = 3; let i = 0; return { m, metti(p, nn, s) { q.setFromUnitVectors(su, nn); m4.makeRotationZ(Math.random() * 6.28); const o = new T.Matrix4().compose(w.copy(p).addScaledVector(nn, .006), q, UNO.clone().multiplyScalar(s)); m.setMatrixAt(i, o.multiply(m4)); i = (i + 1) % n; m.count = Math.max(m.count, i || n); m.instanceMatrix.needsUpdate = true; }, pulisci() { m.count = 0; i = 0; } }; };
  const buchi = segni(hi ? 160 : 70, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, map: tela(128, (f, n) => {
    const g = f.createRadialGradient(64, 64, 4, 64, 64, 60); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.20, 'rgba(6,4,4,.98)'); g.addColorStop(.30, 'rgba(36,28,24,.6)'); g.addColorStop(1, 'rgba(20,14,12,0)'); f.fillStyle = g; f.fillRect(0, 0, n, n);
    f.strokeStyle = 'rgba(0,0,0,.75)'; for (let i = 0; i < 9; i++) { let a = Math.random() * 6.28, x = 64 + Math.cos(a) * 11, y = 64 + Math.sin(a) * 11; f.lineWidth = 1 + Math.random() * 1.6; f.beginPath(); f.moveTo(x, y); for (let k = 0; k < 4; k++) { a += (Math.random() - .5) * .9; x += Math.cos(a) * 9; y += Math.sin(a) * 9; f.lineTo(x, y); } f.stroke(); }
    f.fillStyle = 'rgba(190,178,160,.5)'; for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28, r = 13 + Math.random() * 7; f.fillRect(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 1 + Math.random() * 4, 1 + Math.random() * 3); } }) }));
  const crepe = segni(24, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, map: tela(256, (f, n) => {
    f.fillStyle = 'rgba(4,4,8,.95)'; f.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, r = 8 + Math.random() * 9; f.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } f.fill(); const R = []; for (let i = 0; i < 13; i++) { let a = i / 13 * 6.28 + Math.random() * .3, r = 10; const p = [[128 + Math.cos(a) * r, 128 + Math.sin(a) * r]]; while (r < 90 + Math.random() * 34) { r += 14 + Math.random() * 12; a += (Math.random() - .5) * .22; p.push([128 + Math.cos(a) * r, 128 + Math.sin(a) * r]); } R.push(p); }
    const via = (p, l, c) => { f.strokeStyle = c; f.lineWidth = l; f.beginPath(); p.forEach((k, i) => i ? f.lineTo(...k) : f.moveTo(...k)); f.stroke(); }; for (const p of R) { via(p, 2.4, 'rgba(0,0,0,.85)'); via(p, .9, 'rgba(235,245,255,.95)'); } for (let i = 0; i < 13; i++) for (const k of [1, 3, 4]) { const a = R[i][k], b = R[(i + 1) % 13][k]; if (a && b && Math.random() < .7) { via([a, b], 2, 'rgba(0,0,0,.7)'); via([a, b], .8, 'rgba(225,240,255,.8)'); } } }) }));
  /* la carne: tre sassi storti, umidi; e un osso */
  function pezziDiCarne() {
    const mat = new T.MeshStandardMaterial({ color: 0x5c0a0c, roughness: .22, metalness: .05, emissive: 0x200203 }), os = new T.MeshStandardMaterial({ color: 0xcfc3a6, roughness: .6 });
    const L = [1, 2, 3].map(k => { const g = new T.IcosahedronGeometry(1, 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), zz = a.getZ(i), r = 1 + .30 * Math.sin(x * 3.1 * k + y * 2) * Math.sin(zz * 4 + k) + .16 * Math.sin(y * 9 + x * 7 * k); a.setXYZ(i, x * r * .62, y * r * .46, zz * r); } g.computeVertexNormals(); return g; });
    const bone = new T.CapsuleGeometry(.16, 1.5, 4, 8); return (r, tinta) => { const o = Math.random() < .22; const m = new T.Mesh(o ? bone : L[Math.random() * 3 | 0], o ? os : tinta || mat); m.scale.setScalar(r * (.7 + Math.random() * .7)); m.raycast = () => { }; m.layers.enable(1); return m; };
  }

  /* ---- chi si puo' colpire ---- */
  const palla = new T.SphereGeometry(1, 10, 8), vuoto = new T.MeshBasicMaterial({ visible: false }), fantasmi = [];
  const dentro = (o, r) => { for (; o; o = o.parent) if (o === r) return true; return false; };
  const gruppo = () => stanza(z) ? stanza(z).group : scene;
  function fantasma(b) { const m = new T.Mesh(palla, vuoto); m.userData.nem = b; fantasmi.push(m); return m; }
  function raduna() {   // all'ingresso: le bestie di questa stanza, ognuna con la sua palla invisibile
    fantasmi.length = 0; const r = gruppo(); G.parent !== r && r.add(G); G.visible = true; r.updateWorldMatrix(true, false); G.position.set(0, stY(), 0); r.worldToLocal(G.position);
    for (const b of BESTIE) if (dentro(b.g, r)) { b.m = fantasma(b); b.qui = true; for (const p of b.parti || []) fantasma(b).userData.parte = p; } else b.qui = false;   // chi e' lungo ha piu' palle, ma una vita sola
    const V = st && st.vita; if (V) for (const [tipo, l, r0, y0, sangue] of [['coniglio', V.co, .30, .26, 'ROSSO'], ['lumaca', V.lu, .42, .26, 'bava'], ['sagoma', V.sa, .34, .92, 'inchiostro']]) (l || []).forEach(c => fantasma({ c, tipo, r: r0, y: y0, sangue, vita: tipo === 'sagoma' ? 2 : c.grande ? 9 : 1, danno: 0 }));
    if (st && st.prede) { giro = st.giro; for (const b of st.prede()) { b.m = fantasma(b); } }   // il fanciullo: i ragni della stanza
  }
  const stY = () => stanza(z) ? stanza(z).Y : 0;
  const nascosto = o => { for (; o; o = o.parent) if (!o.visible) return true; return false; };
  const vivi = []; let giro = 0;
  function bersagli() {
    vivi.length = 0; const Y = stY();
    for (const m of fantasmi) {
      const b = m.userData.nem, c = b.c;
      if (c) { if (c.morto || c.sc > .7) continue; const s = c.s || 1; m.position.set(c.x, (c.yv ?? c.y ?? 0) + Y + b.y * s, c.z); m.scale.set(b.r * s, b.tipo === 'sagoma' ? .96 * s : b.r * s * .9, b.r * s); }
      else if (b.dove) { if (b.morta || !b.dove(m.position)) continue; m.scale.setScalar(b.r); }
      else { if (b.morta || nascosto(b.g)) continue; const p = m.userData.parte || b; b.g.getWorldScale(m.scale); if (p === b) { b.g.getWorldPosition(m.position); m.position.y += b.y * m.scale.y; } else b.g.localToWorld(m.position.set(p.x || 0, p.y || 0, p.z || 0)); m.scale.set(m.scale.x * p.r, m.scale.y * (p.alto || p.r), m.scale.z * p.r); }
      m.updateMatrixWorld(); vivi.push(m);
    }
    if (st && st.volanti) for (const b of st.volanti()) { if (!b.m) { b.m = new T.Mesh(palla, vuoto); b.m.userData.nem = b; } if (b.dove(b.m.position)) { b.m.scale.setScalar(b.r); b.m.updateMatrixWorld(); vivi.push(b.m); } }   // le tele in volo
    return vivi;
  }
  function muori(b, p, d, forza) {
    const S = SANGUE[b.sangue] || SANGUE.ROSSO, c = b.c, s = c ? c.s || 1 : 1, r = b.r * s, gente = b.persona, k = Math.min(1.6, .5 + forza * .25);
    if (b.tipo === 'sagoma') {   // e' solo ombra: niente sangue, niente carne. Un colpo d'inchiostro, e si scioglie (piazza/creature.js)
      E.emetti(p, v.set(d.x * .9, .5, d.z * .9), 70, 2.4 * k, S, 1.9); E.emetti(p, v.set(0, 1, 0), 34, 1.5, S, 2.2); c.morto = .01; b.danno = 0; A.suono('carne', .35); return;
    }
    E.emetti(p, v.set(d.x * .8, .7, d.z * .8), gente ? 90 : 46, 3.4 * k, S, 1.5); E.emetti(p, v.set(0, 1, 0), gente ? 40 : 20, 2.4, S, 1.1); E.chiazza(p.x, p.z, Math.min(1.5, r * 3.2)); E.chiazza(p.x + d.x * .7, p.z + d.z * .7, Math.min(1.1, r * 2));
    const n = gente ? 9 : c && c.grande ? 16 : 5; for (let i = 0; i < n; i++) { const o = carne(Math.min(.16, r * .26)); o.position.copy(p); o.position.y += (Math.random() - .3) * r; G.add(o); E.lancia(o, new T.Vector3(d.x * 2.6 * k + (Math.random() - .5) * 3, 1.6 + Math.random() * 3, d.z * 2.6 * k + (Math.random() - .5) * 3), new T.Vector3((Math.random() - .5) * 14, (Math.random() - .5) * 14, 0), true); }
    if (gente) E.petali(p, d, hi ? 16 : 8);
    if (c) { c.morto = .01; c.yv = null; b.danno = 0; } else { b.morta = .01; b.g.visible = false; b.danno = 0; b.muori && b.muori(); }
    A.suono('carne', gente ? 1 : .7);
  }
  function colpisci(m, pW, d, forza) {
    const b = m.userData.nem; if (!b || b.morta || b.c && b.c.morto) return; const p = w.copy(pW).clone(); G.worldToLocal(p); if (b.colpito) { b.colpito(p, d, forza); return; } if (b.spezza) { E.emetti(p, v.set(0, .4, 0), 22, 2.2, [[.9, .9, .86], [.7, .7, .68]], 1); b.spezza(); return; } const S = SANGUE[b.sangue] || SANGUE.ROSSO;
    E.emetti(p, v.set(-d.x * .5, .5, -d.z * .5), 14, 2, S, 1); b.danno += forza;
    if (b.c) b.c.male = 2; b.ahi && b.ahi(); if (b.danno >= b.vita * .55) muori(b, p, d, forza);
  }

  /* ---- i muri, gli schermi, le cose ---- */
  const nM = new T.Matrix4();
  function impatto(p, h, forza = 1) {
    const o = h.object, mat = Array.isArray(o.material) ? o.material[h.face ? h.face.materialIndex : 0] || o.material[0] : o.material, n = new T.Vector3(0, 1, 0); if (h.normale) n.copy(h.normale);
    if (h.face) { n.copy(h.face.normal); nM.copy(o.matrixWorld); if (o.isInstancedMesh && h.instanceId != null) { o.getMatrixAt(h.instanceId, m4); nM.multiply(m4); } n.transformDirection(nM); if (n.dot(v.copy(h.point).sub(camera.getWorldPosition(w))) > 0) n.negate(); }
    const ud = o.userData, vetro = ud.schermo || mat && mat.map && (mat.isMeshBasicMaterial || mat.emissiveMap) && !mat.transparent, metallo = mat && mat.metalness > .55;
    if (vetro) { crepe.metti(p, n, .30 + Math.min(.5, forza * .10) + Math.random() * .12); E.emetti(p, n, 16, 2.4, [[.75, .9, 1], [.5, .8, 1], [1, 1, 1]], 1.1); A.suono('zap', .3); return; }
    E.emetti(p, n, metallo ? 7 : 12, metallo ? 3 : 1.7, metallo ? COLORI.SCINTILLA : COLORI.POLVERE, 1); buchi.metti(p, n, (forza > 1.5 ? .17 : .085) + Math.random() * .05);
  }
  function ostacoli() {
    if (tempo - listaT < 6) return lista; listaT = tempo; lista = []; if (st && st.muro) lista.push(st.muro); const r = gruppo(), mie = new Set(BESTIE.filter(b => b.qui).map(b => b.g));
    const giu = o => { if (!o.visible || o === G || o === camera || mie.has(o) || o.isLight || o.userData.intoccabile) return; if (o.isMesh && o.raycast.length && o.material) { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m && m.visible && (m.colorWrite || o.userData.schermo) && m.blending !== T.AdditiveBlending && !(m.transparent && m.opacity < .5) && !o.userData.persona) lista.push(o); } for (const c of o.children) giu(c); };
    giu(r); return lista;
  }
  const scena = {
    pace: true, get g() { return G; }, get effetti() { return E; }, get ostacoli() { return ostacoli(); }, bersagli, colpisci, impatto, prese: [],
    pavimento: tmp => { buchi.metti(tmp, v.set(0, 1, 0).clone(), .16); E.emetti(tmp, v.set(0, 1, 0), 12, 1.6, COLORI.POLVERE, 1); return true; },
    esplosione(p, R) { for (const m of [...bersagli()]) { const b = m.userData.nem, l = G.worldToLocal(m.position.clone()), d = l.distanceTo(p); if (d < R + .4) { if (b.spezza) { b.spezza(); continue; } if (b.colpito) { b.colpito(l, l.clone().sub(p).setY(0).normalize(), 12 * (1 - d / (R + 1))); continue; } const dir = l.clone().sub(p).normalize(); if (b.vita < 100 && !(b.morta || b.c && b.c.morto)) muori(b, l, dir, 3); } } buchi.metti(p, v.set(0, 1, 0).clone(), 1.5); },
    sparo() { ctx.spari = (ctx.spari || 0) + 1; st && st.spavento && st.spavento(); }, usa: () => usa(puntata()), morte() { }, rinasci() { }
  };
  // il clic usa la cosa davanti se e' vicina e non e' una bestia
  const usa = p => !!(p && p.it && camera.position.distanceTo(p.punto) < 3.4 && !BESTIE.some(b => b.qui && !b.morta && dentro(p.it.mesh, b.g)));

  /* ---- prendere e rimettere via ---- */
  function vesti() { if (st && st.pelleArmi) st.pelleArmi(true, camera.getObjectByName('lente dell\'arma'), A); if (!env) env = riflessiArma(renderer, true); const l = camera.getObjectByName('lente dell\'arma'); l && l.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial && m.envMap !== env && !m.userData.opaco) { m.envMap = env; m.envMapIntensity = .85; m.needsUpdate = true; } }); return l; }
  let chiedo = 0;
  const inGioco = () => (z === 'fuori' || z === 'gioco2') && (A || (A = ctx.__armeria)) && A.visibile;   // dentro un gioco: l'arma e' la sua, si ripone e si riprende e basta
  async function prendi(nome) {
    if (inGioco()) { A.riponi(false); segna(); return; }
    if (!attivo) return; if (st && st.arsenale && st.disarmato) { prepara(); const L = Object.keys(A.armi).filter(k => mia(k)); if (!L.length) { fuoriArma = false; segna(); return st.disarmato(); } if (!nome || !mia(nome)) nome = A.arma && mia(A.arma) ? A.arma : mia('pistola') ? 'pistola' : L[0]; } prepara(); if (A.stanza !== scena) monta(); const id = ++chiedo, l = vesti();
    if (!l.userData.fatto?.has(tag())) { (l.userData.fatto ??= new Set()).add(tag()); try { await Promise.race([renderer.compileAsync(l, camera, scene), new Promise(r => setTimeout(r, 1500))]); } catch (e) { } if (id !== chiedo || !attivo) return; }
    fuoriArma = true; const n = nome && A.armi[nome] && A.armi[nome].presa ? nome : A.arma || 'pistola'; A.arma = null; A.mostra(true); A.impugna(n); A.hud(); suggerisci(false); segna();
  }
  /* cosa e' gia' preparato in questa stanza: conta anche quali armi hai (se vinci l'occhio, lo si prepara al primo ingresso) */
  const tag = () => z + '|' + (st && st.arsenale ? '' : NOMI0.filter(mia).join());
  async function anzitempo() { if (!attivo || !A || A.stanza || st && st.arsenale) return; const l = vesti(); if (!l || l.userData.fatto?.has(tag())) return; (l.userData.fatto ??= new Set()).add(tag()); try { await renderer.compileAsync(l, camera, scene); } catch (e) { } }
  function via() { if (inGioco()) { A.riponi(true); segna(); return; } chiedo++; fuoriArma = false; setTimeout(segna, 0); if (A) { A.mostra(false); A.suono('carrello', .5); } }
  /* l'arsenale del museo: quello che hai vinto, sempre carico. Quello dei giochi si mette da parte e torna uguale */
  let mio = null; const mia = k => st && st.arsenale ? st.arsenale(k) : tua(k, 'museo');   // nel fanciullo le armi si trovano partita per partita
  function monta() {
    prima = { armi: JSON.parse(JSON.stringify(A.armi)), arma: A.arma }; for (const k in A.armi) { const s = A.armi[k]; s.presa = mia(k); delete s.scorta; if (s.max) s.colpi = s.max; if (st && st.scorte) st.scorte(k, s, s.presa); } if (st && st.versa) setTimeout(() => A.stanza === scena && st.versa(), 0);
    A.arma = mio && A.armi[mio] && A.armi[mio].presa ? mio : null; A.stanza = scena; A.morto = 0; A.vita = 100; raduna(); listaT = -9;
  }
  function smonta() {
    if (!A || A.stanza !== scena) return; if (st && st.pelleArmi) st.pelleArmi(false, camera.getObjectByName('lente dell\'arma'), A); if (!(st && st.arsenale)) mio = A.arma; A.mostra(false); A.stanza = null; if (prima) { for (const k in prima.armi) A.armi[k] = prima.armi[k]; A.arma = null; if (prima.arma && A.armi[prima.arma].presa) A.impugna(prima.arma); prima = null; } buchi.pulisci(); crepe.pulisci(); G.visible = false;
  }

  /* la prova generale (main.js, riscalda): in questa stanza, tutto quello che si vede la prima volta che sfoderi e spari. Le armi coi
     loro riflessi, il lampo, le schegge, i buchi, le crepe, la carne, il fuoco, il raggio. Torna la funzione per toglierle.
     Senza, ogni arma tirata fuori fermava il gioco: 31 shader da preparare in piazza, 3 in ogni altra stanza */
  function prova() {
    if (!attivo || fuoriArma || st && st.arsenale) return null; prepara(); if (A.stanza && A.stanza !== scena) return null; raduna(); vesti();
    const p = new T.Vector3(camera.position.x, 0, camera.position.z), su1 = new T.Vector3(0, 1, 0), cose = []; for (let i = 0; i < 26; i++) { const o = carne(.05, null); o.position.copy(p); G.add(o); cose.push(o); }
    const b0 = buchi.m.count, c0 = crepe.m.count; buchi.metti(p, su1, .01); crepe.metti(p, su1, .01); E.emetti(p, su1, 4, .1, COLORI.POLVERE, .1); const fine = A.prova ? A.prova({ g: G }, mia) : null;
    return () => { fine && fine(); cose.forEach(o => G.remove(o)); buchi.m.count = b0; crepe.m.count = c0; if (st && st.pelleArmi) st.pelleArmi(false, camera.getObjectByName('lente dell\'arma'), A); G.visible = false; const l = camera.getObjectByName('lente dell\'arma'); if (l) (l.userData.fatto ??= new Set()).add(tag()); };
  }

  /* un cartello piccolo, la prima volta: come si prende l'arma */
  /* nel fanciullo si comincia senza niente che spara: finche' non lo trovi, niente cartelli e niente scheda */
  const senzaNiente = () => !!(st && st.arsenale && !inGioco() && !NOMI0.some(k => st.arsenale(k)));
  let segnaT = 0, car = null; function suggerisci(si) { if (!si) { if (car) { car.style.opacity = 0; const c = car; setTimeout(() => c.remove(), 500); car = null; } return; } try { if (localStorage.getItem('kaoss/armi-viste')) return; localStorage.setItem('kaoss/armi-viste', '1'); } catch (e) { } car = document.createElement('div'); car.style.cssText = 'position:fixed;left:50%;bottom:max(64px,calc(env(safe-area-inset-bottom) + 64px));transform:translateX(-50%);z-index:13;pointer-events:none;font:14px Inconsolata,Consolas,monospace;color:#efe8d6;background:rgba(6,4,5,.74);border-left:3px solid #c4211c;padding:8px 14px;transition:opacity .5s;opacity:0;white-space:nowrap;max-width:92vw'; car.innerHTML = touch ? 'prendi l\'arma, qui sotto: nel museo puoi sparare a tutto' : '<b>1 2 3</b> prendi un\'arma · <b>X</b> riponila · nel museo puoi sparare a tutto'; document.body.append(car); requestAnimationFrame(() => { if (car) car.style.opacity = 1; }); setTimeout(() => suggerisci(false), 8000); }

  /* sul computer: il tasto in basso a destra, sempre li': riponi arma / prendi l'arma */
  let targa = null, targaT = ''; function segna() {
    if (touch) return; const g = inGioco(), si = (attivo || g) && ctx.viaggio.st.enabled && !ctx.pausa, ha = g ? !A.riposta : fuoriArma, t = si && !senzaNiente() ? (ha ? 'riponi arma' : 'prendi l\'arma') : ''; if (t === targaT) return; targaT = t;
    if (!targa) { const c = document.createElement('style'); c.textContent = '#riponi{position:fixed;right:max(24px,env(safe-area-inset-right));bottom:max(68px,calc(env(safe-area-inset-bottom) + 68px));z-index:13;border:0;padding:0;background:none;color:#efe8d6;font:13px Inconsolata,Consolas,monospace;letter-spacing:.03em;text-shadow:0 0 4px #000,0 1px 2px #000;cursor:pointer;opacity:.82}#riponi:hover{opacity:1}#riponi.via{bottom:max(24px,env(safe-area-inset-bottom))}#riponi[hidden]{display:none}#riponi kbd{display:inline-block;min-width:22px;padding:1px 7px;margin-right:7px;box-sizing:border-box;border:1px solid rgba(232,224,208,.45);border-bottom-width:3px;border-radius:4px;font:12px Consolas,monospace;text-align:center;color:#fff;background:rgba(20,8,8,.6)}'; document.head.append(c); targa = document.createElement('button'); targa.type = 'button'; targa.id = 'riponi'; targa.addEventListener('click', e => { e.stopPropagation(); targa.blur(); (inGioco() ? !A.riposta : fuoriArma) ? via() : prendi(); }); document.body.append(targa); }
    targa.hidden = !t; targa.classList.toggle('via', !ha); targa.innerHTML = `<kbd>X</kbd>${t}`;
  }
  const NOMI0 = ['fucile', 'pistola', 'katana', 'revolver', 'piccone', 'mitra', 'carabina', 'mazza', 'lanciagranate', 'balestra', 'lanciafiamme', 'occhio'], NUM = { Digit1: 'fucile', Digit2: 'pistola', Digit3: 'katana', Digit4: 'revolver', Digit5: 'piccone', Digit6: 'mitra', Digit7: 'carabina', Digit8: 'mazza', Digit9: 'lanciagranate', Digit0: 1 };
  const scrive = e => /INPUT|TEXTAREA|SELECT/.test(e.target && e.target.tagName) || e.target && e.target.isContentEditable, puo = () => attivo && ctx.viaggio.st.enabled && !ctx.pausa;
  addEventListener('keydown', e => { if (e.repeat || scrive(e)) return; if (e.code === 'KeyX' && inGioco() && ctx.viaggio.st.enabled && !ctx.pausa) return A.riposta ? prendi() : via(); if (!puo()) return; if (e.code === 'KeyX') return fuoriArma ? via() : prendi(); const n = NUM[e.code]; if (n && !fuoriArma) { if (n === 1) { const S = ['balestra', 'lanciafiamme', 'occhio'].filter(mia); if (S.length) prendi(S[0]); } else if (mia(n)) prendi(n); } });
  addEventListener('wheel', () => { if (!fuoriArma && puo() && document.pointerLockElement) prendi(); }, { passive: true });

  return {
    get attivo() { return attivo; }, get riposta() { return inGioco() ? !!A.riposta : attivo && !fuoriArma; }, get armato() { return fuoriArma; }, get vuoto() { return attivo && senzaNiente(); }, get scena() { return scena; }, get fantasmi() { return fantasmi; }, prendi, via, prova,
    /* i modelli delle armi che qui non puoi avere: la prova generale li salta (erano un terzo di tutti gli shader del sito) */
    altrui() { return attivo && A && A.modelli && !(st && st.arsenale) ? Object.keys(A.modelli).filter(k => !mia(k)).map(k => A.modelli[k]) : []; },
    /* le armi che si possono usare sono cambiate (nel fanciullo se ne vincono): si rivede l'elenco, e se serve se ne prende una */
    rivedi(nome) { if (!attivo) return; if (A && A.stanza === scena) for (const k in A.armi) { const s = A.armi[k], c = mia(k); if (c && !s.presa && s.max) { s.colpi = s.max; if (st && st.scorte) delete s.scorta; } s.presa = c; if (st && st.scorte) st.scorte(k, s, c); } if (A && A.arma && !A.armi[A.arma].presa) A.arma = null; if (nome) prendi(nome); else if (fuoriArma && !A.arma) via(); },
    /* col mirino su una bestia, armati, il clic spara e basta */
    zittisci: p => fuoriArma && attivo && !usa(p),
    esci() { if (attivo) { smonta(); if (A) camera.add(A.luce); } attivo = false; },
    entra(nz, zitto) {   // zitto: ci passa il fattorino mentre monta le stanze, non tu
      z = nz; st = stanza(z); attivo = !GIOCHI.has(z); if (!attivo) return;
      if (ctx.__armeria && !A) prepara(); if (A) camera.remove(A.luce); if (fuoriArma) prendi(mio || 'pistola'); else if (!zitto) { setTimeout(() => { if (attivo && !fuoriArma && !senzaNiente()) suggerisci(true); }, 6500); if (A) setTimeout(() => { if (z === nz && !fuoriArma) anzitempo(); }, 1200); }
    },
    update(t, dt) {
      tempo += dt; if ((segnaT -= dt) < 0) { segnaT = .3; segna(); } if (!attivo || !A || A.stanza !== scena) { if (attivo && st && st.dopoArmi) st.dopoArmi(t, dt); return; } A.update(t, dt); E.update(dt); st && st.dopoArmi && st.dopoArmi(t, dt);
      if (z === 'metro' || z === 'ascensore') { if ((ariaT -= dt) < 0) { ariaT = 1; listaT = -9; } }
      if (st && st.prede && st.giro !== giro) { raduna(); listaT = -9; buchi.pulisci(); crepe.pulisci(); }
      for (const b of BESTIE) if (b.morta) { b.morta += dt; b.g.visible = false; if (b.morta > RITORNO && b.qui && b.g.getWorldPosition(v).distanceTo(camera.position) > 2.5) { b.morta = 0; b.g.visible = true; b.torna && b.torna(); } }
    }
  };
}
