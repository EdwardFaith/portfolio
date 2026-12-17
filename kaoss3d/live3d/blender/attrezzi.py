"""Attrezzi comuni per la stanza del live e la porta: coordinate, primitive, materiali procedurali.

Si pensa in coordinate di three.js (x destra, y su, z verso chi guarda); qui si passa a Blender
(x, y, z)_three -> (x, -z, y)_blender. Una rotazione attorno a y di three e' la stessa attorno a z di Blender."""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Euler

R = random.Random(11)          # il caso, sempre uguale


def P(x, y, z):
    return Vector((x, -z, y))


def azzera():
    for c in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras,
              bpy.data.curves, bpy.data.images, bpy.data.collections):
        for x in list(c):
            c.remove(x)


def collezione(nome):
    c = bpy.data.collections.get(nome) or bpy.data.collections.new(nome)
    if c.name not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(c)
    return c


# ------------------------------------------------------------------ materiali
def _nodi(mat):
    try:
        mat.use_nodes = True
    except Exception:
        pass
    return mat.node_tree


def materiale(nome, colore=(0.5, 0.5, 0.5), rug=0.6, emis=None, forza=0.0):
    m = bpy.data.materials.get(nome)
    if m:
        return m
    m = bpy.data.materials.new(nome)
    nt = _nodi(m)
    b = nt.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*colore, 1)
    b.inputs['Roughness'].default_value = rug
    b.inputs['Metallic'].default_value = 0.0
    if emis:
        b.inputs['Emission Color'].default_value = (*emis, 1)
        b.inputs['Emission Strength'].default_value = forza
    return m


class Albero:
    """Un piccolo aiuto per scrivere alberi di nodi senza impazzire."""
    def __init__(self, mat):
        self.nt = _nodi(mat)
        self.n = self.nt.nodes
        self.l = self.nt.links
        self.bsdf = self.n.get('Principled BSDF')
        self.bsdf.inputs['Metallic'].default_value = 0.0

    def nodo(self, tipo, **val):
        x = self.n.new(tipo)
        for k, v in val.items():
            if k in x.inputs:
                x.inputs[k].default_value = v
            else:
                setattr(x, k, v)
        return x

    def unisci(self, a, b):
        self.l.new(a, b)

    def pos(self):
        g = self.n.get('_geo') or self.nodo('ShaderNodeNewGeometry')
        g.name = '_geo'
        return g.outputs['Position']

    def obj(self):
        t = self.n.get('_tc') or self.nodo('ShaderNodeTexCoord')
        t.name = '_tc'
        return t.outputs['Object']

    def rumore(self, vec, scala, det=6, rug=0.55, dist=0.0, stira=None):
        if stira:
            mp = self.nodo('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stira
            self.unisci(vec, mp.inputs['Vector']); vec = mp.outputs['Vector']
        n = self.nodo('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = scala; n.inputs['Detail'].default_value = det
        n.inputs['Roughness'].default_value = rug; n.inputs['Distortion'].default_value = dist
        self.unisci(vec, n.inputs['Vector'])
        return n.outputs['Fac']

    def rampa(self, fac, punti):
        r = self.nodo('ShaderNodeValToRGB')
        el = r.color_ramp.elements
        while len(el) > len(punti):
            el.remove(el[-1])
        while len(el) < len(punti):
            el.new(0.5)
        for e, (p, c) in zip(el, punti):
            e.position = p
            e.color = (*c, 1) if len(c) == 3 else c
        self.unisci(fac, r.inputs['Fac'])
        return r.outputs['Color']

    def mescola(self, a, b, fac, modo='MIX'):
        m = self.nodo('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = modo
        for i, v in ((6, a), (7, b)):
            if isinstance(v, tuple):
                m.inputs[i].default_value = (*v, 1)
            else:
                self.unisci(v, m.inputs[i])
        if isinstance(fac, float):
            m.inputs[0].default_value = fac
        else:
            self.unisci(fac, m.inputs[0])
        return m.outputs[2]

    def colore(self, out):
        self.unisci(out, self.bsdf.inputs['Base Color'])

    def rilievo(self, alt, forza=0.3, dist=0.02):
        b = self.nodo('ShaderNodeBump'); b.inputs['Strength'].default_value = forza; b.inputs['Distance'].default_value = dist
        self.unisci(alt, b.inputs['Height']); self.unisci(b.outputs['Normal'], self.bsdf.inputs['Normal'])


def mat_intonaco(nome='intonaco', blu=(0.06, 0.09, 0.14), blu2=(0.12, 0.16, 0.22)):
    """L'intonaco blu che si scrosta: sotto il cemento chiaro, le colature d'umido, lo sporco in basso."""
    m = bpy.data.materials.get(nome)
    if m:
        return m
    m = bpy.data.materials.new(nome); A = Albero(m); p = A.pos()
    var = A.rumore(p, 0.7, 8, 0.62)
    base = A.mescola(blu, blu2, A.rampa(var, [(0.3, (0, 0, 0)), (0.75, (1, 1, 1))]))
    # scrostato: grandi macchie dal bordo frastagliato
    sc = A.rumore(p, 0.9, 14, 0.7, 0.3)
    mask = A.rampa(sc, [(0.6, (0, 0, 0)), (0.625, (1, 1, 1))])
    sotto = A.mescola((0.30, 0.29, 0.26), (0.18, 0.17, 0.16), A.rumore(p, 6.0, 4))
    c = A.mescola(base, sotto, mask)
    # colature verticali
    col = A.rumore(p, 1.0, 6, 0.6, 0.0, stira=(9, 9, 0.35))
    col = A.rampa(col, [(0.55, (1, 1, 1)), (0.75, (0.35, 0.33, 0.33))])
    c = A.mescola(c, col, 1.0, 'MULTIPLY')
    # macchie scure
    mac = A.rampa(A.rumore(p, 0.35, 5), [(0.45, (1, 1, 1)), (0.7, (0.45, 0.42, 0.42))])
    c = A.mescola(c, mac, 1.0, 'MULTIPLY')
    # puntini di muffa nera, come nel riferimento
    pun = A.rampa(A.rumore(p, 22.0, 2), [(0.70, (1, 1, 1)), (0.74, (0.08, 0.08, 0.08))])
    pun2 = A.rampa(A.rumore(p, 0.6, 3), [(0.5, (1, 1, 1)), (0.62, (0, 0, 0))])
    c = A.mescola(c, pun, pun2, 'MULTIPLY')
    # lo sporco che sale dal pavimento
    sep = A.nodo('ShaderNodeSeparateXYZ'); A.unisci(p, sep.inputs['Vector'])
    mr = A.nodo('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0.0; mr.inputs['From Max'].default_value = 1.4
    A.unisci(sep.outputs['Z'], mr.inputs['Value'])
    sporco = A.rampa(mr.outputs['Result'], [(0.0, (0.35, 0.3, 0.27)), (1.0, (1, 1, 1))])
    c = A.mescola(c, sporco, 1.0, 'MULTIPLY')
    # un velo di ruggine/sangue qua e la' (il riferimento ha colature rosse)
    ross = A.rampa(A.rumore(p, 0.5, 6, 0.6, 0.0, stira=(4, 4, 0.5)), [(0.68, (0, 0, 0)), (0.78, (1, 1, 1))])
    c = A.mescola(c, (0.22, 0.05, 0.04), A.rampa(ross, [(0, (0, 0, 0)), (1, (0.55, 0.55, 0.55))]))
    A.colore(c)
    A.bsdf.inputs['Roughness'].default_value = 0.92
    A.rilievo(sc, 0.25, 0.01)
    return m


def mat_pavimento():
    m = bpy.data.materials.get('pavimento')
    if m:
        return m
    m = bpy.data.materials.new('pavimento'); A = Albero(m); p = A.pos()
    base = A.mescola((0.035, 0.042, 0.052), (0.09, 0.10, 0.11), A.rampa(A.rumore(p, 0.9, 10, 0.62), [(0.3, (0, 0, 0)), (0.8, (1, 1, 1))]))
    # le pozzanghere: piu' scure e blu
    poz = A.rampa(A.rumore(p, 0.28, 4, 0.5, 0.2), [(0.56, (0, 0, 0)), (0.6, (1, 1, 1))])
    c = A.mescola(base, (0.012, 0.018, 0.03), poz)
    # macchie rosse e ruggine
    ro = A.rampa(A.rumore(p, 0.8, 8, 0.65), [(0.66, (0, 0, 0)), (0.72, (0.8, 0.8, 0.8))])
    c = A.mescola(c, (0.14, 0.03, 0.025), ro)
    # granelli chiari (polvere, intonaco caduto)
    gr = A.rampa(A.rumore(p, 40, 2), [(0.72, (0, 0, 0)), (0.76, (1, 1, 1))])
    c = A.mescola(c, (0.25, 0.25, 0.25), gr)
    A.colore(c)
    A.rilievo(A.rumore(p, 9, 6), 0.15, 0.01)
    return m


def mat_soffitto():
    return mat_intonaco('soffitto', (0.04, 0.05, 0.065), (0.07, 0.08, 0.095))


def mat_telo():
    m = bpy.data.materials.get('telo')
    if m:
        return m
    m = bpy.data.materials.new('telo'); A = Albero(m); p = A.pos()
    c = A.mescola((0.035, 0.34, 0.05), (0.06, 0.48, 0.08), A.rampa(A.rumore(p, 2.5, 6), [(0.3, (0, 0, 0)), (0.7, (1, 1, 1))]))
    sp = A.rampa(A.rumore(p, 0.6, 4), [(0.6, (1, 1, 1)), (0.8, (0.7, 0.7, 0.7))])
    A.colore(A.mescola(c, sp, 1.0, 'MULTIPLY'))
    A.bsdf.inputs['Roughness'].default_value = 0.95
    return m


def mat_legno(nome='legno', c1=(0.10, 0.055, 0.03), c2=(0.2, 0.12, 0.07)):
    m = bpy.data.materials.get(nome)
    if m:
        return m
    m = bpy.data.materials.new(nome); A = Albero(m); p = A.pos()
    w = A.nodo('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 3.0; w.inputs['Distortion'].default_value = 6
    w.inputs['Detail'].default_value = 4
    mp = A.nodo('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (0.6, 6, 6)
    A.unisci(p, mp.inputs['Vector']); A.unisci(mp.outputs['Vector'], w.inputs['Vector'])
    c = A.mescola(c1, c2, A.rampa(w.outputs['Fac'], [(0.2, (0, 0, 0)), (0.9, (1, 1, 1))]))
    usura = A.rampa(A.rumore(p, 3, 8), [(0.62, (0, 0, 0)), (0.7, (1, 1, 1))])
    c = A.mescola(c, (0.03, 0.025, 0.022), usura)
    A.colore(c)
    return m


def mat_carta(nome='carta'):
    m = bpy.data.materials.get(nome)
    if m:
        return m
    m = bpy.data.materials.new(nome); A = Albero(m); o = A.obj()
    w = A.nodo('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 1.0; w.bands_direction = 'Y'
    mp = A.nodo('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 34, 1)
    A.unisci(o, mp.inputs['Vector']); A.unisci(mp.outputs['Vector'], w.inputs['Vector'])
    righe = A.rampa(w.outputs['Fac'], [(0.0, (0.25, 0.25, 0.28)), (0.12, (1, 1, 1))])
    # le righe solo in parte: a blocchi, come un testo
    blocchi = A.rampa(A.rumore(o, 9, 2), [(0.45, (1, 1, 1)), (0.5, (0, 0, 0))])
    righe = A.mescola(righe, (1, 1, 1), blocchi)
    c = A.mescola((0.62, 0.61, 0.57), righe, 1.0, 'MULTIPLY')
    sp = A.rampa(A.rumore(A.pos(), 4, 5), [(0.5, (1, 1, 1)), (0.8, (0.55, 0.5, 0.45))])
    A.colore(A.mescola(c, sp, 1.0, 'MULTIPLY'))
    return m


def mat_sporco(nome, colore, rug=0.6, sporco=0.5):
    """Un colore pieno con un velo di polvere e graffi: per plastica, metallo, gomma."""
    m = bpy.data.materials.get(nome)
    if m:
        return m
    m = bpy.data.materials.new(nome); A = Albero(m); p = A.pos()
    v = A.rampa(A.rumore(p, 7, 8), [(0.35, (0.75, 0.75, 0.75)), (0.7, (1.15, 1.15, 1.15))])
    c = A.mescola(colore, v, 1.0, 'MULTIPLY')
    pol = A.rampa(A.rumore(p, 2.5, 6), [(0.5, (0, 0, 0)), (0.85, (sporco, sporco, sporco))])
    A.colore(A.mescola(c, (0.2, 0.2, 0.21), pol))
    A.bsdf.inputs['Roughness'].default_value = rug
    return m


# ------------------------------------------------------------------ geometria
def _ob(nome, me, mat, coll, loc=(0, 0, 0), rot=(0, 0, 0)):
    ob = bpy.data.objects.new(nome, me)
    if mat is not None:
        me.materials.append(mat)
    coll.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = rot
    return ob


def _bm_ob(nome, bm, mat, coll, loc, rot, liscio=False):
    me = bpy.data.meshes.new(nome)
    bm.normal_update(); bm.to_mesh(me); bm.free()
    if liscio:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return _ob(nome, me, mat, coll, loc, rot)


def scatola(nome, coll, mat, dim, pos, yaw=0.0, smusso=0.0, rot=None):
    """dim = (larghezza x, altezza y, profondita' z) in three; pos = centro in three."""
    w, h, d = dim
    bm = bmesh.new(); g = bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=g['verts'])
    ob = _bm_ob(nome, bm, mat, coll, P(*pos), rot or (0, 0, yaw))
    if smusso > 0:
        b = ob.modifiers.new('smusso', 'BEVEL'); b.width = smusso; b.segments = 2; b.limit_method = 'ANGLE'
    return ob


def cilindro(nome, coll, mat, r, h, pos, asse='y', r2=None, seg=24, yaw=0.0, rot=None, liscio=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    if rot is None:
        rot = {'y': (0, 0, yaw), 'x': (0, math.pi / 2, yaw), 'z': (math.pi / 2, 0, yaw)}[asse]
    ob = _bm_ob(nome, bm, mat, coll, P(*pos), rot, liscio)
    if liscio:
        ob.data.polygons.foreach_set('use_smooth', [True] * len(ob.data.polygons))
        try:
            ob.modifiers.new('angoli', 'SMOOTH_BY_ANGLE')
        except Exception:
            pass
    return ob


def sfera(nome, coll, mat, r, pos, sca=(1, 1, 1), seg=16, rumore=0.0):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg // 2), radius=r)
    if rumore:
        for v in bm.verts:
            v.co *= 1 + (R.random() - 0.5) * rumore
    for v in bm.verts:
        v.co.x *= sca[0]; v.co.y *= sca[2]; v.co.z *= sca[1]
    return _bm_ob(nome, bm, mat, coll, P(*pos), (0, 0, 0), True)


def asta(nome, coll, mat, a, b, r):
    """Un cilindro da a a b (punti in three)."""
    A, B = P(*a), P(*b)
    d = B - A
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=r, radius2=r, depth=d.length)
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    ob = _bm_ob(nome, bm, mat, coll, (A + B) / 2, (0, 0, 0), True)
    ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = q
    return ob


def toro(nome, coll, mat, R1, r, pos, rot=(0, 0, 0), arco=1.0):
    bm = bmesh.new()
    n1, n2 = 32, 8
    rings = []
    for i in range(n1 + (0 if arco >= 1 else 1)):
        a = 2 * math.pi * arco * i / n1
        ring = []
        for j in range(n2):
            b = 2 * math.pi * j / n2
            x = (R1 + r * math.cos(b)) * math.cos(a); y = (R1 + r * math.cos(b)) * math.sin(a); z = r * math.sin(b)
            ring.append(bm.verts.new((x, y, z)))
        rings.append(ring)
    m = len(rings)
    for i in range(m if arco >= 1 else m - 1):
        a, b = rings[i], rings[(i + 1) % m]
        for j in range(n2):
            bm.faces.new((a[j], b[j], b[(j + 1) % n2], a[(j + 1) % n2]))
    return _bm_ob(nome, bm, mat, coll, P(*pos), rot, True)


def cavo(nome, coll, mat, punti, r=0.008, ris=6):
    """Un cavo morbido che passa per i punti (in three)."""
    cu = bpy.data.curves.new(nome, 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth = r; cu.bevel_resolution = 1; cu.resolution_u = ris; cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(punti) - 1)
    for bp, p in zip(sp.bezier_points, punti):
        bp.co = P(*p); bp.handle_left_type = bp.handle_right_type = 'AUTO'
    ob = bpy.data.objects.new(nome, cu); coll.objects.link(ob)
    cu.materials.append(mat)
    return ob


def piano(nome, coll, mat, w, h, pos, rot, nx=1, ny=1):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=nx, y_segments=ny, size=0.5)
    for v in bm.verts:
        v.co.x *= w; v.co.y *= h
    return _bm_ob(nome, bm, mat, coll, P(*pos), rot)


def testo(nome, coll, mat, scritta, dim, pos, rot, spessore=0.002):
    cu = bpy.data.curves.new(nome, 'FONT'); cu.body = scritta; cu.size = dim; cu.extrude = spessore
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    ob = bpy.data.objects.new(nome, cu); coll.objects.link(ob)
    ob.location = P(*pos); ob.rotation_euler = rot
    cu.materials.append(mat)
    return ob


def guarda(da, a):
    d = (Vector(a) - Vector(da)).normalized()
    return d.to_track_quat('-Z', 'Y').to_euler()


def gpu(sc):
    sc.render.engine = 'CYCLES'
    try:
        pref = bpy.context.preferences.addons['cycles'].preferences
        for tipo in ('OPTIX', 'CUDA'):
            try:
                pref.compute_device_type = tipo
                pref.get_devices()
                if any(d.type == tipo for d in pref.devices):
                    for d in pref.devices:
                        d.use = d.type == tipo
                    sc.cycles.device = 'GPU'
                    return tipo
            except Exception:
                pass
    except Exception:
        pass
    return 'CPU'
