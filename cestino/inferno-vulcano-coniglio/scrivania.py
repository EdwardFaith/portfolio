"""LA SCRIVANIA davanti all'inferno: il computer acceso, la tastiera, il telefono, il posacenere, la stanza sventrata.
   python tools/liminal-forgia/scrivania.py largo|alto luce|monitor <larghezza px> <campioni>
     luce     la scrivania illuminata dalla vista (vista.py va lanciato prima): trasparente dove si vede fuori e nello schermo
     monitor  solo la luce che fa lo schermo, su nero: nel sito si somma, e sfarfalla
Chi guarda sta a 0,0,0; lo schermo e' largo .42 m e sta a 1.72 m. L'inquadratura (FORMATI) e' la stessa di inferno.js."""
import tempfile, os
import sys, math, random, os
import bpy, bmesh, numpy as np
from mathutils import Vector as V, Matrix, noise
FMT, COSA, LARG, CAMP = sys.argv[-4], sys.argv[-3], int(sys.argv[-2]), int(sys.argv[-1]); TMP = os.environ.get('LIMINAL_TMP') or os.path.join(tempfile.gettempdir(), 'liminal')
FORMATI = {'largo': (1.95, 1.95, 1.05, 1.40), 'alto': (1.02, 1.02, 1.25, 2.25)}; ALTO = FMT == 'alto'; UNI, GIU = .42 / 1.72, .27          # ALTO: sul telefono le cose stanno strette attorno al computer
SW, SH, SY, SZ = .42, .315, 1.72, -.27 * .42; TAV = SZ - SH / 2 - .098          # lo schermo, e il piano della scrivania
random.seed(21); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
class M:
    """un materiale coi nodi, scritto in fretta"""
    def __init__(s, nome): s.m = bpy.data.materials.new(nome); s.m.use_nodes = True; s.t = s.m.node_tree; s.p = s.t.nodes['Principled BSDF']
    def n(s, tipo, ing=None, **k):
        q = s.t.nodes.new('ShaderNode' + tipo)
        for a, b in k.items(): setattr(q, a, b)
        for a, b in (ing or {}).items(): s.met(q, a, b)
        return q
    def met(s, q, a, b):
        if isinstance(b, bpy.types.NodeSocket): s.t.links.new(b, q.inputs[a])
        else: q.inputs[a].default_value = b
    def b(s, **k):
        for a, v in k.items(): s.met(s.p, a.replace('_', ' '), v)
        return s
    def ma(s, op, a, b=0, c=0): return s.n('Math', {0: a, 1: b, 2: c}, operation=op).outputs[0]
    def ru(s, sca, det=8, **k): return s.n('TexNoise', {'Vector': k.pop('v', s.pos()), 'Scale': sca, 'Detail': det, **{a: b for a, b in k.items()}}).outputs[0]
    def pos(s): return s.n('NewGeometry').outputs['Position']
    def tra(s, x, a, b, c=0, d=1): return s.n('MapRange', {0: x, 1: a, 2: b, 3: c, 4: d}).outputs[0]
    def mix(s, f, a, b): return s.n('MixRGB', {0: f, 1: a if isinstance(a, bpy.types.NodeSocket) else (*a, 1), 2: b if isinstance(b, bpy.types.NodeSocket) else (*b, 1)}).outputs[0]
    def rilievo(s, h, forza, dist): s.met(s.p, 'Normal', s.n('Bump', {'Height': h, 'Strength': forza, 'Distance': dist}).outputs[0]); return s
def semplice(nome, col, ruv, met=0, spor=.35, sca=30, ril=.12, **k):
    s = M(nome); n = s.ru(sca); g = s.ru(4.5, 10, Roughness=.7); c = s.mix(s.ma('MULTIPLY', s.tra(g, .42, .66), spor), col, [a * .28 for a in col]); s.b(Base_Color=c, Roughness=s.ma('ADD', ruv, s.ma('MULTIPLY', s.ma('SUBTRACT', g, .5), .35)), Metallic=met, **k); s.rilievo(n, ril, .002); return s.m
def legno():
    s = M('legno'); p = s.n('Mapping', {0: s.pos(), 'Scale': (1.1, 13, 13)}).outputs[0]; w = s.ru(2.4, 10, v=p, Roughness=.62, Distortion=.7); f = s.ru(26, 8, v=p); q = s.n('Mapping', {0: s.pos(), 'Scale': (3, 60, 60)}).outputs[0]; por = s.ru(6, 6, v=q)
    c = s.n('ValToRGB', {0: s.ma('ADD', s.ma('MULTIPLY', w, .82), s.ma('MULTIPLY', f, .18))}); e = c.color_ramp.elements; e[0].position, e[0].color = .33, (.020, .0075, .0035, 1); e[1].position, e[1].color = .70, (.185, .080, .034, 1); z = e.new(.5); z.color = (.082, .031, .013, 1)
    gr = s.ru(5, 12, Roughness=.72); u = s.ru(1.7, 6); col = s.mix(s.tra(gr, .52, .70, 0, .55), c.outputs[0], (.012, .007, .005))
    # i cerchi dei bicchieri e i graffi
    xy = s.n('SeparateXYZ', {0: s.pos()}); cer = None
    for cx, cy, r in ((.335, 1.36, .041), (.372, 1.33, .040), (-.44, 1.17, .043)):
        d = s.ma('SQRT', s.ma('ADD', s.ma('POWER', s.ma('SUBTRACT', xy.outputs[0], cx), 2), s.ma('POWER', s.ma('SUBTRACT', xy.outputs[1], cy), 2))); a = s.tra(s.ma('ABSOLUTE', s.ma('SUBTRACT', d, r)), 0, .0042, 1, 0); cer = a if cer is None else s.ma('MAXIMUM', cer, a)
    col = s.mix(s.ma('MULTIPLY', s.ma('MULTIPLY', cer, s.tra(gr, .36, .55)), .8), col, (.016, .008, .005)); gf = s.tra(s.ru(9, 3, v=s.n('Mapping', {0: s.pos(), 'Scale': (9, .55, 1), 'Rotation': (0, 0, .5)}).outputs[0], Distortion=.3), .70, .74)
    s.b(Base_Color=col, Roughness=s.ma('ADD', .20, s.ma('ADD', s.ma('MULTIPLY', s.tra(gr, .40, .66), .30), s.ma('MULTIPLY', gf, .25))), Coat_Weight=.35, Coat_Roughness=.16); s.rilievo(s.ma('SUBTRACT', s.ma('ADD', s.ma('MULTIPLY', w, .5), s.ma('MULTIPLY', por, .35)), s.ma('MULTIPLY', gf, .4)), .30, .0016); return s.m
def plastica(nome, col, ruv=.45):       # la plastica ingiallita del monitor: butterata, sporca negli angoli
    s = M(nome); g = s.ru(7, 10, Roughness=.7); f = s.ru(900, 2); ao = s.n('AmbientOcclusion', {'Distance': .025}).outputs['AO']; c = s.mix(s.ma('MULTIPLY', s.tra(g, .45, .72), .55), col, [a * .45 for a in col]); c = s.mix(s.tra(ao, .55, .95, .8, 0), c, (.010, .007, .005)); s.b(Base_Color=c, Roughness=s.ma('ADD', ruv, s.ma('MULTIPLY', s.ma('SUBTRACT', g, .5), .3))); s.rilievo(f, .16, .0004); return s.m
def carta(nome, col=(.62, .54, .42)):
    s = M(nome); g = s.ru(14, 10, Roughness=.65); s.b(Base_Color=s.mix(s.tra(g, .42, .70), col, [a * .55 for a in col]), Roughness=.9); s.rilievo(s.ru(40), .25, .002); return s.m
def muro():
    s = M('muro'); p = s.pos(); n = s.ru(6, 12, Roughness=.7); m = s.ru(2.2, 8, Roughness=.65); im = bpy.data.images.load(os.path.abspath('liminal/corridoio-trama.webp')); im.colorspace_settings.name = 'Non-Color'; q = s.n('SeparateXYZ', {0: p}); uv = s.n('CombineXYZ', {0: s.ma('DIVIDE', q.outputs[0], 1.6), 1: s.ma('DIVIDE', q.outputs[2], 1.6)}).outputs[0]; t = s.n('TexImage', {0: uv}); t.image = im
    tr = s.n('SeparateColor', {0: t.outputs[0]}).outputs[0]; pa = s.mix(s.tra(tr, .45, .9), (.10, .070, .052), (.34, .235, .165)); int_ = s.mix(n, (.22, .19, .165), (.10, .085, .075)); s.b(Base_Color=s.mix(s.tra(m, .50, .56), pa, int_), Roughness=.9); s.rilievo(s.ma('ADD', n, s.ma('MULTIPLY', s.tra(m, .50, .56), -.8)), .8, .02); return s.m
def emette(nome, col, f):
    s = M(nome); s.b(Base_Color=(0, 0, 0, 1), Emission_Color=(*col, 1), Emission_Strength=f); return s.m
def vetro():
    s = M('vetro'); s.b(Base_Color=(.80, .86, .82, 1), Roughness=.04, Transmission_Weight=1.0, IOR=1.48); return s.m
BUCO = bpy.data.materials.new('buco'); BUCO.use_nodes = True; BUCO.node_tree.nodes.clear(); h_ = BUCO.node_tree.nodes.new('ShaderNodeHoldout'); o_ = BUCO.node_tree.nodes.new('ShaderNodeOutputMaterial'); BUCO.node_tree.links.new(h_.outputs[0], o_.inputs[0])
LEG, PLA, PLS, TAS, TAP, NER, BAK, CAR, CAG, MUR, MAT, OTT, CRO, VET, GOM, CEN, CER, GES, LIB, LIR, SCR, FIL = legno(), plastica('monitor', (.33, .285, .215)), plastica('incavo', (.045, .038, .032), .35), plastica('tasti', (.40, .345, .26), .5), plastica('tasti2', (.17, .145, .115), .5), semplice('nero', (.012, .011, .011), .45), semplice('bachelite', (.010, .008, .008), .16, spor=.2, ril=.04, Coat_Weight=.6, Coat_Roughness=.08), carta('carta'), carta('carta2', (.42, .34, .25)), muro(), semplice('mattone', (.21, .082, .052), .9, sca=18, ril=.8), semplice('ottone', (.55, .36, .15), .28, 1), semplice('cromo', (.55, .53, .50), .18, 1), vetro(), semplice('gomma', (.014, .013, .013), .6), semplice('cenere', (.23, .21, .20), .95, sca=60, ril=1), semplice('tazza', (.42, .385, .33), .20, spor=.6, sca=6, Coat_Weight=.5), semplice('gesso', (.66, .61, .54), .62, spor=.55, sca=14, ril=.35), semplice('libro', (.055, .016, .013), .55, sca=80, ril=.4), semplice('libro2', (.030, .040, .036), .55, sca=80, ril=.4), semplice('segno', (.010, .009, .010), .8), semplice('filtro', (.55, .24, .075), .85)
BRA, LED, LAM = emette('brace', (1, .16, .02), 14 if COSA == 'luce' else 0), emette('led', (.35, 1, .25), 5 if COSA == 'luce' else 0), emette('lampada', (1, .55, .22), 34 if COSA == 'luce' else 0)

# ---------------- gli attrezzi
def ogg(nome, vs, fs, m, sm=0, seg=3, liscia=True, ang=35):
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(v) for v in vs], [], fs); me.materials.append(m); me.validate(); b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); o = bpy.data.objects.new(nome, me); sc.collection.objects.link(o)
    if liscia: me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(ang if not sm else 180))
    if sm: q = o.modifiers.new('b', 'BEVEL'); q.width = sm; q.segments = seg; q.limit_method = 'ANGLE'; q.angle_limit = math.radians(25); q.harden_normals = False; o.modifiers.new('n', 'WEIGHTED_NORMAL')
    return o
CUBO = ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5))
class Pila:                              # tante scatole in un oggetto solo
    def __init__(s): s.v, s.f = [], []
    def sc(s, c, d, R=None, su=1.0, su2=None):
        b = len(s.v); R = R or Matrix.Identity(3)
        for i in range(8): k = (su, su2 or su) if i & 4 else (1, 1); s.v.append(V(c) + R @ V((((i & 1) - .5) * d[0] * k[0], (((i >> 1) & 1) - .5) * d[1] * k[1], ((i >> 2) - .5) * d[2])))
        s.f += [tuple(b + q for q in f) for f in CUBO]; return s
    def fai(s, nome, m, sm=0, seg=3): return ogg(nome, s.v, s.f, m, sm, seg)
def tubo(nome, pt, r, m, lati=12, ril=None):
    vs, fs = [], []; pt = [V(p) for p in pt]; su = None
    for i, p in enumerate(pt):
        t = (pt[min(i + 1, len(pt) - 1)] - pt[max(i - 1, 0)]).normalized(); su = su or (V((0, 0, 1)) if abs(t.z) < .9 else V((0, 1, 0))); u = t.cross(su).normalized(); su = u.cross(t).normalized(); q = r(i / (len(pt) - 1)) if callable(r) else r
        for j in range(lati): a = j / lati * math.tau; vs.append(p + (u * math.cos(a) + su * math.sin(a)) * q)
    for i in range(len(pt) - 1):
        for j in range(lati): a, c = i * lati + j, i * lati + (j + 1) % lati; fs.append((a, c, c + lati, a + lati))
    fs.append(tuple(reversed(range(lati)))); fs.append(tuple((len(pt) - 1) * lati + j for j in range(lati))); return ogg(nome, vs, fs, m)
def curva(P, n=12):
    P = [V(p) for p in P]; Q = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; o = []
    for i in range(len(P) - 1):
        a, b, c, d = Q[i:i + 4]
        for j in range(n + (i == len(P) - 2)): t = j / n; o.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return o
def tornio(nome, prof, m, c=(0, 0, 0), lati=56, R=None):      # un solido di rotazione: profilo (raggio, altezza)
    vs, fs = [], []; R = R or Matrix.Identity(3)
    for r, z in prof:
        for j in range(lati): a = j / lati * math.tau; vs.append(V(c) + R @ V((r * math.cos(a), r * math.sin(a), z)))
    for i in range(len(prof) - 1):
        for j in range(lati): a, b = i * lati + j, i * lati + (j + 1) % lati; fs.append((a, b, b + lati, a + lati))
    return ogg(nome, vs, fs, m, ang=50)
def giro(w, h, r, n=8):                  # un rettangolo coi bordi tondi (x, z)
    o = []
    for (cx, cz), a0 in (((w / 2 - r, h / 2 - r), 0), ((-w / 2 + r, h / 2 - r), 90), ((-w / 2 + r, -h / 2 + r), 180), ((w / 2 - r, -h / 2 + r), 270)):
        for i in range(n + 1): a = math.radians(a0 + 90 * i / n); o.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return o
def pelle(nome, anelli, m, chiudi=(False, False), ang=30):    # anelli: (y, dz, [(x, z)...])
    vs, fs = [], []; n = len(anelli[0][2])
    for y, dz, g in anelli: vs += [V((x, y, SZ + z + dz)) for x, z in g]
    for i in range(len(anelli) - 1):
        for j in range(n): a, b = i * n + j, i * n + (j + 1) % n; fs.append((a, b, b + n, a + n))
    if chiudi[0]: fs.append(tuple(range(n)))
    if chiudi[1]: fs.append(tuple(range((len(anelli) - 1) * n, len(anelli) * n)))
    return ogg(nome, vs, fs, m, ang=ang)
def scritta(t, m, dim, pos, rot, sp=0.0):
    c = bpy.data.curves.new('t', 'FONT'); c.body = t; c.size = dim; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = sp; o = bpy.data.objects.new('t', c); o.data.materials.append(m); o.location = pos; o.rotation_euler = rot; sc.collection.objects.link(o); return o

# ---------------- il monitor
F = SY - .030                            # il filo della mascherina, davanti allo schermo
pelle('mascherina', [(SY + .004, 0, giro(SW, SH, .020)), (SY - .006, 0, giro(SW + .006, SH + .006, .022)), (F + .004, 0, giro(SW + .030, SH + .030, .028)), (F, 0, giro(SW + .036, SH + .036, .030)), (F, -.008, giro(SW + .080, SH + .094, .024)), (F + .005, -.008, giro(SW + .092, SH + .106, .028)), (F + .040, -.008, giro(SW + .094, SH + .108, .028))], PLA)
pelle('fessura', [(F + .040, -.008, giro(SW + .094, SH + .108, .028)), (F + .040, -.008, giro(SW + .084, SH + .098, .026)), (F + .045, -.008, giro(SW + .084, SH + .098, .026)), (F + .045, -.008, giro(SW + .092, SH + .106, .028))], NER)
pelle('guscio', [(F + .045, -.008, giro(SW + .092, SH + .106, .028)), (F + .150, -.008, giro(SW + .088, SH + .100, .032)), (F + .200, -.014, giro(SW + .030, SH + .050, .045)), (F + .330, -.026, giro(SW - .10, SH - .06, .05)), (F + .385, -.030, giro(SW - .13, SH - .09, .05))], PLA, (False, True), 26)
g = Pila()
for i in range(26): g.sc((-.19 + .38 * i / 25, F + .105, SZ + SH / 2 + .0435), (.0055, .075, .004))
g.fai('griglia', NER)
pelle('vetro nero', [(SY + .0042, 0, giro(SW + .002, SH + .002, .020)), (SY + .0042, 0, giro(.01, .01, .004))], BUCO)
fr = Pila(); zb = SZ - SH / 2 - .041
for i in range(4): fr.sc((.105 + i * .024, F - .003, zb), (.015, .008, .0075))
fr.sc((.212, F - .004, zb), (.021, .010, .013)); fr.fai('bottoni', PLS, .0016); Pila().sc((.186, F - .001, zb), (.005, .003, .003)).fai('spia', LED); scritta('liminal.exe', PLS, .0150, (-.185, F - .0006, zb), (math.pi / 2, 0, 0), .0004)
tornio('collo', [(.075, .0), (.078, .012), (.070, .030), (.060, .040)], PLS, (0, F + .15, TAV + .012)); tornio('piede', [(.001, .001), (.125, .001), (.130, .006), (.126, .013), (.085, .018), (.001, .018)], PLA, (0, F + .15, TAV))
# ---------------- la scrivania: assi unite, il bordo consumato
bo = Pila(); y0, y1 = .56, 2.16; n = 9; w = (y1 - y0) / n
for i in range(n): bo.sc((random.uniform(-.004, .004), y0 + w * (i + .5), TAV - .017), (2.7, w - .0016, .034))
bo.fai('piano', LEG, .0022); Pila().sc((0, y1 - .02, TAV - .09), (2.6, .02, .12)).fai('fascia', LEG, .002)
# ---------------- la tastiera
KY, KZ = 1.355, TAV; inc = Matrix.Rotation(math.radians(5.5), 3, 'X'); rk = Matrix.Rotation(math.radians(-1.6), 3, 'Z') @ inc; C0 = V((-.012, KY, KZ + .017))
def kp(x, y, z): return C0 + rk @ V((x, y, z))
Pila().sc(kp(0, 0, 0), (.462, .172, .026), rk).fai('base tastiera', PLA, .006, 4); Pila().sc(kp(0, -.002, .0115), (.440, .144, .006), rk).fai('fondo tasti', NER)
chiari, scuri = Pila(), Pila(); U = .0190
RIGHE = [['Esc', .8, 'F1', 'F2', 'F3', 'F4', .4, 'F5', 'F6', 'F7', 'F8', .4, 'F9', 'F10', 'F11', 'F12', .25, '', '', '', .25, '', '', '', ''], list('\\1234567890\'\u00ec') + [('<-', 2), .25, '', '', '', .25, '', '/', '*', '-'], [('Tab', 1.5)] + list('QWERTYUIOP\u00e8+') + [('', 1.5), .25, '', '', '', .25, '7', '8', '9', '+'], [('Caps', 1.75)] + list('ASDFGHJKL\u00f2\u00e0') + [('Invio', 2.25), 3.5, '4', '5', '6', ''], [('Shift', 2.25)] + list('ZXCVBNM,.-') + [('Shift', 2.75), 1.25, '\u2191', 1.25, '1', '2', '3', ''], [('Ctrl', 1.5), ('', 1.25), ('Alt', 1.25), ('', 6.0), ('Alt', 1.25), ('', 1.25), ('', 1.0), ('Ctrl', 1.5), .25, '\u2190', '\u2193', '\u2192', .25, ('0', 2), '.', '']]
rot = (rk @ Matrix.Identity(3)).to_euler()
for r, riga in enumerate(RIGHE):
    x = -.2155; yy = .062 - r * U - (.006 if r else 0)
    for q in riga:
        if isinstance(q, float): x += q * U; continue
        t, l = q if isinstance(q, tuple) else (q, 1.0); l *= U * .985; pr = .0016 if random.random() < .05 else 0; P = scuri if (l > U * 1.1 and l < U * 5) or r == 0 or t in ('',) else chiari
        if t == '\u00ec' : pass
        P.sc(kp(x + l / 2, yy, .0205 - pr), (l - .0018, U - .0018, .0100), rk, 1 - .0052 / l, .74)
        if t and len(t) < 6: scritta(t, SCR, .0066 if len(t) == 1 else .0040, kp(x + l / 2 - (0 if len(t) > 1 else .0016), yy + .001, .02562 - pr), rot)
        x += l / .985
chiari.fai('tasti', TAS, .0011, 2); scuri.fai('tasti scuri', TAP, .0011, 2)
tubo('filo tastiera', curva([kp(-.10, .086, .004), (-.13, 1.50, TAV + .006), (-.22, 1.60, TAV + .004), (-.20, 1.86, TAV + .004), (-.10, 2.16, TAV + .006), (-.08, 2.20, TAV - .1)]), .0026, GOM)
# ---------------- il mouse
def uovo(nome, c, r, m, rz=0, f=None, n=28, k=18):
    vs, fs = [], []; R = Matrix.Rotation(rz, 3, 'Z')
    for i in range(k + 1):
        th = math.pi * i / k
        for j in range(n):
            a = math.tau * j / n; p = V((math.sin(th) * math.cos(a), math.sin(th) * math.sin(a), math.cos(th))); p = f(p) if f else p; vs.append(V(c) + R @ V((p.x * r[0], p.y * r[1], p.z * r[2])))
    for i in range(k):
        for j in range(n): fs.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    return ogg(nome, vs, fs, m, ang=70)
def topo(p): return V((math.copysign(abs(p.x) ** .72, p.x), math.copysign(abs(p.y) ** .72, p.y), max(p.z, -.05) * (1 - .22 * p.y)))
uovo('mouse', (.300, 1.315, TAV + .003), (.030, .053, .034), PLA, -.14, topo); Pila().sc((.303, 1.352, TAV + .0325), (.0012, .034, .006), Matrix.Rotation(-.14, 3, 'Z') @ Matrix.Rotation(-.30, 3, 'X')).fai('riga', NER); Pila().sc((.300, 1.305, TAV + .0010), (.235, .195, .0024), Matrix.Rotation(-.05, 3, 'Z')).fai('tappetino', GOM, .001, 2)
tubo('filo mouse', curva([(.311, 1.366, TAV + .012), (.325, 1.43, TAV + .004), (.29, 1.52, TAV + .004), (.335, 1.66, TAV + .004), (.25, 1.90, TAV + .004), (.20, 2.17, TAV + .005), (.19, 2.2, TAV - .1)]), .0022, GOM)
# ---------------- il telefono a disco
T0 = V((-.520 if not ALTO else -1.2, 1.625, TAV)); RT = Matrix.Rotation(.42, 3, 'Z')
def t(p): return T0 + RT @ V(p)
vs, fs = [], []; pr = [(.0, .118, .100, 0), (.006, .120, .102, 0), (.022, .112, .094, .002), (.055, .088, .070, .012), (.082, .070, .046, .022), (.096, .062, .036, .026), (.100, .054, .030, .027)]; k = 40
for z, a, b, dy in pr:
    for x, y in giro(2 * a, 2 * b, min(a, b) * .42, 9): vs.append(t((x, y + dy, z)))
k = len(vs) // len(pr)
for i in range(len(pr) - 1):
    for j in range(k): fs.append((i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j))
fs.append(tuple(range((len(pr) - 1) * k, len(pr) * k))); ogg('telefono', vs, fs, BAK, ang=60)
Rd = RT @ Matrix.Rotation(math.radians(38), 3, 'X'); cd = t((0, -.052, .052)); tornio('quadrante', [(.001, .004), (.050, .004), (.054, .001), (.054, -.012)], CAR, cd, R=Rd); disco = tornio('disco', [(.018, .0095), (.019, .011), (.046, .011), (.048, .009), (.048, .006)], CRO, cd, R=Rd); tornio('mozzo', [(.001, .013), (.016, .013), (.018, .011), (.018, .006)], BAK, cd, R=Rd)
for i in range(10): a = math.radians(-20 + i * 29); tornio('foro', [(.0001, .0114), (.0066, .0114), (.0074, .0108)], NER, cd + Rd @ V((math.cos(a) * .0345, math.sin(a) * .0345, 0)), 20, R=Rd)
for sx in (-1, 1): Pila().sc(t((sx * .044, .027, .106)), (.016, .040, .020), RT).fai('forcella', BAK, .004)
hd = [t((x, .027, .128 + .016 * math.cos(x / .105 * 1.57))) for x in np.linspace(-.104, .104, 22)]; tubo('cornetta', hd, lambda u: .0125 + .003 * abs(2 * u - 1), BAK, 18)
for sx in (-1, 1): tornio('capsula', [(.001, -.026), (.026, -.026), (.030, -.020), (.029, -.004), (.020, .010), (.001, .014)], BAK, t((sx * .106, .027, .122)), 32, R=RT @ Matrix.Rotation(sx * -.20, 3, 'Y'))
sp = []; A, B = t((-.118, .03, .108)), t((-.105, -.03, .012))
base = curva([A, A + V((-.055, -.05, -.05)), V((-.700, 1.50, TAV + .012)), V((-.655, 1.43, TAV + .012)), V((-.628, 1.52, TAV + .012)), B], 60)
for i, p in enumerate(base): d = (base[min(i + 1, len(base) - 1)] - base[max(i - 1, 0)]).normalized(); u = d.cross(V((0, 0, 1))).normalized(); w = u.cross(d); a = i * 1.15; sp.append(p + (u * math.cos(a) + w * math.sin(a)) * .0068)
tubo('cordone', sp, .0021, GOM, 8)
# ---------------- il posacenere, la sigaretta accesa
PA = V((.475, 1.400, TAV) if not ALTO else (.152, 1.165, TAV)); tornio('posacenere', [(.001, .0), (.056, .0), (.064, .010), (.068, .030), (.064, .034), (.057, .031), (.050, .012), (.001, .009)], VET, PA); uovo('cenere', PA + V((.006, .004, .010)), (.036, .032, .006), CEN, .4, lambda p: p * (1 + .25 * noise.noise(p * 3)))
def cicca(a, b, r=.0040, accesa=False):
    a, b = V(a), V(b); d = b - a; L = d.length; d.normalize(); tubo('filtro', [a, a + d * .021], r * 1.03, FIL, 16); tubo('sigaretta', [a + d * .021, a + d * (L - .010 if accesa else L)], r, CAR, 16)
    if accesa: tubo('cenere lunga', [a + d * (L - .010 + .0135 * i / 8) + noise.noise_vector(V((i, 0, 0))) * .0005 for i in range(9)], lambda u: r * (.97 - .22 * u), CEN, 14); tubo('brace', [a + d * (L - .0118), a + d * (L - .0096)], r * 1.05, BRA, 16)
cicca(PA + V((-.083, -.036, .0405)), PA + V((-.012, -.004, .0315)), accesa=True); cicca(PA + V((.020, .018, .020)), PA + V((-.008, .026, .014))); cicca(PA + V((.028, -.012, .018)), PA + V((.012, -.030, .015))); cicca(PA + V((-.004, .034, .019)), PA + V((-.026, .016, .014)))
# ---------------- la tazza, i libri, il coniglio di gesso con l'orecchio rotto
TZ = V((.690, 1.560, TAV) if not ALTO else (.330, 1.560, TAV)); tornio('tazza', [(.001, .003), (.034, .003), (.037, .0), (.039, .004), (.0405, .050), (.0415, .092), (.0400, .094), (.0385, .091), (.0375, .010), (.001, .007)], CER, TZ); tornio('caffe', [(.001, .066), (.0383, .066)], NER, TZ); tubo('manico', curva([TZ + V((.036, -.014, .078)), TZ + V((.062, -.026, .076)), TZ + V((.068, -.028, .048)), TZ + V((.052, -.022, .026)), TZ + V((.035, -.014, .022))], 8), lambda u: .0055 - .001 * math.sin(u * math.pi), CER)
zz = TAV
for i, (a, b, h, m, rz) in enumerate([(.172, .245, .034, LIB, .10), (.158, .225, .026, LIR, -.09), (.150, .215, .030, LIB, .20)]):
    R = Matrix.Rotation(rz + 1.35, 3, 'Z'); c = V((.565, 1.900, zz + h / 2)); Pila().sc(c + V((0, 0, h / 2 - .0018)), (a, b, .0036), R).sc(c - V((0, 0, h / 2 - .0018)), (a, b, .0036), R).sc(c + R @ V((-a / 2 + .002, 0, 0)), (.004, b, h), R).fai('copertina', m, .0012, 2); fo = Pila()
    for k in range(9): fo.sc(c + R @ V((.0015 + random.uniform(-.001, .001), 0, -h / 2 + .0036 + (h - .0072) * (k + .5) / 9)), (a - .009 + random.uniform(-.0015, .0015), b - .008, (h - .0072) / 9 * .93), R)
    fo.fai('pagine', CAR); zz += h
CO = V((.555, 1.880, zz) if not ALTO else (.105, F + .085, SZ + SH / 2 + .0455)); mb = bpy.data.metaballs.new('coniglio'); mb.resolution = .006; mb.render_resolution = .0026; mb.threshold = .10; mo = bpy.data.objects.new('coniglio', mb); mo.location = CO; mo.rotation_euler = (0, 0, -.45); mo.scale = (1.12,) * 3; sc.collection.objects.link(mo); mb.materials.append(GES)
def pal(p, r, s=(1, 1, 1), rot=None):
    e = mb.elements.new(type='ELLIPSOID'); e.co = p; e.radius = r; e.size_x, e.size_y, e.size_z = s
    if rot: e.rotation = rot
from mathutils import Euler
# il corpo raccolto, la schiena tonda, il petto, il collo, la testa col muso
pal((0, .016, .030), .040, (.80, 1.05, .86)); pal((0, .030, .030), .036, (.92, .80, .86)); pal((0, -.004, .048), .032, (.74, .78, .90)); pal((0, -.014, .068), .025, (.70, .72, .86))
pal((0, -.024, .086), .026, (.76, .98, .80)); pal((0, -.042, .081), .018, (.72, .86, .70)); pal((0, .062, .024), .013)
for s in (-1, 1): pal((s * .013, -.028, .008), .013, (.60, 1.25, .60)); pal((s * .014, -.018, .026), .013, (.62, .70, 1.3)); pal((s * .025, .018, .022), .024, (.58, 1.10, .90)); pal((s * .024, -.004, .006), .012, (.70, 1.7, .55)); pal((s * .011, -.034, .086), .012, (.7, .9, .8))
# un orecchio dritto, l'altro spezzato a meta'
pal((.011, -.010, .116), .024, (.27, .22, 1.0), Euler((-.20, .16, 0)).to_quaternion()); pal((.016, -.005, .140), .022, (.27, .20, 1.0), Euler((-.16, .20, 0)).to_quaternion()); pal((-.011, -.012, .108), .017, (.36, .28, .90), Euler((-.14, -.20, 0)).to_quaternion())
for s in (-1, 1): uovo('occhio', CO + Matrix.Rotation(-.45, 3, 'Z') @ V((s * .0165, -.0415, .0905)) * 1.12, (.0036, .0036, .0042), BAK, -.45)
# ---------------- i fogli, la matita, il quaderno
def foglio(c, w, h, rz, m, onda=.004, z=.001, seme=0):
    n, k = 22, 30; vs, fs = [], []; R = Matrix.Rotation(rz, 3, 'Z')
    for j in range(k + 1):
        for i in range(n + 1): u, v = i / n - .5, j / k - .5; e = max(0, abs(u) * 2 - .55) + max(0, abs(v) * 2 - .6); vs.append(V((c[0], c[1], TAV + z)) + R @ V((u * w, v * h, 0)) + V((0, 0, onda * e * (.6 + noise.noise(V((u * 3 + seme, v * 3, 0)))) + .0006)))
    for j in range(k):
        for i in range(n): a = j * (n + 1) + i; fs.append((a, a + 1, a + n + 2, a + n + 1))
    return ogg('foglio', vs, fs, m)
def disegno():       # sul foglio di sopra: un corridoio e una porta, a matita (non e' un disegno dell'artista: e' solo un appunto)
    s = M('appunto'); t_ = s.n('TexCoord').outputs['UV']; return CAR
FX, FY = (0, 0) if not ALTO else (.300, -.170)
for i, (x, y, rz, m) in enumerate([(-.415 + FX, 1.300 + FY, .30, CAG), (-.440 + FX, 1.270 + FY, .16, CAR), (-.400 + FX, 1.285 + FY, .22, CAR), (-.425 + FX, 1.262 + FY, .27, CAR)]): foglio((x, y), .21, .297, rz, m, .012 if i == 3 else .005, .0012 * i + .0004, i)
Rf = Matrix.Rotation(.27, 3, 'Z'); cf = V((-.425 + FX, 1.262 + FY, TAV + .0062))
def tratto(a, b, r=.00055):
    pt = [cf + Rf @ (V((a[0], a[1], 0)).lerp(V((b[0], b[1], 0)), i / 10) + noise.noise_vector(V((a[0] * 90 + i * .3, b[1] * 70, 0))) * .0011) for i in range(11)]; tubo('tratto', [V((p.x, p.y, TAV + .0060 + max(0, (abs(p.x - cf.x) + abs(p.y - cf.y) - .13)) * .05)) for p in pt], r, SCR, 5)
for a, b in (((-.075, .10), (-.018, .028)), ((.075, .10), (.018, .028)), ((-.075, -.09), (-.018, -.018)), ((.075, -.09), (.018, -.018)), ((-.018, .028), (.018, .028)), ((-.018, .028), (-.018, -.018)), ((.018, .028), (.018, -.018)), ((-.018, -.018), (.018, -.018)), ((-.052, -.060), (-.052, .035)), ((-.036, -.040), (-.036, .024)), ((-.052, .035), (-.036, .024)), ((.050, -.058), (.050, .040)), ((.034, -.038), (.034, .026)), ((.050, .040), (.034, .026))): tratto(a, b)
for k in range(26): a = k * 2.39996; r = .0085 * (k / 26) ** .5; tratto((math.cos(a) * r, .004 + math.sin(a) * r * 1.3), (math.cos(a + 1.3) * r, .004 + math.sin(a + 1.3) * r * 1.3), .0007)
pa, pb = V((-.300 + FX, 1.165 + FY, TAV + .0098)), V((-.345 + FX, 1.335 + FY, TAV + .0098)); d = (pb - pa).normalized(); tubo('matita', [pa, pa + d * .150], .0037, LIB, 6); tubo('punta', [pa + d * .150, pa + d * .166], lambda u: .0037 * (1 - .8 * u), FIL, 10); tubo('mina', [pa + d * .164, pa + d * .172], lambda u: .0009 * (1 - .7 * u) + .0002, SCR, 8); tubo('ghiera', [pa - d * .010, pa], .0039, OTT, 14); tubo('gomma', [pa - d * .020, pa - d * .010], .0036, LIB, 14)
# ---------------- la lampada, a sinistra: accesa bassa sui fogli
LB = V((-.735, 1.86, TAV) if not ALTO else (-.500, 1.98, TAV)); tornio('base lampada', [(.001, .020), (.060, .019), (.076, .012), (.080, .004), (.080, .0)], BAK, LB); g1, g2 = LB + V((-.040, -.015, .300)), LB + V((.150, -.165, .485))
for q in (-.008, .008): tubo('braccio', [LB + V((q, 0, .018)), g1 + V((q, 0, 0))], .0042, OTT); tubo('braccio', [g1 + V((q, 0, 0)), g2 + V((q, 0, 0))], .0042, OTT)
for p in (g1, g2): uovo('snodo', p, (.015, .010, .013), BAK)
dl = (V((-.44, 1.30, TAV) if not ALTO else (-.10, 1.30, TAV)) - g2).normalized(); Rl = dl.to_track_quat('-Z', 'Y').to_matrix(); tornio('paralume', [(.018, .045), (.026, .040), (.030, .010), (.050, -.040), (.074, -.082), (.076, -.086), (.073, -.084), (.048, -.040), (.027, .008), (.001, .010)], BAK, g2 + dl * .035, R=Rl); uovo('lampadina', g2 + dl * .082, (.021, .021, .026), LAM)
# ---------------- la stanza sventrata: mattoni, intonaco, carta da parati. Il muro e' a 2.55 m
YM = 2.62; ma, inton, vi, fi = Pila(), None, [], []
def orlo(s, z): return .83 + .10 * noise.noise(V((z * 2.1 + s * 7, 1.3, 0))) + .055 * noise.noise(V((z * 7.3, s * 3.1, 0))) + .10 * max(0, z - .15) ** 1.4 - .05 * max(0, -.2 - z)
for s in (-1, 1):
    z, r = -1.2, 0
    while z < 1.35:
        x0 = orlo(s, z) + random.uniform(-.03, .05); k = 0; off = (r % 2) * .125
        x = math.floor((x0 - off) / .25) * .25 + off + .25 * (random.random() < .5) * .5
        while x < 2.4:
            if x > x0 - .13 and not (k == 0 and random.random() < .3): R = Matrix.Rotation(random.uniform(-.05, .05) if k < 1 else 0, 3, 'Z'); ma.sc((s * (x + .12), YM + .09 + random.uniform(-.004, .004), z + .03), (.238, .115, .055), R)
            x += .25; k += 1
        z += .066; r += 1
    # l'intonaco con la carta, che finisce prima dei mattoni; ha uno spessore
    n = 120; prof = [(s * (orlo(s, -1.2 + 2.5 * i / n) + .055 + .045 * noise.noise(V((i * .21, s * 5, 2))) + .02 * noise.noise(V((i * .8, s * 5, 7)))), -1.2 + 2.5 * i / n) for i in range(n + 1)]; b = len(vi)
    for x, z in prof: vi += [V((x, YM, z)), V((s * 2.5, YM, z)), V((x + s * .004, YM + .03, z))]
    for i in range(n): a = b + i * 3; fi += [(a, a + 1, a + 4, a + 3), (a, a + 3, a + 5, a + 2)]
ma.fai('mattoni', MAT, .006, 2); ogg('intonaco', vi, fi, MUR, liscia=False)
for k in range(5): s = -1 if k % 2 else 1; z = [.55, .30, -.05, .72, .12][k]; x = s * (orlo(s, z) + .02); tubo('ferro', curva([(x + s * .12, YM + .09, z), (x, YM + .08, z + .01), (x - s * random.uniform(.06, .16), YM + .04 + random.uniform(-.05, .05), z - random.uniform(.02, .10)), (x - s * random.uniform(.12, .22), YM, z - random.uniform(.10, .24))], 8), .0055, LIB, 8)
tubo('filo', curva([(-1.4, YM - .02, .62), (-.95, YM - .03, .50), (-.80, YM - .02, .34), (-.88, YM - .01, .05), (-.93, YM - .02, -.5)], 10), .006, GOM); tubo('filo2', curva([(-1.4, YM - .02, .70), (-.98, YM - .03, .60), (-.76, YM, .52), (-.70, YM + .02, .22)], 10), .004, GOM)
# briciole, cenere, sassolini sul piano
br, ce = Pila(), Pila()
for k in range(260): x = random.gauss(0, .75); y = random.uniform(1.0, 2.14); d = random.uniform(.0012, .0045) * (1 + (y > 1.95)); (br if k % 3 else ce).sc((x, y, TAV + d * .3), (d, d * random.uniform(.6, 1.4), d * .7), Matrix.Rotation(random.uniform(0, 3), 3, V((random.random(), random.random(), 1)).normalized()))
br.fai('briciole', MAT); ce.fai('cenere2', CEN)

# ---------------- la luce
def area(pos, verso, dx, dy, watt, col, cam=False, spec=True):
    a = bpy.data.lights.new('a', 'AREA'); a.shape = 'RECTANGLE'; a.size, a.size_y = dx, dy; a.energy = watt; a.color = col; o = bpy.data.objects.new('a', a); o.location = pos; o.rotation_euler = (V(verso) - V(pos)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = cam; o.visible_glossy = spec; sc.collection.objects.link(o)
W = bpy.data.worlds.new('w'); sc.world = W; W.use_nodes = True; bg = W.node_tree.nodes['Background']
if COSA == 'luce':
    f = f'{TMP}/vista-largo.png'; f = f if os.path.exists(f) else f'{TMP}/vista-largo-p.png'; im = bpy.data.images.load(f); im.colorspace_settings.name = 'sRGB'; D = 30; LA, SU, GI = 3.9 * 1.10 * UNI * D, 1.05 * 1.10, .62 * 1.10; z1, z0 = ((SU - GIU) * UNI) * D, ((-GI - GIU) * UNI) * D
    me = bpy.data.meshes.new('vista'); me.from_pydata([(-LA / 2, D, z0), (LA / 2, D, z0), (LA / 2, D, z1), (-LA / 2, D, z1)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(); [setattr(uv.data[i], 'uv', q) for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; m = bpy.data.materials.new('v'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = im; em = nt.nodes.new('ShaderNodeEmission'); em.inputs[1].default_value = 3.0; ou = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(tx.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], ou.inputs[0]); me.materials.append(m); o = bpy.data.objects.new('vista', me); o.visible_camera = False; sc.collection.objects.link(o)
    area((0, 9, 5.5), (0, 1.6, 0), 14, 5, 520, (1, .20, .06), spec=False); area((-5, 6, 1.4), (0, 1.5, 0), 4, 4, 150, (1, .26, .07), spec=False); area((6, 7, 2), (.2, 1.6, 0), 4, 4, 190, (1, .22, .05), spec=False)      # il cielo e la lava, dai lati e dall'alto
    area((.4, -.9, 1.6), (0, 1.5, TAV), 2.2, 1.4, 6.5, (1, .62, .46)); area((-1.3, .9, .5), (-1.0, 2.6, .1), .5, .5, 3.2, (1, .42, .20), spec=False); area((1.3, .9, .7), (1.0, 2.6, .1), .5, .5, 3.6, (1, .30, .13), spec=False); bg.inputs[0].default_value = (.35, .06, .03, 1); bg.inputs[1].default_value = .045           # la stanza alle spalle: quasi buio
else:
    area((0, SY - .004, SZ), (0, 0, SZ - .10), SW, SH, 1.55, (1, .74, .60)); bg.inputs[1].default_value = 0
Sx, Dx, Su, Gi = FORMATI[FMT]; LA, AL = Sx + Dx, Su + Gi; cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; co.rotation_euler = (math.pi / 2, 0, 0); cam.clip_start = .02; cam.sensor_width = 36; cam.sensor_fit = 'HORIZONTAL'; cam.lens = 36 / (LA * UNI); cam.shift_y = ((Su - Gi) / 2 - GIU) / LA
cam.dof.use_dof = True; cam.dof.focus_distance = 1.66; cam.dof.aperture_fstop = 9
r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = LARG, round(LARG * AL / LA); r.film_transparent = COSA == 'luce'; c = sc.cycles; c.device = 'CPU'; c.samples = CAMP; c.use_adaptive_sampling = True; c.adaptive_threshold = .015; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 7; c.diffuse_bounces = 3; c.glossy_bounces = 4; c.transmission_bounces = 6; c.sample_clamp_indirect = 3
sc.view_settings.view_transform = 'Filmic' if COSA == 'luce' else 'Standard'; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA' if COSA == 'luce' else 'RGB'; r.image_settings.color_depth = '16'; r.filepath = f'{TMP}/{COSA}-{FMT}{"" if LARG > 1000 else "-p"}.png'
if COSA == 'luce': sc.view_settings.look = 'Medium High Contrast' if 'Medium High Contrast' in [i.identifier for i in type(sc.view_settings).bl_rna.properties['look'].enum_items] else 'None'
if os.environ.get('TAGLIO'):              # per guardare da vicino: x0,x1,y0,y1 fra 0 e 1
    r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = map(float, os.environ['TAGLIO'].split(',')); r.filepath = f'{TMP}/taglio-{FMT}.png'; r.film_transparent = False
print('render', r.resolution_x, r.resolution_y); bpy.ops.render.render(write_still=True)
