"""LA VISTA SULL'INFERNO: quello che si vede oltre la scrivania (liminal/inferno.js). Un lago di lava vero, le rive di basalto,
una citta' affondata, le fabbriche in fondo e il cielo che brucia da sotto. Cycles, tutto fatto col codice.
   python tools/liminal-forgia/vista.py largo|alto <larghezza px> <campioni>     -> <TMP>/vista-<formato>.png
Misure in metri; chi guarda sta a 0,0,0 e guarda verso y. L'inquadratura e' in unita' di «schermo» (la larghezza del monitor
sulla scrivania): FORMATI dice quanto si vede a sinistra, a destra, sopra e sotto il centro del monitor; gli stessi numeri
stanno in scrivania.py e in inferno.js."""
import tempfile, os
import sys, math, random, os
import bpy, numpy as np
from mathutils import Vector as V, noise
FMT, LARG, CAMP = sys.argv[-3], int(sys.argv[-2]), int(sys.argv[-1]); TMP = os.environ.get('LIMINAL_TMP') or os.path.join(tempfile.gettempdir(), 'liminal'); os.makedirs(TMP, exist_ok=True)
FORMATI = {'largo': (1.95, 1.95, 1.05, .62), 'alto': (1.02, 1.02, 1.25, .62)}; MARG = 1.10       # la vista e' un po' piu' larga: si sposta con lo sguardo. Sotto c'e' la scrivania
UNI, GIU = .42 / 1.72, .27                 # una larghezza di schermo vista da 1.72 m; quanto sta l'orizzonte sopra il centro del monitor
random.seed(12); rs = np.random.RandomState(12); LAGO = -15.0
# ---- il rumore, su tanti punti insieme
G = rs.rand(256, 256) * 2 * np.pi; GX, GY = np.cos(G), np.sin(G)
def perlin(x, y):
    i, j = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = x - i, y - j; u, v = fx ** 3 * (fx * (fx * 6 - 15) + 10), fy ** 3 * (fy * (fy * 6 - 15) + 10)
    def g(a, b, p, q): return GX[a & 255, b & 255] * p + GY[a & 255, b & 255] * q
    return (g(i, j, fx, fy) * (1 - u) + g(i + 1, j, fx - 1, fy) * u) * (1 - v) + (g(i, j + 1, fx, fy - 1) * (1 - u) + g(i + 1, j + 1, fx - 1, fy - 1) * u) * v
def fbm(x, y, o=6, g=.5): return sum(perlin(x * 2 ** k + k * 17.3, y * 2 ** k + k * 9.1) * g ** k for k in range(o))
def creste(x, y, o=7):                     # montagne: creste affilate, valli lisce
    s, a, p = 0, .5, 1
    for k in range(o): n = 1 - np.abs(perlin(x * 2 ** k + k * 31.7, y * 2 ** k + k * 13.9)) * 1.9; n = np.clip(n, 0, 1) ** 2; s = s + n * a * p; p = np.clip(n * 1.8, 0, 1); a *= .5
    return s
def liscio(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
VX, VY = 60.0, 720.0                        # il cuore delle fabbriche: li' il cielo e' piu' acceso
VIA = [(-6, 58), (-21, 92), (-35, 124), (-45, 152), (-51, 180), (-55, 210), (-56, 246)]
def via(t): i = min(len(VIA) - 2, int(t)); a, b, c, d = VIA[max(i - 1, 0)], VIA[i], VIA[i + 1], VIA[min(i + 2, len(VIA) - 1)]; u = t - i; return [.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3) for q in (0, 1)]
PV = np.array([via(t) for t in np.linspace(0, len(VIA) - 1.001, 90)])
def distanza(x, y):
    m = np.full(np.shape(x), 1e9)
    for a, b in zip(PV, PV[1:]): dx, dy = b - a; t = np.clip(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); m = np.minimum(m, np.hypot(x - a[0] - t * dx, y - a[1] - t * dy))
    return m
def altezza(x, y):
    wx, wy = x + 26 * fbm(x / 90, y / 90 + 5, 4), y + 26 * fbm(x / 90 + 40, y / 90, 4); r = np.hypot(x, y)
    letto = 26 * np.sin(y / 95 + .4) * liscio(60, 220, y) - 4; largo = 44 + .24 * y + 14 * fbm(y / 60 + 3, x * 0 + 2.2, 3); d = np.abs(x - letto) - largo        # il bacino del lago
    sponda = liscio(-6, 26, d + 11 * fbm(x / 22, y / 22, 5)); monte = creste(wx / 120, wy / 120); h = LAGO - 5 + sponda * (7.5 + 9 * monte) + liscio(14, 110, d) * (4 + 30 * monte ** 1.15) * liscio(60, 330, r)
    lon = liscio(420, 760, y); h = h + lon * (7 + 9 * creste(wx / 210 + 9, wy / 210 + 3))
    h = h + sponda * (2.6 * fbm(x / 9, y / 9, 5) + 1.0 * np.abs(perlin(x / 3.1, y / 3.1)))
    # gli isolotti: scogli neri che escono dalla lava
    iso = np.clip(creste(x / 34 + 3, y / 34 + 8, 5) - .80, 0, 1) * 26 * (1 - sponda) * liscio(48, 90, y); h = h + iso * 1.0 + (iso > 0) * 3.2 * 0
    # la lingua di roccia che attraversa la lava: ci cammina la fila
    dv = distanza(x, y) + 1.1 * fbm(x / 4, y / 4, 4); k = 1 - liscio(1.9, 3.3, dv); h = np.maximum(h, LAGO - 5 + k * 6.6 + 2.6 * np.exp(-((dv - 2.6) / .7) ** 2) * np.clip(perlin(x / 2.3, y / 2.3) + .1, 0, 1) + .22 * fbm(x / 1.4, y / 1.4, 3) * k)
    return h
# ---- il terreno: una rete a ventaglio, fitta uguale dappertutto per chi guarda
A0 = math.atan((FORMATI[FMT][0] + .25) * MARG * UNI) + .03; nc, nr = (1150, 800) if FMT == 'largo' else (700, 900); an = np.linspace(-A0, A0, nc); ra = 20 * (1500 / 20) ** (np.linspace(0, 1, nr) ** 1.0)
AN, RA = np.meshgrid(an, ra); X, Y = np.sin(AN) * RA, np.cos(AN) * RA; H = altezza(X, Y)
# le colate: gocce che scendono dalle crepe dei monti
S = np.zeros_like(H)
def scende(x, y, passi, for_):
    vx = vy = 0
    for k in range(passi):
        e = 1.6; h0, hx, hy = altezza(np.array([x, x + e, x]), np.array([y, y, y + e])); gx, gy = (hx - h0) / e, (hy - h0) / e; vx, vy = vx * .72 - gx * .9 + rs.randn() * .10, vy * .72 - gy * .9 + rs.randn() * .10; n = math.hypot(vx, vy) + 1e-6; x += vx / n * 1.7; y += vy / n * 1.7
        if h0 < LAGO - 1: break
        a = math.atan2(x, y); r = math.hypot(x, y); i = int((a + A0) / (2 * A0) * (nc - 1)); j = int(math.log(max(r, 20.01) / 20) / math.log(1500 / 20) * (nr - 1))
        if 2 < i < nc - 3 and 2 < j < nr - 3: S[j, i] = max(S[j, i], for_ * (1 - .5 * k / passi))
for k in range(10): scende(rs.uniform(-230, -70) if k % 2 else rs.uniform(70, 220), rs.uniform(150, 420), 70, .8)
fy, fx = np.meshgrid(np.fft.fftfreq(nr), np.fft.fftfreq(nc), indexing='ij'); S = np.real(np.fft.ifft2(np.fft.fft2(S) * np.exp(-2 * (np.pi * 1.5) ** 2 * (fx ** 2 + fy ** 2)))); S = np.clip(S / .17, 0, 1) ** .8
MASCH = os.environ.get('MASCHERA')          # invece della foto, la mappa di dove si muove cosa: rosso il lago, verde le colate, blu il cielo
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def oggetto(nome, vs, fs, m, liscia=False):
    me = bpy.data.meshes.new(nome); me.from_pydata(vs, [], fs); me.materials.append(m); me.update()
    if liscia: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new(nome, me); sc.collection.objects.link(o); return o
# ---- i materiali
class Nodi:
    def __init__(s, nome): s.m = bpy.data.materials.new(nome); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.out = s.t.nodes.new('ShaderNodeOutputMaterial')
    def n(s, tipo, ing=None, **k):
        q = s.t.nodes.new('ShaderNode' + tipo)
        for a, b in k.items(): setattr(q, a, b)
        for a, b in (ing or {}).items():
            if isinstance(b, bpy.types.NodeSocket): s.t.links.new(b, q.inputs[a])
            else: q.inputs[a].default_value = b
        return q
    def m_(s, op, a, b=0, c=0): return s.n('Math', {0: a, 1: b, 2: c}, operation=op).outputs[0]
    def rampa(s, fac, punti):
        q = s.n('ValToRGB', {0: fac}); e = q.color_ramp.elements; e[0].position, e[0].color = punti[0][0], (*punti[0][1], 1); e[1].position, e[1].color = punti[-1][0], (*punti[-1][1], 1)
        for p, c in punti[1:-1]: z = e.new(p); z.color = (*c, 1)
        return q.outputs[0]
    def fine(s, sh, neb=1.0):               # la foschia: il lontano prende il colore del fuoco, di piu' vicino alla lava
        cam = s.n('CameraData').outputs['View Distance']; z = s.n('SeparateXYZ', {0: s.n('NewGeometry').outputs['Position']}).outputs[2]; f = s.m_('SUBTRACT', 1, s.m_('EXPONENT', s.m_('MULTIPLY', cam, -neb / 1200)))
        basso = s.n('MapRange', {0: z, 1: 45, 2: LAGO, 3: 0, 4: 1}).outputs[0]; col = s.rampa(basso, [(0, (.050, .010, .007)), (.60, (.15, .025, .010)), (1, (.50, .095, .022))]); em = s.n('Emission', {0: col, 1: 1.0}); fa = s.m_('MULTIPLY', s.m_('MULTIPLY', f, s.m_('ADD', .62, s.m_('MULTIPLY', basso, .38))), s.n('LightPath').outputs['Is Camera Ray'])
        s.t.links.new(s.n('MixShader', {0: fa, 1: sh, 2: em.outputs[0]}).outputs[0], s.out.inputs[0]); return s.m
CALDO = [(0, (.012, .0012, .0004)), (.30, (.30, .012, .002)), (.52, (1.0, .10, .010)), (.74, (1.0, .32, .045)), (1, (1.0, .66, .22))]
def roccia():
    s = Nodi('roccia'); g = s.n('NewGeometry'); p = g.outputs['Position']; no = s.n('TexNoise', {'Vector': p, 'Scale': .55, 'Detail': 12, 'Roughness': .68}); no2 = s.n('TexNoise', {'Vector': p, 'Scale': .06, 'Detail': 8}); vo = s.n('TexVoronoi', {'Vector': p, 'Scale': .42}, feature='DISTANCE_TO_EDGE')
    al = s.m_('ADD', no.outputs[0], s.m_('MULTIPLY', s.n('MapRange', {0: vo.outputs[0], 1: 0, 2: .10, 3: 0, 4: 1}).outputs[0], .22)); b = s.n('Bump', {'Height': al, 'Strength': .9, 'Distance': .9}); nz = s.n('SeparateXYZ', {0: g.outputs['Normal']}).outputs[2]
    cen = s.m_('MULTIPLY', s.n('MapRange', {0: nz, 1: .62, 2: .95}).outputs[0], s.n('MapRange', {0: no2.outputs[0], 1: .42, 2: .62}).outputs[0]); col = s.n('MixRGB', {0: cen, 1: (.017, .0145, .014, 1), 2: (.105, .088, .080, 1)}).outputs[0]
    bs = s.n('BsdfPrincipled', {'Base Color': col, 'Roughness': .78, 'Normal': b.outputs[0]}); at = s.n('Attribute', attribute_name='colata').outputs['Fac']; fi = s.n('TexNoise', {'Vector': p, 'Scale': .35, 'Detail': 6}).outputs[0]
    c = s.m_('MULTIPLY', at, s.m_('ADD', .55, s.m_('MULTIPLY', fi, .75))); em = s.n('Emission', {0: s.rampa(c, CALDO), 1: s.m_('MULTIPLY', s.m_('POWER', c, 1.6), 11)}); return s.fine(s.n('AddShader', {0: bs.outputs[0], 1: em.outputs[0]}).outputs[0])
def lava():
    s = Nodi('lava'); p = s.n('NewGeometry').outputs['Position']; w = s.n('TexNoise', {'Vector': p, 'Scale': .028, 'Detail': 5, 'Roughness': .6}); q = s.n('MixRGB', {0: .72, 1: p, 2: s.n('VectorMath', {0: w.outputs['Color'], 3: 60}, operation='SCALE').outputs[0]}, blend_type='ADD').outputs[0]
    def crepe(sc_, lg): return s.n('MapRange', {0: s.n('TexVoronoi', {'Vector': q, 'Scale': sc_}, feature='DISTANCE_TO_EDGE').outputs[0], 1: 0, 2: lg, 3: 1, 4: 0}).outputs[0]
    a, b, c = crepe(.030, .055), crepe(.095, .060), crepe(.34, .075); flu = s.n('MapRange', {0: s.n('TexNoise', {'Vector': q, 'Scale': .020, 'Detail': 7, 'Roughness': .62}).outputs[0], 1: .50, 2: .66}).outputs[0]
    k = s.m_('MAXIMUM', s.m_('MAXIMUM', s.m_('POWER', a, 1.4), s.m_('MULTIPLY', s.m_('POWER', b, 1.6), .66)), s.m_('MULTIPLY', c, s.m_('ADD', .12, s.m_('MULTIPLY', flu, .45)))); cal = s.m_('ADD', s.m_('MULTIPLY', k, s.m_('ADD', .62, s.m_('MULTIPLY', flu, .45))), s.m_('MULTIPLY', flu, .26))
    cal = s.m_('MULTIPLY', cal, s.m_('ADD', .80, s.m_('MULTIPLY', s.n('TexNoise', {'Vector': q, 'Scale': 1.1, 'Detail': 5}).outputs[0], .42)))
    em = s.n('Emission', {0: s.rampa(cal, CALDO), 1: s.m_('MULTIPLY', s.m_('POWER', cal, 2.0), 9)}); bs = s.n('BsdfPrincipled', {'Base Color': (.012, .010, .010, 1), 'Roughness': .62, 'Specular IOR Level': .30, 'Normal': s.n('Bump', {'Height': s.n('TexNoise', {'Vector': q, 'Scale': 1.4, 'Detail': 8}).outputs[0], 'Strength': .7, 'Distance': .5}).outputs[0]}); return s.fine(s.n('AddShader', {0: bs.outputs[0], 1: em.outputs[0]}).outputs[0], .55)
def piatto(nome, col, ruv=.8, grana=.5, luce=0, neb=1.0):
    s = Nodi(nome); p = s.n('NewGeometry').outputs['Position']; no = s.n('TexNoise', {'Vector': p, 'Scale': .8, 'Detail': 9, 'Roughness': .7}).outputs[0]; c = s.n('MixRGB', {0: s.n('MapRange', {0: no, 1: .35, 2: .65}).outputs[0], 1: (*[a * .35 for a in col], 1), 2: (*col, 1)}).outputs[0]
    b = s.n('BsdfPrincipled', {'Base Color': c, 'Roughness': ruv, 'Normal': s.n('Bump', {'Height': no, 'Strength': grana, 'Distance': .25}).outputs[0]}).outputs[0]
    if luce: b = s.n('Emission', {0: (*col, 1), 1: luce}).outputs[0]
    return s.fine(b, neb)
ROC, LAV, CEM, FER, VIV, NER = roccia(), lava(), piatto('cemento', (.075, .064, .058)), piatto('ferro', (.030, .020, .017), .5), piatto('viva', (1, .30, .07), luce=3.2), piatto('gente', (.010, .007, .007), .9, 0)
idx = np.arange(nr * nc).reshape(nr, nc); F = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4); P = np.stack([X, Y, H], -1).reshape(-1, 3); basso = (H.reshape(-1)[F] < LAGO - 1.5).all(1); F = F[~basso]
t = oggetto('terra', P.tolist(), F.tolist(), ROC, True); at = t.data.attributes.new('colata', 'FLOAT', 'POINT'); at.data.foreach_set('value', S.reshape(-1).astype('f'))
oggetto('lago', [(-900, 10, LAGO), (900, 10, LAGO), (900, 1500, LAGO), (-900, 1500, LAGO)], [(0, 1, 2, 3)], LAV)
# ---- la citta' affondata: scheletri di palazzi, solai e pannelli, mezzi crollati
def scatole(nome, L, m):
    vs, fs = [], []
    for c, d, R in L:
        b = len(vs)
        for i in range(8): vs.append((V(c) + R @ V(((i & 1) - .5, ((i >> 1) & 1) - .5, (i >> 2) - .5)) * 1 if False else V(c) + R @ V((((i & 1) - .5) * d[0], (((i >> 1) & 1) - .5) * d[1], ((i >> 2) - .5) * d[2])))[:])
        fs += [tuple(b + q for q in f) for f in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5))]
    return oggetto(nome, vs, fs, m)
from mathutils import Matrix
cem, fer, viv = [], [], []
def palazzo(x, y, nx, ny, piani, rz, inc, verso):
    R = Matrix.Rotation(inc, 3, V((math.cos(verso), math.sin(verso), 0))) @ Matrix.Rotation(rz, 3, 'Z'); O = V((x, y, LAGO - 5)); B, HP = 3.4, 3.3; cad = random.uniform(-1, 1), random.uniform(-1, 1); q0 = random.uniform(.5, .8)
    def m(p, d, L=cem): L.append((O + R @ V(p), d, R))
    def cima(i, j): u, v = (i / nx * 2 - 1), (j / ny * 2 - 1); return piani * (q0 + (1 - q0) * max(0, min(1, .55 + .5 * (u * cad[0] + v * cad[1]) + .30 * noise.noise(V((x + i * .7, y + j * .7, 0))))))
    for k in range(piani + 1):
        z = k * HP
        for i in range(nx):
            for j in range(ny):
                if cima(i + .5, j + .5) >= k: m(((i + .5 - nx / 2) * B, (j + .5 - ny / 2) * B, z), (B, B, .34))
        for i in range(nx + 1):
            for j in range(ny + 1):
                if cima(i, j) > k + .3 and (i in (0, nx) or j in (0, ny) or (i + j) % 2 == 0): m(((i - nx / 2) * B, (j - ny / 2) * B, z + HP / 2), (.42, .42, HP))
        for lato in range(4):
            n = nx if lato < 2 else ny
            for a in range(n):
                i, j = ((a + .5, 0 if lato == 0 else ny) if lato < 2 else (0 if lato == 2 else nx, a + .5))
                if cima(i, j) <= k + .6 or random.random() < .20 + .35 * (k / piani) ** 2: continue
                px, py = (i - nx / 2) * B, (j - ny / 2) * B; f = lambda u, w, du, dw, L=cem, sp=.16: m((px + (u if lato < 2 else 0), py + (0 if lato < 2 else u), z + w), (du, sp, dw) if lato < 2 else (sp, du, dw), L)
                f(0, .50, B, 1.0); f(0, 2.95, B, .7); f(-B / 2 + .35, 1.75, .7, 1.6); f(B / 2 - .35, 1.75, .7, 1.6)
                if random.random() < .022: f(0, 1.8, B - 1.5, 1.4, viv, .05)
                elif random.random() < .35: f(random.uniform(-.4, .4), 1.8, .07, 1.5, fer)
    for _ in range(14): i, j = random.uniform(0, nx), random.uniform(0, ny); z = cima(i, j) * HP; m(((i - nx / 2) * B, (j - ny / 2) * B, z + random.uniform(.3, 1.8)), (.09, .09, random.uniform(1.5, 4)), fer)
CITTA = [(-52, 236, 6, 4, 9, .3, .06, 1.0), (-84, 262, 5, 5, 11, -.2, .08, 2.6), (-38, 306, 5, 4, 13, .7, .05, .3), (-108, 322, 7, 4, 12, .1, .03, 4.0), (-66, 352, 6, 5, 16, .5, .10, 5.2), (-24, 400, 5, 4, 15, -.5, .06, 3.4), (-132, 410, 7, 5, 17, .2, .02, 1.2), (-92, 446, 8, 4, 15, -.1, .05, .5), (62, 330, 4, 4, 9, .8, .17, 2.9), (-168, 470, 6, 6, 20, .4, .03, 2.0), (-50, 500, 9, 4, 17, .1, .06, 4.4), (14, 470, 5, 5, 19, .3, .03, 1.7), (92, 420, 4, 5, 12, .2, .12, .9)]
for c in CITTA: palazzo(*c)
# i tralicci dell'alta tensione, coi fili che cadono nel lago
def traliccio(x, y, h, rz, inc):
    R = Matrix.Rotation(inc, 3, 'Y') @ Matrix.Rotation(rz, 3, 'Z'); O = V((x, y, LAGO - 3)); pun = []
    def asta(a, b, s=.20):
        a, b = O + R @ V(a), O + R @ V(b); d = b - a; q = d.to_track_quat('Z', 'Y').to_matrix(); fer.append(((a + b) / 2, (s, s, d.length), q))
    w = lambda z: 3.4 * (1 - z / h) ** 1.25 + .55; n = 9; zs = [h * (1 - (1 - i / n) ** 1.35) for i in range(n + 1)]
    for a, b in zip(zs, zs[1:]):
        for q in range(4):
            c, s = [(-1, -1), (1, -1), (1, 1), (-1, 1)][q], [(1, -1), (1, 1), (-1, 1), (-1, -1)][q]; asta((c[0] * w(a), c[1] * w(a), a), (c[0] * w(b), c[1] * w(b), b), .26); asta((c[0] * w(a), c[1] * w(a), a), (s[0] * w(b), s[1] * w(b), b), .13); asta((s[0] * w(a), s[1] * w(a), a), (c[0] * w(b), c[1] * w(b), b), .13); asta((c[0] * w(b), c[1] * w(b), b), (s[0] * w(b), s[1] * w(b), b), .13)
    for z, l in ((h * .70, 7.5), (h * .82, 6), (h * .94, 4.4)):
        for s in (-1, 1): asta((0, 0, z), (s * l, 0, z + .3), .2); asta((0, 0, z + 1.8), (s * l, 0, z + .3), .13); asta((s * l, 0, z + .3), (s * l, 0, z - 1.4), .10); pun.append(O + R @ V((s * l, 0, z - 1.4)))
    return pun
TR = [traliccio(47, 196, 31, .5, -.11), traliccio(98, 300, 33, .5, .05), traliccio(150, 430, 36, .5, -.04)]
for a, b in zip(TR, TR[1:]):
    for p, q in zip(a, b):
        prev = p
        for i in range(1, 25): t_ = i / 24; w = p.lerp(q, t_); w.z -= 13 * 4 * t_ * (1 - t_); d = w - prev; fer.append(((w + prev) / 2, (.07, .07, d.length * 1.01), d.to_track_quat('Z', 'Y').to_matrix())); prev = w
scatole('cemento', cem, CEM); scatole('ferro', fer, FER); scatole('viva', viv, VIV)
# ---- LE FABBRICHE, in lontananza: una skyline sola da un bordo all'altro, dietro ai palazzi. Nessuno ci lavora, e sono tutte accese
fab, spie, tv, tf = [], [], [], []; rf = random.Random(5); PENNACCHI = []
def giro(x, y, prof, n=18):                # un corpo tondo: [raggio, quota]
    b = len(tv)
    for R_, z in prof:
        for i in range(n): a = math.tau * i / n; tv.append((x + R_ * math.cos(a), y + R_ * math.sin(a), LAGO - 4 + z))
    for k in range(len(prof) - 1):
        for i in range(n): tf.append((b + k * n + i, b + k * n + (i + 1) % n, b + (k + 1) * n + (i + 1) % n, b + (k + 1) * n + i))
ID = Matrix.Identity(3)
def blocco(x, y, z, w, d, h, L=fab): L.append((V((x, y, LAGO - 4 + z + h / 2)), (w, d, h), ID))
def lume(x, y, z, a=.9): spie.append((V((x, y, LAGO - 4 + z)), (a, .5, a), ID))
def ciminiera(x, y, h, r, fumo=0):
    h *= .87
    p = [(r * 1.25, 0), (r * 1.18, 3)] + [(r * (1 - .38 * k / 8) , 3 + (h - 3) * k / 8) for k in range(1, 9)]; q = p[-1][0]; giro(x, y, p + [(q * 1.22, h + .1), (q * 1.22, h + 2.2), (q * .8, h + 2.2)])
    for k in (.45, .72): rr = r * (1 - .38 * k); giro(x, y, [(rr, h * k), (rr * 1.16, h * k), (rr * 1.16, h * k + 1.4), (rr, h * k + 1.4)])
    for k in (.72, 1): lume(x, y - r * 1.2, h * k + 2.6, 1.25)
    if fumo: PENNACCHI.append((x, y, h, fumo))
def torre(x, y, h, r): giro(x, y, [(r * (.60 + .40 * abs(1 - k / 10 * 1.32) ** 1.7 / 1), h * k / 10) for k in range(11)] + [(r * .56, h)], 30); [lume(x + r * .62 * math.sin(a), y - r * .66 * math.cos(a), h + .6, .9) for a in (-.7, .2)]
def capannone(x, y, n, w, h):              # il tetto a denti di sega, e una fila di finestroni accesi a meta'
    for i in range(n):
        x0 = x + (i - n / 2) * w; blocco(x0 + w / 2, y, 0, w, 40, h); b = len(tv); tv.extend([(x0, y - 20, LAGO - 4 + h), (x0 + w, y - 20, LAGO - 4 + h), (x0 + .6, y - 20, LAGO - 4 + h + w * .62), (x0, y + 20, LAGO - 4 + h), (x0 + w, y + 20, LAGO - 4 + h), (x0 + .6, y + 20, LAGO - 4 + h + w * .62)]); tf.extend([(b, b + 1, b + 2), (b + 3, b + 5, b + 4), (b + 1, b + 4, b + 5, b + 2), (b, b + 2, b + 5, b + 3)])
        for k in range(3):
            if rf.random() < .55: spie.append((V((x0 + w * (.2 + .3 * k), y - 20.3, LAGO - 4 + h * .62)), (w * .20, .4, h * .20), ID))
def silos(x, y, n, r, h): [giro(x + i * r * 2.08, y, [(r, 0), (r, h), (r * .55, h + r * .5), (.1, h + r * .62)], 16) for i in range(n)]; blocco(x + (n - 1) * r * 1.04, y, h + r * .5, n * r * 2.1, 3, 3)
def intelaiatura(x, y, w, h, piani):       # la raffineria: ferri, piani, tubi, e una lampadina qua e la'
    for i in range(4): blocco(x + (i / 3 - .5) * w, y - 5, 0, 1.0, 1.0, h * rf.uniform(.8, 1.08)); blocco(x + (i / 3 - .5) * w, y + 5, 0, 1.0, 1.0, h)
    for k in range(1, piani + 1): z = h * k / piani * .96; blocco(x, y, z, w + 2, 12, .7); [lume(x + rf.uniform(-.5, .5) * w, y - 6.4, z + 1.8, .8) for _ in range(2)]; giro(x + rf.uniform(-.3, .3) * w, y, [(w * .13, z - h / piani * .8), (w * .13, z - 1)], 12)
def ponte(x0, z0, x1, z1, y): d = V((x1 - x0, 0, z1 - z0)); fab.append((V(((x0 + x1) / 2, y, LAGO - 4 + (z0 + z1) / 2)), (3.2, 3.2, d.length), d.to_track_quat('Z', 'Y').to_matrix())); [blocco(x0 + (x1 - x0) * k, y, 0, 1, 1, z0 + (z1 - z0) * k) for k in (.3, .65)]
# da sinistra a destra: i gruppi si toccano, i vuoti sono pochi. Le ciminiere vanno a canne d'organo
ciminiera(-352, 700, 96, 5, .8); capannone(-318, 690, 5, 13, 22); torre(-262, 760, 84, 34); torre(-206, 790, 84, 34); intelaiatura(-168, 690, 26, 52, 6); ciminiera(-150, 720, 142, 6.2, 1.25)
for i, h in enumerate((104, 112, 120, 128)): ciminiera(-128 + i * 15, 730, h, 4.0, .7 if i % 2 else 0)
capannone(-62, 690, 6, 12, 26); silos(-8, 700, 5, 7, 48); ponte(-46, 30, -10, 54, 696); ciminiera(-22, 750, 118, 5.0, .9); ciminiera(48, 720, 166, 7.0, 1.5); intelaiatura(72, 690, 30, 66, 7); capannone(116, 700, 4, 14, 30)
torre(172, 770, 92, 37); ponte(92, 58, 140, 32, 694); ciminiera(152, 710, 126, 4.6, .8); ciminiera(166, 712, 126, 4.6, 0); ciminiera(180, 714, 126, 4.6, .8); intelaiatura(214, 690, 24, 58, 6); ciminiera(236, 730, 148, 6, 1.2); capannone(276, 700, 5, 13, 24); silos(300, 690, 3, 8, 40); ciminiera(330, 720, 110, 5, .8); torre(372, 770, 88, 35)
for k in range(26): x_ = -370 + k * 30 + rf.uniform(-9, 9); blocco(x_, 740 + rf.uniform(-20, 30), 0, rf.uniform(14, 34), 20, rf.uniform(12, 34)); (rf.random() < .5) and lume(x_, 712, rf.uniform(8, 22), .8)
FAB, SPIE = piatto('fabbrica', (.022, .015, .013), .85, .5, 0, 1.15), piatto('spie', (1, .34, .09), luce=5.0, neb=.35)
scatole('fabbriche', fab, FAB); scatole('spie', spie, SPIE); oggetto('tondi', tv, tf, FAB)
# ---- la fila: gente che cammina sul costone, una dietro l'altra. Piccola, ferma nel passo, nera contro la lava
gv, gf = [], []
def goccia(c, r, n=7, m=5):
    b = len(gv)
    for i in range(m + 1):
        th = math.pi * i / m
        for j in range(n): f = math.tau * j / n; gv.append((c[0] + r[0] * math.sin(th) * math.cos(f), c[1] + r[1] * math.sin(th) * math.sin(f), c[2] + r[2] * math.cos(th)))
    for i in range(m):
        for j in range(n): gf.append((b + i * n + j, b + i * n + (j + 1) % n, b + (i + 1) * n + (j + 1) % n, b + (i + 1) * n + j))
for k in range(46):
    x, y = via(.50 + k * .112 + random.uniform(-.025, .025)); x += random.uniform(-.45, .45); z = float(altezza(np.array([x]), np.array([y]))[0]) - .05; h = random.uniform(.88, 1.08); d = random.uniform(-.06, .16); c = random.choice((0, 0, 1))
    goccia((x + d * .5, y, z + 1.18 * h), (.25, .20, .46 * h)); goccia((x + d, y - .05, z + 1.70 * h - .08 * c), (.125, .14, .16)); goccia((x, y, z + .84 * h), (.22, .19, .30))
    for s in (-1, 1): goccia((x + s * .10, y + s * .16 * math.cos(k), z + .42 * h), (.085, .10, .46 * h), 6, 4); goccia((x + s * .29 + d * .3, y - .10 * c, z + 1.10 * h), (.065, .075, .36), 6, 4)
oggetto('gente', gv, gf, NER, True)
# ---- il cielo: nuvole di fumo accese da sotto, e i pennacchi delle ciminiere
W = bpy.data.worlds.new('cielo'); sc.world = W; W.use_nodes = True
class C(Nodi):
    def __init__(s): s.t = W.node_tree; s.t.nodes.clear(); s.out = s.t.nodes.new('ShaderNodeOutputWorld')
s = C(); d = s.n('TexCoord').outputs['Generated']; q = s.n('SeparateXYZ', {0: d}); el = s.m_('MAXIMUM', q.outputs[2], 0); den = s.m_('ADD', el, .085); u, v = s.m_('DIVIDE', q.outputs[0], den), s.m_('DIVIDE', q.outputs[1], den); pp = s.n('CombineXYZ', {0: s.m_('MULTIPLY', s.n('Math', {0: q.outputs[0], 1: q.outputs[1]}, operation='ARCTAN2').outputs[0], s.m_('SUBTRACT', 6.2, s.m_('MULTIPLY', el, 6))), 1: s.m_('MULTIPLY', s.m_('POWER', el, .62), 7.5), 2: 1.7}).outputs[0]
no = s.n('TexNoise', {'Vector': pp, 'Scale': 1.05, 'Detail': 14, 'Roughness': .64, 'Distortion': .18}).outputs[0]; no2 = s.n('TexNoise', {'Vector': s.n('VectorMath', {0: pp, 1: (.05, -.13, .04)}).outputs[0], 'Scale': 1.05, 'Detail': 14, 'Roughness': .64, 'Distortion': .18}).outputs[0]
rilievo = s.n('MapRange', {0: s.m_('SUBTRACT', no, no2), 1: -.085, 2: .115}).outputs[0]; dens = s.n('MapRange', {0: no, 1: .34, 2: .66}).outputs[0]
az = s.n('Math', {0: q.outputs[0], 1: q.outputs[1]}, operation='ARCTAN2').outputs[0]; az0 = math.atan2(VX, VY); turb = s.n('TexNoise', {'Vector': s.n('CombineXYZ', {0: s.m_('MULTIPLY', az, 9), 1: s.m_('MULTIPLY', el, 7), 2: 3}).outputs[0], 'Scale': 1.5, 'Detail': 12, 'Roughness': .62, 'Distortion': .5}).outputs[0]
pen = 0
for x_, y_, h_, f_ in PENNACCHI:              # uno per ciminiera, piegati tutti dallo stesso vento: nasce stretto dalla bocca, si allarga e si disfa
    e0 = (h_ + LAGO) / math.hypot(x_, y_); su = s.m_('MAXIMUM', s.m_('SUBTRACT', el, e0), 0); cen = s.m_('ADD', math.atan2(x_, y_), s.m_('MULTIPLY', s.m_('POWER', su, .72), -.62)); lar = s.m_('ADD', .0055 * f_, s.m_('MULTIPLY', su, .30 * f_)); dist = s.m_('DIVIDE', s.m_('ABSOLUTE', s.m_('SUBTRACT', az, cen)), lar)
    pe = s.n('MapRange', {0: s.m_('ADD', dist, s.m_('MULTIPLY', s.m_('SUBTRACT', turb, .5), 2.4)), 1: 1.10, 2: .45}, interpolation_type='SMOOTHSTEP').outputs[0]
    pe = s.m_('MULTIPLY', pe, s.m_('MULTIPLY', s.n('MapRange', {0: el, 1: e0 - .002, 2: e0 + .004}).outputs[0], s.n('MapRange', {0: su, 1: .10 * f_, 2: .42 * f_, 3: 1, 4: 0}).outputs[0])); pen = s.m_('MAXIMUM', pen, pe) if pen else pe
brace = s.m_('EXPONENT', s.m_('MULTIPLY', el, -5.2)); vic = s.m_('EXPONENT', s.m_('MULTIPLY', s.m_('POWER', s.m_('MULTIPLY', s.m_('SUBTRACT', az, az0), 1.7), 2), -1)); lum = s.m_('MULTIPLY', brace, s.m_('ADD', .42, s.m_('MULTIPLY', vic, .85)))
ch = s.m_('MULTIPLY', lum, s.m_('ADD', .10, s.m_('MULTIPLY', s.m_('POWER', rilievo, 1.7), 1.05))); ch = s.m_('ADD', ch, s.m_('MULTIPLY', s.m_('MULTIPLY', s.m_('SUBTRACT', 1, dens), brace), .30))
cielo = s.rampa(ch, [(0, (.0045, .0022, .0022)), (.16, (.045, .0085, .006)), (.38, (.24, .032, .012)), (.66, (.80, .16, .034)), (1, (1.0, .46, .13))])
fum = s.m_('MULTIPLY', s.m_('EXPONENT', s.m_('MULTIPLY', el, -11)), s.n('MapRange', {0: turb, 1: .40, 2: .66}).outputs[0]); fumo = s.rampa(s.m_('ADD', fum, s.m_('MULTIPLY', s.n('MapRange', {0: turb, 1: .45, 2: .70}).outputs[0], .13)), [(0, (.007, .0038, .0036)), (.22, (.060, .012, .008)), (.55, (.50, .075, .018)), (1, (1.0, .42, .10))])
col = s.n('MixRGB', {0: s.m_('MULTIPLY', pen, .93), 1: cielo, 2: fumo}).outputs[0]; s.t.links.new(s.n('Background', {0: col, 1: 1.0}).outputs[0], s.out.inputs[0])
# ---- le luci che aiutano, e la macchina fotografica
for x, y, z, e, r in ((-10, 130, LAGO + 14, 2.2e4, 18), (-60, 205, LAGO + 12, 5e4, 24), (-90, 380, LAGO + 14, 3e5, 40), (90, 260, LAGO + 10, 1.0e5, 30), (VX - 150, VY - 150, LAGO + 30, 5e5, 50), (VX + 130, VY - 130, LAGO + 30, 5e5, 50)):
    l = bpy.data.lights.new('l', 'POINT'); l.energy = e; l.color = (1, .20, .045); l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = (x, y, z); sc.collection.objects.link(o)
Sx, Dx, Su, Gi = FORMATI[FMT]; LA, AL = (Sx + Dx) * MARG, (Su + Gi) * MARG; cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; co.rotation_euler = (math.pi / 2, 0, 0); cam.clip_end = 5000; cam.sensor_width = 36
W_, H_ = LARG, round(LARG * AL / LA); cam.sensor_fit = 'HORIZONTAL'; cam.lens = 36 / (LA * UNI); cam.shift_y = (((Su - Gi) / 2) * MARG - GIU) / LA                        # l'orizzonte sta GIU sopra il centro del monitor
r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = W_, H_; r.film_transparent = False; c = sc.cycles; c.device = 'CPU'; c.samples = CAMP; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 4; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.sample_clamp_indirect = 3; c.sample_clamp_direct = 40
sc.view_settings.view_transform = 'Filmic' if 'Filmic' in [i.identifier for i in type(sc.view_settings).bl_rna.properties['view_transform'].enum_items] else 'Standard'; sc.view_settings.look = 'None'; r.image_settings.file_format = 'PNG'; r.image_settings.color_depth = '16'; r.filepath = f'{TMP}/vista-{FMT}{"" if LARG > 1000 else "-p"}.png'
if MASCH:
    for m in bpy.data.materials:
        nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); u_ = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], u_.inputs[0]); e.inputs[0].default_value = (1, 0, 0, 1) if m.name == 'lava' else (0, 1, 0, 1) if m.name == 'spie' else (0, 0, 0, 1)
        if m.name == 'roccia': a_ = nt.nodes.new('ShaderNodeAttribute'); a_.attribute_name = 'colata'; k_ = nt.nodes.new('ShaderNodeCombineColor'); nt.links.new(a_.outputs['Fac'], k_.inputs[1]); nt.links.new(k_.outputs[0], e.inputs[0])
    W.node_tree.nodes.clear(); b_ = W.node_tree.nodes.new('ShaderNodeBackground'); b_.inputs[0].default_value = (0, 0, 1, 1); W.node_tree.links.new(b_.outputs[0], W.node_tree.nodes.new('ShaderNodeOutputWorld').inputs[0])
    for o in list(sc.objects):
        if o.type == 'LIGHT': bpy.data.objects.remove(o)
    c.samples = 12; c.max_bounces = 0; c.use_denoising = False; sc.view_settings.view_transform = 'Raw'; r.image_settings.color_depth = '8'; r.filepath = f'{TMP}/maschera-{FMT}.png'
print('terreno', len(P), 'scatole', len(cem) + len(fer), W_, H_); bpy.ops.render.render(write_still=True)
