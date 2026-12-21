"""Attrezzi comuni per i modelli dell'hangar (Blender 5.x, da riga di comando).
Ogni modello: geometria + UV0 (ripetuta, 1 giro di texture ogni SCALA_UV metri) + UV1 (atlante
dell'occlusione cotta). Il .glb porta solo i nomi dei materiali: i materiali veri li fa three.js
(hangar.js) con le texture di kaoss3d/hangar/tex. Qui i materiali servono solo per l'anteprima."""
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix, Euler
from pathlib import Path

QUI = Path(__file__).resolve().parent
OUT = QUI.parent / 'hangar'
TEX = OUT / 'tex'


def azzera():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.unit_settings.system = 'METRIC'
    return sc


def collega(ob, col=None):
    (col or bpy.context.scene.collection).objects.link(ob)
    return ob


def da_bmesh(nome, bm, mat=None):
    me = bpy.data.meshes.new(nome); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(nome, me); collega(ob)
    if mat: ob.data.materials.append(mat)
    return ob


def cubo(nome, dim, pos=(0, 0, 0), rot=(0, 0, 0), mat=None, smusso=0.0, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(dim), verts=bm.verts)
    ob = da_bmesh(nome, bm, mat)
    if smusso > 0: smussa(ob, smusso, seg)
    ob.location = pos; ob.rotation_euler = rot
    return ob


def cilindro(nome, r, h, pos=(0, 0, 0), rot=(0, 0, 0), mat=None, lati=24, r2=None, tappi=True, smusso=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=tappi, cap_tris=False, segments=lati, radius1=r, radius2=r if r2 is None else r2, depth=h)
    ob = da_bmesh(nome, bm, mat)
    if smusso > 0: smussa(ob, smusso, 2, angolo=40)
    ob.location = pos; ob.rotation_euler = rot
    return ob


def sfera(nome, r, pos=(0, 0, 0), scala=(1, 1, 1), mat=None, seg=24, anelli=14):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=anelli, radius=r)
    bmesh.ops.scale(bm, vec=Vector(scala), verts=bm.verts)
    ob = da_bmesh(nome, bm, mat); ob.location = pos
    for p in ob.data.polygons: p.use_smooth = True
    return ob


def toro(nome, R, r, pos=(0, 0, 0), rot=(0, 0, 0), mat=None, seg=32, segr=10):
    bm = bmesh.new()
    vs = []
    for i in range(seg):
        a = i / seg * 2 * math.pi
        anello = []
        for k in range(segr):
            b = k / segr * 2 * math.pi
            anello.append(bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b))))
        vs.append(anello)
    for i in range(seg):
        for k in range(segr):
            bm.faces.new((vs[i][k], vs[(i + 1) % seg][k], vs[(i + 1) % seg][(k + 1) % segr], vs[i][(k + 1) % segr]))
    ob = da_bmesh(nome, bm, mat); ob.location = pos; ob.rotation_euler = rot
    for p in ob.data.polygons: p.use_smooth = True
    return ob


def tubo(nome, punti, r, mat=None, lati=8, ris=4, rastremato=None, chiuso=False, torsione=0.0):
    """un tubo lungo una curva liscia (bezier dai punti), convertito in mesh"""
    cu = bpy.data.curves.new(nome, 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth = r; cu.bevel_resolution = max(1, lati // 4 - 1); cu.resolution_u = ris
    cu.use_fill_caps = True; cu.twist_mode = 'MINIMUM'
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(punti) - 1)
    for bp, p in zip(sp.bezier_points, punti):
        bp.co = Vector(p); bp.handle_left_type = bp.handle_right_type = 'AUTO'
    if chiuso: sp.use_cyclic_u = True
    if rastremato:
        for bp, s in zip(sp.bezier_points, rastremato): bp.radius = s
    ob = bpy.data.objects.new(nome, cu); collega(ob)
    if mat: cu.materials.append(mat)
    return in_mesh(ob)


def in_mesh(ob):
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True)
    bpy.ops.object.convert(target='MESH')
    return bpy.context.view_layer.objects.active


def smussa(ob, larghezza, seg=2, angolo=35):
    m = ob.modifiers.new('smusso', 'BEVEL'); m.width = larghezza; m.segments = seg
    m.limit_method = 'ANGLE'; m.angle_limit = math.radians(angolo); m.harden_normals = False
    applica(ob)
    liscia(ob, 40)
    return ob


def applica(ob):
    bpy.context.view_layer.objects.active = ob
    for m in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


def liscia(ob, gradi=35):
    """ombreggiatura liscia sotto l'angolo, spigoli vivi sopra"""
    me = ob.data
    for p in me.polygons: p.use_smooth = True
    bm = bmesh.new(); bm.from_mesh(me)
    for e in bm.edges:
        if len(e.link_faces) == 2:
            e.smooth = e.calc_face_angle(0) < math.radians(gradi)
    bm.to_mesh(me); bm.free()


def suddividi(ob, livelli=2):
    m = ob.modifiers.new('sub', 'SUBSURF'); m.levels = livelli; m.render_levels = livelli
    applica(ob)
    for p in ob.data.polygons: p.use_smooth = True
    return ob


def piastre(ob, inset=0.012, rilievo=0.018, profondo=0.006, smusso=0.004, scelta=None):
    """corazza a piastre: ogni faccia diventa una piastra separata da una fuga.
    `scelta(face)` decide quali facce diventano piastre (default: tutte)."""
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.faces.ensure_lookup_table()
    facce = [f for f in bm.faces if (scelta is None or scelta(f))]
    res = bmesh.ops.inset_individual(bm, faces=facce, thickness=inset, depth=-profondo, use_even_offset=True)
    est = bmesh.ops.extrude_discrete_faces(bm, faces=facce)
    for f in est['faces']:
        n = f.normal.copy()
        for v in f.verts: v.co += n * rilievo
    bm.to_mesh(ob.data); bm.free()
    if smusso: smussa(ob, smusso, 1, 30)
    return ob


def unisci(nome, obs):
    obs = [o for o in obs if o]
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active; ob.name = nome; ob.data.name = nome
    return ob


def fissa(ob):
    """applica posizione/rotazione/scala nella mesh"""
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return ob


def perno(ob, p):
    """sposta l'origine dell'oggetto in p (coordinate del mondo) senza muovere la mesh"""
    p = Vector(p)
    mw = ob.matrix_world.copy()
    d = mw.inverted() @ p
    ob.data.transform(Matrix.Translation(-d))
    ob.matrix_world = mw @ Matrix.Translation(d)
    return ob


def padre(figlio, genitore):
    mw = figlio.matrix_world.copy()
    figlio.parent = genitore
    figlio.matrix_world = mw


# ---------------------------------------------------------------- materiali (anteprima)
_img = {}


def immagine(nome, colore=True):
    if nome not in _img:
        im = bpy.data.images.load(str(TEX / f'{nome}.webp'))
        if not colore: im.colorspace_settings.name = 'Non-Color'
        _img[nome] = im
    return _img[nome]


def materiale(nome, colore=(0.2, 0.2, 0.2), metallo=0.8, ruvido=0.45, tex='metallo', emissione=None, forza=8.0, trasp=None):
    """un materiale PBR; il nome conta (three.js lo riconosce dal nome)"""
    m = bpy.data.materials.new(nome); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*colore, 1)
    b.inputs['Metallic'].default_value = metallo
    b.inputs['Roughness'].default_value = ruvido
    if tex:
        tc = nt.nodes.new('ShaderNodeTexCoord'); uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap'
        col = nt.nodes.new('ShaderNodeTexImage'); col.image = immagine(tex + '_col')
        mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
        mix.inputs['A'].default_value = (*colore, 1)
        nt.links.new(uv.outputs['UV'], col.inputs['Vector']); nt.links.new(col.outputs['Color'], mix.inputs['B'])
        nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
        orm = nt.nodes.new('ShaderNodeTexImage'); orm.image = immagine(tex + '_orm', False)
        sep = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(uv.outputs['UV'], orm.inputs['Vector']); nt.links.new(orm.outputs['Color'], sep.inputs['Color'])
        mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = ruvido / 0.55
        nt.links.new(sep.outputs['Green'], mul.inputs[0]); nt.links.new(mul.outputs['Value'], b.inputs['Roughness'])
        nor = nt.nodes.new('ShaderNodeTexImage'); nor.image = immagine(tex + '_nor', False)
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 0.8
        nt.links.new(uv.outputs['UV'], nor.inputs['Vector']); nt.links.new(nor.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    if emissione:
        b.inputs['Emission Color'].default_value = (*emissione, 1); b.inputs['Emission Strength'].default_value = forza
    if trasp is not None:
        b.inputs['Alpha'].default_value = trasp
    return m


def mat_di(ob, m):
    ob.data.materials.clear(); ob.data.materials.append(m)
    return ob


# ---------------------------------------------------------------- UV
def uv_scatola(ob, scala=1.0):
    """UV0: proiezione a scatola in metri (1 unità UV = `scala` metri)"""
    me = ob.data
    if not me.uv_layers: me.uv_layers.new(name='UVMap')
    uv = me.uv_layers[0]; uv.name = 'UVMap'
    mw = ob.matrix_world
    nmat = mw.to_3x3().inverted().transposed()
    for p in me.polygons:
        n = (nmat @ p.normal); a = [abs(n.x), abs(n.y), abs(n.z)]
        k = a.index(max(a))
        for li in p.loop_indices:
            co = mw @ me.vertices[me.loops[li].vertex_index].co
            if k == 0: u, v = co.y, co.z
            elif k == 1: u, v = co.x, co.z
            else: u, v = co.x, co.y
            uv.data[li].uv = (u / scala, v / scala)


def uv_atlante(obs, margine=0.004):
    """UV1 ('AO'): un atlante unico per tutti gli oggetti, per cuocere l'occlusione"""
    for o in obs:
        if 'AO' not in o.data.uv_layers: o.data.uv_layers.new(name='AO')
        o.data.uv_layers.active = o.data.uv_layers['AO']
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=margine, area_weight=0.0, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(margin=margine, rotate=True)
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in obs: o.data.uv_layers.active = o.data.uv_layers['UVMap']


def cuoci_ao(obs, nome, lato=2048, campioni=64, distanza=0.6):
    """cuoce l'occlusione ambientale di tutti gli oggetti nell'atlante UV1 e la salva in webp"""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = campioni
    sc.world = sc.world or bpy.data.worlds.new('mondo')
    sc.world.light_settings.distance = distanza
    im = bpy.data.images.new(nome, lato, lato, alpha=False, float_buffer=False); im.colorspace_settings.name = 'Non-Color'
    nodi = []
    for o in obs:
        for m in o.data.materials:
            if not m.use_nodes: m.use_nodes = True
            n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im
            m.node_tree.nodes.active = n; nodi.append((m, n))
        o.data.uv_layers.active = o.data.uv_layers['AO']
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    sc.render.bake.margin = 6
    bpy.ops.object.bake(type='AO', margin=6, use_clear=True)
    for m, n in nodi: m.node_tree.nodes.remove(n)
    for o in obs: o.data.uv_layers.active = o.data.uv_layers['UVMap']
    tmp = OUT / f'{nome}.png'
    im.filepath_raw = str(tmp); im.file_format = 'PNG'; im.save()
    from PIL import Image, ImageFilter
    Image.open(tmp).convert('L').filter(ImageFilter.GaussianBlur(0.6)).save(OUT / f'{nome}.webp', quality=85, method=6)
    tmp.unlink()
    print('occlusione cotta', nome)


def esporta(path, obs=None):
    for o in bpy.context.selected_objects: o.select_set(False)
    sel = obs is not None
    if sel:
        for o in obs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', use_selection=sel,
                              export_materials='EXPORT', export_image_format='NONE', export_texcoords=True, export_normals=True,
                              export_apply=True, export_yup=True, export_extras=True, export_cameras=False, export_lights=False,
                              export_animations=False)
    print('esportato', path, os.path.getsize(path) // 1024, 'KB')


def conta_triangoli(obs):
    t = 0
    for o in obs:
        if o.type == 'MESH':
            for p in o.data.polygons: t += len(p.vertices) - 2
    return t


# ---------------------------------------------------------------- anteprima
def studio(centro=(0, 0, 0.6), distanza=4.0, alt=25, azim=-35, lato=(1100, 1100), campioni=64, sfondo=0.035, lente=50):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = campioni; sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = lato
    sc.view_settings.view_transform = 'AgX'
    w = sc.world or bpy.data.worlds.new('mondo'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (sfondo, sfondo, sfondo * 1.08, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
    # il piano grigio dello studio
    pav = cubo('_studio', (40, 40, 0.01), (0, 0, -0.005), mat=materiale('_studio', (0.08, 0.085, 0.09), 0, 0.6, tex=None))
    c = Vector(centro)
    a, e = math.radians(azim), math.radians(alt)
    cam_d = bpy.data.cameras.new('cam'); cam_d.lens = lente
    cam = bpy.data.objects.new('cam', cam_d); collega(cam)
    cam.location = c + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * distanza
    cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    for nome, pos, en, dim, col in [('chiave', (3, -3, 5), 900, 2.5, (1, 0.96, 0.9)), ('riempi', (-4, -2, 2.5), 250, 3, (0.8, 0.88, 1)), ('contro', (0, 4, 4), 700, 2, (1, 1, 1))]:
        ld = bpy.data.lights.new(nome, 'AREA'); ld.energy = en; ld.size = dim; ld.color = col
        lo = bpy.data.objects.new(nome, ld); collega(lo); lo.location = c + Vector(pos)
        lo.rotation_euler = (c - lo.location).to_track_quat('-Z', 'Y').to_euler()
    return pav


def fotografa(path):
    sc = bpy.context.scene; sc.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    print('foto', path)


def irregolare(ob, frazione=0.45, seed=1, sopra=None):
    """unisce a caso facce vicine: le piastre diventano grandi e irregolari, non una griglia"""
    import random as _r
    rr = _r.Random(seed)
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.edges.ensure_lookup_table()
    sel = [e for e in bm.edges if len(e.link_faces) == 2 and rr.random() < frazione and (sopra is None or sopra(e))]
    # niente due spigoli della stessa faccia: così le piastre restano convesse
    usate, scelti = set(), []
    for e in sel:
        fs = {f.index for f in e.link_faces}
        if fs & usate: continue
        usate |= fs; scelti.append(e)
    bmesh.ops.dissolve_edges(bm, edges=scelti, use_verts=False)
    bm.to_mesh(ob.data); bm.free()
    return ob


def ik2(d, dz, l1, l2):
    """due ossa nel piano: (beccheggio dell'osso 1, piega dell'osso 2), ginocchio in alto"""
    dist = max(1e-4, min(math.hypot(d, dz), l1 + l2 - 1e-4))
    a = math.atan2(dz, d) + math.acos(max(-1, min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist))))
    inter = math.acos(max(-1, min(1, (l1 * l1 + l2 * l2 - dist * dist) / (2 * l1 * l2))))
    return a, -(math.pi - inter)


def griglia(nome, punti, chiusa_v=True, mat=None):
    """mesh da una griglia di punti [i][j] (i lungo, j intorno)"""
    bm = bmesh.new()
    vs = [[bm.verts.new(p) for p in riga] for riga in punti]
    nj = len(punti[0])
    for i in range(len(vs) - 1):
        for j in range(nj if chiusa_v else nj - 1):
            j2 = (j + 1) % nj
            bm.faces.new((vs[i][j], vs[i + 1][j], vs[i + 1][j2], vs[i][j2]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = da_bmesh(nome, bm, mat)
    for p in ob.data.polygons: p.use_smooth = True
    return ob


def sezione(c, t, su, w, h, n=20, esp=2.6, piatto=None):
    """anello di punti: superellisse larga w, alta h, centrata in c, perpendicolare a t"""
    t = Vector(t).normalized(); lato = t.cross(Vector(su)).normalized(); su2 = lato.cross(t).normalized()
    out = []
    for j in range(n):
        a = j / n * 2 * math.pi
        ca, sa = math.cos(a), math.sin(a)
        x = math.copysign(abs(ca) ** (2 / esp), ca) * w / 2
        y = math.copysign(abs(sa) ** (2 / esp), sa) * h / 2
        if piatto is not None and y < -piatto * h / 2: y = -piatto * h / 2
        out.append(Vector(c) + lato * x + su2 * y)
    return out


def ingranaggio(nome, r, denti, spessore, pos, ax='x', mat=None, foro=0.3):
    bm = bmesh.new()
    pts = []
    for i in range(denti * 4):
        a = i / (denti * 4) * 2 * math.pi
        rr = r if (i % 4) in (1, 2) else r * 0.86
        pts.append((rr * math.cos(a), rr * math.sin(a)))
    fondo = [bm.verts.new((x, y, -spessore / 2)) for x, y in pts]
    f = bm.faces.new(fondo)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in [e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)]: v.co.z += spessore
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = da_bmesh(nome, bm, mat)
    rot = {'x': (0, math.pi / 2, 0), 'y': (math.pi / 2, 0, 0), 'z': (0, 0, 0)}[ax]
    ob.location = pos; ob.rotation_euler = rot
    smussa(ob, spessore * 0.12, 1, 30)
    return ob
