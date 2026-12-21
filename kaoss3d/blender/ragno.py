"""IL RAGNO ROBOT dell'hangar. Uso: blender -b -P ragno.py [-- --foto]
Corpo a piastre di acciaio brunito, otto occhi (ciano e arancio), cheliceri ad artiglio,
addome a uovo con le batterie scoperte sui fianchi, otto zampe a tre segmenti con pistoni.
Le zampe sono nodi separati coi perni sulle articolazioni (in three.js: anca.rotation.y = imbardata,
femore/tibia/piede.rotation.z = beccheggio, positivo = in su): hangar.js le fa camminare."""
import sys, math, random
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comune import *

random.seed(3)
azzera()
FOTO = '--foto' in sys.argv

M = dict(
    corazza=materiale('corazza', (0.13, 0.135, 0.14), 0.8, 0.48),
    giunto=materiale('metallo_scuro', (0.06, 0.06, 0.065), 0.9, 0.36),
    carbonio=materiale('carbonio', (0.16, 0.16, 0.17), 0.3, 0.38, tex='carbonio'),
    cromo=materiale('cromo', (0.85, 0.85, 0.87), 1.0, 0.14, tex=None),
    rame=materiale('rame', (0.8, 0.42, 0.25), 1.0, 0.32, tex=None),
    gomma=materiale('gomma', (0.02, 0.02, 0.022), 0.0, 0.62, tex=None),
    ciano=materiale('occhio_ciano', (0.05, 0.6, 0.9), 0.0, 0.1, tex=None, emissione=(0.15, 0.85, 1.0), forza=12),
    arancio=materiale('occhio_arancio', (0.9, 0.35, 0.05), 0.0, 0.1, tex=None, emissione=(1.0, 0.45, 0.06), forza=12),
    lente=materiale('vetro_lente', (0.01, 0.012, 0.015), 0.2, 0.05, tex=None),
)
R90 = math.pi / 2


def asse(nome, r, w, pos, ax='y', mat=None, lati=16, smusso=0.006):
    rot = {'x': (0, R90, 0), 'y': (R90, 0, 0), 'z': (0, 0, 0)}[ax]
    return cilindro(nome, r, w, pos, rot, mat or M['giunto'], lati, smusso=smusso)


def bulloni(c, ax, rag, n, rb=0.008, h=0.012, mat=None, fase=0):
    out = []
    for i in range(n):
        a = fase + i / n * 2 * math.pi
        if ax == 'y': p = (c[0] + math.cos(a) * rag, c[1], c[2] + math.sin(a) * rag)
        elif ax == 'x': p = (c[0], c[1] + math.cos(a) * rag, c[2] + math.sin(a) * rag)
        else: p = (c[0] + math.cos(a) * rag, c[1] + math.sin(a) * rag, c[2])
        out.append(asse('b', rb, h, p, ax, mat or M['cromo'], 6, 0))
    return out


def giunto(c, r, w, nb=6):
    """un'articolazione: mozzo, due flange, il cappello col giro di bulloni"""
    x, y, z = c
    p = [asse('g', r, w, c, 'y'), asse('g', r * 1.12, w * 0.18, (x, y - w * 0.42, z), 'y', M['corazza']), asse('g', r * 1.12, w * 0.18, (x, y + w * 0.42, z), 'y', M['corazza'])]
    for s in (-1, 1):
        p.append(asse('g', r * 0.55, 0.03, (x, y + s * (w / 2 + 0.012), z), 'y', M['cromo'], 20))
        p += bulloni((x, y + s * (w / 2 + 0.006), z), 'y', r * 0.8, nb, 0.007, 0.014)
    return p


def lastra(nome, x0, x1, h0, h1, sp, y, z0=0.0, mat=None, smusso=0.008):
    """una lastra rastremata lungo X (alta h0 all'inizio, h1 in fondo), spessa sp, centrata in y"""
    bm = bmesh.new()
    v = [bm.verts.new(p) for p in [(x0, y - sp / 2, z0 - h0 / 2), (x1, y - sp / 2, z0 - h1 / 2), (x1, y - sp / 2, z0 + h1 / 2), (x0, y - sp / 2, z0 + h0 / 2),
                                    (x0, y + sp / 2, z0 - h0 / 2), (x1, y + sp / 2, z0 - h1 / 2), (x1, y + sp / 2, z0 + h1 / 2), (x0, y + sp / 2, z0 + h0 / 2)]]
    for f in [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]: bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = da_bmesh(nome, bm, mat or M['corazza'])
    if smusso: smussa(ob, smusso, 2)
    return ob


def pistone(x0, x1, z, y=0.0, r=0.03, frazione=0.55):
    """cilindro idraulico: camicia scura, stelo cromato, gli attacchi a forcella"""
    xm = x0 + (x1 - x0) * frazione
    p = [asse('pc', r, xm - x0, ((x0 + xm) / 2, y, z), 'x', M['giunto'], 16),
         asse('pc', r * 1.15, 0.025, (x0 + 0.015, y, z), 'x', M['corazza'], 16),
         asse('pc', r * 1.15, 0.025, (xm - 0.012, y, z), 'x', M['corazza'], 16),
         asse('ps', r * 0.48, x1 - xm, ((xm + x1) / 2, y, z), 'x', M['cromo'], 12)]
    for xx in (x0, x1):
        p.append(asse('pa', r * 0.75, r * 2.4, (xx, y, z), 'y', M['giunto'], 12))
    return p


def cavo(punti, r=0.009, mat=None):
    return tubo('cavo', punti, r, mat or M['gomma'], lati=6, ris=4)


# ================================================================ LE ZAMPE
LF, LT, LP = 0.72, 0.95, 0.2


def femore(nome):
    p = []
    for s in (-1, 1):
        p.append(lastra('f', -0.02, LF, 0.22, 0.15, 0.026, s * 0.068))
        p.append(lastra('fc', 0.12, LF - 0.12, 0.15, 0.1, 0.006, s * 0.083, mat=M['carbonio'], smusso=0.002))
        p += [cubo('fb', (0.02, 0.008, 0.02), (x, s * 0.087, zz), mat=M['cromo'], smusso=0.003) for x in (0.1, LF - 0.1) for zz in (-0.06, 0.06)]
    p.append(cubo('fs', (LF - 0.2, 0.12, 0.024), (LF / 2, 0, 0.085), mat=M['corazza'], smusso=0.006))
    p.append(cubo('fs2', (LF - 0.3, 0.07, 0.018), (LF / 2, 0, 0.102), mat=M['carbonio'], smusso=0.004))
    p += pistone(0.1, LF - 0.07, -0.13, 0, 0.032)
    p += giunto((0, 0, 0), 0.105, 0.18) + giunto((LF, 0, 0), 0.09, 0.17)
    p.append(cavo([(0.04, 0.03, 0.1), (0.3, 0.04, 0.11), (LF - 0.15, 0.035, 0.09), (LF - 0.02, 0.03, 0.06)], 0.01, M['rame']))
    p.append(cavo([(0.04, -0.03, 0.1), (0.35, -0.035, 0.105), (LF - 0.04, -0.03, 0.065)], 0.008))
    return unisci(nome, p)


def tibia(nome):
    p = [lastra('t', -0.02, LT, 0.15, 0.085, 0.1, 0)]
    for s in (-1, 1):
        p.append(lastra('tc', 0.12, LT - 0.25, 0.1, 0.065, 0.005, s * 0.052, mat=M['carbonio'], smusso=0.002))
        for k in range(5): p.append(cubo('gr', (0.06, 0.006, 0.008), (0.55 + k * 0.012, s * 0.053, 0.0), mat=M['giunto']))
    p += pistone(0.08, LT * 0.62, 0.09, 0, 0.024, 0.5)
    p.append(cubo('tp', (0.16, 0.13, 0.17), (0.07, 0, 0), mat=M['corazza'], smusso=0.014))
    p += giunto((LT, 0, 0), 0.06, 0.12, 6)
    p.append(cavo([(0.05, 0.05, 0.05), (0.4, 0.05, 0.035), (LT - 0.08, 0.04, 0.02)], 0.007, M['rame']))
    return unisci(nome, p)


def piede(nome):
    p = [cubo('pb', (0.13, 0.12, 0.09), (0.05, 0, 0), mat=M['corazza'], smusso=0.012), asse('pbg', 0.04, 0.13, (0.11, 0, 0), 'y', M['giunto'], 12)]
    for y, l in ((-0.035, 0.85), (0.035, 0.85), (0.0, 1.0)):
        p.append(tubo('art', [(0.1, y, 0), (0.12 * l + 0.06, y * 1.8, -0.02), (LP * l, y * 2.6, 0.03)], 0.024, M['giunto'], lati=8, ris=6, rastremato=[1, 0.75, 0.2]))
    p.append(tubo('art', [(0.04, 0, 0.03), (0.0, 0, 0.07), (-0.03, 0, 0.06)], 0.012, M['giunto'], lati=6, ris=4, rastremato=[1, 0.7, 0.2]))
    return unisci(nome, p)


def coxa(nome):
    p = [asse('cx', 0.09, 0.14, (0, 0, 0.02), 'z', M['corazza']), asse('cx', 0.06, 0.2, (0, 0, 0.02), 'z', M['giunto'], 20),
         cubo('cxb', (0.12, 0.2, 0.08), (-0.05, 0, 0.0), mat=M['corazza'], smusso=0.012)]
    p += bulloni((0, 0, 0.095), 'z', 0.07, 8)
    return unisci(nome, p)


# ================================================================ IL CORPO
C = Vector((0, -0.22, 0.8))
corpo = sfera('cefalo', 1, (0, 0, 0), (1, 1, 1), M['corazza'], 12, 9)
corpo.rotation_euler = (R90, 0, 0); corpo.scale = (0.36, 0.25, 0.42); corpo.location = tuple(C)
fissa(corpo); irregolare(corpo, 0.55, 4)
bm = bmesh.new(); bm.from_mesh(corpo.data)
for v in bm.verts:   # il ventre piatto
    if v.co.z < C.z - 0.12: v.co.z = C.z - 0.12 + (v.co.z - C.z + 0.12) * 0.3
bm.to_mesh(corpo.data); bm.free()
piastre(corpo, 0.014, 0.02, 0.012, 0.005)
pezzi = [corpo]
anima = sfera('cefalo_in', 1, tuple(C), (0.33, 0.39, 0.21), M['giunto'], 14, 9)
pezzi.append(anima)
# la cresta e il pannello di carbonio sopra
pezzi.append(cubo('cresta', (0.2, 0.42, 0.06), (0, C.y + 0.02, C.z + 0.25), (math.radians(-4), 0, 0), M['corazza'], 0.015))
pezzi.append(cubo('cresta_c', (0.14, 0.3, 0.02), (0, C.y + 0.02, C.z + 0.285), (math.radians(-4), 0, 0), M['carbonio'], 0.005))
for s in (-1, 1):   # le prese d'aria sui fianchi
    pezzi.append(cubo('presa', (0.03, 0.16, 0.08), (s * 0.33, C.y + 0.05, C.z + 0.08), (0, s * math.radians(-25), 0), M['giunto'], 0.006))
    for k in range(6): pezzi.append(cubo('lam', (0.012, 0.13, 0.006), (s * 0.345, C.y + 0.05, C.z + 0.05 + k * 0.012), (0, s * math.radians(-25), 0), M['corazza']))
# il muso: la piastra degli occhi
muso = cubo('muso', (0.4, 0.12, 0.26), (0, C.y - 0.36, C.z + 0.0), (math.radians(8), 0, 0), M['corazza'], 0.035, 3)
pezzi.append(muso)


def occhio(x, z, r, mat, y=None):
    y = C.y - 0.43 if y is None else y
    return [asse('oc', r * 1.35, 0.06, (x, y + 0.01, z), 'y', M['giunto'], 24), asse('oc', r * 1.15, 0.03, (x, y - 0.02, z), 'y', M['cromo'], 24),
            asse('ol', r, 0.02, (x, y - 0.035, z), 'y', mat, 24, 0.004), asse('olv', r * 1.05, 0.01, (x, y - 0.048, z), 'y', M['lente'], 24, 0.003)]


for s in (-1, 1):
    pezzi += occhio(s * 0.075, C.z + 0.06, 0.052, M['ciano'])
    pezzi += occhio(s * 0.17, C.z + 0.1, 0.026, M['ciano'], C.y - 0.41)
    pezzi += occhio(s * 0.125, C.z - 0.045, 0.042, M['arancio'], C.y - 0.425)
    pezzi += occhio(s * 0.2, C.z - 0.02, 0.022, M['arancio'], C.y - 0.4)
# i cheliceri con le zanne
for s in (-1, 1):
    pezzi.append(cubo('ch', (0.075, 0.08, 0.13), (s * 0.06, C.y - 0.44, C.z - 0.19), (math.radians(-15), 0, s * math.radians(6)), M['corazza'], 0.012))
    pezzi += giunto((s * 0.06, C.y - 0.45, C.z - 0.12), 0.028, 0.08, 6)
    pezzi.append(tubo('zanna', [(s * 0.06, C.y - 0.47, C.z - 0.24), (s * 0.05, C.y - 0.52, C.z - 0.33), (s * 0.02, C.y - 0.49, C.z - 0.39)], 0.022, M['giunto'], lati=8, ris=8, rastremato=[1, 0.7, 0.12]))
    # i pedipalpi: due segmenti piegati in giù
    a = (s * 0.2, C.y - 0.38, C.z - 0.1); b = (s * 0.27, C.y - 0.52, C.z - 0.06); c = (s * 0.24, C.y - 0.6, C.z - 0.2)
    pezzi += [tubo('palpo', [a, b], 0.034, M['corazza'], 8, 2), tubo('palpo', [b, c], 0.028, M['corazza'], 8, 2), asse('pg', 0.042, 0.08, b, 'x', M['giunto'], 12)]
    pezzi.append(tubo('pu', [c, (c[0], c[1] - 0.04, c[2] - 0.05), (c[0] - s * 0.02, c[1] - 0.03, c[2] - 0.1)], 0.026, M['giunto'], 8, 4, rastremato=[1, 0.6, 0.15]))

# il peduncolo: la vita fra corpo e addome, con i cavi
P0, P1 = Vector((0, C.y + 0.33, C.z + 0.02)), Vector((0, 0.32, 0.92))
for k in range(4):
    t = k / 3; p = P0.lerp(P1, t)
    pezzi.append(asse('anello', 0.1 - 0.01 * k, 0.04, tuple(p), 'y', M['giunto'] if k % 2 else M['corazza'], 20))
for k, (dx, dz) in enumerate([(-0.06, 0.06), (0.06, 0.06), (0, 0.09), (-0.08, -0.02), (0.08, -0.02)]):
    pezzi.append(cavo([(P0.x + dx, P0.y - 0.08, P0.z + dz), (dx * 1.4, (P0.y + P1.y) / 2, (P0.z + P1.z) / 2 + dz + 0.04), (P1.x + dx * 1.2, P1.y + 0.12, P1.z + dz)], 0.012, M['rame'] if k < 2 else M['gomma']))

# ================================================================ L'ADDOME
A = Vector((0, 0.82, 1.0))
inclina = Matrix.Rotation(math.radians(14), 4, 'X')
addome = sfera('addome', 1, (0, 0, 0), (1, 1, 1), M['corazza'], 14, 11)
addome.rotation_euler = (R90, 0, 0); addome.scale = (0.5, 0.44, 0.64); fissa(addome)
bm = bmesh.new(); bm.from_mesh(addome.data); bm.faces.ensure_lookup_table()
# le finestre sui fianchi: lì la corazza manca e si vedono le batterie
via = [f for f in bm.faces if abs(f.calc_center_median().x) > 0.36 and -0.28 < f.calc_center_median().y < 0.26 and -0.18 < f.calc_center_median().z < 0.2]
bmesh.ops.delete(bm, geom=via, context='FACES')
bm.to_mesh(addome.data); bm.free()
solid = addome.modifiers.new('sp', 'SOLIDIFY'); solid.thickness = 0.02; applica(addome)
irregolare(addome, 0.6, 9, sopra=lambda e: all(abs(v.co.length) > 0.3 for v in e.verts))
piastre(addome, 0.014, 0.02, 0.01, 0.005, scelta=lambda f: f.normal.length > 0 and abs(f.calc_center_median().length) > 0.3)
addome.matrix_world = Matrix.Translation(A) @ inclina; fissa(addome)
pezzi.append(addome)
nucleo = sfera('nucleo', 1, (0, 0, 0), (0.44, 0.58, 0.38), M['giunto'], 16, 10)
nucleo.matrix_world = Matrix.Translation(A) @ inclina; fissa(nucleo); pezzi.append(nucleo)
for s in (-1, 1):   # le batterie e i tubi nelle finestre
    for k in range(4):
        z = -0.12 + k * 0.075
        cl = asse('bat', 0.032, 0.46, (s * 0.41, 0, z), 'y', M['giunto'] if k % 2 else M['corazza'], 16)
        an = [asse('ba', 0.036, 0.018, (s * 0.41, y, z), 'y', M['rame'] if k % 2 else M['cromo'], 16, 0) for y in (-0.18, 0.0, 0.18)]
        for o in [cl] + an: o.matrix_world = Matrix.Translation(A) @ inclina @ o.matrix_world; fissa(o); pezzi.append(o)
    for k in range(3):
        cv = cavo([(s * 0.36, -0.3, -0.05 + k * 0.08), (s * 0.47, -0.1 + k * 0.05, 0.0 + k * 0.06), (s * 0.46, 0.15, 0.1 - k * 0.04), (s * 0.36, 0.3, 0.0 + k * 0.05)], 0.011, M['rame'] if k == 1 else M['gomma'])
        cv.matrix_world = Matrix.Translation(A) @ inclina; fissa(cv); pezzi.append(cv)
# le griglie e le filiere dietro
for k, (y, z) in enumerate([(-0.15, 0.42), (0.12, 0.4)]):
    gr = cubo('griglia', (0.22, 0.14, 0.03), (0, y, z), mat=M['giunto'], smusso=0.008); gr.matrix_world = Matrix.Translation(A) @ inclina @ gr.matrix_world; fissa(gr); pezzi.append(gr)
    for j in range(7):
        l = cubo('lam', (0.2, 0.008, 0.012), (0, y - 0.055 + j * 0.018, z + 0.02), mat=M['corazza']); l.matrix_world = Matrix.Translation(A) @ inclina @ l.matrix_world; fissa(l); pezzi.append(l)
for k, (dx, dz) in enumerate([(-0.06, 0.03), (0.06, 0.03), (0, -0.04)]):
    f = asse('filiera', 0.035, 0.12, (dx, 0.66, dz), 'y', M['corazza'], 16); f.matrix_world = Matrix.Translation(A) @ inclina @ f.matrix_world; fissa(f); pezzi.append(f)
    f = asse('filiera', 0.02, 0.04, (dx, 0.73, dz), 'y', M['cromo'], 12); f.matrix_world = Matrix.Translation(A) @ inclina @ f.matrix_world; fissa(f); pezzi.append(f)

# unisco il corpo per materiale (meno disegni)
for o in pezzi: fissa(o)
if '--conta' in sys.argv:
    from collections import Counter
    cc=Counter()
    for o in pezzi: cc[o.name.split('.')[0]]+=conta_triangoli([o])
    print('PARTI', cc.most_common(12))
corpo = unisci('ragno_corpo', pezzi)

# ================================================================ montaggio delle zampe
radice = bpy.data.objects.new('ragno', None); collega(radice)
corpo.parent = radice
ZAMPE = []
ANCHE_Y = [-0.42, -0.26, -0.1, 0.06]
IMBARDATA = [52, 18, -14, -46]   # gradi, verso l'avanti (-Y) per le prime
for lato in (1, -1):
    for i in range(4):
        nome = f'{"D" if lato > 0 else "S"}{i}'
        hip = Vector((lato * 0.3, ANCHE_Y[i], 0.8 - 0.03 * i))
        anca = coxa(f'anca_{nome}')
        yaw = math.radians(IMBARDATA[i]) * lato
        # la zampa punta lungo +X locale; di qua (lato -1) giro di 180 gradi
        rz = (-yaw) if lato > 0 else math.pi - yaw   # a sinistra lo specchio della destra (yaw ha già il segno del lato)
        anca.location = hip; anca.rotation_euler = (0, 0, rz); anca.parent = radice
        d = [1.12, 1.18, 1.16, 1.12][i]
        a1, a2 = ik2(d, (LP * 0.92 - 0.03) - hip.z, LF, LT)
        fe = femore(f'femore_{nome}'); fe.parent = anca; fe.location = (0.0, 0, 0.0); fe.rotation_euler = (0, -a1, 0)
        ti = tibia(f'tibia_{nome}'); ti.parent = fe; ti.location = (LF, 0, 0); ti.rotation_euler = (0, -a2, 0)
        pi = piede(f'piede_{nome}'); pi.parent = ti; pi.location = (LT, 0, 0); pi.rotation_euler = (0, -(-math.pi / 2 - a1 - a2), 0)
        ZAMPE += [anca, fe, ti, pi]

bpy.context.view_layer.update()
tutti = [corpo] + ZAMPE
for o in tutti:
    uv_scatola(o, 0.6)
print('triangoli', conta_triangoli(tutti))
uv_atlante(tutti, 0.003)
cuoci_ao(tutti, 'ragno_ao', 1024, 48, 0.35)
esporta(OUT / 'ragno.glb', [radice] + tutti)
if FOTO:
    studio(centro=(0, 0.1, 0.6), distanza=4.6, alt=28, azim=-38)
    fotografa('/tmp/claude-0/s/816593007653/scratchpad/ragno.png')
