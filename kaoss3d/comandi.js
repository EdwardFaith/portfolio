/* =========================================================
   I COMANDI DEL TELEFONO — tutto il sito 3D, un posto solo.
   Due modi di giocare, si sceglie la prima volta e si cambia nel menu:

   CLASSICO (senza giroscopio, come gli sparatutto da telefono)
     · pollice sinistro: la levetta. Sta nel suo angolo, ma nasce dove
       appoggi il dito e lo segue; fino in fondo si corre; spinta oltre
       il lucchetto resta a correre da sola
     · pollice destro: si trascina ovunque per guardarsi intorno
       (a destra = guardi a destra; piu' vai svelto, piu' giri)
     · FUOCO: il tasto grande. Tenuto spara a ripetizione, e mentre lo
       tieni trascini lo stesso dito per tenere la mira
     · MIRA, SALTA, SCATTO, RICARICA attorno al pollice
   GIROSCOPIO
     · muovi il telefono e guardi (conta di quanto lo muovi, non come
       lo tieni: va bene anche sdraiati). Tocchi, e spari dove hai
       toccato; tieni il dito giu' e spara a ripetizione seguendolo.
       Una strisciata veloce gira la visuale di colpo

   Uguali nei due modi: USA compare solo quando davanti c'e' una cosa da
   usare, e dice quale; la scheda dell'arma (tocco: la prossima; tenuta:
   l'elenco); una mira che aiuta appena (si spegne nel menu).

   Le stanze aggiungono i loro tasti:
     ctx.comandi.metti('salta', { zona, icona, nome, posto, su, giu,
                                  mostra, carica, acceso })
     ctx.comandi.usaDi(zona, { testo, fn } | null)
   Cose viste nei progetti aperti su GitHub e riprese qui: la levetta
   «semi» che si ricicla vicino al dito e il «follow» che la fa seguire
   (nipplejs). Il codice e' scritto da zero.
   ========================================================= */
import * as THREE from 'three';

const I = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
const ICONE = {
  fuoco: I('<path d="M8 21V10.2C8 6.6 10 3.6 12 2.4c2 1.2 4 4.2 4 7.8V21z"/><path d="M8 17.4h8M8 11.5h8"/>'),
  lama: I('<path d="M20.5 3.5 9.2 14.8l-2-2L18 3.2z"/><path d="m5.4 11.2 7.4 7.4M8 15.8 4 19.8M3 18.6l2.4 2.4"/>'),
  pugno: I('<path d="M6 11V8.2a1.7 1.7 0 0 1 3.4 0M9.4 10V6.6a1.7 1.7 0 0 1 3.4 0V10M12.8 10V7a1.7 1.7 0 0 1 3.4 0v3.2M16.2 10.4V9a1.6 1.6 0 0 1 3.2 0v5.2c0 4-2.6 6.8-6.6 6.8S6 18.6 6 15.4V11l4.6.2c1.6 0 1.8 2.4 0 2.5l-1.8.1"/>'),
  mira: I('<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/><circle cx="12" cy="12" r=".6" fill="currentColor"/>'),
  ricarica: I('<path d="M20 11.5a8 8 0 1 0-2.3 6.1"/><path d="M20.4 5.6v6h-6"/>'),
  salta: I('<path d="m5 13 7-7 7 7"/><path d="m5 19 7-7 7 7"/>'),
  scatto: I('<path d="m12 5 7 7-7 7"/><path d="m5 5 7 7-7 7"/>'),
  mano: I('<path d="M7 12.5V6.2a1.5 1.5 0 0 1 3 0V11M10 11V4.6a1.5 1.5 0 0 1 3 0V11M13 11V5.8a1.5 1.5 0 0 1 3 0V12M16 12V8.6a1.5 1.5 0 0 1 3 0v5.6c0 4-2.4 7-6.2 7-3 0-4.4-1.4-6-4.2L4.2 13c-.9-1.7 1-2.9 2.2-1.5l.6 1z"/>'),
  gancio: I('<path d="M12 2.5v8"/><path d="M12 10.5c4 0 6.5 2.4 6.5 5.5s-2.8 5.5-6.5 5.5S5.5 19.2 5.5 16l2.8 1.6"/><circle cx="12" cy="4" r="1.6"/>'),
  torretta: I('<path d="M9 10h11v3H9zM5 8h5v7H5zM8 15l-3 6M9 15l3 6M7.5 15v6"/>'),
  costruisci: I('<path d="m13.5 6.5 4 4M3.5 20.5l9-9"/><path d="M11 4.6 14.4 3l6.6 6.6-1.6 3.4-2-2-2.4.4-2.4-2.4.4-2.4z"/>'),
  metti: I('<path d="M5 13h14v7H5z"/><path d="M12 2.5v7M8.8 6.6 12 9.8l3.2-3.2"/>'),
  acqua: I('<path d="M12 3c3.6 4.4 5.6 7.4 5.6 10.4a5.6 5.6 0 0 1-11.2 0C6.4 10.4 8.4 7.4 12 3z"/><path d="M9.4 14a2.8 2.8 0 0 0 2.2 2.6"/>'),
  usa: I('<path d="M9 11.5V4.8a1.6 1.6 0 0 1 3.2 0v5.4l5 .9c1.3.3 2 1.2 1.8 2.5l-.7 4c-.4 2-1.8 3.4-4 3.4h-2.2c-1.5 0-2.6-.6-3.5-1.8L4.8 14.4c-.9-1.5.9-2.9 2.1-1.7z"/>'),
  corri: I('<path d="m6 11 6-6 6 6M6 17l6-6 6 6"/>'),
  riponi: I('<path d="M5 4h14v3h-6l-1 2h-2l-2 5H5l2-7H5zM17 11v8M13.500 15.500 17 19l3.500-3.500"/>'),
  luce: I('<path d="M4 8h9l3-3h4v14h-4l-3-3H4z"/>')
};
/* le sagome delle armi, per la scheda */
const G = d => `<svg viewBox="0 0 60 22" fill="currentColor">${d}</svg>`;
const SAGOME = {
  fucile: G('<path d="M2 7h36v2h9l11 5v5l-13-4h-7l-3 5h-4l2-6H20v2H9v-2H2z"/>'),
  pistola: G('<path d="M16 5h28v5H31l-2 3h-3l-3 8h-8l4-11h-3z"/>'),
  revolver: G('<path d="M12 6h18v-1h9v2l6 1-3 4h-4l6 9h-8l-5-8h-4l-1 2h-5v-4H12z"/>'),
  mitra: G('<path d="M8 7h32v3h10v6h-3v-3h-8v2h-4l-2 6h-5l2-7h-3v7h-5v-7h-4v3h-3v-3H8z"/>'),
  carabina: G('<path d="M1 9h22V7h-3V4h20v3h-3v2h8l13 4v6l-14-4h-6l-3 4h-4l2-5H12v-1H1z"/>'),
  lanciagranate: G('<path d="M4 6h18v-1h16v12h-4l-2 4h-5l2-5H22v-3h-5v5h-4v-5H4zM40 8h16v7H40z"/>'),
  katana: G('<path d="M2 15C18 13 32 9 43 3l1 2C33 12 18 16 2 17zM43 1l4 7-2 1-4-7zM46 4l11-3 1 3-11 3z"/>'),
  piccone: G('<path d="M4 9C14 2 26 1 36 5l2-2 4 3-2 3c1 2 2 5 2 8-3-5-7-7-12-8L18 21l-3-2L26 8C18 6 10 7 4 9z"/>'),
  balestra: G('<path d="M22 9h34l3 2-3 2H22zM20 1c5 4 8 7 8 10s-3 6-8 10l-1-1c4-4 5-6 5-9s-1-5-5-9zM2 9h20v5H14l-3 6H7l2-6H2z"/>'),
  lanciafiamme: G('<path d="M2 7h8v3h3V6h20v3h18v4H33v3h-3l1 5h-5l-2-5h-9l-2 5H9l2-6H2zM16 17h12v4H16zM53 7l5 4-5 4z"/>'),
  occhio: G('<path fill-rule="evenodd" d="M4 13C9 5 17 2 24 2c8 0 13 4 18 6l14 1v5l-14 1c-4 3-9 5-15 5l-4-2-3 3h-5l2-5C11 16 8 14 4 13zM25 5a5.500 5.500 0 1 0 .010 0zM25 8a2.500 2.500 0 1 1-.010 0z"/>'),
  mazza: G('<path d="M34 1h14v13H34V9L10 20l-2-3 26-12z"/>')
};

/* dove sta ogni tasto: [da destra, dal basso, quanto e' grande], per uno schermo alto 390 */
const POSTI = {
  fuoco: [82, 44, 86], salta: [14, 22, 58], mira: [16, 94, 52], scatto: [180, 20, 50], ricarica: [184, 84, 44], mano: [88, 144, 48],
  gancio: [22, 160, 56], extra1: [150, 140, 44], extra2: [206, 142, 50], grande: [30, 34, 82], accanto: [126, 26, 62]
};
const LUNGO = 240, SOGLIA = 9;

export function creaComandi(ctx, D) {
  const { viaggio, dom, camera, zona, tocca } = D, st = viaggio.st; st.comandi = true;
  const opz = () => ctx.opz || {}, A = () => ctx.__armeria, vibra = n => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) { } };
  const C = { tipo: 'classico', attivo: true };
  const giro = () => C.tipo === 'giro';

  /* ================= l'aspetto ================= */
  const css = document.createElement('style'); css.textContent = `
  #cmd{position:fixed;inset:0;z-index:14;pointer-events:none;color:#f1e9d8;font:600 11px Inconsolata,Consolas,monospace;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;--s:1;--su:0}
  #cmd[hidden]{display:none}
  #cmd .tc{position:absolute;right:calc(env(safe-area-inset-right,0px) + var(--r)*var(--s)*1px);bottom:calc(env(safe-area-inset-bottom,0px) + (var(--b) + var(--su))*var(--s)*1px);width:calc(var(--d)*var(--s)*1px);height:calc(var(--d)*var(--s)*1px);pointer-events:auto;touch-action:none;border:0;padding:0;border-radius:50%;color:inherit;font:inherit;display:grid;place-items:center;
    background:radial-gradient(circle at 50% 38%,rgba(38,34,34,.30),rgba(6,6,9,.52) 72%);box-shadow:inset 0 0 0 1.4px rgba(241,233,216,.42),inset 0 -8px 16px rgba(0,0,0,.28),0 2px 9px rgba(0,0,0,.34);transition:transform .09s,background .12s,opacity .18s;opacity:.92}
  #cmd .tc[hidden]{display:none}
  #cmd .tc svg{width:46%;height:46%;filter:drop-shadow(0 1px 2px rgba(0,0,0,.8));pointer-events:none}
  #cmd .tc small{position:absolute;left:50%;top:100%;transform:translate(-50%,2px);font-size:8.5px;letter-spacing:.12em;text-transform:uppercase;white-space:nowrap;opacity:.72;text-shadow:0 1px 2px #000,0 0 4px #000;pointer-events:none}
  #cmd .tc.giu{transform:scale(.92);background:radial-gradient(circle at 50% 38%,rgba(255,120,90,.5),rgba(150,18,14,.72) 74%);opacity:1}
  #cmd .tc.acceso{background:radial-gradient(circle at 50% 38%,rgba(255,150,110,.35),rgba(150,18,14,.62) 74%);box-shadow:inset 0 0 0 1.6px rgba(255,214,190,.85),0 0 14px rgba(255,70,50,.3)}
  #cmd .tc.fuoco{background:radial-gradient(circle at 50% 36%,rgba(214,52,40,.50),rgba(104,10,10,.66) 76%);box-shadow:inset 0 0 0 2px rgba(255,205,188,.72),inset 0 0 0 7px rgba(12,4,4,.24),0 3px 16px rgba(120,6,4,.42)}
  #cmd .tc.fuoco svg{width:42%;height:42%}
  #cmd .tc.fuoco.giu{background:radial-gradient(circle at 50% 36%,#ff8a62,#c4211c 76%)}
  #cmd .tc.azzurro{color:#d3fbff;background:radial-gradient(circle at 50% 38%,rgba(70,190,220,.4),rgba(6,50,66,.62) 74%);box-shadow:inset 0 0 0 1.6px rgba(140,240,255,.85),0 0 16px rgba(60,200,240,.35)}
  #cmd .tc .an{position:absolute;inset:0;width:100%;height:100%;filter:none;transform:rotate(-90deg);opacity:0}#cmd .tc.attende .an{opacity:1}#cmd .tc.attende{opacity:.62}
  #cmd .tc .an circle{fill:none;stroke:#9fefff;stroke-width:2.4;stroke-dasharray:100;stroke-linecap:round}
  #cmd .tc em{position:absolute;right:-1px;top:-1px;min-width:17px;height:17px;padding:0 4px;box-sizing:border-box;border-radius:9px;background:#c4211c;color:#fff;font:700 10px/17px Inconsolata,monospace;text-align:center}
  /* la levetta */
  #cmd .lev{position:absolute;left:0;top:0;width:calc(128px*var(--s));height:calc(128px*var(--s));margin:calc(-64px*var(--s)) 0 0 calc(-64px*var(--s));border-radius:50%;opacity:.5;transition:opacity .25s;will-change:transform;
    background:radial-gradient(circle,rgba(8,8,11,.10) 34%,rgba(8,8,11,.44) 100%);box-shadow:inset 0 0 0 1.4px rgba(241,233,216,.42),inset 0 0 22px rgba(0,0,0,.35)}
  #cmd .lev::before{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(from -9deg,rgba(241,233,216,.75) 0 18deg,transparent 0 90deg,rgba(241,233,216,.4) 0 108deg,transparent 0 180deg,rgba(241,233,216,.4) 0 198deg,transparent 0 270deg,rgba(241,233,216,.4) 0 288deg,transparent 0);-webkit-mask:radial-gradient(circle,transparent calc(50% + 7px*var(--s)),#000 0,#000 calc(50% + 10px*var(--s)),transparent 0);mask:radial-gradient(circle,transparent calc(50% + 7px*var(--s)),#000 0,#000 calc(50% + 10px*var(--s)),transparent 0)}
  #cmd .lev.su{opacity:1}#cmd .lev.corre{box-shadow:inset 0 0 0 2px rgba(255,120,96,.85),inset 0 0 22px rgba(120,10,8,.4)}
  #cmd .lev i{position:absolute;left:50%;top:50%;width:calc(54px*var(--s));height:calc(54px*var(--s));margin:calc(-27px*var(--s)) 0 0 calc(-27px*var(--s));border-radius:50%;background:radial-gradient(circle at 40% 32%,rgba(255,250,236,.92),rgba(206,194,170,.78) 58%,rgba(120,110,94,.82));box-shadow:0 4px 12px rgba(0,0,0,.5),inset 0 0 0 1px rgba(255,255,255,.35);will-change:transform}
  #cmd .luc{position:absolute;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;display:grid;place-items:center;color:#ffd9c8;background:rgba(10,6,6,.5);box-shadow:inset 0 0 0 1.4px rgba(255,170,150,.6);opacity:0;transition:opacity .15s}#cmd .luc svg{width:22px;height:22px}#cmd .luc.su{opacity:.85}#cmd .luc.preso{opacity:1;background:rgba(196,33,28,.72);box-shadow:inset 0 0 0 2px #ffd9c8}
  /* USA */
  #cmd .usa{position:absolute;right:calc(env(safe-area-inset-right,0px) + var(--r)*var(--s)*1px);bottom:calc(env(safe-area-inset-bottom,0px) + (var(--b) + var(--su))*var(--s)*1px);max-width:min(300px,46vw);min-height:calc(46px*var(--s));display:flex;align-items:center;gap:9px;padding:5px 16px 5px 8px;pointer-events:auto;touch-action:none;border:0;border-radius:30px;color:#fff3dd;font:600 13px/1.15 Inconsolata,Consolas,monospace;text-align:left;background:linear-gradient(90deg,rgba(150,72,16,.88),rgba(40,22,12,.80));box-shadow:inset 0 0 0 1.5px rgba(255,190,112,.85),0 0 18px rgba(255,150,60,.28),0 3px 10px rgba(0,0,0,.4);animation:cmdUsa .22s cubic-bezier(.2,1.4,.4,1)}
  #cmd .usa[hidden]{display:none}#cmd .usa svg{flex:none;width:calc(32px*var(--s));height:calc(32px*var(--s));padding:4px;box-sizing:border-box;border-radius:50%;background:rgba(255,200,130,.18)}#cmd .usa.giu{background:#d8821f;transform:scale(.96)}
  @keyframes cmdUsa{from{opacity:0;transform:translateX(12px) scale(.94)}}
  /* la scheda dell'arma */
  #cmd .ar{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 9px);transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:6px}
  #cmd .ar[hidden]{display:none}
  #cmd .sch{pointer-events:auto;touch-action:none;display:flex;align-items:center;gap:10px;height:calc(42px*var(--s));padding:0 14px;border:0;border-radius:5px;color:inherit;font:inherit;background:linear-gradient(180deg,rgba(20,18,20,.50),rgba(6,6,9,.66));box-shadow:inset 0 0 0 1.3px rgba(241,233,216,.36),inset 0 -2px 0 #c4211c}
  #cmd .riga{display:flex;gap:6px}#cmd .rip{gap:6px;padding:0 11px;font:600 11px Inconsolata,monospace;letter-spacing:.06em}#cmd .rip[hidden]{display:none}#cmd .rip svg{width:calc(20px*var(--s));height:calc(20px*var(--s))}
  #cmd .sch.giu{background:rgba(150,20,16,.7)}
  #cmd .sch svg{width:calc(58px*var(--s));height:calc(22px*var(--s));filter:drop-shadow(0 1px 1px #000)}
  #cmd .sch b{font:700 calc(20px*var(--s))/1 Inconsolata,monospace;letter-spacing:.02em}#cmd .sch b small{font-size:.58em;opacity:.62;font-weight:600;margin-left:2px}#cmd .sch.vuota b{color:#ff7a62}#cmd .sch u{text-decoration:none;opacity:.6;font-size:15px}
  #cmd .el{display:flex;gap:6px;flex-wrap:wrap-reverse;justify-content:center;max-width:min(560px,74vw);pointer-events:auto}#cmd .el[hidden]{display:none}
  #cmd .el button{pointer-events:auto;touch-action:none;width:calc(84px*var(--s));height:calc(48px*var(--s));display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border:0;border-radius:5px;color:inherit;font:600 9px Inconsolata,monospace;letter-spacing:.08em;background:rgba(8,8,11,.80);box-shadow:inset 0 0 0 1.2px rgba(241,233,216,.34)}#cmd .el button.sel{background:rgba(196,33,28,.86);box-shadow:inset 0 0 0 1.6px #ffe0d4}#cmd .el svg{width:44px;height:17px}
  #cmd .colpo{position:absolute;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;box-shadow:inset 0 0 0 2px rgba(255,236,214,.95),0 0 12px rgba(255,120,70,.6);opacity:0;pointer-events:none}
  #cmd .colpo::after{content:"";position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px;border-radius:50%;background:#ff5a3c}
  /* la prima volta: si sceglie */
  #sceltaC{position:fixed;inset:0;z-index:72;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,2.6vh,18px);padding:12px max(18px,env(safe-area-inset-right)) 12px max(18px,env(safe-area-inset-left));box-sizing:border-box;background:radial-gradient(ellipse at 50% 40%,rgba(48,8,8,.82),rgba(4,2,3,.96) 74%);color:#f1e9d8;font:14px/1.4 Inconsolata,Consolas,monospace;text-align:center;opacity:0;transition:opacity .25s;overflow:auto}
  #sceltaC.su{opacity:1}#sceltaC h2{margin:0;font:italic 400 clamp(23px,6.4vh,34px)/1.1 Georgia,serif}#sceltaC p{margin:0;opacity:.7;font-size:12.5px}
  #sceltaC .due{display:flex;gap:14px;justify-content:center;flex-wrap:wrap;width:100%}
  #sceltaC button{flex:1 1 250px;max-width:330px;display:grid;grid-template-columns:auto 1fr;gap:3px 14px;align-items:center;text-align:left;color:inherit;font:inherit;padding:14px 16px;border:0;border-radius:6px;background:rgba(14,11,12,.86);box-shadow:inset 0 0 0 1.4px rgba(241,233,216,.32),inset 3px 0 0 #c4211c;touch-action:manipulation}
  #sceltaC button:active{background:#5a1210}#sceltaC button b{font:700 18px Inconsolata,monospace;letter-spacing:.03em}#sceltaC button span{font-size:12.5px;opacity:.82;line-height:1.35}#sceltaC button svg{grid-row:1/3;width:64px;height:44px;color:#ffb8a4}
  @media(prefers-reduced-motion:reduce){#cmd *{transition:none!important;animation:none!important}}`;
  document.head.appendChild(css);
  const root = document.createElement('div'); root.id = 'cmd'; root.hidden = true;
  root.innerHTML = `<div class="luc">${ICONE.corri}</div><div class="lev" id="levetta"><i></i></div><button type="button" class="usa" hidden>${ICONE.usa}<span></span></button><div class="ar" hidden><div class="el" hidden></div><div class="riga"><button type="button" class="sch" data-c="arma"></button><button type="button" class="sch rip" aria-label="riponi arma" hidden>${ICONE.riponi}<span>riponi</span></button></div></div><div class="colpo"></div>`;
  document.body.appendChild(root);
  const $ = s => root.querySelector(s), lev = $('.lev'), pomo = lev.firstChild, luc = $('.luc'), usaB = $('.usa'), ar = $('.ar'), sch = $('.sch'), elenco = $('.el'), colpo = $('.colpo');

  /* ================= le misure ================= */
  let S = 1, W = innerWidth, H = innerHeight, casa = { x: 100, y: 300 }, RAG = 50;
  const sa = document.createElement('div'); sa.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0) env(safe-area-inset-right,0) env(safe-area-inset-bottom,0) env(safe-area-inset-left,0)'; document.body.appendChild(sa);
  function misura() {
    W = innerWidth; H = innerHeight; const alto = H > W;
    S = Math.max(.80, Math.min(1.25, alto ? W / 400 : Math.min(H / 385, W / 780))) * (opz().tasti || 1); root.style.setProperty('--s', S.toFixed(3)); RAG = 50 * S; root.style.setProperty('--su', alto ? 58 : 0);   // col telefono in piedi la scheda dell'arma sta sotto, i tasti salgono
    const q = getComputedStyle(sa), sx = parseFloat(q.paddingLeft) || 0, gi = parseFloat(q.paddingBottom) || 0;
    casa = { x: sx + 96 * S, y: H - gi - (alto ? 150 : 92) * S }; if (levD == null) posa(casa.x, casa.y);
  }
  const posa = (x, y) => { lev.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; base.x = x; base.y = y; };
  const base = { x: 0, y: 0 };

  /* ================= la levetta ================= */
  let levD = null, bloccata = false, corre = false, mossa = false, levT = 0, levX0 = 0, levY0 = 0;
  const knob = (dx, dy) => { pomo.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`; };
  const joy = (x, y) => { st.joy.x = x; st.joy.y = y; const c = Math.hypot(x, y) > .9; if (c !== corre) { corre = c; lev.classList.toggle('corre', c); } };
  function levGiu(e) {
    levD = e.pointerId; levT = e.timeStamp; levX0 = e.clientX; levY0 = e.clientY; mossa = false; bloccata = false; luc.classList.remove('preso', 'su'); lev.classList.add('su');
    // vicino al suo posto resta li' (e il dito spinge subito); lontano, la levetta va dal dito
    const v = Math.hypot(e.clientX - casa.x, e.clientY - casa.y) < RAG * .5; posa(v ? casa.x : e.clientX, v ? casa.y : e.clientY); levVai(e);
  }
  function levVai(e) {
    let dx = e.clientX - base.x, dy = e.clientY - base.y, d = Math.hypot(dx, dy); if (Math.hypot(e.clientX - levX0, e.clientY - levY0) > SOGLIA) mossa = true;
    // il lucchetto della corsa: sopra la levetta, si accende quando ci si arriva
    const su = mossa && dy < -RAG * .7 && Math.abs(dx) < RAG * 1.3; luc.classList.toggle('su', su); if (su) luc.style.transform = `translate(${base.x}px,${(base.y - RAG * 2.35).toFixed(1)}px)`; bloccata = su && dy < -RAG * 1.85; luc.classList.toggle('preso', bloccata);
    if (!su && d > RAG * 1.55) { const k = 1 - RAG * 1.55 / d; posa(base.x + dx * k, base.y + dy * k); dx = e.clientX - base.x; dy = e.clientY - base.y; d = Math.hypot(dx, dy); }   // il dito scappa: la levetta lo segue
    if (d > RAG) { dx *= RAG / d; dy *= RAG / d; } knob(dx, dy);
    let m = Math.min(1, d / RAG); m = m < .16 ? 0 : (m - .16) / .84; const a = Math.atan2(dy, dx); joy(Math.cos(a) * m, Math.sin(a) * m);
  }
  function levSu() {
    levD = null; luc.classList.remove('su'); lev.classList.remove('su'); if (bloccata) { knob(0, -RAG); joy(0, -1); lev.classList.add('su'); luc.classList.add('preso', 'su'); return; }
    knob(0, 0); joy(0, 0); posa(casa.x, casa.y);
  }
  C.ferma = () => { bloccata = false; luc.classList.remove('preso', 'su'); if (levD == null) { knob(0, 0); joy(0, 0); lev.classList.remove('su'); posa(casa.x, casa.y); } molla(); };

  /* ================= lo sguardo ================= */
  let freno = 1;
  function guarda(dx, dy, ms, k = 1) {
    if (st.trip) return; const O = opz(), v = Math.hypot(dx, dy) / Math.max(4, ms) * (780 / Math.max(500, W)), acc = .78 + Math.min(1.1, v * .55), q = 4.5 / Math.max(480, Math.min(W, 1100)) * acc * (O.sens || 1) * (st.sens || 1) * freno * k;
    st.yaw -= dx * q; st.pitch = Math.max(-1.35, Math.min(1.35, st.pitch - dy * q * .86 * (O.invY ? -1 : 1)));
  }

  /* ================= il fuoco ================= */
  let fuoco = false, maniT = 0;
  const conArma = () => { const a = A(); return !!(a && a.visibile && !a.riposta && a.stanza && !a.morto && a.arma); }, conMani = () => { const a = A(); return !!(a && a.mani && a.mani.pronte && a.mani.pronte()); };
  function spara(giu) {
    fuoco = giu; const a = A(); if (!a) return; if (!giu) { a.grilletto = false; return; }
    if (a.mani && a.mani.stato === 'tiene') { a.mani.lancia(); fuoco = false; return; }
    if (conArma()) { a.grilletto = true; a.spara(); } else if (conMani()) { a.mani.colpo(); maniT = .36; } vibra(7);
  }
  const puntaA = (x, y) => { const r = dom.getBoundingClientRect(), a = A(); if (a) a.punta = { x: (x - r.left) / r.width * 2 - 1, y: -((y - r.top) / r.height) * 2 + 1 }; colpo.style.transition = 'none'; colpo.style.opacity = 1; colpo.style.transform = `translate(${x}px,${y}px)`; };
  const via = () => { colpo.style.transition = 'opacity .35s'; colpo.style.opacity = 0; };

  /* ================= le dita sulla scena ================= */
  let occhio = null;   // il dito che guarda (o che spara, col giroscopio)
  const fuori = () => !C.attivo || !st.enabled || ctx.pausa;
  dom.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || fuori()) return; e.preventDefault();
    const sin = e.clientX < W * .42 && e.clientY > H * .24;
    if (sin && levD == null) { try { dom.setPointerCapture(e.pointerId); } catch (er) { } levGiu(e); return; }
    if (occhio) return; try { dom.setPointerCapture(e.pointerId); } catch (er) { }
    occhio = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, t0: e.timeStamp, mosso: false, raffica: false };   // l'ora e' quella del dito, non del fotogramma: vale anche se il telefono arranca
    if (giro() && conArma()) { const o = occhio; o.timer = setTimeout(() => { if (occhio === o && !o.mosso) { o.raffica = true; puntaA(o.x, o.y); spara(true); } }, 130); }
  });
  const muovi = e => {
    if (e.pointerId === levD) { levVai(e); return; } const o = occhio; if (!o || e.pointerId !== o.id) return;
    const t = e.timeStamp, dx = e.clientX - o.x, dy = e.clientY - o.y; o.x = e.clientX; o.y = e.clientY;
    if (o.raffica) { puntaA(o.x, o.y); o.t = t; return; }
    if (!o.mosso && Math.hypot(e.clientX - o.x0, e.clientY - o.y0) > SOGLIA) { o.mosso = true; clearTimeout(o.timer); o.t = t; return; }
    if (o.mosso) guarda(dx, dy, t - o.t); o.t = t;
  };
  dom.addEventListener('pointermove', muovi);
  const alza = e => {
    if (e.pointerId === levD) { const breve = !mossa && e.timeStamp - levT < 230; levSu(); if (breve && e.type === 'pointerup') tocca(e.clientX, e.clientY); return; }
    const o = occhio; if (!o || e.pointerId !== o.id) return; clearTimeout(o.timer); occhio = null;
    if (o.raffica) { spara(false); const a = A(); setTimeout(() => { if (a && !occhio) a.punta = null; }, 120); via(); return; }
    if (e.type !== 'pointerup' || o.mosso || e.timeStamp - o.t0 > 330 || fuori()) return;
    if (tocca(o.x, o.y)) return;                         // c'era una cosa da usare, li' sotto il dito
    if (giro() && conArma()) { puntaA(o.x, o.y); spara(true); spara(false); const a = A(); setTimeout(() => { if (a && !occhio) a.punta = null; }, 160); via(); }
    else if (giro() && conMani()) spara(true), spara(false);
  };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) dom.addEventListener(t, alza);
  function molla() { if (occhio) { clearTimeout(occhio.timer); if (occhio.raffica) spara(false); occhio = null; } if (fuoco) spara(false); for (const k in tasti) if (tasti[k].dito != null) { tasti[k].dito = null; tasti[k].b.classList.remove('giu'); tasti[k].q.giu && tasti[k].q.giu(); } }
  addEventListener('blur', () => { if (levD != null) { bloccata = false; levSu(); } C.ferma(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) C.ferma(); });

  /* ================= i tasti ================= */
  const tasti = {};
  C.metti = (id, q) => {
    if (tasti[id]) tasti[id].b.remove();
    const b = document.createElement('button'), p = Array.isArray(q.posto) ? q.posto : POSTI[q.posto || id]; b.type = 'button'; b.className = 'tc ' + (q.classe || ''); b.dataset.c = id; b.hidden = true; b.setAttribute('aria-label', q.nome || id);
    b.style.cssText = `--r:${p[0]};--b:${p[1]};--d:${p[2]}`; b.innerHTML = `<svg class="an" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17.6" pathLength="100"/></svg>${ICONE[q.icona || id] || ''}${q.scritta === false ? '' : `<small>${q.nome || id}</small>`}`; root.appendChild(b);
    const T = tasti[id] = { id, q, b, anello: b.querySelector('.an circle'), dito: null, icona: q.icona || id, x: 0, y: 0, t: 0 };
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (T.dito != null || ctx.pausa) return; T.dito = e.pointerId; T.x = e.clientX; T.y = e.clientY; T.t = e.timeStamp; try { b.setPointerCapture(e.pointerId); } catch (er) { } b.classList.add('giu'); vibra(6); q.su && q.su(); });
    b.addEventListener('pointermove', e => { if (T.dito !== e.pointerId || !q.guarda) return; const t = e.timeStamp; guarda(e.clientX - T.x, e.clientY - T.y, t - T.t, .92); T.x = e.clientX; T.y = e.clientY; T.t = t; });
    const lascia = e => { if (T.dito !== e.pointerId) return; e.stopPropagation(); T.dito = null; b.classList.remove('giu'); q.giu && q.giu(); };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, lascia); b.addEventListener('contextmenu', e => e.preventDefault());
    return T;
  };
  C.togli = id => { if (tasti[id]) { tasti[id].b.remove(); delete tasti[id]; } };
  const MISCHIA = { katana: 1, piccone: 1, mazza: 1 };
  C.metti('fuoco', { nome: 'spara', scritta: false, classe: 'fuoco', guarda: true, su: () => spara(true), giu: () => spara(false), mostra: () => !giro() && (conArma() || conMani()), disegno: () => { const a = A(); return !conArma() || a.mani && a.mani.stato === 'tiene' ? 'pugno' : MISCHIA[a.arma] ? 'lama' : 'fuoco'; } });
  C.metti('mira', { nome: 'mira', guarda: true, su: () => { const a = A(); if (a) a.miraSu = !a.miraSu; }, mostra: () => conArma() && !MISCHIA[A().arma], acceso: () => !!A()?.miraSu });
  C.metti('ricarica', { nome: 'ricarica', su: () => A()?.ricarica(), mostra: () => { if (!conArma()) return false; const s = A().armi[A().arma]; return s && s.max && s.colpi < s.max && (s.scorta == null || s.scorta > 0) && A().stato !== 'ricarica'; } });
  let presaT = null;
  C.metti('mano', { nome: 'afferra', su: () => { const m = A()?.mani; if (!m) return; if (m.stato === 'tiene') presaT = setTimeout(() => { presaT = null; m.strappa(); }, 300); else m.afferra(); }, giu: () => { if (presaT) { clearTimeout(presaT); presaT = null; A()?.mani?.lancia(); } }, mostra: conMani, etichetta: () => A()?.mani?.stato === 'tiene' ? 'lancia' : 'afferra', acceso: () => { const m = A()?.mani; return !!m && (m.stato === 'tiene' || m.vicino); } });

  /* ---- USA: quello che hai davanti ---- */
  const usi = {}; let usoOra = null, usoTesto = '', guardaT = 0;
  C.usaDi = (z, u) => { usi[z] = u; };
  usaB.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (ctx.pausa || !usoOra) return; usaB.classList.add('giu'); setTimeout(() => usaB.classList.remove('giu'), 140); vibra(8); const f = usoOra.fn; f && f(); });

  /* ---- la scheda dell'arma, e accanto RIPONI. Con l'arma riposta la scheda la riprende (ovunque.js) ---- */
  const via_ = () => !!(ctx.ovunque && ctx.ovunque.riposta), ripB = $('.rip'); ripB.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (ctx.pausa) return; vibra(8); ctx.ovunque && ctx.ovunque.via(); });
  let schT = null, schGiu = null, firma = '';
  const mie = () => { const a = A(); return a ? (a.NOMI || Object.keys(a.armi)).filter(n => a.armi[n] && a.armi[n].presa) : []; };
  function apriElenco() { const a = A(); elenco.innerHTML = mie().map(n => `<button type="button" data-a="${n}" class="${n === a.arma ? 'sel' : ''}">${SAGOME[n] || ''}${a.detto ? a.detto(n) : n}</button>`).join(''); elenco.hidden = false; vibra(10); }
  const sotto = e => { const b = document.elementFromPoint(e.clientX, e.clientY); return b && b.closest && b.closest('#cmd .el button'); };
  sch.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (ctx.pausa) return; if (via_()) { vibra(8); ctx.ovunque.prendi(); return; } schGiu = e.pointerId; try { sch.setPointerCapture(e.pointerId); } catch (er) { } sch.classList.add('giu'); if (!elenco.hidden) return; schT = setTimeout(() => { schT = null; if (mie().length > 1) apriElenco(); }, LUNGO); });
  sch.addEventListener('pointermove', e => { if (schGiu !== e.pointerId || elenco.hidden) return; const b = sotto(e); if (b) elenco.querySelectorAll('button').forEach(q => q.classList.toggle('sel', q === b)); });
  const schSu = e => { if (schGiu !== e.pointerId) return; e.stopPropagation(); schGiu = null; sch.classList.remove('giu'); if (schT) { clearTimeout(schT); schT = null; if (e.type === 'pointerup') { if (!elenco.hidden) elenco.hidden = true; else { A()?.prossima(); vibra(6); } } return; } const b = sotto(e); if (b) { A()?.impugna(b.dataset.a); elenco.hidden = true; } };
  for (const t of ['pointerup', 'pointercancel']) sch.addEventListener(t, schSu);
  elenco.addEventListener('pointerdown', e => { const b = e.target.closest('button'); e.preventDefault(); e.stopPropagation(); if (b) { A()?.impugna(b.dataset.a); elenco.hidden = true; vibra(6); } });
  addEventListener('pointerdown', e => { if (!elenco.hidden && !(e.target.closest && e.target.closest('#cmd .ar'))) elenco.hidden = true; }, true);

  /* ================= la mira che aiuta: poco. Vicino a un bersaglio lo sguardo frena; sparando, lo accompagna ================= */
  const oP = new THREE.Vector3(), tP = new THREE.Vector3(), dP = new THREE.Vector3(), ray = new THREE.Raycaster(); let asT = 0, preda = null, bersaglioV = 9;
  function aiuta(dt) {
    freno = 1; const a = A(); if (opz().assist === false || giro() || !conArma() || MISCHIA[a.arma]) { preda = null; return; }
    if ((asT -= dt) <= 0) {
      asT = .11; preda = null; const B = a.stanza.bersagli ? a.stanza.bersagli() : []; camera.getWorldPosition(oP); camera.getWorldDirection(dP); let best = .10;
      for (let i = 0; i < B.length; i++) { const m = B[i]; if (!m.visible && !m.isMesh) continue; m.getWorldPosition(tP); tP.sub(oP); const d = tP.length(); if (d < 1.2 || d > 46) continue; const c = tP.multiplyScalar(1 / d).dot(dP); if (c < .98) continue; const an = Math.acos(Math.min(1, c)) - .25 / d; if (an < best) { best = an; preda = m; bersaglioV = d; } }
      if (preda && a.stanza.ostacoli) { preda.getWorldPosition(tP); tP.sub(oP); const d = tP.length(); ray.set(oP, tP.multiplyScalar(1 / d)); ray.far = d - .4; ray.camera = camera; if (ray.intersectObjects(a.stanza.ostacoli, false).length) preda = null; }   // dietro un muro non si aiuta
    }
    if (!preda) return; preda.getWorldPosition(tP); camera.getWorldPosition(oP); tP.sub(oP); let dy = Math.atan2(-tP.x, -tP.z) - st.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const dp = Math.atan2(tP.y, Math.hypot(tP.x, tP.z)) - st.pitch, an = Math.hypot(dy, dp); if (an > .2) { preda = null; return; }
    freno = an < .075 ? .60 : .82; if (fuoco || a.miraSu) { const k = Math.min(1, dt * (fuoco ? 3.4 : 1.8)); st.yaw += dy * k; st.pitch += dp * k * .8; }
  }

  /* ================= a ogni fotogramma ================= */
  let visT = 0, nVis = false;
  C.aggiorna = dt => {
    const a = A(); if (fuoco) { if (conArma() && a.stato === 'pronta' && !(a.mani && a.mani.occupate)) a.spara(); else if (!conArma() && conMani() && (maniT -= dt) <= 0) { maniT = .36; a.mani.colpo(); } }
    aiuta(dt);
    if ((visT -= dt) > 0) return; visT = .09;
    const z = zona(), si = C.attivo && st.enabled && !D.coperto(); if (si !== nVis) { nVis = si; root.hidden = !si; if (!si) C.ferma(); else misura(); } if (!si) return;
    for (const id in tasti) {
      const T = tasti[id], q = T.q, m = (!q.zona || q.zona === z) && (!q.mostra || !!q.mostra()); if (T.b.hidden === m) { T.b.hidden = !m; if (!m && T.dito != null) { T.dito = null; T.b.classList.remove('giu'); q.giu && q.giu(); } } if (!m) continue;
      if (q.disegno) { const n = q.disegno(); if (n !== T.icona) { T.icona = n; T.b.querySelector('svg:not(.an)').outerHTML = ICONE[n]; } }
      if (q.acceso) T.b.classList.toggle('acceso', !!q.acceso()); if (q.etichetta) { const s = T.b.querySelector('small'), n = q.etichetta(); if (s && s.textContent !== n) s.textContent = n; }
      if (q.numero) { const n = String(q.numero() || ''); let e = T.b.querySelector('em'); if (n && !e) { e = document.createElement('em'); T.b.appendChild(e); } if (e) { e.hidden = !n; if (e.textContent !== n) e.textContent = n; } }
      if (q.carica) { const k = Math.max(0, Math.min(1, q.carica())); T.b.classList.toggle('attende', k > .01); T.anello.style.strokeDashoffset = (100 * k).toFixed(0); }
    }
    // USA: la stanza lo dice (la citta'), oppure si guarda che cosa c'e' davanti
    if (z in usi) usoOra = usi[z]; else if ((guardaT -= .09) <= 0) { guardaT = .26; const it = D.davanti(); usoOra = it ? { testo: it.label, fn: () => D.usa(it) } : null; }
    const t = usoOra ? usoOra.testo || 'usa' : ''; if (t !== usoTesto) { usoTesto = t; usaB.hidden = !t; if (t) usaB.querySelector('span').textContent = t; }
    const pieno = conArma() || conMani() || Object.values(tasti).some(T => T.q.zona && !T.b.hidden); const alto = H > W, rb = alto ? (pieno ? '20;200' : '26;30') : giro() && conArma() ? '96;60' : pieno ? '244;92' : '26;44'; if (usaB._p !== rb) { usaB._p = rb; const [r, b] = rb.split(';'); usaB.style.setProperty('--r', r); usaB.style.setProperty('--b', b); }
    // la scheda dell'arma
    const ha = conArma(), ripo = !ha && via_(); if (ar.hidden === (ha || ripo)) { ar.hidden = !(ha || ripo); elenco.hidden = true; } if (ripB.hidden === (ha && !!ctx.ovunque)) ripB.hidden = !(ha && ctx.ovunque); if (ripo && firma !== 'riposta') { firma = 'riposta'; sch.classList.remove('vuota'); sch.innerHTML = `${SAGOME[a && a.arma] || SAGOME.pistola}<span>prendi l'arma</span>`; } if (ha) { const s = a.armi[a.arma], ric = a.stato === 'ricarica', f = [a.arma, s.colpi, s.max, s.scorta, ric, mie().length].join(); if (f !== firma) { firma = f; sch.classList.toggle('vuota', !!s.max && !s.colpi); sch.innerHTML = `${SAGOME[a.arma] || ''}<b>${ric ? '···' : s.max ? s.colpi + `<small>/${s.scorta != null ? s.scorta : s.max}</small>` : ''}</b>${mie().length > 1 ? '<u>⟳</u>' : ''}`; } }
  };

  /* ================= classico o giroscopio ================= */
  C.usaTipo = async (t, dalDito) => {
    C.tipo = t === 'giro' ? 'giro' : 'classico'; C.ferma(); if (!giro()) { viaggio.disableGyro(); return true; }
    viaggio.riaccendiGyro ? await viaggio.riaccendiGyro() : await viaggio.enableGyro();
    if (dalDito) setTimeout(() => { if (giro() && !st.gyro) { C.tipo = 'classico'; if (ctx.opz) { ctx.opz.comandi = 'classico'; ctx.opz.giro = false; ctx.opzSalva && ctx.opzSalva(); } ctx.avviso && ctx.avviso('questo telefono non dà il giroscopio: si gioca coi comandi classici'); } }, 2200);
    return true;
  };
  /* la prima volta: due schede, un tocco. Il gioco aspetta */
  C.scegli = fatto => {
    if (document.getElementById('sceltaC')) return; const d = document.createElement('div'); d.id = 'sceltaC'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'come vuoi giocare');
    const cl = '<svg viewBox="0 0 64 44" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="60" height="36" rx="6"/><circle cx="15" cy="27" r="7"/><circle cx="15" cy="25" r="2.6" fill="currentColor"/><circle cx="50" cy="27" r="6" fill="#c4211c" stroke="#ffd9c8"/><circle cx="39" cy="32" r="3"/><circle cx="50" cy="14" r="3"/></svg>', gi = '<svg viewBox="0 0 64 44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="12" y="10" width="40" height="24" rx="4" transform="rotate(-10 32 22)"/><path d="M6 30c1 5 5 9 11 10M58 14c-1-5-5-9-11-10"/><path d="m13 42 4-2-2-4M51 2l-4 2 2 4"/><circle cx="34" cy="20" r="4" fill="#c4211c" stroke="#ffd9c8"/></svg>';
    d.innerHTML = `<h2>come vuoi giocare?</h2><div class="due"><button type="button" data-t="classico">${cl}<b>classico</b><span>levetta a sinistra, trascini a destra per guardare, tasto per sparare. Niente giroscopio.</span></button><button type="button" data-t="giro">${gi}<b>giroscopio</b><span>muovi il telefono per guardare. Tocchi lo schermo e spari dove hai toccato.</span></button></div><p>si cambia quando vuoi: menu · opzioni</p>`;
    document.body.appendChild(d); const prima = !!ctx.pausa; ctx.pausa = true; requestAnimationFrame(() => d.classList.add('su'));
    d.addEventListener('pointerdown', e => e.stopPropagation());
    d.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { const t = b.dataset.t; vibra(10); C.usaTipo(t, true); ctx.pausa = prima; d.classList.remove('su'); setTimeout(() => d.remove(), 260); fatto && fatto(t); }));
  };
  C.misura = misura; C.icone = ICONE; C.sagome = SAGOME; C.guarda = guarda; C.radice = root; C.tasti = tasti; Object.defineProperty(C, 'fuoco', { get: () => fuoco });
  addEventListener('resize', misura); addEventListener('orientationchange', () => setTimeout(misura, 300)); misura();
  return ctx.comandi = C;
}
