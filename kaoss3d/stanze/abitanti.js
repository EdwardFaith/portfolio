/* =========================================================
   CHI ABITA LA CASA di notte, e come ti da' la caccia.
   Stanno gia' li' quando entri. Se ti vedono, se passi troppo vicino o se
   spari, ti vengono addosso; se ti perdono di vista smettono di cercarti.
   Piu' resti, piu' ne arrivano.
   · MOSCHE: girano in un angolo, poi sopra la tua testa, poi piombano.
   · RATTI: in branco. Ti girano intorno, uno alla volta si butta, morde e
     scappa. Feriti, si allontanano e tornano.
   · SCARAFAGGI, PULCI, CENTOPIEDI. IL GATTO (stanza 5, 10…).
   · RAGNI, solo se a chi gioca non fanno paura (O.ragni): appesi, sui muri,
     sputano tele.
   Sono gli abitanti della casa: nessun capo. Piu' si va avanti piu' sono
   grossi, tanti e svelti: gli incubi sono loro.
   · IL BAMBINO OMBRA (dalla quarta stanza): grande come un bambino vero.
     Non si ammazza. Ti cerca, e intanto si china a mangiare tutti gli
     altri. Non passa dove i mobili sono alti: sotto, non ti prende.
   Tutto nelle coordinate della stanza (il centro e' 0,0). La strada la
   danno i passi dal giocatore verso fuori, su una griglia di mezzo metro.
   ========================================================= */
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { creaGatto } from './animali.js?v=9';
import { creaBambino } from './ombra.js?v=2';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { sin, cos, min, max, abs, PI, hypot, atan2, random, floor } = Math, caso = (a, b) => a + random() * (b - a), verso = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + max(-k, min(k, d)); };
const NX = 59, NZ = 67, N = NX * NZ, CX = i => (i % NX - 29) * .5, CZ = i => (floor(i / NX) - 33) * .5, IND = (x, z) => max(0, min(58, Math.round(x * 2) + 29)) + NX * max(0, min(66, Math.round(z * 2) + 33));
const SUCCO = { ragno: [[.34, .38, .10], [.20, .24, .05], [.50, .50, .20]], madre: [[.34, .38, .10], [.20, .24, .05], [.55, .52, .22]], blatta: [[.70, .62, .42], [.50, .40, .22], [.24, .10, .04]], mosca: [[.30, .03, .02], [.12, .02, .02], [.45, .10, .06]], centopiedi: [[.60, .34, .08], [.34, .14, .03], [.72, .58, .20]] }, POLV = [[.55, .52, .46], [.40, .38, .34], [.66, .62, .55]], SCHEGGE = [[1, .62, .40], [1, .85, .72], [.9, .4, .25]], PELO = [[.24, .18, .12], [.10, .08, .06], [.44, .38, .30]], SCHIZZI = [[.65, .85, 1], [.85, .95, 1], [.45, .70, .95]];
const VITA = { ragno: 3.6, muro: 2.8, blatta: 1.6, pulce: 1, mosca: 1.3, centopiedi: 20, madre: 36, gatto: 92, ratto: 4.4 };
SUCCO.ratto = [[.34, .02, .015], [.16, .01, .01], [.40, .10, .07]]; SUCCO.ombra = [[.012, .010, .012], [.035, .02, .022], [.20, .015, .01]];

export function creaAbitanti({ casa, hi, C, E, ev, QT, arma }) {
  const nem = [], drop = [], o = V(), v = V(), w = V(), ray = new T.Raycaster();
  let muri = null, mask = new Uint8Array(N), dist = new Int16Array(N), fila = new Int32Array(N), flussoT = 0, liberi = [], tane = [], L = 1, fermo = true, dentroDa = 0, arrivi = 0, ospite = null, ospiteT = 0, tempo = 0, px = 0, py = 1.6, pz = 0, bravura = 1, gat = null, bam = null, capo = null, ragni = true, ombraT = 1e9, esca = null, finta = false;

  /* ---- in alto ----
     quota: a che altezza hai i piedi. Se sali su un mobile, scarafaggi e ratti ci girano sotto un po' e poi si arrampicano
     (q.stato 'sale'), pochi alla volta; q.base e' il piano su cui camminano. suQ: chi si sta muovendo adesso, se e' in alto:
     per lui la strada non e' la pianta della stanza ma il piano del mobile (quote.js) */
  let quota = 0, suQ = null; const SCALA = { blatta: 1, ratto: 1, ragno: 1 }, inCima = () => nem.reduce((n, q) => n + (!q.morta && (q.base > 1 || q.stato === 'sale') ? 1 : 0), 0);
  function sali(q, dt) {   // torna true se ci sta pensando lui (non serve altro)
    const p = q.p; if (q.stato === 'sale') {
      q.t += dt; const S = q.scala, k = min(1, q.t / S.dur), e = q.e; if (k < .72) { const u = k / .72; p.set(S.a.x + (S.o.x - S.a.x) * min(1, u * 4), S.a.y + (S.b.y - S.a.y) * max(0, (u - .12) / .88), S.a.z + (S.o.z - S.a.z) * min(1, u * 4)); if (e) { e.n.set(-S.d.x, .02, -S.d.z).normalize(); e.f.set(0, 1, 0); e.vel = 2.4; } } else { const u = (k - .72) / .28; p.set(S.o.x + (S.b.x - S.o.x) * u, S.b.y + sin(u * PI) * .35, S.o.z + (S.b.z - S.o.z) * u); if (e) { e.n.set(0, 1, 0); q.dir = atan2(S.d.x, S.d.z); e.f.set(S.d.x, 0, S.d.z); } }
      if (k >= 1) { q.base = S.b.y; p.y = 0; q.stato = 'caccia'; q.t = 0; q.attesa = 0; q.pausa = .4; p.y = q.base; } return true;
    }
    if (q.base > .5) { if (abs(quota - q.base) < 1.3) q.persoSu = 0; else if ((q.persoSu = (q.persoSu || 0) + dt) > .7) { q.base = max(0, q.base - 13 * dt); if (q.base < .5) { q.base = 0; p.y = 0; q.persoSu = 0; const [a, b] = passa(p.x, p.z) ? [p.x, p.z] : vicino(p.x, p.z); p.x = a; p.z = b; } else p.y = q.base; return q.base > 0; } return false; }
    if (quota > 1.2 && !q.calmo && SCALA[q.ent] && q.tipo !== 'pulce' && q.tipo !== 'madre' && q.stato === 'caccia' && !(q.legato > tempo) && a_te(q) < 9) { q.attesa = (q.attesa || 0) + dt * q.svelto; if (q.attesa > 3.2 && inCima() < 2 + (L > 4 ? 1 : 0)) { const c = QT.accanto(px, pz, quota); if (c) { const dx = px - c[0], dz = pz - c[1], l = hypot(dx, dz) || 1, d = V(dx / l, 0, dz / l); q.scala = { a: p.clone(), b: V(c[0], quota, c[1]), o: V(c[0] - d.x * 1.0, 0, c[1] - d.z * 1.0), d, dur: 1.1 + quota * .16 }; q.stato = 'sale'; q.t = 0; ev.suono('gratta', .35); return true; } q.attesa = 1.5; } } else q.attesa = 0;
    return false;
  }

  /* ---- la strada ---- */
  function mappa(libero) { liberi = []; for (let i = 0; i < N; i++) { mask[i] = libero(CX(i), CZ(i), .34) ? 1 : 0; if (libero(CX(i), CZ(i), .8)) liberi.push(i); } }
  const passa = (x, z) => suQ ? QT.regge(x, z, suQ.base) : abs(x) < 14.4 && abs(z) < 16.4 && mask[IND(x, z)] === 1;
  const vista = (x, z, u, k) => { if (suQ) return true; const d = hypot(u - x, k - z), n = Math.ceil(d / .4); for (let i = 1; i < n; i++) if (!passa(x + (u - x) * i / n, z + (k - z) * i / n)) return false; return true; };
  const vicino = (x, z) => { if (suQ) return [x, z]; let b = -1, bd = 1e9; for (const i of liberi) { const d = (CX(i) - x) ** 2 + (CZ(i) - z) ** 2; if (d < bd) { bd = d; b = i; } } return b < 0 ? [0, 12] : [CX(b), CZ(b)]; };
  function flusso() { dist.fill(-1); let i = IND(px, pz); if (!mask[i]) { const [a, b] = vicino(px, pz); i = IND(a, b); } dist[i] = 0; fila[0] = i; let n = 1; for (let k = 0; k < n; k++) { i = fila[k]; const x = i % NX; for (const j of [x > 0 ? i - 1 : -1, x < NX - 1 ? i + 1 : -1, i - NX, i + NX]) if (j >= 0 && j < N && mask[j] && dist[j] < 0) { dist[j] = dist[i] + 1; fila[n++] = j; } } }
  function rotta(x, z) {   // da che parte andare per arrivare a te
    if (suQ) return atan2(px - x, pz - z); if (vista(x, z, px, pz)) return atan2(px - x, pz - z); let i = IND(x, z), b = -1, bd = dist[i] < 0 ? 1e9 : dist[i]; for (let k = 0; k < 5; k++) { let m = -1; for (const j of [i - 1, i + 1, i - NX, i + NX, i - NX - 1, i - NX + 1, i + NX - 1, i + NX + 1]) if (j >= 0 && j < N && dist[j] >= 0 && dist[j] < bd && abs(CX(i) - CX(j)) < 1) { bd = dist[j]; m = j; } if (m < 0) break; if (k && !vista(x, z, CX(m), CZ(m))) break; i = b = m; } return b < 0 ? atan2(px - x, pz - z) : atan2(CX(b) - x, CZ(b) - z);
  }
  /* quanto c'e' sopra la testa in quel punto: il soffitto, o la pancia di un mobile */
  const sopra = (x, z) => { ray.set(casa.localToWorld(o.set(x, .6, z)).clone(), v.set(0, 1, 0)); ray.far = 16; const h = muri && ray.intersectObject(muri, true)[0]; return h ? h.distance + .6 : 15.5; };
  function posto(d0, d1) { for (let k = 0; k < 40; k++) { const i = liberi[random() * liberi.length | 0], d = hypot(CX(i) - px, CZ(i) - pz); if (i !== undefined && d > d0 && d < d1) return [CX(i), CZ(i)]; } return vicino(caso(-10, 10), caso(-12, 6)); }

  /* ---- nascere ---- */
  /* calmo = sta per i fatti suoi finche' non ti sente */
  function nasci(tipo, calmo = false, dove = null) {
    const forte = 1 + (L - 1) * .06, ent = tipo === 'muro' || tipo === 'madre' ? 'ragno' : tipo === 'pulce' ? 'blatta' : tipo, q = { tipo, ent, vita: VITA[tipo] * forte, stato: 'esce', t: 0, r: .6, dir: 0, spX: 0, spZ: 0, tela: caso(1.5, 4), prede: [], giro: caso(0, 6), verso: random() < .5 ? -1 : 1, svelto: caso(.88, 1.14) }; q.max = q.vita; q.calmo = calmo; q.perso = 0; q.riposo = caso(0, 3);
    if (tipo === 'ombra') { bam ||= creaBambino(); casa.add(bam.g); bam.g.visible = true; bam.riparti(); const i0 = suoi.reduce((b, i) => { const l = min(17, hypot(CX(i) - px, CZ(i) - pz)) + random() * 4; return l > b[1] ? [i, l] : b; }, [suoi[0], -1])[0]; q.a = bam; q.p = V(CX(i0), 0, CZ(i0)); q.dir = bam.dir = atan2(px - q.p.x, pz - q.p.z); q.r = 1.0; q.stato = 'cerca'; q.vita = q.max = 1e9; q.meta = null; q.visto = 0; q.fame = 3; bam.t0 = 0; }
    else if (tipo === 'gatto') { gat ||= creaGatto(C, hi); casa.add(gat.g); q.a = gat; q.p = gat.g.position; const [x, z] = covo(); q.p.set(x, 15, z); q.dir = atan2(px - x, pz - z); gat.g.rotation.y = q.dir; gat.zampe.forEach(k => { k.p.copy(k.rip); k.incl = 0; }); gat.colpo = gat.bagnato = gat.palpebra = gat.bocca = gat.abbassa = gat.alza = gat.coda = 0; q.stato = 'arriva'; q.r = 1.7; q.cd = 1; ev.suono('miao'); }
    else {
      const grosso = tipo === 'centopiedi' ? 1 : 1 + random() * min(.45, (L - 1) * .06) + (random() < min(.3, (L - 2) * .06) ? .55 : 0); q.vita *= grosso * grosso; q.max = q.vita;   // piu' avanti, piu' grossi; ogni tanto uno enorme
      const s = { ragno: caso(.85, 1.25), muro: caso(.8, 1.1), madre: 2.35, blatta: caso(.95, 1.45), pulce: .55, mosca: caso(.75, .95), centopiedi: 1.35, ratto: caso(1.25, 1.65) }[tipo] * grosso, e = q.e = C.nuova(ent, s); q.p = e.p; q.r = { ragno: .62, muro: .62, madre: .66, blatta: .55, pulce: .9, mosca: .62, centopiedi: .5, ratto: .50 }[tipo] * s; if (tipo === 'ragno' || tipo === 'muro') e.tinta = random() * .8;
      if (ent === 'ragno' && tipo !== 'muro') { let x, z, h = 0; if (dove) { [x, z] = vicino(...dove); h = sopra(x, z); } else for (let k = 0; k < 7 && h < 3.2; k++) { [x, z] = posto(calmo ? 8 : 5, calmo ? 40 : 13); h = sopra(x, z); } q.alto = min(11, max(3, h - .05)); q.ancora = V(x, h - .02, z); e.p.set(x, q.alto - .4, z); e.appeso = true; e.n.set(sin(q.giro), 0, cos(q.giro)); e.f.set(0, -1, 0); q.stato = 'filo'; q.giu = caso(.35, .9) * (e.p.y - .9); if (calmo && (tipo === 'madre' || random() < .55)) { e.appeso = false; e.p.y = 0; e.n.set(0, 1, 0); q.dir = q.giro; e.f.set(sin(q.dir), 0, cos(q.dir)); q.stato = 'caccia'; q.t = 0; } }
      else if (tipo === 'muro') { parete(q); q.stato = 'muro'; }
      else if (ent === 'mosca') { const [x, z] = posto(8, 22); e.p.set(x, 5, z); q.stato = 'gira'; q.cd = caso(1.5, 4); }
      else if (calmo) { const [x, z] = dove ? vicino(...dove) : posto(8, 40); e.p.set(x, 0, z); q.dir = q.giro; if (ent === 'centopiedi') { e.catena = Array.from({ length: hi ? 19 : 15 }, () => e.p.clone()); q.passi = 0; } q.stato = 'caccia'; }
      else { const lon = dove ? [dove] : tane.filter(a => hypot(a[0] - px, a[1] - pz) > 5), b = (lon.length ? lon : tane)[random() * (lon.length || tane.length) | 0] || [0, -12], [x, z] = vicino(b[0] + caso(-1, 1), b[1] + caso(-1, 1)); e.p.set(x, 0, z); q.dir = rotta(x, z); if (ent === 'centopiedi') { e.catena = Array.from({ length: hi ? 19 : 15 }, () => e.p.clone()); q.passi = 0; } q.stato = 'caccia'; }
      if (ent === 'mosca') q.nido = e.p.clone(); 
    }
    prede(q); nem.push(q); return q;
  }
  function parete(q) {   // un punto libero sul muro, in alto
    const e = q.e; for (let k = 0; k < 14; k++) { const m = random() * 4 | 0, lato = m < 2, s = m & 1 ? 1 : -1, u = caso(-10, 10), y = caso(3.2, 8), n = lato ? V(-s, 0, 0) : V(0, 0, -s), P = lato ? V(s * 14.95, y, u) : V(u, y, s * 16.95); ray.set(casa.localToWorld(o.copy(P).addScaledVector(n, 5)).clone(), v.copy(n).negate()); ray.far = 8; const h = muri && ray.intersectObject(muri, true)[0]; if (h && h.distance < 4.9) continue; e.n.copy(n); e.p.copy(P); q.tg = lato ? V(0, 0, 1) : V(1, 0, 0); break; }
    q.tg ||= V(0, 0, 1); if (e.p.lengthSq() < 1) { e.n.set(-1, 0, 0); e.p.set(14.95, 6, caso(-8, 8)); } e.f.set(0, 1, 0); q.casa = e.p.clone(); q.meta = e.p.clone(); q.sputi = 0;
  }
  /* i bersagli per le armi (ovunque.js): una palla, o tante per chi e' lungo */
  function prede(q) {
    const una = (r, f, k = 1) => q.prede.push({ r, dove: p => { if (q.finita || q.morta) return false; f(p); casa.localToWorld(p); return true; }, colpito: (p, d, forza) => { o.copy(p).sub(casa.position); ferisci(q, o.clone(), d, forza * k); } });
    if (q.tipo === 'gatto') { una(1.35, p => p.set(0, 0, .2).applyMatrix4(q.a.testaM).applyMatrix4(q.a.g.matrix), 1.5); una(1.9, p => p.set(0, 1.9, .2).applyMatrix4(q.a.g.matrix)); una(1.8, p => p.set(0, 1.7, -2.4).applyMatrix4(q.a.g.matrix)); }
    else if (q.tipo === 'ombra') { const colpo = (y, r) => q.prede.push({ r, dove: p => { if (q.finita) return false; q.a.piega(p.set(0, y, .02)).multiplyScalar(q.a.s).applyAxisAngle(o.set(0, 1, 0), q.a.dir).add(q.p); casa.localToWorld(p); return true; }, colpito: (p, d) => { o.copy(p).sub(casa.position); ev.sfuma && ev.sfuma(); E.emetti(o, v.set(d.x * .6, .6, d.z * .6), 12, 1.8, SUCCO.ombra, 1.8); ferma(q); } }); colpo(.14, 1.2); colpo(.48, 1.7); colpo(.78, 1.6); colpo(1.08, 1.3); }
    else if (q.ent === 'centopiedi') q.e.catena.forEach((c, i) => { if (i % 2 === 0) una(.42 * q.e.s * .8, p => { p.copy(c); p.y += .15; q.e.dove = i; }, i ? 1 : 2); });
    else una(q.r, p => { p.copy(q.p); if (q.e && !q.e.appeso && q.ent !== 'mosca') p.addScaledVector(q.e.n, q.ent === 'blatta' ? .16 * q.e.s : .36 * q.e.s); });
  }

  /* ---- far male ---- */
  const ferma = q => { if (tempo > (q.immune || 0)) { q.immune = tempo + 2.8; q.stordito = .9; q.a.colpo = 1; ev.suono('ombra', .5); } };   // il bambino non si ammazza: si ferma un attimo
  function ferisci(q, p, d, forza, acqua) {
    if (q.finita || q.morta) return; if (q.calmo) sveglia(q); for (const a of nem) if (a.calmo && hypot(a.p.x - q.p.x, a.p.z - q.p.z) < 6) sveglia(a); if (q.tipo === 'ombra') { ferma(q); return; } const S = q.a ? PELO : SUCCO[q.tipo] || SUCCO[q.ent]; forza *= bravura; q.vita -= forza;
    if (q.a) q.a.colpo = min(1, q.a.colpo + .5); else { q.e.colpo = 1; q.e.dove = q.e.dove || 0; } q.spX += d.x * forza * (q.a ? .1 : .7) / (q.r + .4); q.spZ += d.z * forza * (q.a ? .1 : .7) / (q.r + .4);
    if (!acqua) { E.emetti(p, v.set(-d.x * .5, .7, -d.z * .5), hi ? 16 : 9, 2.2, S, 1.1); ev.suono(q.a ? 'lagna' : q.ent === 'ratto' ? 'squit' : 'schiocco'); }
    if (q.stato === 'sale' && q.vita > 0) { q.stato = 'caccia'; q.base = max(.6, q.p.y); q.persoSu = 9; } else if (q.tipo === 'ratto' && q.vita > 0 && q.stato !== 'via') { q.stato = 'via'; q.t = 0; q.meta = posto(6, 14); } if (q.stato === 'muro' && q.vita < q.max * .5) giuDalMuro(q); if (q.stato === 'filo' && !acqua && random() < .5) { q.stato = 'cade'; q.vy = 0; }
    if (q.vita <= 0) muore(q, p, d, forza);
  }
  function muore(q, p, d, forza) {
    if (q.tipo === 'gatto') { q.stato = 'scappa'; q.t = 0; q.morta = 1; q.da = q.p.clone(); ev.suono('miao'); fuori(q); return; }
    const S = SUCCO[q.tipo] || SUCCO[q.ent], s = q.e.s, scoppia = forza > 6 && q.ent !== 'centopiedi' || q.tipo === 'madre'; q.morta = 1; q.e.morta = .01; ev.suono('schiaccia'); E.emetti(p, v.set(d.x * .8, .8, d.z * .8), hi ? 44 : 22, 3.2, S, 1.4); if (q.p.y < 1.5 && !q.base) ev.chiazza(q.p.x + d.x * .3, q.p.z + d.z * .3, s * .9);
    const L2 = q.ent === 'blatta' ? ['icoscia', 'igamba', 'ipiede'] : q.ent === 'mosca' ? ['igamba', 'ala'] : q.ent === 'centopiedi' ? ['canello', 'czampa', 'czampa'] : q.ent === 'ratto' ? ['tcoscia', 'tcoda', 'tpiede'] : ['rcoscia', 'rgamba', 'rpiede'], n = scoppia ? (hi ? 11 : 6) : 3; for (let i = 0; i < n; i++) { const m = C.brandello(L2[random() * L2.length | 0]); m.scale.setScalar(s * (q.ent === 'ragno' ? .5 : .35)); m.position.copy(p); m.castShadow = true; casa.add(m); E.lancia(m, V(d.x * 2.4 + caso(-2, 2), caso(1.5, 4.5), d.z * 2.4 + caso(-2, 2)), V(caso(-9, 9), caso(-9, 9), caso(-9, 9)), true); }
    if (scoppia) q.finita = true; else { q.vy = q.ent === 'mosca' || q.e.appeso || q.stato === 'muro' || q.stato === 'sale' ? 0 : null; if (q.stato === 'sale') { q.e.n.set(0, 1, 0); q.e.f.set(sin(q.dir), 0, cos(q.dir)); } if (q.stato === 'muro') { q.e.n.set(0, 1, 0); q.e.f.set(0, 0, 1); q.p.addScaledVector(q.casa.clone().setY(0).normalize(), -.6); } q.e.appeso = false; if (q.ent === 'ragno' && abs(q.e.f.y) > .5) { q.e.n.set(0, 1, 0); q.e.f.set(sin(q.giro), 0, cos(q.giro)); } }
    if (q.tipo === 'madre') for (let i = 0; i < 5; i++) { const f = nasci('ragno'); f.e.appeso = false; f.e.s = .5; f.r = .4; f.prede[0].r = .42; f.vita = f.max = 1; f.e.p.set(...(a => [a[0], 0, a[1]])(vicino(q.p.x + sin(i * 1.26) * 1.6, q.p.z + cos(i * 1.26) * 1.6))); f.e.n.set(0, 1, 0); f.e.f.set(sin(i), 0, cos(i)); f.dir = i; f.stato = 'caccia'; f.t = 0; }
    fuori(q); premio(q);
  }
  /* quello che ti lasciano: poco */
  function premio(q) { const k = { ratto: 1.4, centopiedi: 5, blatta: .5, mosca: .7 }[q.tipo] || .6, c = random(); if (c < .10 * k) lascia('colpi', q.p.x, q.p.z); else if (c < .14 * k) lascia('cura', q.p.x, q.p.z); }
  function fuori(q) { if (capo === q) capo = null; ev.uccisa(q.tipo); }

  /* ---- quello che lasciano ---- */
  /* le provviste sono cose piccole di casa: una scatola di fiammiferi piena di spilli (i colpi), un cerotto (la vita), la molletta (la prima arma) */
  const M = (color, k = {}) => new T.MeshStandardMaterial({ color, roughness: .7, ...k }), modelli = {}, sc = (a, b, c) => new T.BoxGeometry(a, b, c);
  function modello(che) {
    if (modelli[che]) return modelli[che]; const g = new T.Group(), m = (ge, ma, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const q = new T.Mesh(ge, ma); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.castShadow = true; g.add(q); return q; };
    if (che === 'colpi') {   // un vasetto di carta pieno di stuzzicadenti
      const ro = M(0xa8241a, { emissive: 0x2a0402 }), le = M(0xd8b070, { emissive: 0x241808 }), ca = M(0xdccba0, { emissive: 0x1a1408 }), r0 = k => (k * 7919 % 97) / 97; m(new T.CylinderGeometry(.24, .21, .46, 18, 1, true), ro).material.side = T.DoubleSide; m(new T.CircleGeometry(.21, 18).rotateX(-PI / 2), ca, 0, -.22, 0); m(new T.TorusGeometry(.24, .014, 6, 22).rotateX(PI / 2), ca, 0, .23, 0); m(new T.CylinderGeometry(.231, .222, .16, 18, 1, true), ca, 0, -.01, 0).scale.set(1.02, 1, 1.02);
      for (let i = 0; i < 17; i++) { const a = i * 2.4, d = .17 * Math.sqrt((i + .5) / 17), h = .56 + r0(i + 3) * .12; m(new T.CylinderGeometry(.012, .012, h, 5), le, cos(a) * d * 1.25, .12, sin(a) * d * 1.25, sin(a) * d * 1.1, 0, -cos(a) * d * 1.1); m(new T.ConeGeometry(.012, .06, 5), le, cos(a) * d * 1.25 + cos(a) * d * 1.1 * h * .5, .12 + h * .5 + .02, sin(a) * d * 1.25 + sin(a) * d * 1.1 * h * .5, sin(a) * d * 1.1, 0, -cos(a) * d * 1.1); }
    }
    else if (che === 'cura') { const be = M(0xd89a72, { emissive: 0x2a140a, roughness: .9 }), ga = M(0xf0e6d6, { emissive: 0x3a3430 }), s = new T.CapsuleGeometry(.19, .52, 6, 16).scale(1, 1, .16); m(s, be, 0, 0, 0, 0, 0, .5); m(sc(.27, .30, .05), ga, 0, 0, .02, 0, 0, .5); for (const [a, b] of [[-.05, .05], [.05, .05], [-.05, -.05], [.05, -.05]]) m(new T.SphereGeometry(.012, 5, 4), M(0x8a5a40), a, b, .05); }
    else { const b = arma(); b.traverse(q => { q.renderOrder = 0; q.castShadow = true; }); b.scale.setScalar(3.1); b.rotation.set(-.25, 0, .15); b.position.set(0, -.05, .45); g.add(b); }   // la balestrina
    const al = new T.Sprite(new T.SpriteMaterial({ map: aloneT(), color: che === 'cura' ? 0xffb490 : che === 'colpi' ? 0xff5a3a : 0xffd890, transparent: true, opacity: .32, depthWrite: false, blending: T.AdditiveBlending })); al.scale.setScalar(2.1); const f = fondi(g); f.add(al); return modelli[che] = f;
  }
  let aloT = null; const aloneT = () => aloT ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const f = c.getContext('2d'), g = f.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(255,255,255,${(Math.pow(1 - i / 10, 3.2)).toFixed(4)})`); f.fillStyle = g; f.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  /* un vasetto di stuzzicadenti erano 38 disegni, e in una stanza ce ne sono otto: i pezzi della stessa materia diventano uno solo */
  function fondi(g) {
    const L = new Map(), out = new T.Group(); g.updateMatrixWorld(true); g.traverse(q => { if (!q.isMesh || !q.visible || Array.isArray(q.material)) return; const G = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry.clone(); for (const k of Object.keys(G.attributes)) if (k !== 'position' && k !== 'normal') G.deleteAttribute(k); if (!G.attributes.normal) G.computeVertexNormals(); G.applyMatrix4(q.matrixWorld); if (!L.has(q.material)) L.set(q.material, []); L.get(q.material).push(G); });
    for (const [m, a] of L) { const q = new T.Mesh(mergeGeometries(a), m); q.castShadow = true; a.forEach(G => G.dispose()); out.add(q); } return out;
  }
  function lascia(che, x, z, sta, y = 0) { const [a, b] = y > 0 || passa(x, z) ? [x, z] : vicino(x, z), m = modello(che).clone(); m.position.set(a, y + .8, b); m.userData.y = y; if (y > 0) m.children.forEach(q => { if (q.isSprite) { q.material = q.material.clone(); q.material.opacity = .55; q.scale.setScalar(3.0); } }); m.traverse(q => { q.raycast = () => { }; }); casa.add(m); drop.push({ che, m, t: sta ? 1e9 : 30, seme: random() * 9 }); }
  function raccogli(t, dt) { for (let i = drop.length - 1; i >= 0; i--) { const d = drop[i]; d.t -= dt; d.m.rotation.y = t * 1.8 + d.seme; d.m.position.y = d.m.userData.y + .75 + sin(t * 2.6 + d.seme) * .13; d.m.visible = d.t > 4 || sin(t * 18) > -.2; const l = hypot(d.m.position.x - px, d.m.position.z - pz); if (l < 1.05 && abs(d.m.userData.y - quota) < 1.3 && ev.prendi(d.che) || d.t < 0) { if (d.t >= 0) E.emetti(d.m.position, v.set(0, 1, 0), 18, 1.8, SCHEGGE, 1.2); casa.remove(d.m); drop.splice(i, 1); } } }

  /* ---- accorgersi di te ---- */
  const LENTI = { ragno: 1.1, muro: 1, blatta: 1.9, pulce: 2, centopiedi: 1.7, madre: 0, ratto: 1.6 };
  function sveglia(q) { if (!q.calmo) return; q.calmo = false; q.perso = 0; q.t = 0; ev.suono(q.ent === 'mosca' ? 'ronza' : q.ent === 'ratto' ? 'squit' : 'soffio', .4); }
  function sente(q, d) { const raggio = (q.tipo === 'madre' ? 5.5 : q.stato === 'filo' ? 5 : 6.5) + min(4, L * .35); return d < 2.4 || d < raggio && vista(q.p.x, q.p.z, px, pz); }
  function gironzola(q, t, dt) {   // va piano da un punto all'altro, si ferma, ricomincia
    const v0 = LENTI[q.tipo] || 0, e = q.e; if ((q.riposo -= dt) > 0 || !v0) { if (e) e.vel = 0; return; } const m = q.passeggio;
    if (!m || hypot(m[0] - q.p.x, m[1] - q.p.z) < .6 || q.riposo < -7) { let b = null; for (let k = 0; k < 12 && !b; k++) { const i = liberi[random() * liberi.length | 0]; if (i !== undefined && hypot(CX(i) - q.p.x, CZ(i) - q.p.z) < 9 && vista(q.p.x, q.p.z, CX(i), CZ(i))) b = [CX(i), CZ(i)]; } q.passeggio = b; q.riposo = caso(.6, q.ent === 'centopiedi' ? 1 : 4); return; }
    cammina(q, v0 * lento(q), dt, atan2(m[0] - q.p.x, m[1] - q.p.z) + sin(t * 2.4 + q.giro) * .35, 4);
  }
  /* ti ha perso di vista da un po': torna a farsi gli affari suoi */
  function dimentica(q, d, dt) { if (q.a || q.ent === 'mosca' || q.tipo === 'madre' || q.stato !== 'caccia') return; q.perso = d < 7 || vista(q.p.x, q.p.z, px, pz) ? 0 : q.perso + dt; if (q.perso > 6 + min(8, L * .7)) { q.calmo = true; q.riposo = .5; q.passeggio = null; if (capo === q) capo = null; } }

  /* ---- muoversi ---- */
  function cammina(q, vel, dt, mira, gira = 7) {
    q.dir = verso(q.dir, mira, dt * gira); const p = q.p; let x = p.x + (sin(q.dir) * vel + q.spX * 3) * dt, z = p.z + (cos(q.dir) * vel + q.spZ * 3) * dt; const k = max(0, 1 - dt * 5); q.spX *= k; q.spZ *= k;
    for (const a of nem) if (a !== q && !a.morta && a.ent !== 'mosca' && abs((a.base || 0) - (q.base || 0)) < 1 && a.stato !== 'sale' && !a.a) { const dx = x - a.p.x, dz = z - a.p.z, d = hypot(dx, dz), m = (q.r + a.r) * 1.05; if (d < m && d > .001) { x += dx / d * (m - d) * .25; z += dz / d * (m - d) * .25; } }
    if (passa(x, z)) { p.x = x; p.z = z; } else if (passa(x, p.z)) p.x = x; else if (passa(p.x, z)) p.z = z; else if (!passa(p.x, p.z)) { const [a, b] = vicino(p.x, p.z); p.x += (a - p.x) * min(1, dt * 4); p.z += (b - p.z) * min(1, dt * 4); } else q.dir += dt * 5 * q.verso;
    if (q.e) { q.e.f.set(sin(q.dir), 0, cos(q.dir)); q.e.vel = vel; }
  }
  const a_te = q => hypot(px - q.p.x, pz - q.p.z), morde = (q, n = 1, sp = 5) => { if (finta || q.ent !== 'mosca' && abs(quota - (q.base || 0)) > 1.4) return false; const d = a_te(q) || 1; return ev.morso(n, q.p.x, q.p.z, (px - q.p.x) / d * sp, (pz - q.p.z) / d * sp); };
  const lento = q => q.legato > tempo ? .06 : 1;   // nel filo del gomitolo
  function giuDalMuro(q) { const e = q.e; q.stato = 'cade'; q.vy = 2; q.p.addScaledVector(e.n, .5); q.spX += e.n.x * 1.4; q.spZ += e.n.z * 1.4; e.n.set(0, 1, 0); q.dir = rotta(q.p.x, q.p.z); e.f.set(sin(q.dir), 0, cos(q.dir)); e.appeso = true; }

  function ragno(q, t, dt) {
    const e = q.e, d = a_te(q), corsa = (q.tipo === 'madre' ? 2.3 : 2.65 + min(1.5, L * .11)) * q.svelto * (e.s < .6 ? 1.35 : 1) * lento(q); q.t += dt; e.attacco = max(0, (e.attacco || 0) - dt * 3);
    if (q.calmo) { if (q.stato === 'filo') { e.p.y = q.alto - .4 + sin(t * .7 + q.giro) * .18; e.p.x = q.ancora.x + sin(t * .9 + q.giro) * .12; e.vel = .15; q.giro += dt * .12; e.n.set(sin(q.giro), 0, cos(q.giro)); } else if (q.stato === 'muro') e.vel = 0; else gironzola(q, t, dt); return; }
    if (q.stato === 'filo') { const giu = e.p.y > .55 * e.s + .5, v0 = e.p.y > q.giu ? 5.2 : q.t < 2.6 ? .25 : 4; e.p.y -= v0 * dt; e.p.x = q.ancora.x + sin(t * 1.6 + q.giro) * .25; e.vel = 1; q.giro += dt * .9; e.n.set(sin(q.giro), 0, cos(q.giro)); if (!giu) { e.appeso = false; e.n.set(0, 1, 0); q.dir = rotta(e.p.x, e.p.z); e.p.y = 0; e.f.set(sin(q.dir), 0, cos(q.dir)); e.nate = 0; q.stato = 'caccia'; q.t = 0; q.filo = 1; E.emetti(e.p, v.set(0, .6, 0), 10, 1.4, POLV, 1.4); } return; }
    if (q.stato === 'cade') { q.vy -= 14 * dt; e.p.y += q.vy * dt; e.p.x += q.spX * dt; e.p.z += q.spZ * dt; if (e.p.y <= 0) { e.p.y = 0; e.appeso = false; e.n.set(0, 1, 0); if (abs(e.f.y) > .5) e.f.set(sin(q.dir), 0, cos(q.dir)); e.nate = 0; q.stato = 'caccia'; q.t = 0; const [a, b] = passa(e.p.x, e.p.z) ? [e.p.x, e.p.z] : vicino(e.p.x, e.p.z); e.p.set(a, 0, b); } return; }
    if (q.stato === 'muro') {   // sul muro: si sposta, si ferma, sputa
      q.tela -= dt; v.subVectors(q.meta, e.p); const l = v.length(); if (l > .15 && q.tela > .7) { v.multiplyScalar(1 / l); e.f.lerp(v, min(1, dt * 6)).normalize(); e.p.addScaledVector(v, min(l, dt * 1.7 * lento(q))); e.vel = 1.7; } else { e.vel = 0; if (l <= .15 && random() < dt * .8) { q.meta.copy(q.casa).addScaledVector(q.tg, caso(-2, 2)); q.meta.y += caso(-1, 1.2); } }
      if (q.tela < .7) { e.attacco = min(.8, (e.attacco || 0) + dt * 6); o.set(px, py, pz).sub(e.p); o.addScaledVector(e.n, -o.dot(e.n)).normalize(); e.f.lerp(o, min(1, dt * 8)).normalize(); } if (q.tela <= 0) { q.tela = max(2.4, 4.6 - L * .15) + random() * 1.5; ev.tela(o.copy(e.p).addScaledVector(e.n, .5)); if (++q.sputi >= 4) giuDalMuro(q); } return;
    }
    if (q.stato === 'caccia') {
      q.tela -= dt; const vedi = vista(e.p.x, e.p.z, px, pz); if (d < 1.55 + e.s * .9 && vedi && q.t > .5 && abs(quota - (q.base || 0)) < 1.4) { q.stato = 'carica'; q.t = 0; ev.suono('soffio', .5); return; }
      if (q.tela < 0 && vedi && d > 5 && L > 1 && q.tipo !== 'madre' && e.s > .7) { q.stato = 'sputa'; q.t = 0; return; }
      const giro = vedi && d < 7 ? q.verso * .42 * sin(t * .9 + q.giro) : 0; cammina(q, corsa * (d > 9 ? 1.35 : 1), dt, rotta(e.p.x, e.p.z) + giro); if (random() < dt * .3) q.verso *= -1; return;
    }
    if (q.stato === 'sputa') { e.vel = 0; q.dir = verso(q.dir, atan2(px - e.p.x, pz - e.p.z), dt * 7); e.f.set(sin(q.dir), 0, cos(q.dir)); e.attacco = min(.7, (e.attacco || 0) + dt * 6); if (q.t > .55) { ev.tela(o.set(e.p.x, .7 * e.s, e.p.z)); q.tela = max(4, 8 - L * .3) + random() * 4; q.stato = 'caccia'; q.t = 0; } return; }
    if (q.stato === 'carica') { e.vel = 0; q.dir = verso(q.dir, atan2(px - e.p.x, pz - e.p.z), dt * 6); e.f.set(sin(q.dir), 0, cos(q.dir)); e.attacco = min(1, (e.attacco || 0) + dt * 7); if (q.t > (q.tipo === 'madre' ? .75 : .5)) { q.stato = 'balzo'; q.t = 0; q.fatto = false; } return; }
    if (q.stato === 'balzo') { const k = q.t / .34; e.attacco = 1 - k * .5; cammina(q, 7.2 * lento(q), dt, q.dir, 0); e.p.y = sin(min(1, k) * PI) * .55; if (!q.fatto && d < .85 + e.s * .45) { q.fatto = true; morde(q, q.tipo === 'madre' ? 2 : 1); } if (k >= 1) { e.p.y = 0; q.stato = 'riposo'; q.t = 0; } return; }
    if (q.stato === 'riposo') { cammina(q, .5, dt, q.dir, 0); if (q.t > .95) { q.stato = 'caccia'; q.t = 0; } }
  }
  function blatta(q, t, dt) {
    const e = q.e, d = a_te(q), corsa = (q.tipo === 'pulce' ? 4.6 : 3.7 + min(1.4, L * .1)) * q.svelto * lento(q); q.t += dt; e.attacco = max(0, (e.attacco || 0) - dt * 4); if (q.calmo) return gironzola(q, t, dt);
    if (q.stato === 'caccia') { const zig = d > 2 ? sin(t * 4.1 + q.giro) * .75 : 0; const ferma = d > 3 && sin(t * .8 + q.giro * 5) > .86; cammina(q, ferma ? 0 : corsa, dt, rotta(e.p.x, e.p.z) + zig, 9); if (d < .75 + e.s * .42 && abs(quota - (q.base || 0)) < 1.4) { e.attacco = 1; morde(q, 1, 3); q.stato = 'via'; q.t = 0; q.meta = posto(5, 12); } if (q.tipo === 'pulce') e.p.y = abs(sin(t * 6 + q.giro)) * .5; return; }
    const m = q.meta; cammina(q, corsa * 1.15, dt, vista(e.p.x, e.p.z, m[0], m[1]) ? atan2(m[0] - e.p.x, m[1] - e.p.z) : rotta(e.p.x, e.p.z) + PI, 9); if (q.t > 1.5 || hypot(m[0] - e.p.x, m[1] - e.p.z) < .5) { q.stato = 'caccia'; q.t = 0; }
  }
  function mosca(q, t, dt) {
    const e = q.e, p = e.p; q.t += dt; q.cd -= dt; q.vv ||= V(); if (e.bagnato > .6) { q.vv.y -= dt * 9; if (p.y < .35) { q.vv.y = 0; p.y = .35; e.posata = 1; } } else e.posata = 0;
    if (q.stato === 'gira') { const a = q.giro + t * .8 * q.verso, R = 4.6 + sin(t * .7 + q.giro) * 1.4; v.set((q.calmo ? q.nido.x : px) + sin(a) * R * (q.calmo ? .5 : 1), 3 + sin(t * 1.3 + q.giro * 3) * .9, (q.calmo ? q.nido.z : pz) + cos(a) * R * (q.calmo ? .5 : 1)); v.x = max(-13.5, min(13.5, v.x)); v.z = max(-15.5, min(15.5, v.z)); v.sub(p); const l = v.length(); v.multiplyScalar(min(7, l * 2.2) / (l || 1)); v.x += sin(t * 9 + q.giro) * 1.4; v.y += sin(t * 7.3 + q.giro * 2) * 1.1; q.vv.lerp(v, min(1, dt * 3)); if (!q.calmo && q.cd < 0 && l < 5) { q.stato = 'mira'; q.t = 0; ev.suono('ronza'); } }
    else if (q.stato === 'mira') { q.vv.multiplyScalar(1 - min(1, dt * 7)); q.vv.y += dt * 1.5; if (q.t > .5) { q.stato = 'piomba'; q.t = 0; q.vv.set(px - p.x, py - .15 - p.y, pz - p.z).normalize().multiplyScalar(8.5 + min(3, L * .2)); } }
    else { if (p.distanceTo(o.set(px, py - .1, pz)) < .85) { morde(q, 1, 3); q.t = 9; } if (q.t > 1.1 || p.y < .5) { q.stato = 'gira'; q.cd = caso(2.2, 4.8); q.vv.set(q.vv.x * .4, 3.5, q.vv.z * .4); } }
    p.addScaledVector(q.vv, dt * (e.bagnato > .6 ? .6 : 1)); p.x += q.spX * dt; p.z += q.spZ * dt; q.spX *= 1 - min(1, dt * 4); q.spZ *= 1 - min(1, dt * 4); p.y = max(.3, min(12, p.y)); p.x = max(-14.3, min(14.3, p.x)); p.z = max(-16.3, min(16.3, p.z)); const m = q.stato === 'gira' ? atan2(q.vv.x, q.vv.z) : atan2(px - p.x, pz - p.z), pr = q.dir; q.dir = verso(q.dir, m, dt * 8); e.f.set(sin(q.dir), 0, cos(q.dir)); e.piega = (e.piega || 0) * .9 + (q.dir - pr) * 2; e.china = q.stato === 'piomba' ? .7 : .15 + min(.4, hypot(q.vv.x, q.vv.z) * .05);
  }
  function centopiedi(q, t, dt) {
    const e = q.e, d = a_te(q), corsa = (3.1 + min(1.2, L * .08)) * lento(q); q.t += dt;
    if (q.calmo) gironzola(q, t, dt);
    else if (q.stato === 'caccia') { cammina(q, corsa, dt, rotta(e.p.x, e.p.z) + sin(t * 2.4) * (d > 3 ? .7 : .2), 4.2); e.alzata = max(0, (e.alzata || 0) - dt * 3); if (d < 2 && q.t > .8 && quota < 1.4) { q.stato = 'carica'; q.t = 0; ev.suono('soffio', .5); } }
    else if (q.stato === 'carica') { e.vel = 1; e.alzata = min(1, (e.alzata || 0) + dt * 3.5); q.dir = verso(q.dir, atan2(px - e.p.x, pz - e.p.z), dt * 5); e.f.set(sin(q.dir), 0, cos(q.dir)); if (q.t > .55) { q.stato = 'balzo'; q.t = 0; q.fatto = false; } }
    else { cammina(q, 7.5, dt, q.dir, 0); e.alzata = max(0, e.alzata - dt * 5); if (!q.fatto && d < 1.15) { q.fatto = true; morde(q, 1, 6); } if (q.t > .35) { q.stato = 'caccia'; q.t = 0; } }
    catena(e);
  }
  function catena(e) { const K = e.catena, l = e.s * .24; K[0].copy(e.p); for (let i = 1; i < K.length; i++) { v.subVectors(K[i], K[i - 1]); const d = v.length(); if (d > l) K[i].copy(K[i - 1]).addScaledVector(v, l / d); } }

  /* ---- i ratti: uno alla volta si butta, gli altri girano intorno ---- */
  function ratto(q, t, dt) {
    const e = q.e, d = a_te(q), corsa = (3.3 + min(1.1, L * .09)) * q.svelto * lento(q); q.t += dt; e.attacco = max(0, (e.attacco || 0) - dt * 4); q.pausa = (q.pausa || 0) - dt; if (q.calmo) return gironzola(q, t, dt);
    if (q.stato === 'caccia') {
      const vedi = vista(e.p.x, e.p.z, px, pz), turno = !nem.some(a => a !== q && a.ent === 'ratto' && !a.morta && (a.stato === 'carica' || a.stato === 'balzo'));
      if (vedi && d < 2.6 && turno && q.pausa < 0 && abs(quota - (q.base || 0)) < 1.4) { q.stato = 'carica'; q.t = 0; ev.suono('squit', .6); return; }
      const giro = vedi && d < 4.4 && !turno ? q.verso * 1.35 : vedi && d < 7 ? q.verso * .5 * sin(t * 1.3 + q.giro) : 0; cammina(q, corsa * (d < 3 && !turno ? .75 : 1), dt, rotta(e.p.x, e.p.z) + giro, 8); if (random() < dt * .3) q.verso *= -1; return;
    }
    if (q.stato === 'carica') { e.vel = 0; q.dir = verso(q.dir, atan2(px - e.p.x, pz - e.p.z), dt * 9); e.f.set(sin(q.dir), 0, cos(q.dir)); e.china = -.35 * min(1, q.t * 5); if (q.t > .34) { q.stato = 'balzo'; q.t = 0; q.fatto = false; } return; }
    if (q.stato === 'balzo') { const k = q.t / .34; e.china = .1; cammina(q, 8 * lento(q), dt, q.dir, 0); e.p.y = sin(min(1, k) * PI) * .5; if (!q.fatto && d < .75 + q.r * .7) { q.fatto = true; morde(q, 1, 4); } if (k >= 1) { e.p.y = 0; e.china = 0; q.stato = 'via'; q.pausa = 0; q.t = 0; q.meta = posto(5, 11); } return; }
    const m = q.meta; e.china = 0; cammina(q, corsa * 1.2, dt, vista(e.p.x, e.p.z, m[0], m[1]) ? atan2(m[0] - e.p.x, m[1] - e.p.z) : rotta(e.p.x, e.p.z) + PI, 9); if (q.t > 1.3 || hypot(m[0] - e.p.x, m[1] - e.p.z) < .5) { q.stato = 'caccia'; q.t = 0; q.pausa = caso(.2, 1.2); }
  }

  /* ---- il bambino ombra: cerca te, mangia gli altri ----
     E' alto quasi dodici, tu uno e sei. Scavalca quello che sta sotto al ginocchio; dove i mobili sono alti non passa.
     alto[i]: fin dove arrivano le cose in quella casella. Se sei sotto un mobile, si china a guardarti e non ti prende */
  const alto = new Float32Array(N), maskB = new Uint8Array(N), CIBO = { mosca: 1, blatta: 1, pulce: 1, ragno: 1, muro: 1, ratto: 1, centopiedi: 1, gatto: 1 }; let suoi = [];
  function altezze(stanza) {
    alto.fill(0); const a = V(), b = V(), c = V(), M = new T.Matrix4(), I = casa.matrixWorld.clone().invert(); stanza.updateWorldMatrix(true, true);
    stanza.traverse(m => { if (!m.isMesh || !m.visible || m.userData.finto || !m.geometry.attributes.position || (Array.isArray(m.material) ? m.material[0] : m.material).transparent) return; const P = m.geometry.attributes.position, X = m.geometry.index, n = X ? X.count : P.count; M.multiplyMatrices(I, m.matrixWorld);
      for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(P, X ? X.getX(i) : i).applyMatrix4(M); b.fromBufferAttribute(P, X ? X.getX(i + 1) : i + 1).applyMatrix4(M); c.fromBufferAttribute(P, X ? X.getX(i + 2) : i + 2).applyMatrix4(M); const y = max(a.y, b.y, c.y); if (y < .4 || min(a.y, b.y, c.y) > 11) continue; const x0 = min(a.x, b.x, c.x), x1 = max(a.x, b.x, c.x), z0 = min(a.z, b.z, c.z), z1 = max(a.z, b.z, c.z); if (x0 > 14.4 || x1 < -14.4 || z0 > 16.4 || z1 < -16.4 || x1 - x0 > 24 && z1 - z0 > 24) continue;
        const i0 = max(0, Math.round(x0 * 2) + 29), i1 = min(NX - 1, Math.round(x1 * 2) + 29), k0 = max(0, Math.round(z0 * 2) + 33), k1 = min(NZ - 1, Math.round(z1 * 2) + 33); for (let k = k0; k <= k1; k++) for (let j = i0; j <= i1; j++) if (alto[k * NX + j] < y) alto[k * NX + j] = min(y, 11); } });
    for (const [su, r] of [[3.2, 2], [4.4, 2], [5.6, 1], [20, 0]]) {   // quanto spazio gli serve: si prova stretto, poi si chiude un occhio
      for (let i = 0; i < N; i++) { const x = i % NX, z = floor(i / NX); let ok = x > 2 && x < NX - 3 && z > 2 && z < NZ - 3; for (let k = -r; ok && k <= r; k++) for (let j = -r; ok && j <= r; j++) if (alto[(z + k) * NX + x + j] > su) ok = false; maskB[i] = ok ? 1 : 0; }
      const visto = new Uint8Array(N); suoi = []; for (let i = 0; i < N; i++) if (maskB[i] && !visto[i]) { const L1 = [i]; visto[i] = 1; for (let k = 0; k < L1.length; k++) for (const j of [L1[k] - 1, L1[k] + 1, L1[k] - NX, L1[k] + NX]) if (maskB[j] && !visto[j]) { visto[j] = 1; L1.push(j); } if (L1.length > suoi.length) suoi = L1; } if (suoi.length > 420) break;
    } maskB.fill(0); for (const i of suoi) maskB[i] = 1;
  }
  const suo = (x, z) => { let b = suoi[0], bd = 1e9; for (const i of suoi) { const d = (CX(i) - x) ** 2 + (CZ(i) - z) ** 2; if (d < bd) { bd = d; b = i; } } return b; }, coperto = (x, z) => alto[IND(x, z)] > 2.3;
  const vedeB = (x, z, u, k) => { const d = hypot(u - x, k - z), n = Math.ceil(d / .5); for (let i = 1; i < n; i++) if (alto[IND(x + (u - x) * i / n, z + (k - z) * i / n)] > 7.5) return false; return true; }, drittoB = (x, z, u, k) => { const n = Math.ceil(hypot(u - x, k - z) / .4); for (let i = 1; i <= n; i++) if (!maskB[IND(x + (u - x) * i / n, z + (k - z) * i / n)]) return false; return true; };
  const distP = new Int16Array(N), filaP = new Int32Array(N); let metaP = -1, tP = -9;
  function passoB(q, vel, dt, x, z, gi = 3) {   // un passo verso un punto, per la sua strada
    const a = q.a, p = q.p, i = suo(x, z); let tx = CX(i), tz = CZ(i); if (hypot(tx - p.x, tz - p.z) < .5) { a.vel = 0; return true; }
    if (!drittoB(p.x, p.z, tx, tz)) { if (i !== metaP && tempo - tP > .4 || distP[i] !== 0) { metaP = i; tP = tempo; distP.fill(-1); distP[i] = 0; filaP[0] = i; let n = 1; for (let k = 0; k < n; k++) { const c = filaP[k]; for (const j of [c - 1, c + 1, c - NX, c + NX]) if (j >= 0 && j < N && maskB[j] && distP[j] < 0) { distP[j] = distP[c] + 1; filaP[n++] = j; } } }
      let c = suo(p.x, p.z), b = c; for (let k = 0; k < 9; k++) { let m = -1, bd = distP[c]; for (const j of [c - 1, c + 1, c - NX, c + NX]) if (distP[j] >= 0 && distP[j] < bd) { bd = distP[j]; m = j; } if (m < 0 || k && !drittoB(p.x, p.z, CX(m), CZ(m))) break; c = b = m; } tx = CX(b); tz = CZ(b); }
    q.dir = verso(q.dir, atan2(tx - p.x, tz - p.z), dt * gi); const gira = max(.15, cos(atan2(tx - p.x, tz - p.z) - q.dir)), nx = p.x + sin(q.dir) * vel * gira * dt, nz = p.z + cos(q.dir) * vel * gira * dt; if (maskB[IND(nx, nz)]) { p.x = nx; p.z = nz; } else { const l = hypot(tx - p.x, tz - p.z) || 1; p.x += (tx - p.x) / l * vel * .6 * dt; p.z += (tz - p.z) / l * vel * .6 * dt; } a.vel = vel * gira; a.dir = q.dir; return false;
  }
  function bambino(q, t, dt) {
    const a = q.a, p = q.p, d = a_te(q), sotto = quota < 1.2 && coperto(px, pz), vedi = !sotto && d < 20 && vedeB(p.x, p.z, px, pz); q.t += dt; q.fame -= dt; q.noia = max(0, (q.noia || 0) - dt); a.apre = 0; a.china = 0; a.vel = 0;
    const gu = (x, y, z) => a.miraA(p, x, y, z), gira = (x, z, k = 3) => { q.dir = a.dir = verso(q.dir, atan2(x - p.x, z - p.z), dt * k); };
    if ((q.stordito || 0) > 0) { q.stordito -= dt; a.apre = .5; return; }
    if (q.stato === 'mangia') {   // si china, prende, si rialza e mastica
      const b = q.boccone, giu = q.basso, T1 = giu ? .75 : .25; if (q.t < T1) { a.china = giu ? 1 : 0; gira(b.p.x, b.p.z, 6); gu(b.p.x, b.p.y, b.p.z); return; }
      if (!q.tiene) { q.tiene = true; ev.suono(b.a ? 'miao' : b.ent === 'ratto' ? 'squit' : 'schiocco'); if (b.e) b.e.appeso = true; } const k = min(1, (q.t - T1) / .8); a.china = giu ? 1 - k : 0; a.mani(o, k); o.multiplyScalar(a.s).applyAxisAngle(w.set(0, 1, 0), a.dir).add(p); b.p.lerp(o, min(1, dt * 12)); a.guarda.set(0, .35 * k);
      if (k >= 1) { a.apre = .35 + .5 * abs(sin(t * 8)); a.mastica = 1; if ((q.morso = (q.morso || 0) - dt) < 0) { q.morso = .36; ev.suono('mastica', max(.2, 1 - d / 22)); E.emetti(o, v.set(sin(a.dir) * .4, -.4, cos(a.dir) * .4), hi ? 16 : 9, 2, SUCCO[b.tipo] || SUCCO[b.ent] || SUCCO.ratto, 1.8); ev.chiazza(p.x + sin(a.dir) * 2.4 + caso(-.8, .8), p.z + cos(a.dir) * 2.4 + caso(-.8, .8), caso(.4, .9)); } }
      if (q.t > T1 + (b.a ? 4.2 : 2.3)) { b.finita = true; if (b.a) casa.remove(b.a.g); a.mastica = 0; q.boccone = q.preda = null; q.tiene = false; q.fame = caso(1.5, 4); q.stato = 'cerca'; q.t = 0; q.meta = null; } return;
    }
    q.stufo = max(0, (q.stufo || 0) - dt); if (esca && !q.stufo && hypot(esca.x - p.x, esca.z - p.z) < 18) { if ((q.gioca = (q.gioca || 0) + dt) > 5) { q.gioca = 0; q.stufo = 14; }  gu(esca.x, .3, esca.z); q.visto = 9; if (hypot(esca.x - p.x, esca.z - p.z) > 3.4 && !passoB(q, 2.0, dt, esca.x, esca.z)) return; a.china = .75; gira(esca.x, esca.z); return; }   // il gomitolo: si china a guardarlo
    // un boccone: se non ti sta gia' addosso. Quelli sotto i mobili non li prende
    if (q.fame < 0 && !q.preda && (q.stato !== 'insegue' || d > 9)) { let b = null, bd = 12; for (const n of nem) if (CIBO[n.tipo] && !n.morta && !n.finita && !n.preso && n.stato !== 'arriva' && !coperto(n.p.x, n.p.z)) { const l = hypot(n.p.x - p.x, n.p.z - p.z); if (l < bd) { bd = l; b = n; } } q.preda = b; q.tp = 0; if (!b) q.fame = 1; }
    if (q.preda) { const b = q.preda, l = hypot(b.p.x - p.x, b.p.z - p.z); q.tp += dt; if (b.finita || b.morta || q.tp > 8 || vedi && d < 6 && q.stato === 'insegue') { q.preda = null; q.fame = 2; } else { gu(b.p.x, b.p.y, b.p.z); a.apre = l < 4 ? .5 : 0; if (l < 3.5) { b.preso = true; b.stato = 'preso'; b.calmo = false; q.boccone = b; q.tiene = false; q.basso = b.p.y < 4; q.stato = 'mangia'; q.t = 0; q.morso = 0; if (b.a) ev.annuncia('ha preso il gatto', 'adesso resta solo lui', '', 2200); return; } passoB(q, 3.0, dt, b.p.x, b.p.z, 5); return; } }
    if (vedi && !q.noia) { if (q.stato !== 'insegue') { q.stato = 'insegue'; q.t = 0; ev.trovato && ev.trovato(); } q.visto = 0; } else q.visto += dt;
    if (q.stato === 'insegue') {
      gu(px, py, pz); if (vedi) { a.apre = d < 8 ? min(1, (8 - d) / 4) : .1; if (d < 3.7 + min(1.1, quota * .2)) { a.apre = 1; ev.mangiato(q); return; } }
      if (sotto && d < 9) { const fermo = passoB(q, 1.9, dt, px, pz) || d < 4.6; if (fermo) { a.vel = 0; gira(px, pz); a.china = 1; a.apre = .3 + .3 * sin(t * 2); q.sotto = (q.sotto || 0) + dt; if (q.sotto > 4.5) { q.sotto = 0; q.noia = 9; q.stato = 'cerca'; q.meta = null; q.visto = 0; ev.perso && ev.perso(); } } return; }   // sotto il letto: si china a guardarti, poi si stufa
      const li = passoB(q, (ev.dito ? 1.8 : 2.2) + min(.3, (L - 4) * .05), dt, px, pz, 3.6); if (li && vedi && quota > 1.2 && d < 11) { gira(px, pz); a.china = .25; a.apre = .5 + .3 * sin(t * 3); q.tira = (q.tira || 0) + dt; if (q.tira > 1.2) { if (q.tira - dt <= 1.2) { ev.annuncia('tira la coperta', 'salta giù', '', 1700); ev.suono('ombra', .8); } ev.trema(.35); ev.spingi((p.x - px) / d * 11 * dt, (p.z - pz) / d * 11 * dt); } } else q.tira = 0; if (q.visto > 5) { q.stato = 'cerca'; q.meta = null; q.t = 0; ev.perso && ev.perso(); } return;
    }
    // cerca: non sa dove sei, ma sente piu' o meno da che parte
    if (!q.meta || q.t > 12) { const er = q.noia ? 14 : max(3, 9 - L * .4), i = suo(px + caso(-er, er), pz + caso(-er, er)); q.meta = [CX(i), CZ(i)]; q.t = 0; q.fermo = caso(.5, 1.8); q.guarda = random() < .4; return; }
    if ((q.fermo = (q.fermo || 0) - dt) > 0) { a.guarda.set(sin(t * 1.5) * .9, .35); a.china = q.guarda ? .8 : 0; return; } a.guarda.set(sin(t * .9) * .5, .45); if (passoB(q, 1.6 + min(.4, L * .03), dt, q.meta[0], q.meta[1], 2.4)) q.meta = null;
  }
  let libVero = () => true; const muroLibero = (x, z, m) => libVero(x, z, m), largo = (x, z, m) => { let b = [0, 10], bd = 1e9; for (const i of liberi) { const d = (CX(i) - x) ** 2 + (CZ(i) - z) ** 2; if (d < bd && libVero(CX(i), CZ(i), m)) { bd = d; b = [CX(i), CZ(i)]; } } return b; };

  /* ---- il gatto ---- */
  const ombraM = new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const f = c.getContext('2d'), g = f.createRadialGradient(32, 32, 6, 32, 32, 31); g.addColorStop(0, '#fff'); g.addColorStop(.6, '#fffc'); g.addColorStop(1, '#fff0'); f.fillStyle = g; f.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })() }), ombra = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), ombraM); ombra.raycast = () => { }; ombra.position.y = .035; ombra.renderOrder = 2; ombra.visible = false; casa.add(ombra);
  const sagoma = (x, z, dir) => libVero(x, z, 1.2) && libVero(x + sin(dir) * 2.2, z + cos(dir) * 2.2, 1.0) && libVero(x - sin(dir) * 2.4, z - cos(dir) * 2.4, .9);
  function covo(lontano = 8) { let b = null, bs = -1e9; for (let k = 0; k < 500; k++) { const i = liberi[random() * liberi.length | 0], x = CX(i), z = CZ(i), dir = atan2(px - x, pz - z), d = hypot(px - x, pz - z); if (d < 4.4 || !sagoma(x, z, dir)) continue; const s = -abs(d - lontano) - (lontano > 7 ? abs(z + 6) * .2 : 0); if (s > bs) { bs = s; b = [x, z]; } } return b || largo(0, -4, 1.4); }
  function gatto(q, t, dt) {
    if (q.preso) { q.a.bocca = 1; return; }
    const a = q.a, p = q.p, g = a.g, lx = (px - p.x) * cos(q.dir) - (pz - p.z) * sin(q.dir), lz = (px - p.x) * sin(q.dir) + (pz - p.z) * cos(q.dir), d = hypot(lx, lz), an = atan2(lx, lz), dr = min(1, dt * 7), L0 = lento(q); q.t += dt; q.cd -= dt; q.sc = (q.sc || 0) - dt;
    a.yaw += (max(-1, min(1, an)) - a.yaw) * dr; a.pitch += (max(-.15, min(.75, atan2(3.7 - py, max(1, d - 1.5)))) - a.pitch) * dr; a.bocca = max(0, a.bocca - dt * 1.6); a.pupilla += ((q.stato === 'acquatta' || q.stato === 'zampa' ? .95 : .35) - a.pupilla) * dt * 5; a.palpebra = q.stato === 'fermo' && sin(t * .9) > .985 ? 1 : max(0, a.palpebra - dt * 7); a.abbassa += ((q.stato === 'acquatta' ? 1 : 0) - a.abbassa) * dt * 5; a.alza = max(0, a.alza - dt * 2);
    if (q.stato === 'arriva') { p.y -= dt * 17; a.alza = .8; if (p.y <= 0) { p.y = 0; ev.trema(1.2); ev.suono('tonfo'); E.emetti(o.set(p.x, .2, p.z), v.set(0, .5, 0), 90, 5, POLV, 2.4); q.stato = 'fermo'; q.t = 0; q.cd = 1.2; } }
    else if (q.stato === 'scappa') { const k = q.t; a.bocca = 1; a.alza = .8; q.dir += dt * 3; p.y = k * k * 15; p.z += dt * -4; g.rotation.y = q.dir; if (k > 1.15) q.finita = true; }
    else {
      if (abs(an) > .75 && q.stato === 'fermo') { q.dir = verso(q.dir, q.dir + an, dt * 1.5 * L0); a.zampe.forEach((z, i) => { z.p.y = z.rip.y + max(0, sin(t * 9 + i * PI)) * .35; }); } g.rotation.y = q.dir;
      if (q.stato === 'fermo') {
        a.zampe.forEach(z => { z.p.lerp(o.copy(z.rip).setY(z.p.y), dr); z.incl += (0 - z.incl) * dr; if (abs(an) <= .75) z.p.y += (z.rip.y - z.p.y) * dr; });
        if (lz < -1.2 && d < 6.5 && q.sc < 0) { q.stato = 'coda'; q.t = 0; q.fatto = false; }
        else if (q.cd < 0 && d < 5.3 && lz > .5) { q.stato = 'zampa'; q.t = 0; q.z = lx < 0 ? 0 : 1; q.fatto = false; q.combo = (q.combo || 0) + 1; mira(q, lx, lz); ev.suono('soffio', .6); a.bocca = .8; }
        else if (q.cd < 0 && d >= 5.3) { const k = covo(4.6); if (sagoma(k[0], k[1], atan2(px - k[0], pz - k[1])) && hypot(k[0] - p.x, k[1] - p.z) > 1.6) { q.stato = 'acquatta'; q.t = 0; q.a0 = p.clone(); q.b0 = V(k[0], 0, k[1]); } else { q.cd = 2.6; a.bocca = 1; ev.suono('soffia'); if (nem.filter(n => n.tipo === 'pulce' && !n.morta).length < 4) for (let i = 0; i < 2; i++) { const f = nasci('pulce'); [f.e.p.x, f.e.p.z] = vicino(p.x + caso(-2, 2), p.z + caso(-2, 2)); } } }
      } else if (q.stato === 'zampa') {
        const z = a.zampe[q.z], su = .62 / (1 + min(.4, L * .02)); if (q.t < su) { const k = q.t / su; z.p.lerp(o.set(q.mx * .8, 3.7, q.mz * .75), dr * 1.4); z.incl += (-.9 - z.incl) * dr; ombra.visible = true; casa.updateWorldMatrix(true, false); ombra.position.set(p.x + q.mx * cos(q.dir) + q.mz * sin(q.dir), .035, p.z - q.mx * sin(q.dir) + q.mz * cos(q.dir)); ombra.scale.setScalar(3.6 - k * 1.3); ombraM.opacity = k * .72; }
        else if (q.t < su + .11) { z.p.lerp(o.set(q.mx, z.rip.y, q.mz), min(1, dt * 34)); z.incl = .2; }
        else { if (!q.fatto) { q.fatto = true; ombra.visible = false; z.p.set(q.mx, z.rip.y, q.mz); ev.suono('tonfo'); ev.trema(.8); o.copy(ombra.position); E.emetti(o, v.set(0, .5, 0), 34, 3.6, POLV, 2); if (hypot(px - o.x, pz - o.z) < 1.25) { const k = hypot(px - o.x, pz - o.z) || 1; !finta && ev.morso(1, p.x, p.z, (px - p.x) / d * 9, (pz - p.z) / d * 9); } } if (q.t > su + .45) { q.stato = 'fermo'; q.cd = q.combo % 3 ? .12 : 1.7; } }
      } else if (q.stato === 'coda') { a.coda = sin(min(1, q.t / .9) * PI) * 2.1; if (q.t > .2 && !q.fatto) { g.updateMatrixWorld(); o.copy(a.puntoCoda).applyMatrix4(g.matrix); if (hypot(px - o.x, pz - o.z) < 1.7) { q.fatto = true; !finta && ev.morso(1, p.x, p.z, (px - p.x) / d * 8, (pz - p.z) / d * 8); } } if (q.t > 1) { a.coda = 0; q.stato = 'fermo'; q.sc = 1.4; } }
      else if (q.stato === 'acquatta') { p.x = q.a0.x + sin(t * 26) * .035; if (q.t > .3) { ombra.visible = true; ombra.position.set(q.b0.x, .035, q.b0.z); ombra.scale.set(5, 1, 6.5); ombraM.opacity = min(.6, q.t * .5); } q.dir = verso(q.dir, atan2(q.b0.x - p.x, q.b0.z - p.z), dt * 3); if (q.t > 1.15) { q.stato = 'salta'; q.t = 0; ev.suono('soffio'); } }
      else if (q.stato === 'salta') { const k = min(1, q.t / .55); p.lerpVectors(q.a0, q.b0, k); p.y = sin(k * PI) * 3.4; a.alza = 1 - k * .7; a.zampe.forEach((z, i) => z.p.lerp(o.set((i ? 1 : -1) * 1.1, .9 + (1 - k), 3.4), dr * 2)); if (k >= 1) { p.y = 0; ombra.visible = false; ev.trema(1); ev.suono('tonfo'); E.emetti(o.set(p.x, .2, p.z), v.set(0, .5, 0), 70, 4.6, POLV, 2.4); if (d < 3.4) !finta && ev.morso(1, p.x, p.z, (px - p.x) / (d || 1) * 10, (pz - p.z) / (d || 1) * 10); q.stato = 'fermo'; q.t = 0; q.cd = .7; } }
    }
    g.rotation.y = q.dir; g.updateMatrix(); if (d < 2.1 && !q.morta && p.y < 1 && !finta) ev.spingi((px - p.x) / (d || 1) * 6 * dt, (pz - p.z) / (d || 1) * 6 * dt);
  }
  function mira(q, lx, lz) { const s = q.z ? 1.12 : -1.12, dx = lx - s, dz = lz - 1.05, l = hypot(dx, dz), k = min(1, 3.0 / (l || 1)); q.mx = s + dx * k; q.mz = max(1.9, 1.05 + dz * k); }

  /* ---- chi c'e' in questa stanza ---- */
  /* quanti e quali: ogni stanza qualcuno in piu', e di peggio. {tipo: numero} */
  function popola(liv) {
    const n = k => Math.round(k * (hi ? 1 : .75)), g = liv - 1, C2 = { mosca: n(3 + g * .8), blatta: n(3 + g * .7), ratto: n(1.6 + g * .8) }; if (liv > 1) C2.centopiedi = 1 + (liv > 5 ? 1 : 0); if (liv > 2) C2.pulce = n(1 + g * .3); if (ragni) { C2.ragno = n(1.4 + g * .5); if (liv > 2) C2.muro = n(.6 + g * .3); } const max0 = (hi ? 16 : 11) + min(6, g * .7), R = [];
    for (const k in C2) for (let i = 0; i < C2[k]; i++) R.push(k); return R.sort(() => random() - .5).slice(0, max0 | 0);
  }
  const RINFORZI = () => { const l = ['mosca', 'ratto', 'blatta', 'mosca', 'blatta']; if (ragni) l.push('ragno', 'ragno'); if (L > 2) l.push('pulce', 'ratto'); if (L > 2 && ragni) l.push('muro'); if (L > 4) l.push('ratto', 'centopiedi'); return l[random() * l.length | 0]; };
  const O = {
    nem, drop, alto, get suoi() { return suoi.length; }, get capo() { return capo; }, get tempo() { return tempo; }, get svegli() { return nem.reduce((n, q) => n + (q.morta || q.calmo ? 0 : 1), 0); }, get vivi() { return nem.reduce((n, q) => n + (q.morta ? 0 : 1), 0); }, set forza(k) { bravura = k; }, get forza() { return bravura; }, set ragni(k) { ragni = k; }, get ragni() { return ragni; }, get bambino() { return nem.find(q => q.tipo === 'ombra' && !q.finita) || null; }, set esca(k) { esca = k; }, set quota(k) { quota = k; }, get inCima() { return inCima(); }, nasci, lascia, ferisci,
    /* una stanza nuova: la pianta (dove si passa, dov'e' l'uscita), i mobili veri (per i raggi), i buchi da cui escono */
    comincia(liv, pianta, stanza, t, x, z) {
      O.pulisci(); quota = 0; suQ = null; L = liv; libVero = pianta.libero; muri = stanza; tane = t; px = x; pz = z; mappa(pianta.libero); flusso(); fermo = false; dentroDa = 0; arrivi = caso(16, 22); ospite = null; const u = pianta.uscita, m = liv % 5;
      ombraT = liv > 3 ? max(9, 27 - liv * 1.6) : 1e9; esca = null; for (const k of popola(liv)) nasci(k, true);
altezze(stanza); if (m === 0) { ospite = 'gatto'; ospiteT = max(9, 18 - liv * .5); ombraT += 22; }
    },
    pulisci() { nem.length = 0; capo = null; fermo = true; ospite = null; ombra.visible = false; for (const d of drop) casa.remove(d.m); drop.length = 0; if (bam) { casa.remove(bam.g); bam.g.visible = false; } if (gat) casa.remove(gat.g); C.inizia(); C.fine(); },
    /* uno sparo, un tonfo: chi e' vicino si sveglia */
    rumore(r = 11) { for (const q of nem) if (q.calmo && hypot(q.p.x - px, q.p.z - pz) < r) sveglia(q); },
    /* dietro un buco finto non c'e' il muro soltanto */
    imboscata(x, z) { const k = L < 3 ? ['ratto', 'blatta'] : L < 6 ? ['ratto', 'ratto', 'blatta'] : ['ratto', 'ratto', 'ratto', 'blatta', 'blatta']; for (const c of k) nasci(c, false, [x + caso(-.6, .6), z + caso(-.6, .6)]); },
    volanti(L) { for (const q of nem) if (!q.morta && !q.finita) for (const b of q.prede) L.push(b); return L; },
    /* il rampino: chi c'e' sulla linea (il piu' vicino); e quello che succede a chi viene agganciato */
    mira(x, y, z, dx, dy, dz, max0) { let b = null, bd = max0; for (const q of nem) { if (q.morta || q.finita || q.tipo === 'ombra') continue; const h = q.tipo === 'gatto' ? 2.4 : q.ent === 'mosca' || q.p.y > .5 ? 0 : .35, ux = q.p.x - x, uy = q.p.y + h - y, uz = q.p.z - z, l = ux * dx + uy * dy + uz * dz; if (l < .4 || l > bd) continue; const r = q.r + .28 + l * .02; if ((ux - dx * l) ** 2 + (uy - dy * l) ** 2 + (uz - dz * l) ** 2 < r * r) { bd = l; b = q; } } return b && { q: b, d: bd, leggero: /^(mosca|blatta|pulce|ratto|ragno|muro)$/.test(b.tipo) && (!b.e || b.e.s < 1.9) }; },
    tira(q, dt) { if (q.finita || q.morta) return true; if (q.stato === 'sale') q.stato = 'caccia'; if (q.calmo) sveglia(q); const d = a_te(q); if (q.stato === 'muro' || q.stato === 'filo') { q.e.appeso = false; q.e.n.set(0, 1, 0); q.e.f.set(0, 0, 1); q.p.y = min(q.p.y, 3); } q.stato = q.ent === 'mosca' ? 'gira' : 'caccia'; q.cd = 2; q.t = -.6; q.pausa = 1.4; q.legato = tempo + .9; if (d < 1.55) { if (q.ent !== 'mosca') { q.p.y = quota > .6 ? quota : 0; } return true; } const k = min(1, 15 * dt / d); q.p.x += (px - q.p.x) * k; q.p.z += (pz - q.p.z) * k; q.base = quota > .6 ? quota : 0; q.persoSu = 0; q.p.y += ((q.ent === 'mosca' ? py - .3 : quota) - q.p.y) * min(1, dt * 9); return false; },
    /* il filo del gomitolo: chi ci finisce dentro resta impigliato */
    lega(x, z, r, y = 0) { let n = 0; for (const q of nem) if (!q.morta && !q.finita && q.tipo !== 'ombra' && q.tipo !== 'gatto' && q.ent !== 'mosca' && abs(q.p.y - y) < 1.2 && hypot(q.p.x - x, q.p.z - z) < r) { if (!(q.legato > tempo)) n++; q.legato = tempo + 1.2; } return n; },
    lama(x, y, z, dx, dz, forza) { let n = 0; for (const q of [...nem]) { if (q.morta || q.finita) continue; const c = q.ent === 'centopiedi' ? q.e.catena.reduce((a, b) => (b.x - x) ** 2 + (b.z - z) ** 2 < (a.x - x) ** 2 + (a.z - z) ** 2 ? b : a) : q.p, ux = c.x - x, uz = c.z - z, l = hypot(ux, uz); if (l > 2.0 + q.r || c.y - (y - 1.6) > 4.5 || c.y - (y - 1.6) < -1.6) continue; if (l > .6 + q.r && (ux * dx + uz * dz) / l < .45) continue; n++; ferisci(q, o.set(c.x - ux / (l || 1) * q.r * .5, c.y + .4, c.z - uz / (l || 1) * q.r * .5).clone(), V(dx, 0, dz), forza); q.spX += dx * 2.2; q.spZ += dz * 2.2; } return n; },
    aggiorna(t, dt, x, y, z, cam) {
      if (cam) C.occhio(cam); tempo = t; px = x; py = y; pz = z; if ((flussoT -= dt) < 0) { flussoT = .28; flusso(); }
      if (!fermo) {   // piu' resti, piu' ne arrivano
        dentroDa += dt; const vivi = O.vivi; if ((arrivi -= dt) < 0) { arrivi = max(4.5, 15 - L * .8 - dentroDa * .03) * caso(.7, 1.3); if (vivi < (hi ? 13 : 9) + min(5, L * .4)) nasci(RINFORZI()); }
        if (ospite && (ospiteT -= dt) < 0) { nasci(ospite); ospite = null; }
        if ((ombraT -= dt) < 0) { ombraT = 1e9; nasci('ombra'); ev.presenta('ombra'); }
        for (const q of nem) if (!q.morta) { const d = hypot(q.p.x - px, q.p.z - pz); if (q.calmo) { if (dentroDa > 1.5 && sente(q, d)) sveglia(q); } else dimentica(q, d, dt); }
      }
      C.inizia(); for (let i = nem.length - 1; i >= 0; i--) {
        const q = nem[i], e = q.e; if (e) { e.colpo = max(0, e.colpo - dt * 5); e.bagnato = max(0, (e.bagnato || 0) - dt * .4); } else { q.a.colpo = max(0, q.a.colpo - dt * 5); q.a.bagnato = max(0, q.a.bagnato - dt * .35); }
        if (q.preso) { if (q.a) { if (q.finita) casa.remove(q.a.g); else { q.a.disegna(t, dt, q.p); continue; } } }
        else if (q.a) { if (q.tipo === 'ombra') { bambino(q, t, dt); q.a.occhio = { x: px, z: pz }; } else if (esca && !q.morta) { const a = px, b = pz; px = esca.x; pz = esca.z; finta = true; gatto(q, t, dt); finta = false; px = a; pz = b; } else gatto(q, t, dt); if (!q.finita) q.a.disegna(t, dt, q.p); else casa.remove(q.a.g); }
        else if (q.morta) { if (!q.finita) { e.morta += dt; e.vel = 0; e.attacco = 0; if (q.vy != null && q.p.y > .05) { q.vy -= 12 * dt; const te = QT.suolo(q.p.x, q.p.z, q.p.y - .4); q.p.y = max(te + (q.ent === 'mosca' ? .16 : 0), q.p.y + q.vy * dt); } if (e.morta > 5) { q.p.y -= dt * .22; if (e.catena) for (const c of e.catena) c.y -= dt * .22; } if (e.morta > 7) q.finita = true; } }
        else if (!sali(q, dt)) { const B = q.base || 0; if (B) { q.p.y -= B; suQ = q; } (q.ent === 'ragno' ? ragno : q.ent === 'blatta' ? blatta : q.ent === 'mosca' ? mosca : q.ent === 'ratto' ? ratto : centopiedi)(q, t, dt); if (B) { q.p.y += B; suQ = null; } }
        if (q.finita) { nem.splice(i, 1); continue; } if (e) { if (q.stato === 'filo') C.filo(q.ancora, o.copy(e.p).addScaledVector(e.n, .05).setY(e.p.y + .35 * e.s)); C.disegna(e, t, dt); }
      } C.fine(); raccogli(t, dt); E.update(dt);
    },
    /* per i suoni: quanto ti stanno addosso, quante zampe vicine, quanto ronza */
    ascolta() { let ten = 0, za = 0, ro = 0; for (const q of nem) { if (q.morta) continue; const d = hypot(q.p.x - px, q.p.z - pz); ten = max(ten, (1 - d / (q.tipo === 'ombra' ? 30 : 20)) * (q.calmo ? .4 : 1)); if (q.ent !== 'mosca' && !q.a && q.stato !== 'filo') za = max(za, 1 - d / 9); if (q.ent === 'mosca') ro = max(ro, 1 - q.p.distanceTo(o.set(px, py, pz)) / 9); } return { tensione: fermo ? 0 : max(ten, .15), zampette: max(0, za), ronzio: ro }; }
  };
  return O;
}
