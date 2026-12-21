"""LE PILE: cumuli enormi di denti da latte e lampadine bruciate contro i muri dell'hangar.
Uso: blender -b -P pile.py [-- --foto]

Qui si modellano i pezzi (tre denti da latte, puliti o con la radice sporca di sangue; le
lampadine a incandescenza: intera, annerita, rotta, spaccata, a globo, le schegge, e quella
ancora accesa) e si ammucchiano: ogni cumulo è un nucleo scuro (il fondo del mucchio, che si
vede negli spazi) coperto di pezzi messi uno per uno sulla sua superficie, più quelli rotolati
per terra intorno.

Escono:
  hangar/pile.glb  i pezzi (un nodo vuoto 'v_<nome>' per pezzo, coi figli uno per materiale)
                   e i nuclei dei cumuli ('pile_mucchio')
  hangar/pile.json dove sta ogni pezzo (coordinate di three.js, metri, rispetto all'hangar):
                   per ogni pezzo [x, y, z, qx, qy, qz, qw, scala, ombra, strato] ripetuto;
                   strato 1 = in superficie, 0 = più dentro (il telefono li salta)
hangar.js ne fa degli InstancedMesh: un disegno per pezzo e materiale.
I colori stanno nei vertici (avorio, radice, sangue, fumo, ottone...): i materiali li fa three.js."""
import sys, os, math, random, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comune import *
from mathutils import Vector, Matrix, Quaternion, noise
import numpy as np

random.seed(31); np.random.seed(31)
azzera()
FOTO = '--foto' in sys.argv
R = random.random
TAU = 2 * math.pi


# ---------------------------------------------------------------- materiali (per l'anteprima: il colore viene dai vertici)
def mat_vc(nome, metallo=0.0, ruvido=0.4, alfa=None, emissione=None, forza=1.0, colore=(1, 1, 1)):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Col'
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
    mix.inputs['A'].default_value = (*colore, 1)
    nt.links.new(at.outputs['Color'], mix.inputs['B']); nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
    b.inputs['Metallic'].default_value = metallo; b.inputs['Roughness'].default_value = ruvido
    if alfa is not None:
        b.inputs['Alpha'].default_value = alfa
        if 'Transmission Weight' in b.inputs: b.inputs['Transmission Weight'].default_value = 0.6
    if emissione:
        b.inputs['Emission Color'].default_value = (*emissione, 1); b.inputs['Emission Strength'].default_value = forza
    return m


M = dict(
    dente=mat_vc('dente', 0.0, 0.32),
    vetro=mat_vc('vetro_lampadina', 0.0, 0.04, alfa=0.3),
    base=mat_vc('base_lampadina', 0.85, 0.38),
    filamento=mat_vc('filamento', 0.6, 0.5),
    acceso=mat_vc('filamento_acceso', 0.0, 0.5, emissione=(1.0, 0.5, 0.16), forza=40),
    vetro_acceso=mat_vc('vetro_acceso', 0.0, 0.05, alfa=0.45, emissione=(1.0, 0.62, 0.3), forza=2.0),
    mucchio=mat_vc('mucchio', 0.1, 0.85),
)


def colora(ob, fn):
    """colore per vertice: fn(posizione) -> (r, g, b) lineare"""
    me = ob.data
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for v in me.vertices:
        c = fn(v.co)
        ca.data[v.index].color = (c[0], c[1], c[2], 1.0)
    me.color_attributes.active_color = ca
    return ob


def decima(ob, tri):
    t = conta_triangoli([ob])
    if t > tri:
        m = ob.modifiers.new('dec', 'DECIMATE'); m.ratio = tri / t; applica(ob)
    for p in ob.data.polygons: p.use_smooth = True
    return ob


def mesh_da(nome, verts, facce, mat):
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(v) for v in verts], [], facce); me.update()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(nome, me); collega(ob); ob.data.materials.append(mat)
    return ob


def loft(nome, anelli, mat, punta_sotto, punta_sopra):
    """una superficie chiusa da anelli di punti (tutti con lo stesso numero di punti), chiusa sotto e sopra da due punte"""
    n = len(anelli[0]); V = [punta_sotto]; F = []
    for a in anelli: V += a
    V.append(punta_sopra); top = len(V) - 1
    for j in range(n): F.append((0, 1 + (j + 1) % n, 1 + j))
    for i in range(len(anelli) - 1):
        for j in range(n):
            a, b = 1 + i * n + j, 1 + i * n + (j + 1) % n
            F.append((a, b, b + n, a + n))
    base = 1 + (len(anelli) - 1) * n
    for j in range(n): F.append((base + j, base + (j + 1) % n, top))
    return mesh_da(nome, V, F, mat)


def anello(z, w, d, n=14, esp=2.6, ox=0.0, oy=0.0, fn=None):
    pts = []
    for j in range(n):
        a = TAU * j / n; c, s = math.cos(a), math.sin(a)
        x = w / 2 * math.copysign(abs(c) ** (2 / esp), c); y = d / 2 * math.copysign(abs(s) ** (2 / esp), s)
        zz = z + (fn(x, y) if fn else 0)
        pts.append(Vector((x + ox, y + oy, zz)))
    return pts


# ================================================================ I DENTI DA LATTE (alti ~1, poi scalati a ALTO_DENTE)
ALTO_DENTE = 0.3   # giganti: un dente da latte vero è 1,5 cm, qui 30 (in un mucchio di 4 metri devono leggersi)
CERVICE = {'incisivo': 0.36, 'canino': 0.38, 'molare': 0.4}


def dente_incisivo():
    R_ = [(0.0, 0.05, 0.05, 0), (0.07, 0.13, 0.11, 0), (0.17, 0.19, 0.16, 0), (0.28, 0.23, 0.19, 0), (0.36, 0.26, 0.21, 0.005),
          (0.45, 0.32, 0.23, 0.012), (0.57, 0.38, 0.22, 0.02), (0.7, 0.41, 0.19, 0.025), (0.81, 0.42, 0.14, 0.024), (0.9, 0.41, 0.085, 0.02), (0.955, 0.39, 0.05, 0.016)]
    an = [anello(z, w, d, 14, 2.4 if z < 0.4 else 3.2, oy=oy, fn=(lambda x, y: -0.02 * (x / 0.2) ** 2) if z > 0.9 else None) for z, w, d, oy in R_]
    return loft('incisivo', an, M['dente'], Vector((0, 0, -0.015)), Vector((0, 0.014, 0.975)))


def dente_canino():
    R_ = [(0.0, 0.05, 0.05, 0), (0.08, 0.13, 0.12, 0), (0.2, 0.19, 0.17, 0), (0.31, 0.23, 0.21, 0), (0.38, 0.25, 0.23, 0.005),
          (0.48, 0.31, 0.26, 0.01), (0.6, 0.33, 0.25, 0.012), (0.72, 0.29, 0.21, 0.012), (0.83, 0.2, 0.15, 0.01), (0.92, 0.1, 0.08, 0.006)]
    an = [anello(z, w, d, 14, 2.3, oy=oy) for z, w, d, oy in R_]
    return loft('canino', an, M['dente'], Vector((0, 0, -0.015)), Vector((0, 0.004, 1.0)))


def dente_molare():
    cusp = [(0.1, 0.08), (-0.1, 0.08), (0.1, -0.08), (-0.1, -0.09)]
    def rilievo(x, y):
        return 0.07 * max(math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / 0.006) for cx, cy in cusp) - 0.03
    R_ = [(0.4, 0.44, 0.4), (0.47, 0.5, 0.45), (0.58, 0.54, 0.48), (0.69, 0.54, 0.48), (0.77, 0.5, 0.45)]
    an = [anello(z, w, d, 16, 3.0) for z, w, d in R_]
    for k in (0.8, 0.55, 0.3):   # il tetto: le cuspidi
        an.append([Vector((p.x * k, p.y * k, 0.8 + rilievo(p.x * k, p.y * k))) for p in anello(0.0, 0.5, 0.45, 16, 3.0)])
    corona = loft('molare', an, M['dente'], Vector((0, 0, 0.38)), Vector((0, 0, 0.77)))
    radici = []
    for (x, y, dx, dy) in [(0.12, 0.1, 0.07, 0.04), (-0.12, 0.1, -0.07, 0.05), (0.0, -0.11, 0.0, -0.08)]:
        r = tubo('radice', [(x * 0.8, y * 0.8, 0.45), (x + dx * 0.4, y + dy * 0.4, 0.26), (x + dx, y + dy, 0.06)], 0.06, M['dente'], 6, 3, rastremato=[1.0, 0.75, 0.25])
        radici.append(r)
    return unisci('molare', [corona] + radici)


def colore_dente(tipo, sangue, seed):
    cz = CERVICE[tipo]
    def fn(co):
        z = co.z; n = noise.noise(co * 9 + Vector((seed, 0, 0)))
        if z > cz + 0.04:   # lo smalto: avorio, il bordo un po' trasparente (grigio-azzurro)
            c = Vector((0.74, 0.68, 0.55)) * (1 + 0.06 * n)
            if tipo == 'incisivo' and z > 0.88: c = c.lerp(Vector((0.6, 0.62, 0.62)), min(1, (z - 0.88) / 0.08))
            if seed % 3 == 0 and noise.noise(co * 14 + Vector((0, seed, 0))) > 0.55: c = Vector((0.22, 0.15, 0.08))   # una carie
        elif z > cz - 0.03:   # il colletto
            c = Vector((0.78, 0.68, 0.48))
        else:                 # la radice: giallastra, più scura in punta
            k = max(0.0, min(1.0, z / cz)); c = Vector((0.5, 0.36, 0.24)).lerp(Vector((0.74, 0.62, 0.46)), k) * (1 + 0.08 * n)
        if sangue:            # sangue secco sulla radice e sul colletto
            s = (cz + 0.06 - z) / (cz + 0.06) + 0.45 * noise.noise(co * 7 + Vector((seed, seed, 0)))
            if s > 0.35: c = c.lerp(Vector((0.24, 0.025, 0.018)), min(1.0, (s - 0.35) * 2.2))
        return c
    return fn


def finisci_dente(ob, nome, tipo, sangue, seed):
    suddividi(ob, 1); decima(ob, 112 if tipo != 'molare' else 150)
    colora(ob, colore_dente(tipo, sangue, seed))
    ob.scale = (ALTO_DENTE,) * 3; fissa(ob)
    ob.location.z -= 0.0
    ob.name = ob.data.name = nome
    return ob


# ================================================================ LE LAMPADINE (lunghe 1, poi scalate a ALTO_LAMPADINA)
ALTO_LAMPADINA = 0.36
PROFILO_A = [(0.27, 0.105), (0.33, 0.115), (0.41, 0.16), (0.5, 0.23), (0.6, 0.285), (0.7, 0.3), (0.8, 0.282), (0.88, 0.235), (0.94, 0.16), (0.98, 0.075), (1.0, 0.004)]
PROFILO_G = [(0.27, 0.105), (0.32, 0.14)] + [(0.62 - 0.37 * math.cos(a), 0.37 * math.sin(a) + 0.004) for a in np.linspace(0.62, math.pi, 9)]


def r_profilo(prof, z):
    for (z0, r0), (z1, r1) in zip(prof, prof[1:]):
        if z0 <= z <= z1: return r0 + (r1 - r0) * (z - z0) / max(1e-6, z1 - z0)
    return prof[-1][1] if z > prof[-1][0] else prof[0][1]


def vetro(nome, prof, n=10, taglio=None, nr=6):
    """il bulbo; taglio(j) -> altezza del bordo rotto per la colonna j (None: intero)"""
    z0 = prof[0][0]; z1 = prof[-1][0]
    V, F = [], []
    for i in range(nr + 1):
        for j in range(n):
            a = TAU * j / n
            zt = z1 if taglio is None else taglio(j)
            z = z0 + (zt - z0) * i / nr
            r = r_profilo(prof, z)
            V.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    for i in range(nr):
        for j in range(n):
            a, b = i * n + j, i * n + (j + 1) % n
            F.append((a, b, b + n, a + n))
    if taglio is None: V.append(Vector((0, 0, z1))); F += [(nr * n + j, nr * n + (j + 1) % n, len(V) - 1) for j in range(n)]
    # il gambo di vetro dentro, che tiene i fili
    ob = mesh_da(nome, V, F, M['vetro'])
    st = cilindro('gambo', 0.045, 0.26, (0, 0, 0.4), mat=M['vetro'], lati=6, r2=0.02)
    return unisci(nome, [ob, st])


def attacco(nome, ottone=False, ruggine=0.0):
    """l'attacco a vite (E27), il colletto, l'isolante nero e il contatto"""
    prof = [(0.0, 0.06), (0.03, 0.11)]
    for k in range(3):
        z = 0.05 + k * 0.075; prof += [(z, 0.124), (z + 0.027, 0.138)]
    prof += [(0.27, 0.125), (0.28, 0.142), (0.3, 0.11)]
    V, F, n = [], [], 8
    for z, r in prof:
        for j in range(n): a = TAU * j / n; V.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    for i in range(len(prof) - 1):
        for j in range(n):
            a, b = i * n + j, i * n + (j + 1) % n
            F.append((a, b, b + n, a + n))
    V.append(Vector((0, 0, -0.012))); F += [((j + 1) % n, j, len(V) - 1) for j in range(n)]
    ob = mesh_da(nome, V, F, M['base'])
    metallo = Vector((0.72, 0.5, 0.24)) if ottone else Vector((0.74, 0.74, 0.73))
    def fn(co):
        if co.z < 0.03: return (0.02, 0.02, 0.022) if co.z > -0.005 else (0.6, 0.6, 0.58)   # isolante nero, stagno
        c = metallo * (1 + 0.06 * noise.noise(co * 20))
        if ruggine and noise.noise(co * 11 + Vector((3, 1, 0))) > 0.5 - ruggine: c = Vector((0.3, 0.16, 0.08))
        return c
    for p in ob.data.polygons: p.use_smooth = True
    return colora(ob, fn)


def filo(nome, punti, r=0.007, lati=3, mat=None):
    """un filo sottile (pochi triangoli): un tubo a sezione triangolare lungo una spezzata"""
    V, F = [], []
    pts = [Vector(p) for p in punti]
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        u = t.orthogonal().normalized(); w = t.cross(u)
        for k in range(lati):
            a = TAU * k / lati; V.append(p + (u * math.cos(a) + w * math.sin(a)) * r)
    for i in range(len(pts) - 1):
        for k in range(lati):
            a, b = i * lati + k, i * lati + (k + 1) % lati
            F.append((a, b, b + lati, a + lati))
    return mesh_da(nome, V, F, mat or M['filamento'])


def spirale(a, b, alto, giri=6, rr=0.022, n=16):
    """il filamento: un arco da a a b che sale a `alto`, avvolto a spirale"""
    a, b = Vector(a), Vector(b); pts = []
    for i in range(n + 1):
        t = i / n; c = a.lerp(b, t); c.z += math.sin(math.pi * t) * (alto - a.z)
        tg = (b - a).normalized(); u = Vector((0, 1, 0)); w = tg.cross(u)
        ang = TAU * giri * t; pts.append(c + (u * math.cos(ang) + w * math.sin(ang)) * rr)
    return pts


def lampadina(nome, prof=PROFILO_A, taglio=None, fum=0.0, ottone=False, ruggine=0.0, fil='intero', accesa=False):
    pezzi = []
    g = vetro(nome + '_vetro', prof, taglio=taglio)
    alto_vetro = max(v.co.z for v in g.data.vertices)
    def cv(co):
        c = Vector((0.95, 0.93, 0.88))
        if fum: c = c.lerp(Vector((0.16, 0.13, 0.1)), max(0.0, min(1.0, (co.z - 0.55) / 0.35 * fum + 0.25 * fum * noise.noise(co * 6))))
        return c
    colora(g, cv)
    if accesa: g.data.materials[0] = M['vetro_acceso']
    pezzi.append(g)
    pezzi.append(attacco(nome + '_attacco', ottone, ruggine))
    # i due reofori e il filamento
    fm = M['acceso'] if accesa else M['filamento']
    fili = []
    if fil in ('intero', 'rotto'):
        fili.append(filo('reoforo', [(-0.03, 0, 0.5), (-0.07, 0, 0.6), (-0.09, 0, 0.7)], 0.006, 3, fm))
        fili.append(filo('reoforo', [(0.03, 0, 0.5), (0.07, 0, 0.6), (0.09, 0, 0.7)] if fil == 'intero' else [(0.03, 0, 0.5), (0.1, 0.03, 0.56), (0.16, 0.08, 0.55)], 0.006, 3, fm))
        sp = spirale((-0.09, 0, 0.7), (0.09, 0, 0.7), 0.76)
        if fil == 'rotto': sp = sp[:len(sp) // 2 - 3] + [sp[len(sp) // 2 - 3] + Vector((0.0, 0.02, -0.06))]
        fili.append(filo('filamento', sp, 0.008, 3, fm))
        fili.append(filo('supporto', [(0, 0, 0.53), (0, 0, 0.66), (0, 0, 0.745)], 0.004, 3, fm))
    elif fil == 'storto':
        fili.append(filo('reoforo', [(-0.03, 0, 0.45), (-0.05, 0.04, 0.5), (-0.02, 0.1, 0.52)], 0.006, 3, fm))
    if fili:
        f = unisci(nome + '_filo', fili)
        colora(f, lambda co: (0.35, 0.33, 0.3) if not accesa else (1, 1, 1))
        pezzi.append(f)
    for p in pezzi:
        p.scale = (ALTO_LAMPADINA,) * 3; fissa(p)
    return pezzi


def scheggia():
    """una scheggia di vetro curva: un triangolo sulla sfera del bulbo"""
    V, F = [], []
    pts = [(0, 0), (1, 0), (0.35, 0.9)]
    n = 3
    for i in range(n + 1):
        for j in range(n + 1 - i):
            u, v = i / n, j / n; x = u * pts[1][0] + v * pts[2][0]; y = u * pts[1][1] + v * pts[2][1]
            x += (R() - 0.5) * 0.08 if 0 < i < n else 0
            z = 0.12 * (x - 0.45) ** 2 + 0.12 * (y - 0.3) ** 2
            V.append(Vector((x * 0.12, y * 0.12, -z * 0.12)))
    idx = {}; k = 0
    for i in range(n + 1):
        for j in range(n + 1 - i): idx[i, j] = k; k += 1
    for i in range(n):
        for j in range(n - i):
            F.append((idx[i, j], idx[i + 1, j], idx[i, j + 1]))
            if j < n - i - 1: F.append((idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    ob = mesh_da('scheggia', V, F, M['vetro'])
    return colora(ob, lambda co: (0.92, 0.9, 0.85))


def jag(base, ampiezza, seed):
    rr = random.Random(seed)
    alt = [base + (ampiezza if j % 2 else -ampiezza * 0.6) * (0.5 + rr.random()) for j in range(14)]
    return lambda j: alt[j]


# ---------------------------------------------------------------- i prototipi
VARIANTI = {}   # nome -> (vuoto, [figli], raggio, tipo)


def prototipo(nome, pezzi, raggio, tipo):
    v = bpy.data.objects.new('v_' + nome, None); collega(v)
    for p in pezzi:
        p.name = p.data.name = nome + '_' + p.data.materials[0].name
        p.parent = v
    VARIANTI[nome] = (v, pezzi, raggio, tipo)


for tipo, fn in (('incisivo', dente_incisivo), ('canino', dente_canino), ('molare', dente_molare)):
    for sangue in (False, True):
        ob = fn(); nome = 'dente_' + tipo + ('_sangue' if sangue else '')
        finisci_dente(ob, nome, tipo, sangue, 3 if sangue else 1)
        prototipo(nome, [ob], ALTO_DENTE * (0.32 if tipo == 'molare' else 0.26), 'dente')

prototipo('lampadina', lampadina('lampadina'), ALTO_LAMPADINA * 0.4, 'lampadina')
prototipo('lampadina_fume', lampadina('lampadina_fume', fum=1.0, ottone=True), ALTO_LAMPADINA * 0.4, 'lampadina')
prototipo('lampadina_rotta', lampadina('lampadina_rotta', taglio=jag(0.66, 0.12, 4), fil='rotto', ruggine=0.25), ALTO_LAMPADINA * 0.4, 'lampadina')
prototipo('lampadina_spaccata', lampadina('lampadina_spaccata', taglio=jag(0.4, 0.09, 9), fil='storto', ottone=True, ruggine=0.4), ALTO_LAMPADINA * 0.3, 'lampadina')
prototipo('lampadina_globo', lampadina('lampadina_globo', prof=PROFILO_G, fum=0.45), ALTO_LAMPADINA * 0.45, 'lampadina')
prototipo('scheggia', [scheggia()], 0.05, 'scheggia')
prototipo('lampadina_accesa', lampadina('lampadina_accesa', accesa=True), ALTO_LAMPADINA * 0.4, 'accesa')
for nome, (v, pz, r_, t_) in VARIANTI.items():
    print('pezzo', nome, conta_triangoli(pz), 'triangoli')

# ================================================================ I CUMULI (in coordinate di three.js: x, y su, z verso chi entra)
C = Matrix.Rotation(-math.pi / 2, 3, 'X')   # da Blender a three.js
def B(x, y, z): return Vector((x, -z, y))
# cx, cz, rx, rz, alto, quante lampadine (0-1)
PILE = [
    (-9.0, -11.0, 2.7, 2.2, 3.6, 0.3), (9.0, -11.0, 2.6, 2.2, 3.3, 0.45),
    (-9.0, -19.0, 2.8, 2.2, 4.1, 0.2), (9.0, -19.0, 2.7, 2.1, 3.8, 0.35),
    (-9.1, -3.2, 2.3, 1.55, 2.8, 0.4), (9.1, -3.2, 2.3, 1.55, 2.6, 0.25),
    (-9.1, -26.9, 2.3, 1.2, 2.7, 0.35), (9.1, -26.9, 2.3, 1.2, 2.9, 0.2),
    (-8.9, -33.5, 2.8, 1.7, 2.5, 0.3), (8.9, -33.5, 2.8, 1.7, 2.3, 0.4),
    (-9.1, 3.3, 2.0, 1.4, 2.4, 0.5), (9.1, 3.3, 2.0, 1.4, 2.3, 0.3),
]
PORTE_Z = {-7.0: (-1, 1), -15.0: (-1, 1), -23.0: (-1,)}   # le porte nei muri (z: da che lati): davanti niente pezzi per terra
def DAVANTI_PORTA(x, z):
    if abs(x) < 2.2 and z < -31.0: return True   # la porta in fondo
    return any(abs(z - zc) < 1.6 and abs(x) > 6.8 and (1 if x > 0 else -1) in lati for zc, lati in PORTE_Z.items())
DENTRO = lambda x, z: abs(x) < 9.8 and -33.85 < z < 3.85 and not DAVANTI_PORTA(x, z)


def altezza(k, x, z):
    cx, cz, rx, rz, h, _ = PILE[k]
    d2 = ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2
    if d2 >= 1: return 0.0
    n = noise.noise(Vector((x * 0.7 + k * 13, z * 0.7, 0.3))) * 0.18 + noise.noise(Vector((x * 2.1, z * 2.1 + k, 1.7))) * 0.06 + noise.noise(Vector((x * 6.5, z * 6.5 + k, 4.1))) * 0.035
    return max(0.0, h * (1 - d2) ** 0.72 * (1 + n))


nuclei = []
for k, (cx, cz, rx, rz, h, _) in enumerate(PILE):
    NK, NA = 26, 64
    V, F = [Vector((0, 0, 0))], []
    centro = B(cx, altezza(k, cx, cz), cz); V[0] = centro
    for i in range(1, NK + 1):
        rho = i / NK * 1.04
        for j in range(NA):
            a = TAU * j / NA; x = cx + rx * rho * math.cos(a); z = cz + rz * rho * math.sin(a)
            x = max(-9.85, min(9.85, x)); z = max(-33.9, min(3.9, z))
            V.append(B(x, altezza(k, x, z) - (0.03 if rho > 1 else 0), z))
    for j in range(NA): F.append((0, 1 + j, 1 + (j + 1) % NA))
    for i in range(NK - 1):
        for j in range(NA):
            a, b = 1 + i * NA + j, 1 + i * NA + (j + 1) % NA
            F.append((a, a + NA, b + NA, b))
    ob = mesh_da(f'mucchio_{k}', V, F, M['mucchio'])
    for p in ob.data.polygons: p.use_smooth = True
    lamp = PILE[k][5]
    def cnucleo(co, lamp=lamp):   # sotto i pezzi: altri denti, a macchie, con le fessure scure
        base = Vector((0.42, 0.37, 0.28)).lerp(Vector((0.3, 0.3, 0.29)), lamp)
        m = noise.noise(co * 9.0); f = noise.noise(co * 23.0 + Vector((5, 1, 2)))
        k = (0.62 + 0.38 * max(-1, min(1, m * 1.6))) * (0.55 if f > 0.35 else 1.0)
        return tuple(base * k * (0.5 + 0.5 * min(1, co.z / 2.2)))
    colora(ob, cnucleo)
    nuclei.append(ob)


def campiona(ob, n):
    """n punti a caso sulla superficie (pesati per area): posizione, normale"""
    me = ob.data; me.calc_loop_triangles()
    tri = [(t.vertices[0], t.vertices[1], t.vertices[2]) for t in me.loop_triangles]
    co = np.array([v.co[:] for v in me.vertices])
    A, Bv, Cv = co[[t[0] for t in tri]], co[[t[1] for t in tri]], co[[t[2] for t in tri]]
    cr = np.cross(Bv - A, Cv - A); area = np.linalg.norm(cr, axis=1) * 0.5
    nrm = cr / np.maximum(1e-9, np.linalg.norm(cr, axis=1))[:, None]
    scel = np.random.choice(len(tri), n, p=area / area.sum())
    u, v = np.random.rand(n), np.random.rand(n); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]
    p = A[scel] + (Bv[scel] - A[scel]) * u[:, None] + (Cv[scel] - A[scel]) * v[:, None]
    nn = nrm[scel]; nn[nn[:, 2] < 0] *= -1
    return p, nn, area.sum()


def q_casuale():
    u1, u2, u3 = R(), R(), R()
    return Quaternion((math.sqrt(u1) * math.cos(TAU * u3), math.sqrt(1 - u1) * math.sin(TAU * u2), math.sqrt(1 - u1) * math.cos(TAU * u2), math.sqrt(u1) * math.sin(TAU * u3)))


class Griglia:
    def __init__(self, cella): self.c = cella; self.d = {}
    def chiave(self, p): return (int(math.floor(p[0] / self.c)), int(math.floor(p[1] / self.c)), int(math.floor(p[2] / self.c)))
    def libero(self, p, r):
        kx, ky, kz = self.chiave(p)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for dz in (-1, 0, 1):
                    for q, rq in self.d.get((kx + dx, ky + dy, kz + dz), ()):
                        if (p - q).length < (r + rq) * 0.62: return False
        return True
    def metti(self, p, r): self.d.setdefault(self.chiave(p), []).append((p, r))


ISTANZE = {k: [] for k in VARIANTI}
griglia = Griglia(0.4)
DENTI = [k for k in VARIANTI if k.startswith('dente_')]
LAMPADINE = ['lampadina', 'lampadina', 'lampadina_fume', 'lampadina_rotta', 'lampadina_rotta', 'lampadina_spaccata', 'lampadina_globo']


def scegli(lamp):
    if R() < lamp: return random.choice(LAMPADINE)
    d = random.choice(DENTI)
    if d.endswith('_sangue') and R() < 0.45: d = d.replace('_sangue', '')   # il sangue: un dente su quattro circa
    return d


def aggiungi(nome, pos_b, rot_b, s, ombra, strato):
    """pos e rotazione in Blender; nel json vanno in three.js"""
    p = C @ pos_b; q = (C @ rot_b.to_matrix() @ C.transposed()).to_quaternion()
    ISTANZE[nome].append([round(p.x, 2), round(p.y, 2), round(p.z, 2), round(q.x, 3), round(q.y, 3), round(q.z, 3), round(q.w, 3), round(s, 2), round(ombra, 2), strato])


accese_pila = {}
for k, ob in enumerate(nuclei):
    cx, cz, rx, rz, h, lamp = PILE[k]
    pts, nn, area = campiona(ob, 9000)
    obiettivo = int(area * 34); messi = 0
    for p, n in zip(pts, nn):
        if messi >= obiettivo: break
        p = Vector(p); n = Vector(n)
        x3, z3 = p.x, -p.y
        if not DENTRO(x3, z3) or p.z < 0.04: continue
        nome = scegli(lamp); raggio = VARIANTI[nome][2]; s = 0.85 + R() * 0.4
        strato = 1 if R() < 0.86 else 0
        off = (R() * 0.8 - 0.45) * raggio * s if strato else -(0.3 + R() * 0.5) * raggio * s
        c = p + n * off
        if not griglia.libero(c, raggio * s): continue
        griglia.metti(c, raggio * s)
        alt = min(1.0, p.z / max(0.5, h))
        ombra = (0.5 + 0.5 * alt) * (1.0 if strato else 0.55) * (0.85 + 0.3 * max(0.0, off / (raggio * s + 1e-6))) * (0.92 + R() * 0.12)
        rot = q_casuale()
        if strato and R() < 0.72:   # quasi tutti adagiati: l'asse lungo sta nel piano del pendio
            t = n.orthogonal().normalized(); t.rotate(Quaternion(n, R() * TAU))
            b = n.cross(t)
            m3 = Matrix((t, b, n)).transposed() @ Euler(((R() - 0.5) * 0.7, math.pi / 2 + (R() - 0.5) * 0.7, 0), 'XYZ').to_matrix()
            rot = m3.to_quaternion()
        aggiungi(nome, c, rot, s, min(1.15, ombra), strato); messi += 1
    # le cose rotolate giù: per terra intorno al cumulo, distese
    for i in range(int((rx + rz) * 22)):
        a = R() * TAU; rho = 1.0 + (R() ** 1.8) * 0.45
        x = cx + rx * rho * math.cos(a); z = cz + rz * rho * math.sin(a)
        if not DENTRO(x, z): continue
        nome = scegli(lamp * 0.8 + 0.1) if R() > 0.18 else 'scheggia'
        raggio = VARIANTI[nome][2]; s = 0.85 + R() * 0.35
        tipo = VARIANTI[nome][3]
        sdr = (0.13 if tipo == 'dente' else (0.04 if tipo == 'lampadina' else 0.0)) * s * (ALTO_DENTE if tipo == 'dente' else 1)
        rot = Euler((math.pi / 2 + (R() - 0.5) * 0.4, 0, R() * TAU), 'XYZ').to_quaternion()
        rot = Quaternion((0, 0, 1), R() * TAU) @ rot
        if tipo == 'lampadina': c = B(x, ALTO_LAMPADINA * 0.27 * s, z)
        elif tipo == 'dente': c = B(x, ALTO_DENTE * 0.11 * s, z)
        else:
            c = B(x, 0.004, z); rot = Quaternion((0, 0, 1), R() * TAU); s = 0.8 + R() * 1.4
        if not griglia.libero(c, raggio * s): continue
        griglia.metti(c, raggio * s)
        aggiungi(nome, c, rot, s, 0.92 + R() * 0.1, 1)
    # le lampadine ancora accese: in cima, sporgenti
    cand = [(i, v) for i, v in enumerate(ISTANZE['lampadina']) if v[9] == 1 and v[1] > 0.6 * h and ((v[0] - cx) / rx) ** 2 + ((v[2] - cz) / rz) ** 2 < 1]
    random.shuffle(cand)
    accese_pila[k] = 0
    for i, v in cand[:2]:
        ISTANZE['lampadina_accesa'].append(v); accese_pila[k] += 1
    for i, v in sorted(cand[:2], reverse=True): ISTANZE['lampadina'].pop(i)

# qualche pezzo sparso sul pavimento, lontano dai cumuli (non sui passaggi delle porte)
for i in range(70):
    x = (R() - 0.5) * 12; z = -32 + R() * 30
    if (abs(x) < 1.6 and -20 < z < -10) or not DENTRO(x, z) or z > 1.0: continue
    nome = random.choice(DENTI + ['scheggia', 'scheggia', 'lampadina_rotta', 'lampadina_spaccata'])
    tipo = VARIANTI[nome][3]; s = 0.85 + R() * 0.3
    rot = Quaternion((0, 0, 1), R() * TAU) @ Euler((math.pi / 2, 0, 0), 'XYZ').to_quaternion()
    if tipo == 'lampadina': c = B(x, ALTO_LAMPADINA * 0.27 * s, z)
    elif tipo == 'dente': c = B(x, ALTO_DENTE * 0.11 * s, z)
    else: c = B(x, 0.004, z); rot = Quaternion((0, 0, 1), R() * TAU); s = 1 + R()
    aggiungi(nome, c, rot, s, 0.95, 1 if R() < 0.6 else 0)

tot = 0
for nome, lista in ISTANZE.items():
    t = conta_triangoli(VARIANTI[nome][1]); tot += t * len(lista)
    print('istanze', nome, len(lista))
print('istanze in tutto', sum(len(l) for l in ISTANZE.values()), 'triangoli', tot, '(strato 1:', sum(conta_triangoli(VARIANTI[n][1]) * sum(1 for v in l if v[9] == 1) for n, l in ISTANZE.items()), ')')

# ================================================================ esporta: i prototipi e i nuclei
mucchio = unisci('pile_mucchio', nuclei)
for o in bpy.context.selected_objects: o.select_set(False)
for v, pz, _, _ in VARIANTI.values():
    v.select_set(True)
    for p in pz: p.select_set(True)
mucchio.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT / 'pile.glb'), export_format='GLB', use_selection=True, export_materials='EXPORT', export_image_format='NONE',
                          export_vertex_color='ACTIVE', export_normals=True, export_texcoords=False, export_apply=True, export_yup=True, export_extras=True,
                          export_cameras=False, export_lights=False, export_animations=False)
json.dump({'versione': 1, 'pile': [[p[0], p[1], p[2], p[3], p[4]] for p in PILE], 'pezzi': ISTANZE}, open(OUT / 'pile.json', 'w'), separators=(',', ':'))
print('esportato', os.path.getsize(OUT / 'pile.glb') // 1024, 'KB glb', os.path.getsize(OUT / 'pile.json') // 1024, 'KB json')

# ================================================================ l'anteprima: due cumuli contro il muro, con tutti i pezzi
if FOTO:
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 48; sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = 1500, 900
    sc.view_settings.view_transform = 'AgX'
    w = sc.world or bpy.data.worlds.new('mondo'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.022, 0.024, 1)
    grigio = materiale('_muro', (0.12, 0.13, 0.13), 0.6, 0.55, tex=None)
    cubo('_pav', (24, 44, 0.02), B(0, -0.01, -15), mat=grigio)
    cubo('_muro', (0.3, 44, 9), B(-10.15, 4.5, -15), mat=grigio)
    for zc in (-3, -11, -19, -27):
        cubo('_pil', (1.0, 1.1, 9), B(-9.6, 4.5, zc), mat=materiale('_pil', (0.09, 0.1, 0.1), 0.7, 0.5, tex=None))
    for nome, lista in ISTANZE.items():
        v, pz, _, _ = VARIANTI[nome]
        for it in lista:
            x, y, z = it[0], it[1], it[2]
            if x > -5 or z < -24 or z > -6: continue
            qt = Quaternion((it[6], it[3], it[4], it[5]))
            rb = (C.transposed() @ qt.to_matrix() @ C)
            for p in pz:
                d = bpy.data.objects.new('i', p.data); collega(d)
                d.matrix_world = Matrix.Translation(B(x, y, z)) @ rb.to_4x4() @ Matrix.Scale(it[7], 4)
    for (x, y, z, e, col) in [(-3, 8, -15, 3500, (0.85, 0.92, 1)), (0, 5, -8, 1200, (0.85, 0.92, 1)), (-6, 3, -20, 300, (1, 0.6, 0.3))]:
        ld = bpy.data.lights.new('l', 'AREA'); ld.energy = e; ld.size = 4; ld.color = col
        lo = bpy.data.objects.new('l', ld); collega(lo); lo.location = B(x, y, z)
        lo.rotation_euler = (B(-9, 0, -15) - lo.location).to_track_quat('-Z', 'Y').to_euler()
    cd = bpy.data.cameras.new('cam'); cd.lens = 24; cam = bpy.data.objects.new('cam', cd); collega(cam)
    cam.location = B(1.5, 1.7, -7.5); cam.rotation_euler = (B(-8, 1.4, -15.5) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    fotografa('/tmp/claude-0/s/816593007653/scratchpad/pile.png')
