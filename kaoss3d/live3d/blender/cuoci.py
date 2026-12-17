"""CUOCE la luce della stanza del live ed esporta per il sito (kaoss3d/live3d/):

  live.glb          le mesh (Draco, senza normali: nel sito sono gia' illuminate), in due pezzi
                    («guscio»: muri, pavimento, soffitto, finestra; «cose»: tutto il resto) piu' le cose
                    che il sito muove o ridisegna: il telo «schermo» (UV 2 = dove cade la proiezione),
                    i coni «woofer_*», il «monitor_schermo», e i segni (vuoti): sopra_* (dove stanno i
                    conigli), urto_* (gli ingombri, w/d negli extras), lampadina, proiettore_luce, ingresso
  guscio.webp       la luce cotta del guscio (colore x luce, gia' col tono di Blender: AgX)
  cose.webp         la luce cotta delle cose
  *-2k.webp         le stesse a meta' lato, per il telefono
"""
import bpy, os, math, time
T0 = time.time()
def _t(x):
    print('TEMPO %.1f' % (time.time() - T0), x, flush=True)
from mathutils import Vector


def _sel(obs, attivo=None):
    bpy.context.view_layer.update()
    for o in bpy.data.objects:
        try:
            o.select_set(False)
        except Exception:
            pass
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = attivo or obs[0]


def _converti(obs):
    obs = [o for o in obs if o.type in ('MESH', 'CURVE', 'FONT')]
    _sel(obs)
    bpy.ops.object.convert(target='MESH')
    return [bpy.data.objects[o.name] for o in obs]


def _unisci(obs, nome):
    _sel(obs)
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = nome; o.data.name = nome
    return o


def _uv_luce(obs, margine):
    for o in obs:
        me = o.data
        while me.uv_layers:
            me.uv_layers.remove(me.uv_layers[0])
        me.uv_layers.new(name='luce')
    _sel(obs)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=margine, area_weight=0.0, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, margin=margine)
    _t('uv')
    bpy.ops.object.mode_set(mode='OBJECT')


def _uv_piano(o, nome, w, h):
    """UV 0..1 dalle coordinate locali di un piano (create_grid): x in [-w/2, w/2], y in [-h/2, h/2]."""
    me = o.data
    uv = me.uv_layers.new(name=nome)
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = (co.x / w + 0.5, co.y / h + 0.5)


def _uv_dettaglio(o):
    """Una seconda UV, in metri, proiettata dall'asse piu' vicino: nel sito ci si ripete sopra la grana fine."""
    me = o.data
    uv = me.uv_layers.new(name='dettaglio')
    for poly in me.polygons:
        n = poly.normal
        for li in poly.loop_indices:
            co = o.matrix_world @ me.vertices[me.loops[li].vertex_index].co
            if abs(n.z) > 0.7:
                uv.data[li].uv = (co.x, co.y)
            elif abs(n.x) > abs(n.y):
                uv.data[li].uv = (co.y, co.z)
            else:
                uv.data[li].uv = (co.x, co.z)


def _pulisci(img):
    """Toglie il granello della cottura: una media 5x5 che non passa i bordi (pesata sulla differenza di luce)."""
    import numpy as np
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32); img.pixels.foreach_get(px)
    a = px.reshape(h, w, 4)[:, :, :3].copy()
    lum = np.log1p(a @ np.array([0.3, 0.59, 0.11], dtype=np.float32) * 8)
    acc = np.zeros_like(a); pes = np.zeros((h, w), dtype=np.float32)
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            s = np.roll(np.roll(a, dy, 0), dx, 1); sl = np.roll(np.roll(lum, dy, 0), dx, 1)
            k = np.exp(-((sl - lum) ** 2) / 0.02 - (dx * dx + dy * dy) / 4.5).astype(np.float32)
            acc += s * k[:, :, None]; pes += k
    out = px.reshape(h, w, 4).copy(); out[:, :, :3] = acc / pes[:, :, None]
    img.pixels.foreach_set(out.ravel())


def _cuoci(obs, nome, lato, campioni):
    img = bpy.data.images.new(nome, lato, lato, alpha=False, float_buffer=True)
    img.colorspace_settings.name = 'Linear Rec.709'
    mats = {s.material for o in obs for s in o.material_slots if s.material}
    for m in mats:
        nt = m.node_tree
        n = nt.nodes.get('COTTURA') or nt.nodes.new('ShaderNodeTexImage')
        n.name = 'COTTURA'; n.image = img; nt.nodes.active = n
    _sel(obs)
    sc = bpy.context.scene
    sc.cycles.samples = campioni
    sc.render.bake.margin = 16
    bpy.ops.object.bake(type='COMBINED', pass_filter={'EMIT', 'DIRECT', 'INDIRECT', 'DIFFUSE'}, margin=16, use_clear=True)
    _pulisci(img)
    return img


def _salva(img, cartella, nome, guadagno):
    """Col tono di Blender (AgX, come l'anteprima): nel sito si mostra cosi' com'e'."""
    sc = bpy.context.scene
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.exposure = -0.3 + math.log2(guadagno)
    s = sc.render.image_settings
    s.file_format = 'WEBP'; s.quality = 84; s.color_mode = 'RGB'
    p = os.path.join(cartella, nome + '.webp')
    img.save_render(p, scene=sc)
    # la meta', per il telefono
    m = bpy.data.images.load(p); m.scale(img.size[0] // 2, img.size[1] // 2)
    p2 = os.path.join(cartella, nome + '-2k.webp')
    m.filepath_raw = p2; m.file_format = 'WEBP'
    try:
        m.save(filepath=p2, quality=82)
    except TypeError:
        m.save()
    print('SALVATA', p, os.path.getsize(p), p2, os.path.getsize(p2))


def esporta(cartella, lato, campioni, guadagno=1.0):
    os.makedirs(cartella, exist_ok=True)
    sc = bpy.context.scene
    from attrezzi import gpu
    print('COTTURA SU', gpu(sc))
    sc.cycles.max_bounces = 6
    C = {k: bpy.data.collections[k.upper()] for k in ('guscio', 'cose', 'vivi', 'segni')}
    guscio = _converti(list(C['guscio'].objects))
    cose = _converti(list(C['cose'].objects))
    vivi = _converti(list(C['vivi'].objects))
    g = _unisci(guscio, 'guscio')
    _t("g = _unisci(guscio, 'guscio')")
    c = _unisci(cose, 'cose')
    schermo = bpy.data.objects['schermo']
    monitor = bpy.data.objects['monitor_schermo']
    cotti = [schermo]   # il telo prende la luce come le cose; i coni (woofer_*) no: nel sito sono neri e pulsano
    for o in vivi:
        if o.name.startswith('woofer_'):
            while o.data.uv_layers:
                o.data.uv_layers.remove(o.data.uv_layers[0])
    print('FACCE', len(g.data.polygons), len(c.data.polygons), sum(len(o.data.polygons) for o in vivi))
    _uv_luce([g], 0.002)
    _uv_dettaglio(g)
    _t('_uv_luce([g], 0.002)')
    _uv_luce([c] + cotti, 0.0015)
    from stanza import TELO
    _t('from stanza import TELO')
    _uv_piano(schermo, 'proiezione', TELO['w'], TELO['h'])
    while monitor.data.uv_layers:
        monitor.data.uv_layers.remove(monitor.data.uv_layers[0])
    _uv_piano(monitor, 'schermo', 0.62, 0.38)
    ig = _cuoci([g], 'guscio', lato, campioni)
    _t("ig = _cuoci([g], 'guscio', lat")
    _salva(ig, cartella, 'guscio', guadagno)
    _t("_salva(ig, cartella, 'guscio',")
    ic = _cuoci([c] + cotti, 'cose', lato, campioni)
    _t("ic = _cuoci([c] + cotti, 'cose")
    _salva(ic, cartella, 'cose', guadagno)
    _t("_salva(ic, cartella, 'cose', g")
    # l'esportazione: solo geometria e segni
    for o in list(bpy.data.objects):
        if o.type in ('LIGHT', 'CAMERA'):
            bpy.data.objects.remove(o)
    obs = [g, c] + vivi + list(C['segni'].objects)
    _sel(obs, g)
    p = os.path.join(cartella, 'live.glb')
    bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_apply=True,
                              export_materials='NONE', export_normals=False, export_texcoords=True, export_extras=True,
                              export_yup=True, export_lights=False, export_cameras=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                              export_draco_position_quantization=14, export_draco_texcoord_quantization=14)
    print('ESPORTATO', p, os.path.getsize(p))
