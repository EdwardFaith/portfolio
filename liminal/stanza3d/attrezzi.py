# ============================================================
#  GLI ATTREZZI: i materiali, le forme semplici, le luci, il render.
#  Li usano stanza.py (la navata) e pezzi.py (il banco, i televisori...)
# ============================================================
import bpy, bmesh, math, random, os
from mathutils import Vector

R = random.Random(77)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---------------------------------------------------------------- i materiali
MAT, LUCI = {}, []


def mat(nome, col, ruv=0.6, metallo=0.0, luce=None, forza=0.0, grana=0.0, scala=6.0, nebbia=1.0):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    p = n['Principled BSDF']; out = n['Material Output']
    p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = ruv; p.inputs['Metallic'].default_value = metallo
    if luce:
        p.inputs['Emission Color'].default_value = (*luce, 1); p.inputs['Emission Strength'].default_value = forza; LUCI.append(p.inputs['Emission Strength'])
    if grana:
        g = n.new('ShaderNodeNewGeometry'); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scala; t.inputs['Detail'].default_value = 6
        b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = grana; b.inputs['Distance'].default_value = 0.05
        l.new(g.outputs['Position'], t.inputs['Vector']); l.new(t.outputs['Fac'], b.inputs['Height']); l.new(b.outputs['Normal'], p.inputs['Normal'])
    velo(m, p.outputs[0], nebbia)
    MAT[nome] = m
    return m


def velo(m, da, quanto):
    """la foschia: lontano le cose prendono il colore della fornace (solo per chi guarda, non fa luce)"""
    n, l = m.node_tree.nodes, m.node_tree.links; out = n['Material Output']
    if quanto <= 0: l.new(da, out.inputs[0]); return
    cam = n.new('ShaderNodeCameraData'); mr = n.new('ShaderNodeMapRange'); lp = n.new('ShaderNodeLightPath'); mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'
    mr.inputs['From Min'].default_value = 10; mr.inputs['From Max'].default_value = 46; mr.inputs['To Max'].default_value = 0.34 * quanto
    em = n.new('ShaderNodeEmission'); em.inputs[0].default_value = (0.42, 0.020, 0.085, 1); em.inputs[1].default_value = 0.50; LUCI.append(em.inputs[1])
    mx = n.new('ShaderNodeMixShader')
    l.new(cam.outputs['View Distance'], mr.inputs['Value']); l.new(mr.outputs[0], mu.inputs[0]); l.new(lp.outputs['Is Camera Ray'], mu.inputs[1])
    l.new(mu.outputs[0], mx.inputs[0]); l.new(da, mx.inputs[1]); l.new(em.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], out.inputs[0])


mat('ferro', (0.030, 0.012, 0.018), 0.42, 0.75, grana=0.25)
mat('armadio', (0.020, 0.010, 0.014), 0.38, 0.6)
mat('feritoia', (0.004, 0.002, 0.003), 0.7)
mat('pietra', (0.075, 0.030, 0.040), 0.72, 0.0, grana=0.7, scala=3.0)
mat('volta', (0.045, 0.014, 0.022), 0.85, 0.0, grana=0.8, scala=2.0)
mat('cavo', (0.010, 0.004, 0.006), 0.45, 0.1)
mat('ruggine', (0.16, 0.045, 0.025), 0.7, 0.4, grana=0.8, scala=9.0)
mat('maceria', (0.055, 0.022, 0.028), 0.85, 0.0, grana=0.9, scala=5.0)
mat('ledR', (0, 0, 0), luce=(1.0, 0.06, 0.22), forza=7.0, nebbia=0.3)
mat('ledC', (0, 0, 0), luce=(0.12, 1.0, 0.70), forza=5.0, nebbia=0.3)
mat('ledA', (0, 0, 0), luce=(1.0, 0.45, 0.12), forza=6.0, nebbia=0.3)
mat('filo', (0, 0, 0), luce=(1.0, 0.07, 0.24), forza=1.5, nebbia=0.3)
mat('neon', (0, 0, 0), luce=(1.0, 0.16, 0.36), forza=9.0, nebbia=0.0)
mat('neonmorto', (0.10, 0.02, 0.04), 0.3, luce=(1.0, 0.1, 0.3), forza=0.12, nebbia=0.0)
mat('latte', (0.95, 0.88, 0.80), 0.10, luce=(1.0, 0.70, 0.56), forza=0.16, nebbia=0.4)
mat('tanica', (0.95, 0.80, 0.70), 0.25, luce=(1.0, 0.50, 0.40), forza=0.50, nebbia=0.4)
mat('lava', (0, 0, 0), luce=(1.0, 0.10, 0.16), forza=14.0, nebbia=0.0)
mat('piombo', (0.008, 0.002, 0.004), 0.55, 0.3, nebbia=0.0)

v = mat('vetro', (0.8, 0.9, 0.9), 0.04, nebbia=0.0); p = v.node_tree.nodes['Principled BSDF']; p.inputs['Transmission Weight'].default_value = 1.0; p.inputs['IOR'].default_value = 1.12


# ---------------------------------------------------------------- i pezzi: si accumulano per (strato, materiale)
PEZZI = {}


def _p(st, ma): return PEZZI.setdefault((st, ma), ([], []))


def scatola(st, ma, x, y, z, sx, sy, sz, rz=0.0, rx=0.0, ry=0.0):
    V, F = _p(st, ma); k = len(V); cz, sn = math.cos(rz), math.sin(rz); cx, sx_ = math.cos(rx), math.sin(rx); cy, sy_ = math.cos(ry), math.sin(ry)
    for i in range(8):
        a, b, c = (sx / 2 if i & 1 else -sx / 2), (sy / 2 if i & 2 else -sy / 2), (sz / 2 if i & 4 else -sz / 2)
        b, c = b * cx - c * sx_, b * sx_ + c * cx; a, c = a * cy + c * sy_, -a * sy_ + c * cy; a, b = a * cz - b * sn, a * sn + b * cz
        V.append((x + a, y + b, z + c))
    for f in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)): F.append(tuple(k + q for q in f))


def tubo(st, ma, punti, r, lati=8, chiuso=False):
    """un tubo lungo una fila di punti; r puo' essere una funzione di u (0..1)"""
    V, F = _p(st, ma); P = [Vector(p) for p in punti]; n = len(P); k = len(V); su = None
    for i in range(n):
        a = P[(i - 1) % n] if (i or chiuso) else P[0]; b = P[(i + 1) % n] if (i < n - 1 or chiuso) else P[-1]
        t = (b - a).normalized()
        if su is None: su = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((0, 1, 0))
        q = t.cross(su); q = q.normalized() if q.length > 1e-5 else Vector((1, 0, 0)); su = q.cross(t).normalized(); rr = r(i / max(1, n - 1)) if callable(r) else r
        for j in range(lati): w = j / lati * math.tau; V.append(tuple(P[i] + (q * math.cos(w) + su * math.sin(w)) * rr))
    for i in range(n if chiuso else n - 1):
        for j in range(lati): i2 = (i + 1) % n; j2 = (j + 1) % lati; F.append((k + i * lati + j, k + i * lati + j2, k + i2 * lati + j2, k + i2 * lati + j))
    if not chiuso: F.append(tuple(k + j for j in reversed(range(lati)))); F.append(tuple(k + (n - 1) * lati + j for j in range(lati)))


def sasso(st, ma, x, y, z, s):
    V, F = _p(st, ma); k = len(V); n, h = 7, 4
    for i in range(h + 1):
        fi = i / h * math.pi
        for j in range(n): th = j / n * math.tau; q = s * (0.7 + R.random() * 0.55); V.append((x + math.sin(fi) * math.cos(th) * q, y + math.sin(fi) * math.sin(th) * q, z + math.cos(fi) * q * 0.7))
    for i in range(h):
        for j in range(n): j2 = (j + 1) % n; F.append((k + i * n + j, k + (i + 1) * n + j, k + (i + 1) * n + j2, k + i * n + j2))


def pende(a, b, giu, n=16):
    a, b = Vector(a), Vector(b); return [tuple(a.lerp(b, i / n) - Vector((0, 0, giu * 4 * (i / n) * (1 - i / n)))) for i in range(n + 1)]


# ---------------------------------------------------------------- dai pezzi agli oggetti
SPIGOLI = ('armadio', 'feritoia', 'ledR', 'ledC', 'ledA', 'scacchi', 'maceria', 'lava', 'rosone')   # questi restano a facce vive


def liscia(me, gradi=38): me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(gradi))


def dritte(me):
    """le facce guardano tutte in fuori: serve al vetro e ai tagli"""
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()


def monta():
    """gli oggetti veri, uno per strato e materiale"""
    fatti = []
    for (st, ma), (V, F) in PEZZI.items():
        me = bpy.data.meshes.new(st + '_' + ma); me.from_pydata(V, [], F); me.materials.append(MAT[ma]); me.validate(); dritte(me)
        if ma not in SPIGOLI: liscia(me)
        ob = bpy.data.objects.new(st + '_' + ma, me); sc.collection.objects.link(ob); ob['strato'] = st; fatti.append(ob)
    PEZZI.clear()
    return fatti


def area(nome, pos, verso, lato, watt, col):
    a = bpy.data.lights.new(nome, 'AREA'); a.shape = 'DISK'; a.size = lato; a.energy = watt; a.color = col; o = bpy.data.objects.new(nome, a); o.location = pos
    o.rotation_euler = (Vector(verso) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; o.visible_glossy = False; sc.collection.objects.link(o); return o


def mondo(col, forza):
    w = bpy.data.worlds.new('buio'); sc.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*col, 1); b.inputs[1].default_value = forza; return b


def rendi(file, campioni, trasparente):
    rd = sc.render; rd.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = campioni; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.03; cy.use_denoising = True
    cy.max_bounces = 5; cy.diffuse_bounces = 2; cy.glossy_bounces = 3; cy.transmission_bounces = 4; cy.transparent_max_bounces = 4; cy.sample_clamp_indirect = 4; cy.caustics_reflective = False; cy.caustics_refractive = False
    rd.film_transparent = trasparente; sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0.0
    rd.image_settings.file_format = 'PNG'; rd.image_settings.color_mode = 'RGBA' if trasparente else 'RGB'; rd.image_settings.color_depth = '8'
    rd.filepath = file; bpy.ops.render.render(write_still=True)
