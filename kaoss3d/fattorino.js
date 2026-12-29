/* =========================================================
   IL FATTORINO — il robot che ti accoglie in piazza (automi.js, 'fattorino'). Arriva
   con la valigia, saluta, e chiede due cose, una volta sola:
     1  vuoi scaricare tutto il sito 3D adesso? (pacco.js): poi le porte si aprono
        subito, e in Lucidus ci sono i robot e i nemici belli
     2  vuoi la grafica migliore? (grafica.js): ombre, riflessi, aria
   Mentre scarica le cose volano nella valigia e la barra e' sulla sua faccia (e in
   alto, piccola, se vai in giro). Poi MONTA TUTTE LE STANZE (ctx.montaTutto, main.js):
   da li' in poi ogni porta si apre e basta, senza schermate. Lo rifa' da solo
   all'inizio di ogni visita, perche' le stanze vivono finche' la pagina e' aperta; chi
   ha fretta preme «salta» e le porte caricano come una volta. Finito, torna al suo
   posto accanto al manifesto: toccandolo si cambia idea.
   Chi dice di no trova il sito di prima, e in Lucidus i modelli base. Pero' davanti alle
   cose pesanti (il mondo fuori, e appena entra in ascensore) il fattorino si fa vivo
   dal citofono e consiglia di scaricare: si fa tutto da li' (consiglia).
   Le frasi sono in DICE: si riscrivono senza toccare altro.
   ========================================================= */
import * as T from 'three';
import { creaAutoma, creaValigia } from './automi.js?v=1';
import { riflessiArma } from './notte04/riflessi.js?v=2';
import * as PA from './pacco.js?v=3';
const { sin, cos, atan2, hypot, PI, min, max, abs } = Math;
const mb = b => { const m = b / 1048576; return m < 10 ? m.toFixed(1).replace('.', ',') : String(Math.round(m)); };
const DICE = {
  ciao: m => `Benvenuto. Sono L-63, il fattorino. Vuoi che ti scarichi tutto adesso? Stanze, immagini, animazioni, musica: ${m} mega. Faccio tutto io, qui, una volta sola: poi le porte si aprono e basta, e Lucidus ha i robot, i nemici e le superfici nuove.`,
  grafica: 'Un’altra cosa. In valigia ho anche gli shader: nebbia per terra, lampade che accendono l’aria, pavimenti che riflettono, colori più forti. Guarda la riga che passa: di qua dopo, di là prima. Li vuoi?',
  parto: 'Allora comincio. Prima scarico, poi monto tutte le stanze: aspettami qui in piazza.', no: 'Come vuoi: il sito resta com’era prima. Se cambi idea sono qui, accanto al manifesto.', noSi: 'Va bene, solo gli shader. Ecco, guarda la riga che passa. Il resto del sito resta com’era.',
  monto: 'Tutto scaricato. Adesso monto le stanze, una per una. Un momento solo.', rimonto: 'Bentornato. Ti monto le stanze, così le porte si aprono e basta.', fatto: 'Ecco fatto. Ogni stanza è pronta: le porte si aprono e basta. Buon viaggio.', fattoPoco: 'Ecco fatto. È tutto qui dentro: le porte si aprono molto prima. Buon viaggio.', conviene: (dove, n) => (dove === 'fuori' ? 'Aspetta. Il mondo fuori è grande, e senza i pacchetti fatica.' : 'Qui L-63, dal citofono. I giochi qui sotto sono pesanti.') + ' È consigliabile scaricare i pacchetti per far girare bene il sito: ' + n + ' MB, una volta sola. Lo faccio adesso?', partoQui: 'Bene. Scarico e poi preparo le stanze: resta qui, ci penso io.', fattoQui: 'Ecco fatto. È tutto pronto: adesso gira come deve.', apro: 'Ecco fatto. È tutto pronto. Ti apro la porta.', salto: 'Va bene, vai. Le stanze che mancano si caricano alla porta.', male: 'Si è interrotta la linea. Quello che è arrivato resta: riproviamo?', spazio: 'Non c’è più posto sul tuo dispositivo. Il sito va lo stesso, come prima.',
  dopo: (g, p) => (p ? 'Il sito è già tutto qui.' : 'Il sito non è ancora in valigia.') + (g ? ' Gli shader sono accesi.' : ' Gli shader sono spenti.') + ' Cosa faccio?', serve: 'Per i nemici e i robot nuovi di Lucidus basta entrarci da adesso in poi.'
};
const CASA = { x: 4.15, z: 11.7, g: -2.35 };

export function creaFattorino(ctx, { piazza, interact, mix, telefono, alto, inPiazza, zonaQui = () => null, coperto, moduli }) {
  const viaggio = ctx.viaggio, Y = piazza.Y, au = creaAutoma('fattorino'), g = new T.Group(), va = creaValigia(); piazza.group.add(g); g.add(au.g); const st = { x: CASA.x, z: CASA.z, g: CASA.g, v: 0, fa: 'casa', meta: null, t: 0, parla: 0, umore: 0, saluta: 0, inchino: 0 };
  try { const env = riflessiArma(ctx.renderer, true); g.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial) { o.material.envMap = env; o.material.envMapIntensity = 1.15; o.material.needsUpdate = true; } }); va.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial && !o.material.envMap) o.material.envMap = env; }); } catch (e) { /* senza riflessi */ }
  /* l'ombra ai piedi, e la luce del suo schermo che cade sul petto e per terra */
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; { const c = cv.getContext('2d'), q = c.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.5, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); } const tondo = new T.CanvasTexture(cv);
  const piano = (r, m) => { const o = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2).rotateX(-PI / 2), m); o.raycast = () => { }; o.renderOrder = 1; return o; }; const ombra = piano(.52, new T.MeshBasicMaterial({ map: tondo, color: 0x000000, transparent: true, opacity: .72, depthWrite: false })), lume = piano(1.25, new T.MeshBasicMaterial({ map: tondo, color: 0x3aa87a, transparent: true, opacity: .20, depthWrite: false, blending: T.AdditiveBlending })); ombra.position.y = .012; lume.position.set(0, .016, .7); g.add(ombra, lume);
  /* due luci sue: in piazza quelle vere illuminano solo lui e le tue mani (i palazzi hanno le loro, finte) */
  const l1 = new T.PointLight(0xffd9b0, 9, 5.5, 1.6), l2 = new T.PointLight(0x59ffc4, 5, 4.5, 1.6); l1.position.set(-.9, 2.25, 1.5); l2.position.set(.9, 1.9, -1.1); l1.userData.prio = l2.userData.prio = 9; g.add(l1, l2);
  const omV = piano(.36, new T.MeshBasicMaterial({ map: tondo, color: 0x000000, transparent: true, opacity: .6, depthWrite: false })); piazza.group.add(va, omV);
  const presa = new T.Mesh(new T.CapsuleGeometry(.42, 1.1, 3, 8), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); presa.position.y = .9; presa.material.opacity = .999; presa.material.colorWrite = false; g.add(presa);
  interact.push({ mesh: presa, label: 'il fattorino', view: null, action: () => tocco() });

  /* le cose che volano nella valigia */
  const NC = 14, carte = new T.InstancedMesh(new T.BoxGeometry(.13, .17, .008), new T.MeshBasicMaterial({ toneMapped: false }), NC), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), CO = [0x8affc0, 0xff5a3a, 0xffd27a, 0x7ab8ff, 0xe4dfc9]; carte.raycast = () => { }; carte.frustumCulled = false; carte.visible = false; const volo = Array.from({ length: NC }, (_, i) => ({ t: 2, a: 0, h: 0, d: 0 })); for (let i = 0; i < NC; i++) carte.setColorAt(i, new T.Color(CO[i % CO.length]).multiplyScalar(.8)); piazza.group.add(carte); let nuova = 0;

  /* ================= la voce e i cartelli ================= */
  const css = document.createElement('style'); css.textContent = `
  body.monta>*:not(#scena):not(#fatt):not(#eb-consenso):not(style):not(script){visibility:hidden!important}   /* mentre monta passa di nascosto per tutte le stanze: le loro scritte non si devono vedere */
  #fatt .lav{display:none;align-items:center;gap:14px;margin-top:12px}#fatt.lavora .lav{display:flex}#fatt.lavora p{min-height:0}
  #fatt .lav .muso{flex:none;position:relative;width:62px;height:46px;background:#04120c;border:2px solid #4fae84;box-shadow:0 0 16px #3affa033,inset 0 0 12px #3affa022;animation:fattsu 1.1s ease-in-out infinite alternate}
  #fatt .lav .muso i{position:absolute;top:13px;width:11px;height:17px;background:#8affc0;box-shadow:0 0 9px #8affc0;animation:fattocchi 2.9s infinite}#fatt .lav .muso i:nth-child(1){left:12px}#fatt .lav .muso i:nth-child(2){right:12px}
  #fatt .lav .cosa{flex:1;min-width:0;font-size:14px}#fatt .lav .cosa span{display:flex;justify-content:space-between;gap:10px;white-space:nowrap}#fatt .lav .cosa b{overflow:hidden;text-overflow:ellipsis;font-weight:700}
  #fatt .lav .riga{height:12px;margin-top:8px;background:#0b231a;border:1px solid #2f6a51;overflow:hidden}#fatt .lav .riga em{display:block;height:100%;background:#8affc0;transform-origin:0 50%;transform:scaleX(0);will-change:transform}
  @keyframes fattsu{from{transform:translateY(2px)}to{transform:translateY(-3px)}}@keyframes fattocchi{0%,91%,100%{transform:scaleY(1)}95%{transform:scaleY(.08)}}
  #fatt{position:fixed;left:max(20px,4vw,env(safe-area-inset-left));bottom:calc(max(20px,5vh,env(safe-area-inset-bottom)) + var(--alza,0px));transform:translate(0,18px);z-index:20;width:min(500px,52vw);box-sizing:border-box;padding:16px 18px 14px;color:#c9ffe2;font:600 16px/1.42 Inconsolata,Consolas,monospace;background:linear-gradient(#0c1714f2,#07100df5);border:1px solid #3f8f6c;border-top:4px solid #a8261c;box-shadow:0 14px 50px #000c,inset 0 0 40px #0d3a2944;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;-webkit-user-select:none;user-select:none}
  #fatt.su{opacity:1;pointer-events:auto;transform:none}
  #fatt::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(#0000 0 2px,#0003 2px 3px)}
  #fatt h3{margin:0 0 7px;font:700 11px/1 Inconsolata,Consolas,monospace;letter-spacing:.2em;color:#ff8a72;text-transform:uppercase}
  #fatt.avviso{border-top-color:#ffb347;box-shadow:0 14px 50px #000c,0 0 34px #ffb34733,inset 0 0 40px #0d3a2944}#fatt.avviso h3{color:#ffc873}
  #fatt p{margin:0;min-height:2.84em;text-shadow:0 0 9px #3affa055}#fatt .due{display:flex;gap:9px;margin-top:13px;flex-wrap:wrap}
  #fatt button{flex:1 1 150px;min-height:46px;font:700 15px/1.15 Inconsolata,Consolas,monospace;color:#e6fff2;background:#113024;border:1px solid #4fae84;padding:9px 12px;cursor:pointer;touch-action:manipulation;text-align:left}
  #fatt button:hover,#fatt button:focus-visible{background:#1b4a37;outline:none;border-color:#b6ffd9}#fatt button kbd{display:inline-block;min-width:1.2em;margin-right:8px;padding:1px 4px;text-align:center;font:inherit;color:#07100d;background:#8affc0}#fatt button.poi{background:#0a1512;border-color:#2f5a49;color:#a9d6c0}
  #fattB{position:fixed;left:50%;top:max(12px,calc(env(safe-area-inset-top) + 10px));transform:translateX(-50%);z-index:13;display:flex;align-items:center;gap:10px;padding:7px 8px 7px 13px;font:700 12.5px/1 Inconsolata,Consolas,monospace;color:#c9ffe2;background:#07100de0;border:1px solid #3f8f6c;opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap}
  #fattB.su{opacity:1;pointer-events:auto}#fattB i{display:block;width:min(150px,26vw);height:7px;background:#123;border:1px solid #2f6a51;overflow:hidden}#fattB i b{display:block;height:100%;width:100%;transform-origin:0 50%;transform:scaleX(0);background:#8affc0;transition:transform .2s}
  #fattB button{min-width:34px;min-height:30px;font:inherit;color:#c9ffe2;background:none;border:1px solid #2f6a51;cursor:pointer}
  @media (max-height:460px){#fatt{padding:10px 14px;font-size:14px;width:min(430px,54vw)}#fatt button{min-height:42px;font-size:14px;padding:6px 10px}#fatt p{min-height:0}#fatt .due{margin-top:9px}}
  @media (max-width:640px) and (min-height:461px){#fatt{left:14px;width:calc(100vw - 28px)}}
  #fatt.tel{top:calc(env(safe-area-inset-top,0px) + 52px);bottom:auto}   /* col dito: in alto, la levetta resta libera */
  @media (prefers-reduced-motion:reduce){#fatt,#fattB{transition:none}#fatt .lav .muso,#fatt .lav .muso i{animation:none}}`; document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'fatt'; if (telefono) el.className = 'tel'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'il fattorino'); el.innerHTML = '<h3>L-63 · il fattorino</h3><p aria-live="polite"></p><div class="lav"><div class="muso" aria-hidden="true"><i></i><i></i></div><div class="cosa"><span><b></b><u style="text-decoration:none"></u></span><div class="riga"><em></em></div></div></div><div class="due"></div>'; const pill = document.createElement('div'); pill.id = 'fattB'; pill.setAttribute('role', 'status'); pill.innerHTML = '<span></span><i><b></b></i><button type="button" aria-label="ferma lo scaricamento">✕</button>'; document.body.append(el, pill);
  for (const e of ['pointerdown', 'mousedown', 'touchstart', 'click', 'wheel']) { el.addEventListener(e, x => x.stopPropagation()); pill.addEventListener(e, x => x.stopPropagation()); }
  const p = el.querySelector('p'), due = el.querySelector('.due'); let scelte = null, scrive = 0, testo = '', chiudiT = 0;
  const AC = mix && mix.master && mix.master.context; function bip(f = 520, d = .035, v = .035) { if (!AC || AC.state !== 'running') return; try { const o = AC.createOscillator(), q = AC.createGain(); o.type = 'square'; o.frequency.value = f; q.gain.setValueAtTime(v, AC.currentTime); q.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d); o.connect(q).connect(mix.comp || AC.destination); o.start(); o.stop(AC.currentTime + d + .02); } catch (e) { /* zitto */ } }
  /* dice una cosa, una lettera alla volta; se ci sono scelte aspetta (clic, tocco, o i tasti 1 2 3) */
  function parla(s, bot, poi) { el.classList.remove('lavora'); testo = window.tr ? window.tr(s) : s; { const n = window.Profilo && window.Profilo.nome; if (n) testo = testo.replace(/^(Benvenuto|Bentornato|Welcome back|Welcome)\./, '$1, ' + n + '.'); }   /* il nome: lingua.js */ scrive = 0; p.textContent = ''; scelte = null; due.innerHTML = ''; clearTimeout(chiudiT); (bot || []).forEach(([t, f, c], i) => { const b = document.createElement('button'); b.type = 'button'; if (c) b.className = c; b.innerHTML = telefono ? '' : `<kbd>${i + 1}</kbd>`; b.append(t); b.addEventListener('click', () => sceglie(i)); due.appendChild(b); }); if (bot) scelte = bot; due.style.display = bot ? '' : 'none'; alza(); el.classList.add('su'); st.parla = 1; if (!bot) chiudiT = setTimeout(() => { zitto(); poi && poi(); }, 1500 + s.length * 42); }
  /* se c'e' la striscia dei cookie (preferenze.js) sta sopra, non sotto */
  function alza() { const b = document.getElementById('eb-consenso')?.shadowRoot?.querySelector('.s0'), r = b && !b.hidden && b.getBoundingClientRect(); el.style.setProperty('--alza', r && r.height ? Math.max(0, innerHeight - r.top) + 'px' : '0px'); }
  const titolo = s => { el.querySelector('h3').textContent = s || 'L-63 · il fattorino'; el.classList.toggle('avviso', !!s); };
  function zitto() { el.classList.remove('su'); scelte = null; testo = ''; st.parla = 0; }
  function sceglie(i) { if (!scelte || !scelte[i]) return; const f = scelte[i][1]; scelte = null; bip(880, .07, .05); zitto(); f(); }
  addEventListener('keydown', e => { if (!scelte || e.repeat || !el.classList.contains('su') || ctx.pausa) return; const i = { Digit1: 0, Numpad1: 0, Digit2: 1, Numpad2: 1, Digit3: 2, Numpad3: 2, Digit4: 3, Numpad4: 3 }[e.code]; if (i != null && scelte[i]) { e.preventDefault(); e.stopPropagation(); sceglie(i); } }, true);

  /* ================= le domande ================= */
  let peso = null, carico = null, finito = false, incontro = false, daMontare = PA.scelta() === 'si', monta = null, salta = false, nM = 0; const graficaRisposta = () => { try { return localStorage.getItem('kaoss/grafica') != null; } catch (e) { return true; } };
  async function chiedi() { try { peso = peso || await PA.info(); } catch (e) { peso = null; } st.saluta = 0; if (!peso || !PA.possibile()) { chiediGrafica(false); return; } parla(DICE.ciao(mb(peso.manca || peso.totale)), [['Sì, porta tutto', () => chiediGrafica(true)], ['No, grazie', () => { PA.rifiuta(); chiediGrafica(false); }, 'poi']]); }
  function chiediGrafica(porta) { const via = g => { ctx.grafica.metti(g).catch(() => { }); st.umore = 2; if (porta) { inizia(); parla(DICE.parto, null, () => { }); } else parla(g ? DICE.noSi : DICE.no, null, () => vaiA(CASA, 'casa')); }; if (ctx.grafica.si) { via(true); return; } st.umore = 0; parla(DICE.grafica, [['Sì, mettili', () => via(true)], ['No, va bene così', () => via(false), 'poi']]); }
  function inizia() {
    if (carico) return; st.fa = 'carica'; carico = { q: 0, b: 0, t: peso ? peso.totale : 0 }; finito = false; carte.visible = true; barra(); pill.classList.add('su');
    PA.scarica((q, b, t) => { if (carico) Object.assign(carico, { q, b, t }); }).then(r => fine(r)).catch(e => { console.warn('pacchetto', e); fine({ bene: false }); });
  }
  function barra() { if (!carico) return; pill.querySelector('span').textContent = `scarico il sito 3D  ${Math.floor(carico.q * 100)}%  ·  ${mb(carico.b)} / ${mb(carico.t)} MB`; pill.querySelector('b').style.transform = `scaleX(${carico.q})`; }
  function fine(r) {
    carico = null; carte.visible = false; pill.classList.remove('su'); if (st.fa === 'carica') st.fa = 'fermo';
    if (r.bene) { finito = true; st.umore = 2; bip(660, .09, .05); setTimeout(() => bip(990, .14, .05), 110); daMontare = true; nM = .5; if (inPiazza()) st.fa = 'fermo'; else if (citof && citof.va && ctx.montaQui && ctx.montaQui() && viaggio.st.enabled && !viaggio.st.trip) { st.fa = 'casa'; Object.assign(st, CASA); montale(); } else { citof = null; pill.querySelector('span').textContent = 'scaricato. In piazza il fattorino monta le stanze'; pill.querySelector('b').style.transform = 'scaleX(1)'; pill.classList.add('su'); setTimeout(() => pill.classList.remove('su'), 4200); st.fa = 'casa'; Object.assign(st, CASA); } }
    else { st.umore = 0; if (citof && !inPiazza()) { const d = citof.dove; citof = null; st.fa = 'casa'; Object.assign(st, CASA); if (!r.fermato) { citof = { dove: d, zona: zonaQui() }; parla(r.spazio ? DICE.spazio : DICE.male, null, () => { citof = null; }); } } else if (inPiazza() && !r.fermato) parla(r.spazio ? DICE.spazio : DICE.male, r.spazio ? null : [['Riprova', () => inizia()], ['Lascia stare', () => vaiA(CASA, 'casa'), 'poi']], () => vaiA(CASA, 'casa')); else vaiA(CASA, 'casa'); }
  }
  pill.querySelector('button').addEventListener('click', () => { if (!carico) return; PA.ferma(); pill.classList.remove('su'); });
  /* ================= monta tutte le stanze =================
     mentre lavora la pagina si ferma a tratti (costruisce davvero): percio' ti tiene li' davanti, e quello che si muove sullo schermo
     (la faccia, la barra) lo muove la scheda video, che non si ferma mai */
  const lav = el.querySelector('.lav'), nome = lav.querySelector('b'), conto = lav.querySelector('u'), riga = lav.querySelector('em');
  function davanti() { const yaw = viaggio.st.yaw, fx = -sin(yaw), fz = -cos(yaw), px = cam.position.x, pz = cam.position.z; for (const [d, l] of [[2.4, .55], [2.2, .3], [2.6, 0], [2.2, -.5], [1.9, 0], [3.2, .4]]) { const x = px + fx * d - fz * l, z = pz + fz * d + fx * l; if (piazza.libero(x, z)) { Object.assign(st, { x, z, g: atan2(px - x, pz - z), meta: null }); valT = 0; return; } } }
  async function montale() {
    if (monta || !ctx.montaTutto) return; const n0 = ctx.daMontare(); daMontare = false; if (!n0) { if (finito) { st.inchino = 1.6; parla(ctx.pocaMemoria ? DICE.fattoPoco : DICE.fatto, null, () => vaiA(CASA, 'casa')); } else prepara(); return; }
    monta = { q: 0 }; salta = false; scende = null; viaggio.enable(false); const qui = inPiazza(), cit = citof; if (qui) { if (st.fa !== 'fermo' || dist() > 4 || !visto()) davanti(); st.fa = 'fermo'; } st.saluta = finito ? 0 : 1.2; st.umore = 0;
    parla(finito ? DICE.monto : DICE.rimonto, [['Salta: entro subito', () => { salta = true; }, 'poi']]); scrive = testo.length; p.textContent = testo; st.parla = 0; el.classList.add('lavora'); el.querySelector('.due').style.display = ''; nome.textContent = 'si comincia'; conto.textContent = ''; riga.style.transition = 'none'; riga.style.transform = 'scaleX(0)';
    await new Promise(k => setTimeout(k, 900)); let ultimo = performance.now(), medio = 900;
    let r = { bene: false, fatte: 0 }; try { r = await ctx.montaTutto((i, n, chi) => { const ora = performance.now(); if (i) medio = medio * .5 + (ora - ultimo) * .5; ultimo = ora; monta.q = i / n; nome.textContent = chi || 'tutto pronto'; conto.textContent = chi ? Math.floor(i / n * 100) + '%' : ''; riga.style.transition = `transform ${Math.round(max(300, medio * 1.15))}ms cubic-bezier(.2,.6,.5,1)`; riga.style.transform = `scaleX(${min(1, (i + (chi ? .92 : 0)) / n)})`; bip(300 + i * 22, .05, .03); }, () => salta); } catch (e) { console.warn('le stanze', e); }
    monta = null; viaggio.enable(true); st.umore = 2; if (qui) citof = null; const poi = () => vaiA(CASA, 'casa'); if (!qui) { const va = cit && cit.dove === 'fuori'; citof = { dove: 'fatto', zona: zonaQui() }; parla(salta ? DICE.salto : va ? DICE.apro : DICE.fattoQui, null, () => { citof = null; titolo(); }); if (salta) prepara(); if (va) setTimeout(() => ctx.entra('fuori'), 1500); } else if (salta) { parla(DICE.salto, null, poi); prepara(); } else { st.inchino = 1.6; bip(660, .09, .05); setTimeout(() => bip(990, .14, .05), 110); parla(DICE.fatto, null, poi); }
  }
  const visto = () => { const a = atan2(st.x - cam.position.x, st.z - cam.position.z), b = viaggio.st.yaw + PI; return cos(a - b) > .82; };
  /* ================= il consiglio =================
     chi ha detto di no (o non ha mai risposto) e sta per fare una cosa pesante. Una volta per posto, a ogni visita. Torna true se si e'
     messo in mezzo: allora la porta la apre lui, che si scarichi o no */
  const detto = new Set(); let citof = null, nA = 0; const conviene = () => PA.scelta() !== 'si' && PA.possibile() && !carico && !monta && !scelte;
  function consiglia(dove) {
    if (detto.has(dove) || !conviene() || coperto()) return false; detto.add(dove); const vai = () => { if (dove === 'fuori') ctx.entra('fuori'); };
    const mostra = () => { citof = { dove, zona: zonaQui() }; titolo('L-63 · ti conviene scaricare'); parla(DICE.conviene(dove, mb(peso.manca || peso.totale)), [['Scarica e prepara tutto', () => { citof = { dove, zona: zonaQui(), va: true }; titolo(); if (inPiazza()) st.meta = null; inizia(); parla(DICE.partoQui, null, () => { }); }], ['Continua così', () => { citof = null; titolo(); vai(); }, 'poi']]); };
    if (peso) mostra(); else PA.info().then(i => { peso = i; mostra(); }).catch(() => vai()); return true;
  }
  /* il codice delle stanze si legge adesso, una alla volta, quando il browser non ha da fare: la prima porta non aspetta */
  function prepara() { const L = moduli().slice(), idle = window.requestIdleCallback || (f => setTimeout(f, 400)); const uno = () => { if (!L.length) return; const f = L.shift(); import(new URL(f, import.meta.url).href).catch(() => { }).then(() => setTimeout(() => idle(uno, { timeout: 4000 }), 500)); }; idle(uno, { timeout: 4000 }); }
  function tocco() {
    if (carico || scelte || monta) return; st.saluta = 1.1; const g = ctx.grafica.si, ho = PA.scelta() === 'si';
    if (!ho && !PA.possibile()) { parla(DICE.dopo(g, false), [[g ? 'Spegni gli shader' : 'Accendi gli shader', () => { ctx.grafica.metti(!g).catch(() => { }); }], ['Niente', () => { }, 'poi']]); return; }
    PA.info().then(i => { peso = i; parla(DICE.dopo(g, ho && !i.manca), [[ho && !i.manca ? 'Libera lo spazio (' + mb(i.totale) + ' MB)' : 'Scarica tutto (' + mb(i.manca) + ' MB)', () => { if (ho && !i.manca) { PA.cancella(); peso = null; parla(DICE.no, null); } else { st.meta = null; inizia(); parla(DICE.parto, null, () => { }); } }], [g ? 'Spegni gli shader' : 'Accendi gli shader', () => { ctx.grafica.metti(!g).catch(() => { }); st.umore = 2; }], ...(ho && !i.manca && ctx.daMontare && ctx.daMontare() ? [['Monta le stanze che mancano', () => { daMontare = true; nM = .5; }]] : []), ['Niente, grazie', () => { }, 'poi']]); }).catch(() => { });
  }

  /* ================= i passi ================= */
  const cam = ctx.camera, dist = () => hypot(cam.position.x - st.x, cam.position.z - st.z);
  function vaiA(q, fa) { st.tappa = null; st.meta = { x: q.x, z: q.z, g: q.g }; st.dopo = fa; st.fa = 'cammina'; st.saluta = 0; }
  function arriva() {   // ti viene davanti: due metri e mezzo, un po' di lato, dove si puo' camminare
    const yaw = viaggio.st.yaw, fx = -sin(yaw), fz = -cos(yaw), px = cam.position.x, pz = cam.position.z; let m = null; for (const [d, l] of [[2.55, 1.25], [2.3, .9], [3.2, 1.3], [2.6, -.9], [2.2, 0], [1.9, .9], [1.9, -.9]]) { const x = px + fx * d - fz * l, z = pz + fz * d + fx * l; if (piazza.libero(x, z)) { m = { x, z }; break; } } if (!m) return false;
    /* parte da dove sta, accanto al manifesto, e cammina: se lo vedi gia' non deve sparire e ricomparire altrove. Se in mezzo c'e' qualcosa ci gira intorno */
    const via = (a, b) => { for (let i = 0, n = Math.ceil(hypot(b.x - a.x, b.z - a.z) / .25) || 1; i <= n; i++) if (!piazza.libero(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false; return true; }, qui = { x: st.x, z: st.z }; let giro2 = null;
    if (!via(qui, m)) { let peggio = 1e9; for (let r = 1; r <= 7; r += 1) for (let k = 0; k < 16; k++) { const w = { x: (qui.x + m.x) / 2 + cos(k * PI / 8) * r, z: (qui.z + m.z) / 2 + sin(k * PI / 8) * r }, q = hypot(w.x - qui.x, w.z - qui.z) + hypot(w.x - m.x, w.z - m.z); if (q < peggio && hypot(w.x - px, w.z - pz) > .9 && via(qui, w) && via(w, m)) { peggio = q; giro2 = w; } } }
    st.tappa = giro2 ? { ...m, g: null } : null; st.meta = { ...(giro2 || m), g: null }; st.dopo = 'ciao'; st.fa = 'cammina'; scende = { p: viaggio.st.pitch, y: viaggio.st.yaw }; return true;
  }
  const giro = (a, b, k) => a + atan2(sin(b - a), cos(b - a)) * k;
  /* mentre monta lo guardi: la testa si gira verso di lui da sola */
  function guardami(dt) { const k = 1 - Math.exp(-min(dt, .05) * 6), dx = st.x - cam.position.x, dz = st.z - cam.position.z; viaggio.st.yaw = giro(viaggio.st.yaw, atan2(-dx, -dz) + (innerWidth > innerHeight ? .36 : 0), k); viaggio.st.pitch += (atan2(Y + 1.28 - cam.position.y, hypot(dx, dz)) - viaggio.st.pitch) * k; }
  function detta(dt) { if (testo && scrive < testo.length) { const n = min(testo.length, scrive + dt * 58), a = scrive | 0, b = n | 0; if (b !== a) { p.textContent = testo.slice(0, b); if (b % 3 === 0 && /\w/.test(testo[b - 1])) bip(430 + (testo.charCodeAt(b - 1) * 37 % 9) * 42, .028, .022); } scrive = n; if (n >= testo.length) st.parla = 0; } }
  let nati = 0, valT = 0; const vp = new T.Vector3(CASA.x - .55, 0, CASA.z + .15); let inMano = false, scende = null, alzaT = 0;
  function update(t, dt) {
    if (!inPiazza()) {
      if (carico) barra(); const z = zonaQui(); if (z !== 'ascensore') nA = 0; else if (!detto.has('ascensore') && conviene() && !coperto() && viaggio.st.enabled && !viaggio.st.trip && (nA += dt) > 1) consiglia('ascensore');
      if (citof && !monta && citof.zona !== z) { zitto(); titolo(); if (citof.va) citof.zona = z; else citof = null; }   // te ne sei andato: tace
      if (!citof && !monta) { if (el.classList.contains('su') && !scelte) zitto(); else if (scelte) el.classList.remove('su'); } detta(dt); if (el.classList.contains('su') && (alzaT -= dt) < 0) { alzaT = .5; alza(); } return;
    }
    if (scelte && !el.classList.contains('su') && !coperto()) el.classList.add('su');
    st.t += dt; const px = cam.position.x, pz = cam.position.z, D = dist(); let v = 0;
    /* la prima volta: aspetta che non ci sia niente davanti (il caricamento, i cartelli, la scelta dei comandi), poi arriva */
    if (!incontro && !coperto() && viaggio.st.enabled) { if ((nati += dt) > 1.6) { incontro = true; const s = PA.scelta(); if ((s == null && PA.possibile()) || (!graficaRisposta() && s !== 'si')) arriva(); } } else if (!incontro) nati = 0;
    if (daMontare && !monta && !carico && !scelte && !viaggio.st.trip && !coperto() && (viaggio.st.enabled || finito)) { if ((nM += dt) > .8) montale(); } else if (!carico && !finito) nM = 0;
    if (monta) guardami(dt);
    if (st.fa === 'cammina' && st.meta) { const dx = st.meta.x - st.x, dz = st.meta.z - st.z, d = hypot(dx, dz); if (d > .06) { v = min(1.75, .5 + d * 1.6); const s = min(d, v * dt); let nx = st.x + dx / d * s, nz = st.z + dz / d * s; if (!piazza.libero(nx, nz) && d > 1) { const l = [[-dz, dx], [dz, -dx]].map(([a, b]) => [st.x + (a / d + dx / d * .3) * s, st.z + (b / d + dz / d * .3) * s]).find(q => piazza.libero(q[0], q[1])); if (l) [nx, nz] = l; } if (hypot(nx - px, nz - pz) > .7) { st.x = nx; st.z = nz; } else v = 0; st.g = giro(st.g, atan2(dx, dz), 1 - Math.exp(-dt * 7)); st.fT = v < .1 ? (st.fT || 0) + dt : 0; if (st.fT > 2) { st.meta = st.tappa = null; st.fa = st.dopo === 'ciao' ? 'fermo' : st.dopo; if (st.dopo === 'ciao') { st.dopo = null; chiedi(); } } } else if (st.tappa) { st.meta = st.tappa; st.tappa = null; } else { const g0 = st.meta.g; st.meta = null; st.fa = st.dopo; if (g0 != null) st.casaG = g0; if (st.dopo === 'ciao') { st.fa = 'fermo'; st.saluta = 1.7; setTimeout(() => chiedi(), 900); } } }
    else { const verso = st.fa === 'casa' && D > 5.5 ? CASA.g : atan2(px - st.x, pz - st.z); if (abs(atan2(sin(verso - st.g), cos(verso - st.g))) > .12) st.g = giro(st.g, verso, 1 - Math.exp(-dt * 4)); if (st.fa === 'casa' && D < 4.2 && !st.visto) { st.visto = true; st.saluta = 1.5; } if (D > 8) st.visto = false; if (D < .62) { const a = atan2(st.x - px, st.z - pz), nx = st.x + sin(a) * dt * 1.3, nz = st.z + cos(a) * dt * 1.3; if (piazza.libero(nx, nz)) { st.x = nx; st.z = nz; v = .8; } } }
    /* si arriva guardando il cielo: se non hai ancora toccato la visuale, lo sguardo scende da solo su di lui */
    if (scende) { if (abs(viaggio.st.pitch - scende.p) > .012 || abs(viaggio.st.yaw - scende.y) > .012) scende = null; else { viaggio.st.pitch += (.02 - viaggio.st.pitch) * (1 - Math.exp(-dt * 1.7)); scende.p = viaggio.st.pitch; if (abs(scende.p - .02) < .01) scende = null; } }
    if (el.classList.contains('su') && (alzaT -= dt) < 0) { alzaT = .5; alza(); }
    st.saluta = max(0, st.saluta - dt); st.inchino = max(0, st.inchino - dt);
    /* scrive e fa bip */
    detta(dt);
    g.position.set(st.x, piazza.quota ? piazza.quota(st.x, st.z) : 0, st.z); g.rotation.y = st.g; const guarda = D < 9 ? cam.position : null; if (st.umore === 2 && !carico && st.t % 9 > 8.8) st.umore = 0;
    au.anima(t, dt, { v, guarda, saluta: st.saluta > 0, parla: !!st.parla, umore: carico || monta ? 0 : st.umore, inchino: st.inchino > 0 || (carico && st.fa === 'carica' && v === 0 && (st.t % 6) > 4.6), barra: carico ? carico.q : monta ? monta.q : -1 });
    /* la valigia: in mano mentre cammina, per terra quando si ferma, aperta mentre scarica */
    { const c = cos(st.g), s = sin(st.g), k = 1 - Math.exp(-dt * 12), mano = v > .15 && st.fa === 'cammina'; let tx, ty, tz, ry; if (mano) { const b = au.braccia[0].go; P.set(0, -.36, 0); b.localToWorld(P); piazza.group.worldToLocal(P); tx = P.x; ty = P.y - .42; tz = P.z; ry = st.g + PI / 2; } else { tx = st.x + c * -.52 + s * .22; tz = st.z + s * .52 + c * .22; ty = piazza.quota ? piazza.quota(tx, tz) : 0; ry = st.g + .25; } if (!inMano && !valT) { va.position.set(tx, ty, tz); valT = 1; } va.position.x += (tx - va.position.x) * (mano ? 1 : k); va.position.y += (ty - va.position.y) * (mano ? 1 : k); va.position.z += (tz - va.position.z) * (mano ? 1 : k); va.rotation.y = giro(va.rotation.y, ry, k); inMano = mano; omV.position.set(va.position.x, (piazza.quota ? piazza.quota(tx, tz) : 0) + .011, va.position.z); if (carico) va.scale.setScalar(1 + .035 * sin(t * 22) * (volo.some(q => q.t > .9 && q.t < 1) ? 1 : 0)); }
    if (carico) { barra(); nuova -= dt; if (nuova <= 0) { nuova = .16; const q = volo.find(q => q.t >= 1); if (q) { q.t = 0; q.a = Math.random() * 6.28; q.h = 2.2 + Math.random() * 2; q.d = 1.4 + Math.random() * 1.8; } } volo.forEach((q, i) => { q.t += dt * .85; const k = min(1, q.t), e = k * k * (3 - 2 * k), r = q.d * (1 - e); P.set(va.position.x + cos(q.a + k * 2.4) * r, va.position.y + .3 + q.h * (1 - e) + sin(k * PI) * .4, va.position.z + sin(q.a + k * 2.4) * r); Q.setFromEuler(E.set(k * 5 + q.a, k * 7, 0)); S.setScalar(q.t >= 1 ? 0 : min(1, k * 6) * (1 - .55 * e)); M.compose(P, Q, S); carte.setMatrixAt(i, M); }); carte.instanceMatrix.needsUpdate = true; }
  }
  return { update, st, tocco, montale, get monta() { return monta; }, get carico() { return carico; }, chiedi, inizia, consiglia, gruppo: g };
}
