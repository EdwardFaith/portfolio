"""Attrezzi comuni: collezioni, primitive (bmesh), oggetti che condividono la mesh, il caso ripetibile."""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix

R = random.Random(7)          # il caso, sempre uguale: la scena esce identica a ogni giro


def collezione(nome, padre=None):
    c = bpy.data.collections.get(nome) or bpy.data.collections.new(nome)
    p = padre or bpy.context.scene.collection
    if c.name not in p.children:
        p.children.link(c)
    return c


def liscia(me, si=True):
    me.polygons.foreach_set('use_smooth', [si] * len(me.polygons))


def mesh_da_bm(nome, bm, liscio=False):
    me = bpy.data.meshes.new(nome)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    if liscio:
        liscia(me)
    return me


def oggetto(nome, me, mat=None, coll=None, loc=(0, 0, 0), rot=(0, 0, 0), sca=(1, 1, 1), padre=None):
    ob = bpy.data.objects.new(nome, me)
    if mat is not None and me is not None and len(me.materials) == 0:
        me.materials.append(mat)
    (coll or bpy.context.scene.collection).objects.link(ob)
    ob.location = loc
    ob.rotation_euler = rot
    ob.scale = sca
    if padre is not None:
        ob.parent = padre
    return ob


def vuoto(nome, coll=None, loc=(0, 0, 0), rot=(0, 0, 0), padre=None):
    ob = bpy.data.objects.new(nome, None)
    ob.empty_display_size = 0.1
    (coll or bpy.context.scene.collection).objects.link(ob)
    ob.location = loc
    ob.rotation_euler = rot
    if padre is not None:
        ob.parent = padre
    return ob


# ---------------- primitive in bmesh (gia' trasformate dentro la mesh) ----------------
def bm_cubo(bm, sx, sy, sz, centro=(0, 0, 0)):
    g = bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=g['verts'])
    bmesh.ops.translate(bm, vec=centro, verts=g['verts'])
    return g['verts']


def bm_cilindro(bm, r1, r2, h, seg=24, centro=(0, 0, 0), asse='Z', tappi=True):
    g = bmesh.ops.create_cone(bm, cap_ends=tappi, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=h)
    v = g['verts']
    if asse == 'X':
        bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'), verts=v)
    elif asse == 'Y':
        bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'X'), verts=v)
    bmesh.ops.translate(bm, vec=centro, verts=v)
    return v


def bm_sfera(bm, r, u=24, v=16, centro=(0, 0, 0), scala=(1, 1, 1)):
    bm.loops.layers.uv.verify()
    g = bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r, calc_uvs=True)
    bmesh.ops.scale(bm, vec=scala, verts=g['verts'])
    bmesh.ops.translate(bm, vec=centro, verts=g['verts'])
    return g['verts']


def bm_tubo(bm, punti, r, seg=10, tappi=False):
    """Un tubo che segue una spezzata (per corni, tube, archi del telaio): anelli orientati sulla tangente."""
    anelli = []
    n = len(punti)
    for i, p in enumerate(punti):
        p = Vector(p)
        a = Vector(punti[max(i - 1, 0)]); b = Vector(punti[min(i + 1, n - 1)])
        t = (b - a).normalized()
        su = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))
        x = t.cross(su).normalized(); y = t.cross(x).normalized()
        rr = r(i / (n - 1)) if callable(r) else r
        anelli.append([bm.verts.new(p + (x * math.cos(k * 2 * math.pi / seg) + y * math.sin(k * 2 * math.pi / seg)) * rr) for k in range(seg)])
    for i in range(n - 1):
        A, B = anelli[i], anelli[i + 1]
        for k in range(seg):
            bm.faces.new((A[k], A[(k + 1) % seg], B[(k + 1) % seg], B[k]))
    if tappi:
        bm.faces.new(list(reversed(anelli[0])))
        bm.faces.new(anelli[-1])


def bm_prisma(bm, contorno, z0, z1):
    """Estrude un contorno 2D (lista di (x,y), antiorario) da z0 a z1."""
    giu = [bm.verts.new((x, y, z0)) for x, y in contorno]
    su = [bm.verts.new((x, y, z1)) for x, y in contorno]
    n = len(contorno)
    bm.faces.new(list(reversed(giu)))
    bm.faces.new(su)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((giu[i], giu[j], su[j], su[i]))


def smussa(ob, w=0.02, seg=2):
    m = ob.modifiers.new('smusso', 'BEVEL')
    m.width = w
    m.segments = seg
    m.limit_method = 'ANGLE'
    return m


def suddividi(ob, livelli=2):
    m = ob.modifiers.new('suddivisione', 'SUBSURF')
    m.levels = livelli
    m.render_levels = livelli
    return m


def guarda(da, a):
    """La rotazione (euler) che porta l'asse -Z verso a: per camere e luci."""
    d = Vector(a) - Vector(da)
    return d.to_track_quat('-Z', 'Y').to_euler()


def verso_z(direzione):
    """Una matrice di rotazione che porta l'asse +Z su direzione."""
    return Vector(direzione).normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()


class Pezzi:
    """Un unico bmesh con piu' materiali: ogni pezzo aggiunto prende il suo slot. Restituisce i vertici nuovi
    (per spostarli/ruotarli dopo)."""

    def __init__(self):
        self.bm = bmesh.new()
        self.mats = []

    def __call__(self, mat, fz, *a, liscio=False, **k):
        if mat not in self.mats:
            self.mats.append(mat)
        idx = self.mats.index(mat)
        # (l'ordine delle sequenze bmesh non e' quello di creazione: i pezzi nuovi si trovano per differenza)
        prima_v, prima_f = set(self.bm.verts), set(self.bm.faces)
        fz(self.bm, *a, **k)
        for f in self.bm.faces:
            if f not in prima_f:
                f.material_index = idx
                f.smooth = liscio
        return [v for v in self.bm.verts if v not in prima_v]

    def muovi(self, verts, mat4):
        bmesh.ops.transform(self.bm, matrix=mat4, verts=verts)

    def mesh(self, nome):
        me = bpy.data.meshes.new(nome)
        self.bm.normal_update()
        self.bm.to_mesh(me)
        self.bm.free()
        for m in self.mats:
            me.materials.append(m)
        return me


def base(asse_z, verso_y=None):
    """Matrice 4x4 di rotazione: l'asse +Z va su asse_z; il +Y va il piu' vicino possibile a verso_y."""
    z = Vector(asse_z).normalized()
    y = Vector(verso_y if verso_y is not None else ((0, 0, 1) if abs(z.z) < 0.9 else (0, 1, 0)))
    y = (y - z * y.dot(z)).normalized()
    x = y.cross(z).normalized()
    m = Matrix((x, y, z)).transposed()
    return m.to_4x4()


def trasla(v):
    return Matrix.Translation(Vector(v))
