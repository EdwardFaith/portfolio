/* =========================================================
   NOTTE 04 · LA GENTE E LA FESTA
   All'inizio la citta' e' in pace: chi e' rimasto cammina, siede
   attorno ai bidoni accesi, chiacchiera, aspetta in piazza.
   Poi qualcuno attacca l'antenna:
     sale     la corrente sale nell'antenna, un raggio va all'occhio
     ballo    l'occhio e' una palla da discoteca, parte la canzone,
              ballano tutti; a uno a uno gli spuntano i petali
     guarda   la musica finisce. Quindici secondi: sono margherite,
              ferme, e guardano te
   Succede una volta sola. Da li' in poi la gente non c'e' piu': per strada
   camminano le margherite che erano loro, sempre di piu' a ogni ripetitore
   preso, e se ti vedono da vicino ti vengono addosso (diventano nemici).
   Poi comincia il gioco (partita.js). I tempi vanno coi secondi del
   gioco: in pausa si ferma tutto, canzone compresa (menu.js).
   ========================================================= */
import * as T from 'three';
import { NODI, quartiere } from './citta.js?v=3';

const SALE = 5.2, GUARDA = 15, DA = 80.32, BALLO = 74.5, BPM = 98.2, FASE = .309, QUIETE = .9;   // la canzone (tg0) dal secondo 80: li' sale, e finisce davvero

export function creaFesta({ C, F, P, N, E, L, g, ctx, hi, suono, R, armato, finita }) {
  const U = L.U, fr = { x: 0, z: 0 }, v = new T.Vector3(), su = new T.Vector3(0, 1, 0), S = { fase: 'quiete', t: 0, k: 0, notte: QUIETE }, pz = NODI[0];
  const STOFFE = [[.50, .44, .34], [.34, .40, .36], [.62, .30, .20], [.30, .36, .46], [.66, .50, .26], [.42, .34, .30], [.56, .54, .50], [.40, .24, .26], [.26, .32, .24]];
  const persona = q => { const c = STOFFE[(R() * STOFFE.length) | 0], k = .95 + R() * .95; return Object.assign(q, { c: c.map(x => x * k), seme: R(), f: R() * 6, corre: 0, ba: 0, sd: q.fa === 'siede' ? 1 : 0, fi: 0, rit: R() * 2.6, petalo: .28 + R() * .55, sc: .93 + R() * .13, via: 0 }); };

  /* ---- chi cammina: gira attorno agli isolati ---- */
  const cammina = [], { xs, zs } = C.isolati; for (let i = 0; i < (hi ? 170 : 80); i++) { const a = 1 + ((R() * 5) | 0), b = i % 3 ? (R() * 5) | 0 : 1 + ((R() * 2) | 0), aa = i % 3 ? a : 2 + ((R() * 2) | 0); if ((b === 3 || b === 5 || b === 0) && (aa === 2 || aa === 3)) continue; const x0 = xs[aa * 2] + 1.3, x1 = xs[aa * 2 + 1] - 1.3, z1 = zs[b * 2] - 1.3, z0 = zs[b * 2 + 1] + 1.3; cammina.push(persona({ x0, x1, z0, z1, giro: 2 * (x1 - x0 + z1 - z0), s: R() * 400, v: (R() < .5 ? -1 : 1) * (.85 + R() * .5), of: (R() - .5) * .9, yaw: 0, x: 0, z: 0, y: 0 })); }
  /* ---- chi sta fermo: i posti li mette la citta' man mano che si costruisce ---- */
  const fermi = []; let nS = 0; const posti = () => { for (; nS < C.scene.length; nS++) { const s = C.scene[nS]; fermi.push(persona({ ...s, yaw0: s.yaw })); } };
  /* ---- la folla della piazza: in cerchio attorno all'antenna ---- */
  const folla = []; for (let i = 0, k = 0; i < (hi ? 60 : 26) && k < 900; k++) { const a = R() * 6.283, r = 6.4 + Math.sqrt(R()) * 17, x = pz.x + Math.cos(a) * r, z = pz.z + Math.sin(a) * r; if (Math.abs(x) < 1.6 && z > pz.z || C.ostacolo(x, z, .3, 1.6, .5) || folla.some(q => Math.hypot(q.x - x, q.z - z) < 1.15)) continue; i++; folla.push(persona({ x, z, y: C.altezza(x, z, 1.4, .3, .05), yaw: Math.atan2(pz.x - x, pz.z - z) + (R() - .5) * 1.7, fa: 'parla', folla: 1 })); folla[folla.length - 1].yaw0 = folla[folla.length - 1].yaw; }

  /* ---- i fasci: dalla palla alla citta', e quello dell'antenna ---- */
  const nF = hi ? 14 : 8; { const G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); G.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(nF); for (let i = 0; i < nF; i++) a[i] = i; G.setAttribute('aI', new T.InstancedBufferAttribute(a, 1)); G.instanceCount = nF; const m = new T.Mesh(G, L.mat('fasciFesta', /* glsl */`
    attribute float aI; uniform float uT,uBat,uFesta,uCorr; uniform vec3 uCam; varying vec2 vQ; varying vec3 vC2; varying float vK;
    void main(){vec3 a=uCam+normalize(vec3(0.,.60,-1.))*300.,b;float w0=2.5,w1=3.4;vK=uFesta;
      if(aI<.5){b=vec3(${pz.x.toFixed(1)},${(pz.y + 9.2).toFixed(1)},${pz.z.toFixed(1)});w0=9.;w1=.35;vC2=mix(vec3(.4,1.5,1.7),vec3(1.7,.6,1.4),uFesta);vK=uCorr;}
      else{float q=aI*2.399+uT*.23*(mod(aI,2.)*2.-1.),r=10.+20.*(.5+.5*sin(uT*.31+aI*1.7));b=vec3(cos(q)*r,0.,-18.+sin(q)*r);vC2=.5+.5*cos(6.283*(aI*.37+vec3(0.,.33,.67))+floor(uBat*.5)*2.1);vK*=.45+.55*pw(1.-fract(uBat),2.);}
      vec3 p=mix(b,a,position.y),d=normalize(a-b),s=normalize(cross(d,p-uCam));p+=s*position.x*mix(w1,w0,position.y);vQ=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, /* glsl */`
    varying vec2 vQ; varying vec3 vC2; varying float vK;void main(){float a=pw(1.-abs(vQ.x),2.);gl_FragColor=vec4(vC2*a*vK*mix(.34,.12,vQ.y),1.);}`, { transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.raycast = () => { }; m.renderOrder = 8; m.visible = false; g.add(m); S.fasci = m; }

  /* ---- la canzone ---- */
  let canzone = null, gain = null; function prepara() { if (canzone) return; canzone = new Audio('RadioKaoSs/tg%20del%20cosmo/tg0.mpeg'); canzone.preload = 'auto'; try { const AC = ctx.listener.context; gain = AC.createGain(); gain.gain.value = 0; AC.createMediaElementSource(canzone).connect(gain); gain.connect(ctx.listener.getInput()); } catch (e) { gain = null; } }
  function suona(si) { if (!canzone) return; if (si) { try { canzone.currentTime = DA; } catch (e) { } if (gain) gain.gain.setTargetAtTime(.9, ctx.listener.context.currentTime, .05); const p = canzone.play(); p && p.catch && p.catch(() => { }); } else { canzone.pause(); if (gain) gain.gain.value = 0; } }
  document.addEventListener('visibilitychange', () => { if (S.fase !== 'ballo' || !canzone) return; if (document.hidden) canzone.pause(); else if (!ctx.pausa) { const p = canzone.play(); p && p.catch && p.catch(() => { }); } });

  S.attacca = () => { if (S.fase !== 'quiete') return; S.fase = 'sale'; S.t = 0; prepara(); suono('carica'); suono('allarme', .4); };
  S.annulla = () => { if (S.fase === 'quiete' || S.fase === 'gioco') return; suona(false); S.fase = 'quiete'; S.notte = QUIETE; S.t = 0; for (const q of [...folla, ...fermi, ...cammina]) { q.ba = q.fi = 0; q.sd = q.fa === 'siede' ? 1 : 0; } };
  S.gioco = () => { S.fase = 'gioco'; S.notte = 1; U.uNotte.value = 1; U.uPioggia.value = 1; };
  U.uNotte.value = QUIETE; U.uPioggia.value = 0; S.prepara = prepara; let botto = 0;

  /* ---- il copione ---- */
  function copione(dt) {
    S.t += dt; const n = pz;
    if (S.fase === 'sale') {
      const k = S.t / SALE; S.corrente = k; S.notte = Math.max(QUIETE, k * .9); if ((botto -= dt) < 0) { botto = .09; const h = 9.2 * Math.min(1, k * 1.5); E.tratto({ x: n.x, y: n.y + h, z: n.z }, { x: n.x + (Math.random() - .5) * 3.4, y: n.y + h * Math.random(), z: n.z + (Math.random() - .5) * 3.4 }, .05, [.4, 1.5, 1.8], .12); E.lampo(n.x, n.y + h, n.z, 1 + k * 2, .2, [.3, 1.2, 1.5]); if (Math.random() < .3) suono('laser', .3); }
      if (S.t >= SALE) { S.fase = 'ballo'; S.t = 0; suona(true); U.uLampo.value = 1.4; suono('preso', .8); ctx.corpo?.scuoti?.(.7); for (let i = 0; i < 5; i++) E.lampo(n.x, n.y + 2 + i * 2, n.z, 7, .8, [1.6, 1.2, 1.7]); }
    } else if (S.fase === 'ballo') {
      if (canzone && gain && canzone.ended) S.t = BALLO; else if (canzone && !canzone.paused && canzone.currentTime > DA) S.t = Math.max(S.t, canzone.currentTime - DA);   // comanda la canzone: su un dispositivo lento il ballo non resta indietro
      const c = canzone && !canzone.paused && canzone.currentTime > DA - 1 ? canzone.currentTime : DA + S.t; const b = (c - FASE) * BPM / 60; U.uBat.value += Math.abs(b - U.uBat.value) > .5 ? b - U.uBat.value : dt * BPM / 60 + (b - U.uBat.value - dt * BPM / 60) * .2; S.notte = Math.min(1, .9 + S.t * .05);
      if ((botto -= dt) < 0) { botto = .16; const a = Math.random() * 6.28, r = 4 + Math.random() * 16, q = v.set(P.x * .5 + Math.cos(a) * r, 7 + Math.random() * 3, (P.z + n.z) * .5 + Math.sin(a) * r); E.petali(q, su, 2); }   // coriandoli: sono petali
      if (gain && S.t > BALLO - 2.5) gain.gain.setTargetAtTime(0, ctx.listener.context.currentTime, .9);
      if (S.t >= BALLO) { S.fase = 'guarda'; S.t = 0; suona(false); suono('pesta', .5); U.uLampo.value = .5; }
    } else if (S.fase === 'guarda') {
      S.notte = 1; const q = Math.floor(S.t * (1 + S.t * .07)); if (q !== S.cuore) { S.cuore = q; suono('pesta', .10 + S.t * .018); }
      if (S.t > 6.5 && !S.arma) { S.arma = 1; armato(); } if (S.t >= GUARDA) { S.fase = 'gioco'; S.arma = 0; scatena(); finita(); }
    }
  }
  /* finiti i quindici secondi: i piu' vicini attaccano, gli altri spariscono nelle strade */
  function scatena() { const v2 = folla.map(q => [Math.hypot(q.x - P.x, q.z - P.z), q]).sort((a, b) => a[0] - b[0]), n = hi ? 9 : 6; let k = 0; for (const [d, q] of v2) if (k < n && d > 3.5) { const m = N.nuovo('margherita', q.x, q.y, q.z, { caccia: true, onda: true }); if (m) { m.yaw = q.yaw; m.cool = .5 + k * .35; q.via = 1; k++; } } for (const q of [...folla, ...fermi]) if (!q.via) { q.fuga = 1; q.dir = Math.atan2(q.x - P.x, q.z - P.z) + (R() - .5); } }

  const guardaTe = (q, dt, r = 3) => { const a = Math.atan2(P.x - q.x, P.z - q.z); q.yaw += Math.atan2(Math.sin(a - q.yaw), Math.cos(a - q.yaw)) * Math.min(1, dt * r); };
  S.malato = (x, z) => { for (let i = 0; i < 5; i++) { const n = U.uNodi.value[i]; if (n.w < .5 && Math.hypot(x - n.x, z - n.y) < n.z * .9) return true; } return false; };

  S.update = dt => {
    if (S.fase !== 'quiete' && S.fase !== 'gioco') copione(dt); posti();
    const balla = S.fase === 'ballo', guarda = S.fase === 'guarda', festa = balla || guarda, m = (u, x, k) => { u.value += (x - u.value) * Math.min(1, dt * k); };
    m(U.uFesta, balla ? 1 : 0, balla ? 2.4 : 1.6); if (U.uFesta.value < .004 && !balla) U.uFesta.value = 0; m(U.uNotte, S.notte, .9); m(U.uCorr, S.fase === 'sale' ? S.corrente : balla ? .8 : 0, 3); U.uPioggia.value = S.fase === 'gioco' && S.notte > .5 ? 1 : 0; S.fasci.visible = U.uFesta.value > .01 || U.uCorr.value > .01;
    /* tutti in scena */
    F.passanti.azzera(); F.lontani.azzera(); const max = hi ? 82 : 46, caccia = N.inCaccia > 0, sano = S.fase !== 'gioco', prog = balla ? S.t / BALLO : guarda ? 1 : 0;
    const stato = (q, d) => {
      const b = balla && S.t > q.rit && S.t < BALLO - .3 ? 1 : 0; q.ba += (b - q.ba) * Math.min(1, dt * (b ? 3 : 7)); const sd = q.fa === 'siede' && !(festa || q.fuga) ? 1 : 0; q.sd += (sd - q.sd) * Math.min(1, dt * 2.5);
      const f = festa && prog > q.petalo || q.fuga ? 1 : 0; if (f && q.fi < .02 && d < 26) { E.petali(v.set(q.x, q.y + 1.85, q.z), su, 7); if (d < 14) suono('salto2', .5); } q.fi += (f - q.fi) * Math.min(1, dt * 2.6); if (guarda) guardaTe(q, dt, 2.2);
    };
    let vicini = 0; const metti = (q, corsa, gesto = 0) => { const dx = q.x - P.x, dz = q.z - P.z, d2 = dx * dx + dz * dz, vic = d2 < (hi ? 196 : 64) && vicini < (hi ? 26 : 9); if (d2 > 9 && dx * -Math.sin(ctx.viaggio.st.yaw) + dz * -Math.cos(ctx.viaggio.st.yaw) < -2) return; /* alle spalle: non si disegna */ if (vic) vicini++; (vic ? F.passanti : F.lontani).metti(q.x, q.y, q.z, q.yaw, q.f, corsa, 0, 0, q.sc, 0, 1, q.seme, q.c[0], q.c[1], q.c[2], gesto, q.ba, q.sd, q.fi); };
    for (const lista of [folla, fermi]) for (const q of lista) {
      if (q.via) continue; const d = Math.hypot(q.x - P.x, q.z - P.z); if (d > max && !q.fuga) { if (balla && prog > q.petalo) q.fi = 1; continue; }
      if (!sano && !q.fuga) continue;   // nessuno torna
      if (q.fuga) { q.dir += (R() - .5) * dt; const x = q.x + Math.sin(q.dir) * 5.4 * dt, z = q.z + Math.cos(q.dir) * 5.4 * dt; q.fuga += dt; if (C.ostacolo(x, z, .3, 1.5, .3)) q.dir += 1.1; else { q.x = x; q.z = z; } q.yaw = q.dir; q.f += dt * 12; if (q.fuga > 3 && d > 24 || q.fuga > 9) { q.fuga = 0; q.fi = 0; const s = q.casa; if (s) { q.x = s[0]; q.z = s[1]; q.yaw = q.yaw0; } } else { metti(q, 1.2); continue; } }
      if (!q.casa) q.casa = [q.x, q.z]; stato(q, d); if (!festa) { let y = q.yaw0; if (d < 4.2) y = Math.atan2(P.x - q.x, P.z - q.z); q.yaw += Math.atan2(Math.sin(y - q.yaw), Math.cos(y - q.yaw)) * dt * 2; }
      const g2 = q.fa === 'parla' && !festa ? Math.max(0, Math.sin(U.uT.value * .9 + q.seme * 40)) * .55 : 0; metti(q, 0, g2);
    }
    let nC = 0; const quante = cammina.length * (.22 + .78 * U.uRov.value);
    for (const q of cammina) {
      if (!sano) { if (nC++ > quante) continue; if (q.via > 0) { q.via -= dt; continue; } }
      const cx = Math.max(q.x0, Math.min(q.x1, P.x)), cz = Math.max(q.z0, Math.min(q.z1, P.z)); if (Math.abs(cx - P.x) > max || Math.abs(cz - P.z) > max) continue;
      let s1 = ((q.s % q.giro) + q.giro) % q.giro, dx = 0, dz = 0; const w = q.x1 - q.x0, h = q.z1 - q.z0; if (s1 < w) { q.x = q.x0 + s1; q.z = q.z0 + q.of; dx = 1; } else if ((s1 -= w) < h) { q.x = q.x1 + q.of; q.z = q.z0 + s1; dz = 1; } else if ((s1 -= h) < w) { q.x = q.x1 - s1; q.z = q.z1 + q.of; dx = -1; } else { s1 -= w; q.x = q.x0 + q.of; q.z = q.z1 - s1; dz = -1; }
      const d = Math.hypot(q.x - P.x, q.z - P.z), fermaTe = !sano && d < 17; if (d > max) { q.s += q.v * dt; if (!festa) q.fi = sano ? 0 : 1; continue; }
      if (!sano && !S.pace && d < 21 && d > 6 && U.uNotte.value > .5 && N.vivi < N.MAX * (.35 + .4 * U.uRov.value)) { if ((q.conta = (q.conta || 0) + dt) > .4 + q.seme * 5) { const m = N.nuovo('margherita', q.x, C.altezza(q.x, q.z, .4, .4, .05), q.z); if (m) { m.yaw = q.yaw; m.fase = q.f; q.via = 26 + q.seme * 30; q.conta = 0; continue; } } }
      q.y = C.altezza(q.x, q.z, .4, .4, .05); if (sano) stato(q, d); else { q.ba = 0; q.fi = 1; if (fermaTe) guardaTe(q, dt, 1.6); } const passo = sano ? 1 : .42 + .5 * Math.max(0, Math.sin(q.f * .5 + q.seme * 9)), fermo = festa || fermaTe || d < 1.1, vv = fermo ? 0 : q.v * passo; q.s += vv * dt; q.f += Math.abs(vv) * dt * 4.2; if (!guarda && !fermaTe) { const a = Math.atan2(dx * Math.sign(q.v), dz * Math.sign(q.v)); q.yaw += Math.atan2(Math.sin(a - q.yaw), Math.cos(a - q.yaw)) * Math.min(1, dt * 6); } metti(q, Math.min(1, Math.abs(vv) / 2.6 + (fermo ? 0 : .12)));
    }
    F.passanti.invia(); F.lontani.invia();
  };
  S.folla = folla; S.fermi = fermi; S.tempi = { SALE, BALLO, GUARDA }; S.quartiere = quartiere;
  return S;
}
