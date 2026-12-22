"""LA METROPOLITANA (kaoss3d/metro.js) — la stazione LIMINAL rifatta in Blender, col ferro dell'hangar.

Diversa dalle stanze: la stazione e' lunga 60 metri, e un colore cotto in un atlante verrebbe sfocato.
Allora le piastrelle, il cemento e la graniglia restano quelli di metro.js, ripetuti come prima
(le UV di queste forme sono le stesse delle forme di three); da qui arrivano:
  · le forme (muri, volta, testate con la bocca della galleria, banchina, scale) con una seconda UV;
  · la luce che rimbalza (metro-luce.webp), su quella seconda UV;
  · il ferro: le colonne verdi chiodate, la trave lunga che le unisce, i costoloni chiodati sotto la
    volta, le lesene sul muro di fronte, le mensole sul muro di fondo; il suo colore e' cotto
    (metro-ferro.webp, con l'occlusione) sulla stessa seconda UV.
Le texture di metro.js, salvate dal sito, sono in tex-metro/ (servono solo per l'anteprima).

  blender --background --factory-startup --python metro.py -- [--anteprima F.png --camera a,b] [--esporta CARTELLA]
"""
import bpy, bmesh, sys, os, math
QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
sys.modules.pop('attrezzi', None); sys.modules.pop('sala', None)
from attrezzi import *
from attrezzi import _bm_ob
from stanza import mat_acciaio, trave_h, chiodi
import sala
from sala import lin, args
from mathutils import Vector

G = sala.G
TEXM = os.path.join(QUI, 'tex-metro')
PX1, PZ = 6.0, 30.0
TX, XW, FONDO = -2.2, -4.4, -1.15
HM, VB = 3.4, 2.1
RG, YG = 2.2, 1.5
VANO0, VANO1, VANOH = -27.6, -24.4, 2.5
CX, AX = (XW + PX1) / 2, (PX1 - XW) / 2
Z_COL = (-20.0, -8.0, 4.0, 16.0, 26.0)   # le colonne di metro.js: li' passano anche i costoloni
XC = 4.3

CAMERE = {
    'banchina': ((3.0, 1.6, -14.0), (0.0, 2.6, 6.0), 16),
    'binario': ((1.0, 1.6, 22.0), (-3.0, 2.2, 4.0), 18),
    'scale': ((2.6, 1.6, -18.0), (6.5, 1.6, -26.0), 18),
    'testata': ((3.0, 1.6, 18.0), (-1.5, 1.6, 30.0), 18),
}


def volta_y(x):
    c = max(-1.0, min(1.0, (x - CX) / AX))
    return HM + VB * math.sqrt(1 - c * c)


# ================================================================== i materiali (per l'anteprima e per la luce che rimbalza)
def tinta(c, hexc=0xffffff):
    s = [((hexc >> k) & 255) / 255 for k in (16, 8, 0)]
    return tuple(c[i] * s[i] for i in range(3))


def mat_tex(nome, file, tint=0xffffff, scala=(1.0, 1.0)):
    m = bpy.data.materials.get(nome)
    if m:
        return m
    m = bpy.data.materials.new(nome); A = Albero(m)
    uv = A.nodo('ShaderNodeUVMap'); uv.uv_map = 'tex'
    mp = A.nodo('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scala[0], scala[1], 1)
    A.unisci(uv.outputs['UV'], mp.inputs['Vector'])
    t = A.nodo('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(TEXM, file)); t.interpolation = 'Cubic'
    A.unisci(mp.outputs['Vector'], t.inputs['Vector'])
    A.colore(A.mescola(t.outputs['Color'], lin(tint), 1.0, 'MULTIPLY'))
    A.bsdf.inputs['Roughness'].default_value = 0.8
    return m


# ================================================================== la geometria, in coordinate di three
def poligono(nome, mat, pts, uvs, verso, coll=None):
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('tex')
    vs = [bm.verts.new(P(*p)) for p in pts]
    f = bm.faces.new(vs); f.normal_update()
    giro = f.normal.dot(P(*verso)) < 0
    if giro:
        f.normal_flip()
    for lp in f.loops:
        lp[uvl].uv = uvs[vs.index(lp.vert)]
    return _bm_ob(nome, bm, mat, coll or G['guscio'], (0, 0, 0), (0, 0, 0))


def riempi(nome, mat, pts, uvf, verso):
    """Un poligono concavo (la testata, con la bocca della galleria): triangolato."""
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('tex')
    vs = [bm.verts.new(P(*p)) for p in pts]
    ed = [bm.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
    bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=ed)
    for f in bm.faces:
        f.normal_update()
        if f.normal.dot(P(*verso)) < 0:
            f.normal_flip()
        for lp in f.loops:
            c = lp.vert.co; lp[uvl].uv = uvf(c.x, c.z, -c.y)
    return _bm_ob(nome, bm, mat, G['guscio'], (0, 0, 0), (0, 0, 0))


def cubo(nome, mat, c, dim):
    """Una scatola con le UV di BoxGeometry (l'immagine intera su ogni faccia)."""
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('tex')
    w, h, d = [x / 2 for x in dim]
    for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1), (2, 1), (2, -1)):
        u, v = [i for i in range(3) if i != ax]
        pts = []
        for cu, cv in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            q = [0, 0, 0]; q[ax] = s; q[u] = cu; q[v] = cv; pts.append(q)
        vs = [bm.verts.new(P(c[0] + q[0] * w, c[1] + q[1] * h, c[2] + q[2] * d)) for q in pts]
        f = bm.faces.new(vs); f.normal_update()
        if f.normal.dot(P(*[s if i == ax else 0 for i in range(3)])) < 0:
            f.normal_flip()
        for lp in f.loops:
            co = lp.vert.co; q = ((co.x - c[0]) / w, (co.z - c[1]) / h, (-co.y - c[2]) / d)
            n = [(q[i] + 1) / 2 for i in range(3)]
            lp[uvl].uv = (n[0], 1 - n[2] if s > 0 else n[2]) if ax == 1 else (1 - n[2] if s > 0 else n[2], n[1]) if ax == 0 else (n[0] if s > 0 else 1 - n[0], n[1])
    return _bm_ob(nome, bm, mat, G['guscio'], (0, 0, 0), (0, 0, 0))


def guscio():
    L = PZ * 2
    muro = mat_tex('piastrelle', 'piastrelle.webp', 0xdedad0, (L / 2.4, HM / 1.2))
    # il muro di fondo, col vano delle scale (UV 0..1 come PlaneGeometry: metro.js ci mette la ripetizione)
    for nome, z0, z1 in (('fondo_0', VANO1, PZ), ('fondo_1', -PZ, VANO0)):
        l = z1 - z0
        poligono(nome, muro, [(PX1, 0, z0), (PX1, 0, z1), (PX1, HM, z1), (PX1, HM, z0)], [(0, 0), (1, 0), (1, 1), (0, 1)], (-1, 0, 0))
    poligono('fondo_arco', muro, [(PX1, VANOH, VANO0), (PX1, VANOH, VANO1), (PX1, HM, VANO1), (PX1, HM, VANO0)], [(0, 0), (1, 0), (1, 1), (0, 1)], (-1, 0, 0))
    # il muro di fronte, oltre il binario (u cresce verso -z)
    poligono('fronte', muro, [(XW, FONDO, PZ), (XW, FONDO, -PZ), (XW, HM, -PZ), (XW, HM, PZ)], [(0, 0), (1, 0), (1, 1), (0, 1)], (1, 0, 0))
    # la volta: mezza ellisse, come volta() di metro.js
    cem = mat_tex('volta', 'cemento.webp', 0x8a847a)
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('tex'); n = 28; righe = []
    for i in range(n + 1):
        t = i / n * math.pi; x = CX + AX * math.cos(t); y = HM + VB * math.sin(t)
        righe.append((bm.verts.new(P(x, y, -PZ)), bm.verts.new(P(x, y, PZ)), i / n * 4))
    for i in range(n):
        (a0, a1, ua), (b0, b1, ub) = righe[i], righe[i + 1]
        f = bm.faces.new((a0, b0, b1, a1)); f.normal_update()
        if f.normal.z > 0:
            f.normal_flip()
        for lp in f.loops:
            u = ua if lp.vert in (a0, a1) else ub
            lp[uvl].uv = (u, 0 if lp.vert in (a0, b0) else L / 4)
    _bm_ob('volta', bm, cem, G['guscio'], (0, 0, 0), (0, 0, 0))
    # le testate, con la bocca della galleria (UV = x, y come ShapeGeometry)
    tes = mat_tex('testata', 'piastrelle.webp', 0xcfcac0, (1 / 2.4, 1 / 1.2))
    pts = [(0, FONDO), (PX1, FONDO), (PX1, HM)]
    for i in range(1, 24):
        t = i / 24 * math.pi; pts.append((CX + AX * math.cos(t), HM + VB * math.sin(t)))
    pts.append((XW, HM)); pts.append((XW, YG))
    for i in range(1, 20):
        t = math.pi - i / 20 * math.pi; pts.append((TX + RG * math.cos(t), YG + RG * math.sin(t)))
    pts.append((0.0, YG))
    for nome, z in (('testata_n', PZ), ('testata_s', -PZ)):
        riempi(nome, tes, [(x, y, z) for x, y in pts], lambda x, y, zz: (x, y), (0, 0, -1 if z > 0 else 1))
    # la banchina e la sua faccia verso il binario
    gra = mat_tex('banchina', 'graniglia.webp', 0xffffff, (PX1 / 3, L / 3))
    poligono('banchina', gra, [(0, 0, PZ), (PX1, 0, PZ), (PX1, 0, -PZ), (0, 0, -PZ)], [(0, 0), (1, 0), (1, 1), (0, 1)], (0, 1, 0))
    fac = mat_tex('faccia', 'cemento.webp', 0x6a6258, (L / 3, 0.4))
    poligono('faccia', fac, [(0, FONDO, -PZ), (0, FONDO, PZ), (0, 0, PZ), (0, 0, -PZ)], [(0, 0), (1, 0), (1, 1), (0, 1)], (-1, 0, 0))
    # le scale: i gradini, i due muri, il soffitto
    zm, w = (VANO0 + VANO1) / 2, VANO1 - VANO0
    for i in range(14):
        cubo(f'gradino_{i:02d}', gra, (PX1 + 0.16 + i * 0.3, 0.085 + i * 0.17, zm), (0.32, 0.17, w))
    ms = mat_tex('scala_muro', 'piastrelle.webp', 0xdedad0, (4.6 / 2.4, 4.8 / 1.2))
    poligono('scala_muro_1', ms, [(PX1 + 4.6, 0, VANO1), (PX1, 0, VANO1), (PX1, 4.8, VANO1), (PX1 + 4.6, 4.8, VANO1)], [(0, 0), (1, 0), (1, 1), (0, 1)], (0, 0, -1))
    poligono('scala_muro_0', ms, [(PX1, 0, VANO0), (PX1 + 4.6, 0, VANO0), (PX1 + 4.6, 4.8, VANO0), (PX1, 4.8, VANO0)], [(0, 0), (1, 0), (1, 1), (0, 1)], (0, 0, 1))
    sc = mat_tex('scala_cielo', 'cemento.webp', 0x6a645a)
    poligono('scala_cielo', sc, [(PX1, 4.8, VANO0), (PX1 + 4.6, 4.8, VANO0), (PX1 + 4.6, 4.8, VANO1), (PX1, 4.8, VANO1)], [(0, 0), (1, 0), (1, 1), (0, 1)], (0, -1, 0))


# ================================================================== il ferro dell'hangar
def costolone(nome, mat, z, prof=0.3, larg=0.22, n=48):
    """Un arco a cassone sotto la volta, da muro a muro; restituisce i punti per i chiodi."""
    bm = bmesh.new(); anelli = []; ch = []
    for i in range(n + 1):
        t = i / n * math.pi
        x, y = CX + AX * math.cos(t), HM + VB * math.sin(t)
        nx, ny = math.cos(t) / AX, math.sin(t) / VB; k = math.hypot(nx, ny); nx, ny = nx / k, ny / k
        xi, yi = x - nx * prof, y - ny * prof; xo, yo = x - nx * 0.01, y - ny * 0.01
        anelli.append([bm.verts.new(P(xi, yi, z - larg / 2)), bm.verts.new(P(xi, yi, z + larg / 2)),
                       bm.verts.new(P(xo, yo, z + larg / 2)), bm.verts.new(P(xo, yo, z - larg / 2))])
        if 0 < i < n and i % 2 == 0:
            for dz in (-0.07, 0.07):
                ch.append(((xi - nx * 0.003, yi - ny * 0.003, z + dz), (-nx, -ny, 0)))
    for i in range(n):
        a, b = anelli[i], anelli[i + 1]
        for j in range(3):   # dentro e i due fianchi (il dorso tocca la volta)
            k = (j + 3) % 4
            bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
    bm.normal_update()
    for f in bm.faces:   # i fianchi verso fuori, la pancia verso il centro della volta
        f.normal_update(); c = f.calc_center_median()
        if abs(f.normal.y) > 0.7:
            giusto = (-c.y - z) * -f.normal.y > 0
        else:
            giusto = (f.normal.x * (CX - c.x) + f.normal.z * (HM - c.z)) > 0
        if not giusto:
            f.normal_flip()
    _bm_ob(nome, bm, mat, G['guscio'], (0, 0, 0), (0, 0, 0))
    return ch


def ferro():
    c = G['guscio']; cs = G['semplici']
    v = mat_acciaio('verde', lin(0x2e4a3a), 0.4)
    v2 = mat_acciaio('verde_chiaro', lin(0x3e5c4a), 0.45)
    ch = []
    for z in Z_COL:
        # la colonna di metro.js, chiodata, con la piastra
        trave_h(f'ferro_colonna_{z}', c, v, (XC, 0, z), (XC, 4.3, z), alt=0.3, lar=0.3, sp=0.03)
        scatola(f'ferro_piastra_{z}', c, v2, (0.5, 0.025, 0.5), (XC, 0.0125, z))
        for k in range(1, 15):
            for dx in (-0.09, 0.09):
                for s in (-1, 1):
                    ch.append(((XC + dx, k * 0.29, z + s * 0.152), (0, 0, s)))
        # il costolone sotto la volta, e la mensola dove poggia sul muro di fondo
        ch += costolone(f'ferro_costolone_{z}', v, z)
        scatola(f'ferro_mensola_{z}', c, v2, (0.3, 0.55, 0.02), (PX1 - 0.15, HM - 0.2, z))
        scatola(f'ferro_mensola_b_{z}', c, v2, (0.32, 0.025, 0.26), (PX1 - 0.16, HM + 0.07, z))
        for dy in (-0.35, -0.15, 0.05):
            ch.append(((PX1 - 0.15, HM + dy, z + 0.012), (0, 0, 1))); ch.append(((PX1 - 0.15, HM + dy, z - 0.012), (0, 0, -1)))
        # la lesena sul muro di fronte (a -20 c'e' un manifesto: solo la parte alta, su una mensola)
        y0 = FONDO if z != -20 else 2.25
        trave_h(f'ferro_lesena_{z}', c, v, (XW + 0.15, y0, z), (XW + 0.15, HM + 0.05, z), alt=0.3, lar=0.26, sp=0.025, ruota=math.pi / 2)
        if z == -20:
            scatola(f'ferro_lesena_mensola_{z}', c, v2, (0.32, 0.3, 0.02), (XW + 0.16, y0 - 0.15, z))
        k = y0 + 0.25
        while k < HM - 0.05:
            for dz in (-0.08, 0.08):
                ch.append(((XW + 0.302, k, z + dz), (1, 0, 0)))
            k += 0.3
    # la trave lunga in cima alle colonne, da testata a testata
    trave_h('ferro_trave', c, v, (XC, 4.45, -PZ), (XC, 4.45, PZ), alt=0.3, lar=0.22, sp=0.025)
    zz = -PZ + 0.4
    while zz < PZ - 0.3:
        for dx in (-0.07, 0.07):
            ch.append(((XC + dx, 4.3 - 0.002, zz), (0, -1, 0)))
        zz += 0.6
    chiodi('chiodi', cs, v2, ch, r=0.017)


# ================================================================== le luci (per la luce che rimbalza: quelle vere restano in three)
def luci():
    c = G['luci']; sc = bpy.context.scene
    w = bpy.data.worlds.new('mondo'); sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = w.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value = (*lin(0x9ab0a0), 1); bg.inputs['Strength'].default_value = 0.05
    w.light_settings.distance = 1.0

    def area(nome, pos, verso, hexc, potenza, a, b):
        l = bpy.data.lights.new(nome, 'AREA'); l.energy = potenza; l.color = lin(hexc); l.shape = 'RECTANGLE'; l.size = a; l.size_y = b
        o = bpy.data.objects.new(nome, l); c.objects.link(o); o.location = P(*pos); o.rotation_euler = guarda(P(*pos), P(*verso))
        return o

    def punto(nome, pos, hexc, potenza, r=0.1):
        l = bpy.data.lights.new(nome, 'POINT'); l.energy = potenza; l.color = lin(hexc); l.shadow_soft_size = r
        o = bpy.data.objects.new(nome, l); c.objects.link(o); o.location = P(*pos)
    for z in range(-24, 25, 6):   # i neon appesi (quello a +6 e' guasto)
        area(f'neon_{z}', (2.6, 3.0, z), (2.6, 0, z + 0.001), 0xdde8ff, 10 if z == 6 else 32, 1.5, 0.1).rotation_euler.rotate_axis('Z', math.pi / 2)
    punto('scala', (PX1 + 3.4, 3.4, (VANO0 + VANO1) / 2), 0xffd8a0, 40)
    area('uscita', (PX1 + 4.45, 3.9, (VANO0 + VANO1) / 2), (0, 3.9, (VANO0 + VANO1) / 2), 0xffe8c0, 150, 3.2, 2.6)
    punto('mappa', (PX1 - 0.65, 2.7, 8.5), 0xfff0d8, 6)


def costruisci():
    azzera()
    for k in ('guscio', 'semplici', 'luci'):
        G[k] = collezione(k.upper())
    guscio()
    ferro()
    luci()
    print('OGGETTI', len(bpy.data.objects), flush=True)


# ================================================================== la cottura: la luce su una seconda UV, il ferro col suo colore
def esporta(cartella, lato, campioni):
    import numpy as np, time
    sys.modules.pop('cuoci', None)
    import cuoci
    os.makedirs(cartella, exist_ok=True)
    sc = bpy.context.scene
    print('COTTURA SU', gpu(sc), flush=True)
    sc.cycles.max_bounces = 6; sc.cycles.use_adaptive_sampling = False
    obs = cuoci._converti(list(G['guscio'].objects))
    # i pezzi di ferro in uno, i gradini in uno
    resto = [o.name for o in obs if not o.name.startswith(('ferro_', 'gradino_'))]
    fe = cuoci._unisci([o for o in obs if o.name.startswith('ferro_')], 'ferro')
    gd = cuoci._unisci([o for o in bpy.data.objects if o.name.startswith('gradino_')], 'gradini')
    obs = [bpy.data.objects[n] for n in resto] + [fe, gd]
    cuoci._sel(obs); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    # le forme lunghe (muri, volta, banchina, trave) a pezzi di 6 m staccati: se no nell'atlante
    # un'isola di 60 m costringe a rimpicciolire tutto il resto
    for o in obs:
        bm = bmesh.new(); bm.from_mesh(o.data)
        for k in range(-4, 5):
            geom = list(bm.verts) + list(bm.edges) + list(bm.faces)
            r = bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-5, plane_co=(0, -k * 6.0, 0), plane_no=(0, 1, 0))
            taglio = [e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
            if taglio:
                bmesh.ops.split_edges(bm, edges=taglio)
        bm.to_mesh(o.data); bm.free()
    quadro = bpy.data.images.new('quadro', 64, 64)
    for m in {s.material for o in obs for s in o.material_slots if s.material}:
        nt = m.node_tree; n = nt.nodes.get('COTTURA') or nt.nodes.new('ShaderNodeTexImage')
        n.name = 'COTTURA'; n.image = quadro; nt.nodes.active = n
    for o in obs:
        if 'tex' not in o.data.uv_layers:   # la prima UV e' sempre 'tex' (nel sito: uv), la seconda 'luce' (uv1)
            while o.data.uv_layers:
                o.data.uv_layers.remove(o.data.uv_layers[0])
            o.data.uv_layers.new(name='tex')
        lu = o.data.uv_layers.new(name='luce'); o.data.uv_layers.active = lu
        cuoci._sel([o])
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, area_weight=0.0, scale_to_bounds=False, correct_aspect=False)
        bpy.ops.object.mode_set(mode='OBJECT')
        lu = o.data.uv_layers['luce']; a3 = auv = 0.0
        for poly in o.data.polygons:
            a3 += poly.area
            us = [lu.data[li].uv for li in poly.loop_indices]
            for i in range(1, len(us) - 1):
                auv += abs((us[i] - us[0]).cross(us[i + 1] - us[0])) / 2
        k = math.sqrt(a3 / auv) * (2.6 if o.name == 'ferro' else 1.0) if auv > 0 else 1.0
        for d in lu.data:
            d.uv = (d.uv.x * k, d.uv.y * k)
        lu.active_render = True
    # tutte le isole in un atlante solo
    cuoci._sel(obs, obs[0])
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, margin=0.002)
    bpy.ops.object.mode_set(mode='OBJECT')

    def cuoci_in(nome, lt, tipo, filtro, camp, quali):
        t0 = time.time()
        img = bpy.data.images.new(nome, lt, lt, alpha=False, float_buffer=True)
        img.colorspace_settings.name = 'Linear Rec.709'
        for m in {s.material for o in quali for s in o.material_slots if s.material}:
            m.node_tree.nodes['COTTURA'].image = img; m.node_tree.nodes.active = m.node_tree.nodes['COTTURA']
        cuoci._sel(quali, quali[0]); sc.cycles.samples = camp
        kw = dict(type=tipo, margin=8, use_clear=True)
        if filtro:
            kw['pass_filter'] = filtro
        bpy.ops.object.bake(**kw)
        px = np.empty(lt * lt * 4, dtype=np.float32); img.pixels.foreach_get(px)
        print('COTTA', nome, '%.0fs' % (time.time() - t0), flush=True)
        return img, px.reshape(lt, lt, 4)
    # il ferro: colore per occlusione
    _, col = cuoci_in('ferro', lato, 'DIFFUSE', {'COLOR'}, 4, [fe])
    _, ao = cuoci_in('ao', lato, 'AO', None, 64, [fe])
    col[:, :, :3] *= (0.4 + 0.6 * ao[:, :, :1])
    out = col.copy(); out[:, :, :3] = sala._srgb(col[:, :, :3]); out[:, :, 3] = 1
    sala._scrivi(out, lato, os.path.join(cartella, 'metro-ferro.webp'), 84)
    # la luce che rimbalza, su tutto
    img, lu = cuoci_in('luce', lato, 'DIFFUSE', {'INDIRECT'}, campioni, obs)
    cuoci._pulisci(img)
    px = np.empty(lato * lato * 4, dtype=np.float32); img.pixels.foreach_get(px); lu = px.reshape(lato, lato, 4)
    picco = float(np.percentile(lu[:, :, :3].max(axis=2), 99.7)) or 1.0
    guad = 0.92 / picco
    out = lu.copy(); out[:, :, :3] = sala._srgb(lu[:, :, :3] * guad); out[:, :, 3] = 1
    sala._scrivi(out, lato, os.path.join(cartella, 'metro-luce.webp'), 82)
    print('GUADAGNO LUCE', guad, 'picco', picco, flush=True)
    # l'esportazione: le forme con le due UV (tex, luce), il ferro, i chiodi
    for o in obs:
        o['luce_guadagno'] = guad
        for l in list(o.data.uv_layers):
            if l.name not in ('tex', 'luce'):
                o.data.uv_layers.remove(l)
    semplici = cuoci._converti(list(G['semplici'].objects))
    for o in semplici:
        while o.data.uv_layers:
            o.data.uv_layers.remove(o.data.uv_layers[0])
    for o in list(bpy.data.objects):
        if o not in obs and o not in semplici:
            bpy.data.objects.remove(o)
    cuoci._sel(obs + semplici, obs[0])
    p = os.path.join(cartella, 'metro.glb')
    bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_apply=True,
                              export_materials='NONE', export_normals=True, export_texcoords=True, export_extras=True,
                              export_yup=True, export_lights=False, export_cameras=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                              export_draco_position_quantization=14, export_draco_texcoord_quantization=14,
                              export_draco_normal_quantization=10)
    print('ESPORTATO', p, os.path.getsize(p), [o.name for o in obs], flush=True)


if __name__ == '__main__':
    a = args()
    costruisci()
    if a.salva:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a.salva))
    if a.anteprima:
        sala.anteprima(a, CAMERE)
    if a.esporta:
        esporta(os.path.abspath(a.esporta), a.lato, a.campioni)
