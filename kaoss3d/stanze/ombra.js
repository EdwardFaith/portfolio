/* =========================================================
   IL BAMBINO OMBRA — lo stesso della stanza diroccata, ma qui sei tu ad
   essere piccolo: lui e' un bambino vero, alto piu' del tavolo.
   Dalla quarta stanza gira per casa e ti cerca. Non si ammazza. Mangia
   tutto quello che cammina o vola, e mangia te.
   E' disegnato (fanciullo.js, grande()): fogli neri con le giunture, come
   un'ombra cinese, sempre girati verso di te. Di fronte gli vedi gli
   occhi; di spalle no; di lato il profilo. Trascina il coniglio bianco
   per un orecchio: al buio, quello si vede prima di lui.
   piega() e mani() dicono dove finiscono la testa e le mani quando si
   china: servono al cervello, che sta in abitanti.js (bambino()).
   ========================================================= */
import * as T from 'three';
import { grande } from './fanciullo.js?v=1';
const { sin, cos, min, max, PI, abs, atan2, hypot, random } = Math, liscia = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const ANCA = .46, S0 = 9.4, COLLO = .925;

export function creaBambino() {
  const g = new T.Group(), P = grande(), carta = new T.Group(), testa = new T.Group(); g.name = 'il bambino ombra'; carta.add(P.g); g.add(carta, testa); g.visible = false; g.traverse(o => { o.frustumCulled = false; });
  const U = { uB: { value: 0 }, uC: { value: 0 }, uM: { value: 0 }, uA: { value: 0 }, uF: { value: 0 } };   // la bocca, quanto e' chino, le mani in giu', l'ampiezza e la fase del passo
  /* la bocca: non c'e', finche' non si apre */
  const bocca = new T.Mesh(new T.PlaneGeometry(.115, .120, 1, 1), new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float uB;
    void main(){float a=max(.001,uB);vec2 p=vec2(u.x/(.62+.12*a),u.y/a);float r=length(p);if(r>1.||uB<.05)discard;float d=abs(fract(u.x*4.2+.5)-.5)*2.,bo=a*sqrt(max(0.,1.-p.x*p.x)),su=smoothstep(.03,.0,(bo-u.y)-(.20*a+.05)*(1.-d*d*.55)),giu=smoothstep(.03,.0,(u.y+bo)-(.15*a+.05)*(.45+.55*d*d));
    vec3 c=mix(vec3(.26,.006,.004),vec3(.010,0.,0.),smoothstep(1.,.45,r));c=mix(c,vec3(.40,.34,.26)*(1.-.8*smoothstep(.72,1.,d))*(.55+.45*smoothstep(.9,.2,abs(p.x))),max(su,giu)*smoothstep(.86,.62,abs(p.x)));gl_FragColor=vec4(c,1.);}` }));
  bocca.position.set(0, .052, .004); bocca.raycast = () => { }; bocca.renderOrder = 9; P.f.testa.add(bocca);
  const v = new T.Vector3(), q = new T.Vector3(), Z = new T.Vector3(0, 0, 1);
  const io = {
    g, testa, P, U, s: S0, colpo: 0, bagnato: 0, vel: 0, dir: 0, apre: 0, china: 0, mastica: 0, falcata: 2.6, guarda: new T.Vector2(), sg: new T.Vector2(), t0: 0, occhio: null,   // occhio: da dove lo guardi (x, z); senza, ti sta di fronte
    riparti() { io.apre = io.china = io.colpo = io.mastica = io.vel = 0; for (const k in U) U[k].value = 0; io.guarda.set(0, .3); io.sg.set(0, .3); io.occhio = null; },
    /* dove finisce un punto del corpo, con la schiena com'e' piegata adesso (z = in avanti) */
    piega(p) { const c = U.uC.value, w = liscia(.34, .62, p.y) * c * 1.12, h = ANCA - .17 * c; p.y -= c * .17 * liscia(0, ANCA, p.y); const d = p.y - h, z = p.z; p.y = h + d * cos(w) - z * sin(w); p.z = z * cos(w) + d * sin(w); return p; },
    /* dove sono le mani; k: quanto le ha gia' portate alla bocca */
    mani(o, k) { o.set(0, .72 - .26 * U.uM.value, .27 + .08 * U.uM.value); io.piega(o); v.set(0, 1.0, .17); io.piega(v); return o.lerp(v, k); },
    miraA(p, x, y, z) { let k = atan2(x - p.x, z - p.z) - io.dir; k = atan2(sin(k), cos(k)); io.guarda.set(max(-1.1, min(1.1, k)), max(-.5, min(1.05, atan2(1.05 * io.s - io.china * 4.5 - y, hypot(x - p.x, z - p.z)) - U.uC.value * .75))); },
    disegna(t, dt, p) {
      const V = (u, a, k) => { u.value += (a - u.value) * min(1, dt * k); }, cam = min(1, io.vel / 1.2); V(U.uB, io.apre, 9); V(U.uC, io.china, 4.2); V(U.uM, io.china, 5); V(U.uA, cam * .50, 6); U.uF.value += dt * io.vel / io.falcata * PI;
      const Fa = U.uF.value, A = U.uA.value, c = U.uC.value, w = c * 1.12, h = ANCA - .17 * c, scossa = io.colpo * .03; g.position.set(p.x, abs(cos(Fa)) * A * .22, p.z); g.scale.setScalar(io.s); g.rotation.set(0, io.dir, 0);
      io.sg.lerp(io.guarda, min(1, dt * 4)); if (random() < dt * .35) io.tic = .16; io.tic = max(0, (io.tic || 0) - dt);
      /* il punto della testa, per chi deve guardarlo in faccia */
      q.set(0, COLLO, .016); io.piega(q); testa.position.copy(q); testa.rotation.set(c * .75 + io.sg.y, io.sg.x, 0, 'YXZ');
      /* da che parte lo vedi: rel 0 = di fronte, PI = di spalle */
      const vista = io.occhio ? atan2(io.occhio.x - p.x, io.occhio.z - p.z) : io.dir; let rel = vista - io.dir; rel = atan2(sin(rel), cos(rel)); carta.rotation.y = rel; const ar = abs(rel);
      if (io.lato ? ar < .72 || ar > 2.42 : ar < .88 || ar > 2.26) io.lato = 0; else io.lato = 1;   // con un po' di gioco, che non sfarfalli
      const L = !!io.lato, X = L ? P.l : P.f, dietro = ar > 1.57; P.F.visible = !L; P.L.visible = L; if (L) P.L.scale.x = rel > 0 ? -1 : 1;
      const av = !L && dietro ? -1 : 1, tic = io.tic > 0 ? .26 : 0, tr = (random() - .5) * scossa;
      /* le gambe: avanti e indietro (di lato), su e giu' (di fronte) */
      X.gambe.forEach((m, i) => { const f = Fa + i * PI, k = h / ANCA; m.position.y = h; if (L) { m.rotation.z = sin(f) * A * 1.05; m.position.x = -.010 + .018 * i; m.scale.set(1, k * (1 - .10 * max(0, cos(f)) * A * 2), 1); } else { m.scale.y = k * (1 - .34 * max(0, cos(f)) * A * 2); m.rotation.x = -sin(f) * A * av; } });
      /* la schiena si piega dall'anca */
      const on = .055 * sin(Fa) * A * 2 + .012 * sin(t * 1.1); X.corpo.position.set(tr, h, 0); if (L) X.corpo.rotation.set(0, 0, -w - .10 * cam); else X.corpo.rotation.set(w * av, 0, on * .6);
      X.corpo.scale.set(1 + .008 * sin(t * 1.5), 1, 1);
      /* la testa: sul collo, e ti segue */
      const inc = c * .55 + io.sg.y * .5 + (io.mastica ? sin(t * 16) * .06 : 0); X.corpo.updateMatrix(); v.set(L ? .024 : 0, L ? .442 : .458, 0).applyMatrix4(X.corpo.matrix); if (L) { X.testa.position.set(v.x, v.y, .002); X.testa.rotation.z = -inc * .9 + tic; } else { X.testa.position.set(v.x, v.y, v.z + .002); X.testa.rotation.set(inc * .45 * av, 0, sin(t * .7) * .08 + tic + on * .5); }
      /* le braccia: penzolano fino alle ginocchia; quando si china vanno a prendere */
      const br = U.uM.value; X.braccia.forEach((b, i) => { const s = i ? 1 : -1, f = Fa + i * PI + PI; v.set(L ? .004 * s : s * .098, .386, 0).applyMatrix4(X.corpo.matrix); if (L) { b.position.set(v.x, v.y, .001); b.rotation.set(0, 0, sin(f) * A * .9 + br * .75 + .05 * sin(t * .9 + i)); } else { b.position.set(v.x, v.y, v.z + .001); b.rotation.set((-br * .95 - sin(f) * A * .55) * av, 0, s * (.07 + .05 * sin(t * .8 + i) + br * .10)); } });
      /* il coniglio, appeso alla mano sinistra: dondola in ritardo */
      { const b = X.braccia[0]; b.updateMatrix(); v.set(0, -.500, 0).applyMatrix4(b.matrix); X.con.position.set(v.x, v.y, v.z + .003); io.pend = (io.pend || 0) + ((L ? -sin(Fa + PI - .7) * A * .9 : sin(Fa - .7) * A * .35) - (io.pend || 0)) * min(1, dt * 7); X.con.rotation.z = io.pend + .04 * sin(t * 1.7); X.con.scale.setScalar(.64); const terra = .325 - v.y; if (terra > 0) X.con.rotation.z += min(1.35, terra * 5) * (L ? -1 : 1); }   // se e' chino, il coniglio si sdraia per terra
      /* gli occhi e la bocca: di spalle non ci sono */
      const bat = t % 4.7 < .13 ? .08 : 1, lu = (.066 + .040 * io.apre) * (.92 + .08 * sin(t * 13)); P.of.g.visible = !L && !dietro; bocca.visible = !L && !dietro; P.of.metti((.80 + io.apre * .4) * bat, lu, max(-1, min(1, io.sg.x)) * .012, -io.sg.y * .008); P.ol.metti((.80 + io.apre * .4) * bat, lu);
      P.mat.opacity = 1 - .5 * min(1, io.colpo); g.updateMatrixWorld(true);
    }
  };
  return io;
}
