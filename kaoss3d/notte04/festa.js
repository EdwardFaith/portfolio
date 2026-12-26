/* =========================================================
   NOTTE 04 · LA GENTE E LA FESTA
   All'inizio la citta' e' in pace: chi e' rimasto cammina, siede
   attorno ai bidoni accesi, chiacchiera, aspetta in piazza.
   Poi qualcuno attacca l'antenna:
     sale     la corrente sale nell'antenna, un raggio va all'occhio
     ballo    parte la canzone, DALL'INIZIO. Al primo colpo di batteria
              ballano tutti; a uno a uno gli spuntano i petali e i
              vestiti si anneriscono
     guarda   si sono trasformati tutti. La musica va sott'acqua, si
              fermano, e guardano te: due secondi e mezzo
     gioco    la canzone riesplode e ti vengono addosso TUTTI: nessuno
              scappa. Quando la canzone finisce, il ripetitore e' preso
   LA CANZONE E' L'OROLOGIO di ogni ripetitore (S.canzone): prenderlo dura
   quanto dura lei. Il primo ha la sua (tg0), gli altri le canzoni della
   radio, sempre piu' lunghe.
   La trasformazione succede una volta sola. Da li' in poi per strada
   camminano solo margherite, sempre di piu' a ogni ripetitore preso, e
   appena ti vedono diventano nemici.
   QUANTI: si parte in pochi e si aumenta solo se la macchina ce la fa
   (S.quota): prima deve andare liscio, poi si riempie la citta'.
   Poi comincia il gioco (partita.js). I tempi vanno coi secondi del
   gioco: in pausa si ferma tutto, canzone compresa (menu.js).
   ========================================================= */
import * as T from 'three';
import { COLORI } from '../guerra.js';
import { NODI, quartiere } from './citta.js?v=10';

const SALE = 5.2, GUARDA = 2.6, BATTE = 11.6, BALLO = 46, BPM = 98.2, FASE = .309, QUIETE = .9;   // tg0: la batteria entra a undici secondi e mezzo; a quarantasei sono tutte margherite
/* le canzoni dei ripetitori, nell'ordine in cui li prendi: file e secondi */
export const CANZONI = [['RadioKaoSs/tg%20del%20cosmo/tg0.mpeg', 156.3], ['RadioKaoSs/canzoni/corre%20il%20coniglio.mpeg', 117.1], ['RadioKaoSs/canzoni/margehrita.MP3', 134.6], ['RadioKaoSs/canzoni/dio.mpeg', 147.7], ['RadioKaoSs/canzoni/satan.MP3', 178.1]];

export function creaFesta({ C, F, P, A, N, E, L, g, ctx, hi, suono, R, armato, finita }) {
  const U = L.U, fr = { x: 0, z: 0 }, v = new T.Vector3(), su = new T.Vector3(0, 1, 0), S = { fase: 'quiete', t: 0, k: 0, notte: QUIETE }, pz = NODI[0];
  const STOFFE = [[.24, .20, .15], [.12, .16, .15], [.42, .09, .06], [.09, .15, .17], [.34, .22, .09], [.16, .13, .12], [.36, .33, .27], [.22, .06, .05], [.10, .12, .10]];
  const persona = q => { const c = STOFFE[(R() * STOFFE.length) | 0], k = .80 + R() * .60; return Object.assign(q, { c: c.map(x => x * k), seme: R(), f: R() * 6, corre: 0, ba: 0, sd: q.fa === 'siede' ? 1 : 0, fi: 0, rit: R() * 2.6, petalo: R() * .86, sc: .93 + R() * .13, via: 0 }); };

  /* ---- chi cammina: gira attorno agli isolati ---- */
  const cammina = [], { xs, zs } = C.isolati; for (let i = 0; i < (hi ? 120 : 46); i++) { const a = 1 + ((R() * 5) | 0), b = i % 3 ? (R() * 5) | 0 : 1 + ((R() * 2) | 0), aa = i % 3 ? a : 2 + ((R() * 2) | 0); if ((b === 3 || b === 5 || b === 0) && (aa === 2 || aa === 3)) continue; const x0 = xs[aa * 2] + 1.3, x1 = xs[aa * 2 + 1] - 1.3, z1 = zs[b * 2] - 1.3, z0 = zs[b * 2 + 1] + 1.3; cammina.push(persona({ x0, x1, z0, z1, giro: 2 * (x1 - x0 + z1 - z0), s: R() * 400, v: (R() < .5 ? -1 : 1) * (.85 + R() * .5), of: (R() - .5) * .9, yaw: 0, x: 0, z: 0, y: 0 })); }
  /* ---- chi sta fermo: i posti li mette la citta' man mano che si costruisce ---- */
  const fermi = []; let nS = 0; const posti = () => { for (; nS < C.scene.length; nS++) { const s = C.scene[nS]; fermi.push(persona({ ...s, yaw0: s.yaw })); } };
  /* ---- la folla della piazza: in cerchio attorno all'antenna ---- */
  const folla = []; for (let i = 0, k = 0; i < (hi ? 40 : 16) && k < 900; k++) { const a = R() * 6.283, r = 6.4 + Math.sqrt(R()) * 17, x = pz.x + Math.cos(a) * r, z = pz.z + Math.sin(a) * r; if (Math.abs(x) < 1.6 && z > pz.z || C.ostacolo(x, z, .3, 1.6, .5) || folla.some(q => Math.hypot(q.x - x, q.z - z) < 1.15)) continue; i++; folla.push(persona({ x, z, y: C.altezza(x, z, 1.4, .3, .05), yaw: Math.atan2(pz.x - x, pz.z - z) + (R() - .5) * 1.7, fa: 'parla', folla: 1 })); folla[folla.length - 1].yaw0 = folla[folla.length - 1].yaw; }

  /* ---- i fasci: dalla palla alla citta', e quello dell'antenna ---- */
  const nF = hi ? 14 : 8; { const G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); G.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(nF); for (let i = 0; i < nF; i++) a[i] = i; G.setAttribute('aI', new T.InstancedBufferAttribute(a, 1)); G.instanceCount = nF; const m = new T.Mesh(G, L.mat('fasciFesta', /* glsl */`
    attribute float aI; uniform float uT,uBat,uFesta,uCorr; uniform vec3 uCam; varying vec2 vQ; varying vec3 vC2; varying float vK;
    void main(){vec3 a=uCam+normalize(vec3(0.,.60,-1.))*300.,b;float w0=2.5,w1=3.4;vK=uFesta;
      if(aI<.5){b=vec3(${pz.x.toFixed(1)},${(pz.y + 9.2).toFixed(1)},${pz.z.toFixed(1)});w0=9.;w1=.35;vC2=mix(vec3(.3,1.3,1.25),vec3(1.7,.3,.12),uFesta);vK=uCorr;}
      else{float q=aI*2.399+uT*.23*(mod(aI,2.)*2.-1.),r=10.+20.*(.5+.5*sin(uT*.31+aI*1.7));b=vec3(cos(q)*r,0.,-18.+sin(q)*r);vC2=.5+.5*cos(6.283*(aI*.37+vec3(0.,.33,.67))+floor(uBat*.5)*2.1);vK*=.45+.55*pw(1.-fract(uBat),2.);}
      vec3 p=mix(b,a,position.y),d=normalize(a-b),s=normalize(cross(d,p-uCam));p+=s*position.x*mix(w1,w0,position.y);vQ=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, /* glsl */`
    varying vec2 vQ; varying vec3 vC2; varying float vK;void main(){float a=pw(1.-abs(vQ.x),2.);gl_FragColor=vec4(vC2*a*vK*mix(.34,.12,vQ.y),1.);}`, { transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.raycast = () => { }; m.renderOrder = 8; m.visible = false; g.add(m); S.fasci = m; }

  /* ---- la canzone: un lettore solo (sbloccato dal primo tocco), che cambia disco ---- */
  let disco = null, gain = null, velo = null, AC = null; const Q = S.canzone = { i: -1, t: 0, dur: 1, va: false, finita: false };
  function prepara() { if (disco) return; disco = new Audio(CANZONI[0][0]); disco.preload = 'auto'; Q.i = 0; try { AC = ctx.listener.context; gain = AC.createGain(); gain.gain.value = 0; velo = AC.createBiquadFilter(); velo.type = 'lowpass'; velo.frequency.value = 19000; velo.Q.value = .8; AC.createMediaElementSource(disco).connect(velo); velo.connect(gain); gain.connect(ctx.listener.getInput()); } catch (e) { gain = null; } }
  const parti = () => { const p = disco.play(); p && p.catch && p.catch(() => { }); };
  Q.suona = i => { prepara(); i = Math.min(CANZONI.length - 1, i); if (Q.i !== i) { Q.i = i; disco.src = CANZONI[i][0]; } Q.dur = CANZONI[i][1]; Q.t = 0; Q.va = true; Q.finita = false; try { disco.currentTime = 0; } catch (e) { } if (gain) { gain.gain.cancelScheduledValues(AC.currentTime); gain.gain.setTargetAtTime(.9, AC.currentTime, .05); } Q.sotto(false); parti(); };
  Q.tace = () => { Q.va = false; if (!disco) return; if (gain) { gain.gain.setTargetAtTime(0, AC.currentTime, .18); setTimeout(() => { if (!Q.va) disco.pause(); }, 700); } else disco.pause(); };
  let sott = null; Q.sotto = si => { if (si === sott) return; sott = si; if (velo) velo.frequency.setTargetAtTime(si ? 420 : 19000, AC.currentTime, si ? .12 : .05); };   // sott'acqua: quando ti fissano, e quando ti allontani dal ripetitore
  Q.volume = v => { if (gain && Q.va) gain.gain.setTargetAtTime(v, AC.currentTime, .3); };
  /* il tempo va coi secondi del gioco, ma comanda la canzone: su un telefono lento non si resta indietro. Se il file non arriva, va avanti lo stesso */
  Q.passo = dt => { if (!Q.va) return; Q.t += dt; if (disco && gain && !disco.paused && disco.currentTime > .2) { if (disco.duration > 20 && isFinite(disco.duration)) Q.dur = Math.min(disco.duration, CANZONI[Q.i][1]); if (Math.abs(disco.currentTime - Q.t) > .25) Q.t = disco.currentTime; } if (Q.t >= Q.dur - .15 || disco && disco.ended) { Q.t = Q.dur; Q.finita = true; Q.va = false; } };
  Q.vai = t => { Q.t = t; try { disco.currentTime = t; } catch (e) { } };   // per le prove
  document.addEventListener('visibilitychange', () => { if (!Q.va || !disco) return; if (document.hidden) disco.pause(); else if (!ctx.pausa) parti(); });

  S.attacca = () => { if (S.fase !== 'quiete') return; S.fase = 'sale'; S.t = 0; prepara(); suono('carica'); suono('allarme', .4); };
  S.annulla = () => { if (S.fase === 'gioco') return Q.tace(); if (S.fase === 'quiete') return; Q.tace(); S.fase = 'quiete'; S.notte = QUIETE; S.t = 0; for (const q of [...folla, ...fermi, ...cammina]) { q.ba = q.fi = 0; q.sd = q.fa === 'siede' ? 1 : 0; } };
  S.gioco = () => { S.fase = 'gioco'; S.notte = 1; U.uNotte.value = 1; U.uPioggia.value = 1; };
  U.uNotte.value = QUIETE; U.uPioggia.value = 0; S.prepara = prepara; let botto = 0;

  /* ---- il copione ---- */
  function copione(dt) {
    S.t += dt; const n = pz;
    if (S.fase === 'sale') {
      const k = S.t / SALE; S.corrente = k; S.notte = Math.max(QUIETE, k * .9); if ((botto -= dt) < 0) { botto = .09; const h = 9.2 * Math.min(1, k * 1.5); E.tratto({ x: n.x, y: n.y + h, z: n.z }, { x: n.x + (Math.random() - .5) * 3.4, y: n.y + h * Math.random(), z: n.z + (Math.random() - .5) * 3.4 }, .05, [.4, 1.5, 1.8], .12); E.lampo(n.x, n.y + h, n.z, 1 + k * 2, .2, [.3, 1.2, 1.5]); if (Math.random() < .3) suono('laser', .3); }
      if (S.t >= SALE) { S.fase = 'ballo'; S.t = 0; Q.suona(0); U.uLampo.value = 1.4; suono('preso', .8); ctx.corpo?.scuoti?.(.7); for (let i = 0; i < 5; i++) E.lampo(n.x, n.y + 2 + i * 2, n.z, 7, .8, [1.6, 1.2, 1.7]); }
    } else if (S.fase === 'ballo') {
      S.t = Q.t; const b = (S.t - FASE) * BPM / 60; U.uBat.value += Math.abs(b - U.uBat.value) > .5 ? b - U.uBat.value : dt * BPM / 60 + (b - U.uBat.value - dt * BPM / 60) * .2; S.notte = Math.min(1, .9 + S.t * .05);
      if ((botto -= dt) < 0) { botto = .16; const a = Math.random() * 6.28, r = 4 + Math.random() * 16, q = v.set(P.x * .5 + Math.cos(a) * r, 7 + Math.random() * 3, (P.z + n.z) * .5 + Math.sin(a) * r); E.petali(q, su, 2); }   // coriandoli: sono petali
      if (S.t >= BALLO) { S.fase = 'guarda'; S.t = 0; Q.sotto(true); suono('pesta', .8); U.uLampo.value = .5; armato(); }
    } else if (S.fase === 'guarda') {
      S.notte = 1; const q = Math.floor(S.t * 1.7); if (q !== S.cuore) { S.cuore = q; suono('pesta', .22); }
      if (S.t >= GUARDA) { S.fase = 'gioco'; Q.sotto(false); suono('urlo', 1); suono('allarme', .7); U.uLampo.value = 1.1; scatena(); finita(); }
    }
  }
  /* da adesso sono nemici: tutti. I piu' vicini ti saltano addosso subito, gli altri arrivano camminando e
     attaccano appena si libera un posto (S.tetto: quanti insieme, lo dice partita.js). Nessuno scappa */
  S.tetto = 0; S.quota = hi ? .55 : .5; function scatena() { for (const q of [...folla, ...fermi]) if (!q.via && !q.morto) { q.nem = 1; q.fi = 1; } turno = 0; }
  S.restano = () => { let k = 0; for (const q of folla) if (q.nem && !q.via) k++; return k; };
  let turno = 0; const assale = q => { if (turno > 0 || N.vivi >= Math.min(N.MAX, S.tetto || N.MAX * .5)) return false; const m = N.nuovo('margherita', q.x, q.y, q.z, { caccia: true, onda: true }); if (!m) return false; m.yaw = q.yaw; m.fase = q.f; m.cool = .3 + q.seme * .5; q.via = 1; turno = .14; return true; };

  const guardaTe = (q, dt, r = 3) => { const a = Math.atan2(P.x - q.x, P.z - q.z); q.yaw += Math.atan2(Math.sin(a - q.yaw), Math.cos(a - q.yaw)) * Math.min(1, dt * r); };
  S.malato = (x, z) => { for (let i = 0; i < 5; i++) { const n = U.uNodi.value[i]; if (n.w < .5 && Math.hypot(x - n.x, z - n.y) < n.z * .9) return true; } return false; };

  let ritmo = .03, contaT = 3;
  S.update = dt => {
    Q.passo(dt); if (S.fase !== 'quiete' && S.fase !== 'gioco') copione(dt); posti(); turno -= dt;
    /* quanti: si parte in pochi; ogni secondo che va liscio ne arrivano altri, se rallenta non ne arrivano piu' */
    ritmo += (dt - ritmo) * .03; if ((contaT -= dt) < 0) { contaT = 1; if (ritmo < (hi ? .024 : .034)) S.quota = Math.min(1, S.quota + .06); else if (ritmo > .055) S.quota = Math.max(.3, S.quota - .08); }
    const balla = S.fase === 'ballo', guarda = S.fase === 'guarda', festa = balla || guarda, m = (u, x, k) => { u.value += (x - u.value) * Math.min(1, dt * k); };
    m(U.uFesta, balla ? 1 : 0, balla ? 2.4 : 1.6); if (U.uFesta.value < .004 && !balla) U.uFesta.value = 0; m(U.uNotte, S.notte, .9); m(U.uCorr, S.fase === 'sale' ? S.corrente : balla ? .8 : 0, 3); U.uPioggia.value = S.fase === 'gioco' && S.notte > .5 ? 1 : 0; S.fasci.visible = U.uFesta.value > .01 || U.uCorr.value > .01;
    /* tutti in scena */
    F.passanti.azzera(); F.lontani.azzera(); visti.length = 0; const max = hi ? 82 : 46, caccia = N.inCaccia > 0, sano = S.fase !== 'gioco', prog = balla ? (S.t - BATTE - 1.5) / (BALLO - BATTE - 3.5) : guarda ? 1 : -1;
    const stato = (q, d) => {
      const b = balla && S.t > q.rit ? (S.t < BATTE ? .3 : 1) : 0; q.ba += (b - q.ba) * Math.min(1, dt * (b ? 3 : 7)); const sd = q.fa === 'siede' && !festa ? 1 : 0; q.sd += (sd - q.sd) * Math.min(1, dt * 2.5);
      const f = festa && prog > q.petalo ? 1 : 0; if (f && q.fi < .02 && d < 26) { E.petali(v.set(q.x, q.y + 1.85, q.z), su, 7); if (d < 14) suono('salto2', .5); } q.fi += (f - q.fi) * Math.min(1, dt * 2.6); if (guarda) guardaTe(q, dt, 2.2);
    };
    let vicini = 0; const metti = (q, corsa, gesto = 0) => { const dx = q.x - P.x, dz = q.z - P.z, d2 = dx * dx + dz * dz, vic = d2 < (hi ? 196 : 64) && vicini < (hi ? 26 : 9); if (d2 > 9 && dx * -Math.sin(ctx.viaggio.st.yaw) + dz * -Math.cos(ctx.viaggio.st.yaw) < -2) return; /* alle spalle: non si disegna */ if (vic) vicini++; if (!q.morto && d2 < 4900) visti.push(q); (vic ? F.passanti : F.lontani).metti(q.x, q.y, q.z, q.yaw, q.f, corsa, 0, q.cade || 0, q.sc, q.lampo > 0 ? q.lampo -= dt * 6 : 0, 1, q.seme, q.c[0], q.c[1], q.c[2], gesto, q.ba, q.sd, q.fi); };
    const steso = q => { if (!q.morto) return false; q.morto += dt; q.cade = Math.min(1, (q.morto / .62) ** 2 * (1 + .12 * Math.sin(Math.min(1, q.morto / .8) * 3.14))); if (q.sd > 0) q.sd = Math.max(0, q.sd - dt * 3); q.ba = 0; const d = Math.hypot(q.x - P.x, q.z - P.z);
      if (q.morto > 9) q.y -= dt * .10; if (q.morto > 13 || d > 90) { q.via = Math.max(q.via, 1); if (q.nem) { q.morto = 0; q.cade = 0; return true; } if (q.morto > 34 && (d > 24 || -Math.sin(ctx.viaggio.st.yaw) * (q.x - P.x) - Math.cos(ctx.viaggio.st.yaw) * (q.z - P.z) < 0)) { q.morto = q.cade = q.via = q.danno = 0; q.y = q.y0 ?? q.y; if (q.s != null) q.s += 37; } return true; } metti(q, 0); return true; };
    /* chi c'e' davvero (la quota): uno nuovo compare solo dove non lo stai guardando */
    const ce = (q, i, n) => { if (q.ok) return true; if (i >= n * S.quota && !q.nem) return false; const dx = q.x - P.x, dz = q.z - P.z; if (S.nato && dx * dx + dz * dz < 900 && dx * -Math.sin(ctx.viaggio.st.yaw) + dz * -Math.cos(ctx.viaggio.st.yaw) > 0) return false; q.ok = 1; return true; };
    for (const lista of [folla, fermi]) for (let i = 0; i < lista.length; i++) { const q = lista[i]; if (steso(q)) continue;
      if (q.via || !sano && !q.nem || !ce(q, i, lista.length)) continue; const d = Math.hypot(q.x - P.x, q.z - P.z);
      if (q.nem) {   // e' gia' una di loro: ti viene incontro
        if (d > 62) { if (d > 100 && !q.folla) q.via = 1; continue; } if (!A.morto && d < 46 && assale(q)) continue; guardaTe(q, dt, 5); q.ba = q.sd = 0; let v = 0; if (d > 4) { v = 1.5 + q.seme * 1.1; const a = q.yaw + (q.giro || 0), x = q.x + Math.sin(a) * v * dt, z = q.z + Math.cos(a) * v * dt; if (C.ostacolo(x, z, .3, 1.5, .3)) { q.giro = (q.giro || 0) + (q.seme > .5 ? 1.2 : -1.2); v = 0; } else { q.x = x; q.z = z; q.giro = (q.giro || 0) * (1 - dt * .8); q.y = C.altezza(x, z, 1, .3, .05); } } q.f += v * dt * 3.4; metti(q, v / 3.2); continue;
      }
      if (d > max) { if (balla && prog > q.petalo) q.fi = 1; continue; }
      if (!q.casa) q.casa = [q.x, q.z]; stato(q, d); if (!festa) { let y = q.yaw0; if (d < 4.2) y = Math.atan2(P.x - q.x, P.z - q.z); q.yaw += Math.atan2(Math.sin(y - q.yaw), Math.cos(y - q.yaw)) * dt * 2; }
      const g2 = q.fa === 'parla' && !festa ? Math.max(0, Math.sin(U.uT.value * .9 + q.seme * 40)) * .55 : 0; metti(q, 0, g2);
    }
    let nC = 0, iC = 0; const quante = cammina.length * (.22 + .78 * U.uRov.value);
    for (const q of cammina) {
      if (steso(q)) continue; if (!ce(q, iC++, cammina.length)) continue;
      if (!sano) { if (nC++ > quante) continue; if (q.via > 0) { q.via -= dt; continue; } }
      const cx = Math.max(q.x0, Math.min(q.x1, P.x)), cz = Math.max(q.z0, Math.min(q.z1, P.z)); if (Math.abs(cx - P.x) > max || Math.abs(cz - P.z) > max) continue;
      let s1 = ((q.s % q.giro) + q.giro) % q.giro, dx = 0, dz = 0; const w = q.x1 - q.x0, h = q.z1 - q.z0; if (s1 < w) { q.x = q.x0 + s1; q.z = q.z0 + q.of; dx = 1; } else if ((s1 -= w) < h) { q.x = q.x1 + q.of; q.z = q.z0 + s1; dz = 1; } else if ((s1 -= h) < w) { q.x = q.x1 - s1; q.z = q.z1 + q.of; dx = -1; } else { s1 -= w; q.x = q.x0 + q.of; q.z = q.z1 - s1; dz = -1; }
      const d = Math.hypot(q.x - P.x, q.z - P.z), fermaTe = !sano && d < 17; if (d > max) { q.s += q.v * dt; if (!festa) q.fi = sano ? 0 : 1; continue; }
      if (!sano && !S.pace && d < 27 && d > 4 && U.uNotte.value > .5 && N.vivi < N.MAX * (.45 + .4 * U.uRov.value)) { if ((q.conta = (q.conta || 0) + dt) > .15 + q.seme * 1.4) { const m = N.nuovo('margherita', q.x, C.altezza(q.x, q.z, .4, .4, .05), q.z); if (m) { m.yaw = q.yaw; m.fase = q.f; q.via = 26 + q.seme * 30; q.conta = 0; continue; } } }
      q.y = C.altezza(q.x, q.z, .4, .4, .05); if (sano) stato(q, d); else { q.ba = 0; q.fi = 1; if (fermaTe) guardaTe(q, dt, 1.6); } const passo = sano ? 1 : .42 + .5 * Math.max(0, Math.sin(q.f * .5 + q.seme * 9)), fermo = festa || fermaTe || d < 1.1, scappa = sano && q.paura > 0, vv = scappa ? Math.sign(q.v) * (2.9 + q.seme * 1.2) : fermo ? 0 : q.v * passo; if (scappa) q.paura -= dt; q.s += vv * dt; q.f += Math.abs(vv) * dt * 4.2; if (scappa || !guarda && !fermaTe) { const a = Math.atan2(dx * Math.sign(q.v), dz * Math.sign(q.v)); q.yaw += Math.atan2(Math.sin(a - q.yaw), Math.cos(a - q.yaw)) * Math.min(1, dt * 6); } metti(q, Math.min(1, Math.abs(vv) / 2.6 + (fermo ? 0 : .12)));
    }
    S.nato = 1; F.passanti.invia(); F.lontani.invia();
  };
  /* ---- si possono colpire tutti, anche prima che si trasformino: chi si vede ha un bersaglio, chi muore cade e resta li' un po' ---- */
  const visti = [], VUOTI = Array.from({ length: hi ? 70 : 40 }, () => {
    const b = new T.Object3D(); g.add(b); b.userData.gente = 1; b.userData.parte = 'corpo';
    b.raycast = (rc, hits) => { const q = b.userData.nem; if (!q || q.morto) return; const o = rc.ray.origin, d = rc.ray.direction, base = b.parent.position.y + q.y, h = (q.sd > .5 ? 1.45 : 1.88) * q.sc, r = .33, ox = o.x - q.x, oz = o.z - q.z, a = d.x * d.x + d.z * d.z; if (a < 1e-6) return; const m = ox * d.x + oz * d.z, c = ox * ox + oz * oz - r * r, D = m * m - a * c; if (D < 0) return; const t = Math.max(0, (-m - Math.sqrt(D)) / a), y = o.y + d.y * t - base; if (c > 0 && m > 0 || y < 0 || y > h || t < rc.near || t > rc.far) return; hits.push({ distance: t, point: o.clone().addScaledVector(d, t), object: b }); };
    return b;
  });
  S.bersagli = out => { let k = 0; for (const q of visti) { if (q.morto || k >= VUOTI.length) continue; const b = VUOTI[k++]; b.userData.nem = q; b.position.set(q.x, q.y + 1.05, q.z); out.push(b); } return out; };
  S.ferisci = (q, f, d, p) => {
    if (q.morto) return; q.danno = (q.danno || 0) + f; q.lampo = .8; E.emetti(p, v.set(d.x * .6, .5, d.z * .6), 14, 4, COLORI.ROSSO, 1); if (q.danno < 1) return;
    q.morto = .001; q.y0 = q.y; q.ok = 1; const giu = Math.atan2(d.x, d.z); q.yaw = ((q.seme * 7) % 1) > .5 ? giu + Math.PI : giu;   // cade dalla parte dove andava il colpo
    if (q.fi > .4) E.petali(p, d, hi ? 16 : 9); E.emetti(p, v.set(d.x * .4, 1.1, d.z * .4), 24, 4.2, COLORI.ROSSO, 1); E.chiazza(q.x + d.x * .8, q.z + d.z * .8, .7 + Math.random() * .5, q.y); suono('pesta', .35); S.spavento(26);
  };
  S.scoppia = (x, y, z, R, f) => { for (const q of [...visti]) { const D = Math.hypot(q.x - x, q.y + 1 - y, q.z - z); if (D < R) S.ferisci(q, f * (1 - D / R * .6), new T.Vector3((q.x - x) / (D || 1), 0, (q.z - z) / (D || 1)), new T.Vector3(q.x, q.y + 1.1, q.z)); } };
  /* uno sparo: chi cammina scappa dall'altra parte */
  S.spavento = r => { if (S.fase === 'gioco') return; for (const q of cammina) { const d = Math.hypot(q.x - P.x, q.z - P.z); if (d > r || q.morto) continue; if (!(q.paura > 0) && Math.sin(q.yaw) * (P.x - q.x) + Math.cos(q.yaw) * (P.z - q.z) > 0) q.v *= -1; q.paura = 4 + q.seme * 4; } };
  S.folla = folla; S.fermi = fermi; S.cammina = cammina; S.tempi = { SALE, BALLO, GUARDA }; S.quartiere = quartiere;
  return S;
}
