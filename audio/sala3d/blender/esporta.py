"""ESPORTA la sala per il sito (audio/sala3d/web/):

  sala.glb          le mesh, compresse (Draco): il teatro (due pezzi, con le UV della luce cotta),
                    lo schermo, e UNA copia di ogni pezzo dell'orchestra (il sito le ripete in istanze)
  luce-*.webp       la luce cotta del teatro: A = le luci della sala, B = la luce che arriva dallo schermo
                    (nel sito: colore = A*kA + B*kB*colore del video)
  occhio.webp       il colore del bulbo (vene, iride, pupilla)
  sala.json         dove sta ogni cosa (matrici in Y-su, come vuole three.js), i musicisti con i punti
                    per le braccia, i materiali

Le matrici e i vettori passano da Blender (Z su) a glTF (Y su): (x, y, z) -> (x, z, -y)."""
import bpy, os, json, math
import numpy as np
from mathutils import Matrix, Vector

C3 = Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0)))
C4 = C3.to_4x4()
C4i = C4.inverted()


def mgl(M):
    return C4 @ M @ C4i


def vgl(v):
    v = C3 @ Vector(v)
    return [round(x, 5) for x in v]


def piatta(M):   # column-major (Matrix4.fromArray di three)
    return [round(M[r][c], 5) for c in range(4) for r in range(4)]


# i pezzi che il sito muove (gli altri restano fermi dove sono)
MOBILI = ('busto', 'occhio', 'braccio_dx_su', 'braccio_dx_giu', 'braccio_sx_su', 'braccio_sx_giu', 'mano_dx', 'mano_sx', 'arco', 'bacchetta', 'strumento', 'mazza_dx', 'mazza_sx')
STRUMENTO_MOBILE = ('violino', 'viola', 'tromba', 'trombone', 'corno', 'tuba', 'flauto', 'clarinetto')

# i materiali per il sito: quelli procedurali non passano dal glTF, si descrivono qui (colore, ruvidezza, metallo, extra)
WEB = {
    'abito': dict(c='#101210', r=0.62, sheen=0.5),
    'pelle': dict(c='#b7a69a', r=0.5),
    'occhio': dict(c='#ffffff', r=0.12, mappa='occhio.webp', coat=1.0),
    'ottone': dict(c='#b8913c', r=0.28, m=1.0), 'oro_arpa': dict(c='#c9a24a', r=0.25, m=1.0),
    'rame': dict(c='#8a4a28', r=0.3, m=1.0), 'bronzo': dict(c='#b08c44', r=0.3, m=1.0),
    'bronzo_scuro': dict(c='#6a5020', r=0.35, m=1.0), 'bronzo_piatti': dict(c='#c8a456', r=0.25, m=1.0),
    'metallo_nero': dict(c='#0f100f', r=0.45, m=0.8), 'pelle_tamburo': dict(c='#d8d0bc', r=0.55),
    'legno_strumento': dict(c='#5a2a12', r=0.25, coat=0.8),
    'legno_violino': dict(c='#7a3410', r=0.25, coat=0.8), 'legno_viola': dict(c='#7a3410', r=0.25, coat=0.8),
    'legno_violoncello': dict(c='#6a2a0e', r=0.25, coat=0.8), 'legno_contrabbasso': dict(c='#5a240c', r=0.25, coat=0.8),
    'legno_arco': dict(c='#3a1a0c', r=0.3), 'legno_arpa': dict(c='#8a6a3a', r=0.3, coat=0.6),
    'palissandro': dict(c='#5a2a18', r=0.35), 'fusto_grancassa': dict(c='#4a2412', r=0.3, coat=0.6),
    'podio': dict(c='#161816', r=0.5),
}


def _principled(mat):
    if not mat or not mat.node_tree:
        return {}
    for n in mat.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED':
            def val(k, d):
                s = n.inputs.get(k)
                return s.default_value if s is not None and not s.is_linked else d
            c = val('Base Color', (0.5, 0.5, 0.5, 1))
            def lin2s(x): return 12.92 * x if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055
            return dict(c='#%02x%02x%02x' % tuple(int(max(0, min(1, lin2s(v))) * 255 + 0.5) for v in c[:3]),
                        r=round(float(val('Roughness', 0.5)), 3), m=round(float(val('Metallic', 0.0)), 3),
                        coat=round(float(val('Coat Weight', 0.0)), 3))
        if n.type == 'EMISSION':
            return dict(c='#000000', emissivo=1)
    return {}


def _materiale_web(mat):
    nome = mat.name.split('.')[0]
    return WEB.get(nome) or _principled(mat) or dict(c='#808080', r=0.6)


# ------------------------------------------------------------------ cuocere
def _seleziona(obs, attivo=None):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = attivo or obs[0]


def _unisci(nome, obs, svolgi=True):
    _seleziona(obs)
    bpy.ops.object.make_single_user(type='SELECTED_OBJECTS', object=True, obdata=True)
    bpy.ops.object.convert(target='MESH')          # applica gli smussi
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = nome; ob.data.name = nome
    # via le facce che dalla sala non si vedono mai (fuori dai muri, sotto il pavimento, sopra il soffitto, sotto il palco):
    # la luce cotta ha piu' posto per quelle che si vedono
    import bmesh
    bm = bmesh.new(); bm.from_mesh(ob.data)
    via = []
    for f in bm.faces:
        c = f.calc_center_median(); n = f.normal
        if abs(c.x) > 16.2 or c.y > 13.2 or c.z > 17.2 or c.z < -0.05 or c.y < -18.5:
            via.append(f)
        elif n.z < -0.95 and c.z < 0.03:
            via.append(f)
    bmesh.ops.delete(bm, geom=via, context='FACES')
    bm.to_mesh(ob.data); bm.free()
    for uv in list(ob.data.uv_layers):
        ob.data.uv_layers.remove(uv)
    for ca in list(ob.data.color_attributes):
        ob.data.color_attributes.remove(ca)
    if not svolgi:
        return ob
    ob.data.uv_layers.new(name='luce')
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0025, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    return ob


def _cuoci_vertici(ob, nome, campioni):
    """La luce cotta nei colori dei vertici (un attributo float per angolo di faccia)."""
    me = ob.data
    ca = me.color_attributes.get(nome) or me.color_attributes.new(nome, 'FLOAT_COLOR', 'CORNER')
    me.color_attributes.active_color = ca
    _seleziona([ob])
    bpy.context.scene.cycles.samples = campioni
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR', 'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS', use_clear=True)


def _unisci_vertici(ob):
    """A (rgb) e B (la sua luminanza, nell'alfa) nell'attributo 'luce'; C (la ribalta bianca) in una UV: u = luminanza. I k vanno nel json."""
    me = ob.data
    n = len(me.loops)
    def leggi(nome):
        a = np.empty(n * 4, dtype=np.float32); me.color_attributes[nome].data.foreach_get('color', a); return a.reshape(-1, 4)
    A, B, C = leggi('A'), leggi('B'), leggi('C')
    peso = np.array((0.2126, 0.7152, 0.0722), dtype=np.float32)
    bl, cl_ = B[:, :3] @ peso, C[:, :3] @ peso
    kA = float(np.percentile(A[:, :3].max(axis=1), 99.8)) or 1.0
    kB = float(np.percentile(bl, 99.8)) or 1.0
    kC = float(np.percentile(cl_, 99.8)) or 1.0
    out = np.empty((n, 4), dtype=np.float32)
    out[:, :3] = np.clip(A[:, :3] / kA, 0, 1); out[:, 3] = np.clip(bl / kB, 0, 1)
    for nome in ('A', 'B', 'C'):
        me.color_attributes.remove(me.color_attributes[nome])
    L = me.color_attributes.new('luce', 'FLOAT_COLOR', 'CORNER')
    L.data.foreach_set('color', out.ravel())
    me.color_attributes.active_color = me.color_attributes['luce']
    me.color_attributes.render_color_index = 0
    uv = np.zeros((n, 2), dtype=np.float32); uv[:, 0] = np.clip(cl_ / kC, 0, 1)
    me.uv_layers.new(name='piede').data.foreach_set('uv', uv.ravel())
    return dict(kA=round(kA, 5), kB=round(kB, 5), kC=round(kC, 5))


def _nodo_cottura(mat):
    nt = mat.node_tree
    n = nt.nodes.get('COTTURA') or nt.nodes.new('ShaderNodeTexImage')
    n.name = 'COTTURA'
    return n


def _cuoci(ob, nome, lato, campioni):
    img = bpy.data.images.new(nome, lato, lato, alpha=False, float_buffer=True)
    img.colorspace_settings.name = 'Linear Rec.709'
    for slot in ob.material_slots:
        if slot.material:
            n = _nodo_cottura(slot.material); n.image = img
            slot.material.node_tree.nodes.active = n
    _seleziona([ob])
    bpy.context.scene.cycles.samples = campioni
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR', 'DIRECT', 'INDIRECT'}, margin=8, use_clear=True)
    return img


def _salva_webp(img, percorso, qualita=86, percentile=99.6):
    """Da float lineare a 8 bit sRGB; la scala k si ricorda nel json (nel sito: valore = texel * k)."""
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32); img.pixels.foreach_get(px)
    px = px.reshape(-1, 4)[:, :3]
    k = float(np.percentile(px.max(axis=1), percentile)) or 1.0
    v = np.clip(px / k, 0, 1)
    v = np.where(v <= 0.0031308, v * 12.92, 1.055 * np.power(v, 1 / 2.4) - 0.055)
    out = bpy.data.images.new(os.path.basename(percorso), w, h, alpha=False)
    rgba = np.ones((w * h, 4), dtype=np.float32); rgba[:, :3] = v
    out.pixels.foreach_set(rgba.ravel())
    sc = bpy.context.scene
    vt = sc.view_settings.view_transform; ex = sc.view_settings.exposure
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = 0
    s = sc.render.image_settings
    s.file_format = 'WEBP'; s.quality = qualita; s.color_mode = 'RGB'
    out.save_render(percorso, scene=sc)
    sc.view_settings.view_transform = vt; sc.view_settings.exposure = ex
    return round(k, 5)


def _cuoci_occhio(cartella, me):
    ob = bpy.data.objects.new('_occhio_cottura', me); bpy.context.scene.collection.objects.link(ob)
    img = bpy.data.images.new('occhio', 1024, 512, alpha=False)
    mat = me.materials[0]
    n = _nodo_cottura(mat); n.image = img; mat.node_tree.nodes.active = n
    _seleziona([ob])
    bpy.context.scene.cycles.samples = 16
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, margin=4, use_clear=True)
    sc = bpy.context.scene
    vt = sc.view_settings.view_transform; sc.view_settings.view_transform = 'Standard'
    sc.render.image_settings.file_format = 'WEBP'; sc.render.image_settings.quality = 90; sc.render.image_settings.color_mode = 'RGB'
    img.save_render(os.path.join(cartella, 'occhio.webp'), scene=sc)
    sc.view_settings.view_transform = vt
    bpy.data.objects.remove(ob)


# ------------------------------------------------------------------ l'orchestra in dati
def _orchestra():
    bpy.context.view_layer.update()
    orch = bpy.data.collections['ORCHESTRA']
    fermi, usate, musicisti, mobili = {}, set(), [], {}
    for ob in orch.objects:
        if ob.type != 'MESH':
            continue
        usate.add(ob.data.name)
        r = ob.parent
        suf = ob.name[len(r.name) + 1:] if r is not None else ''
        mobile = r is not None and suf in MOBILI and (suf != 'strumento' or r['strumento'] in STRUMENTO_MOBILE)
        if mobile:
            mobili[ob.name] = ob
        else:
            fermi.setdefault(ob.data.name, []).append(piatta(mgl(ob.matrix_world)))
    for r in orch.objects:
        if r.type != 'EMPTY' or 'strumento' not in r:
            continue
        d = dict(nome=r.name, tipo=r['strumento'], root=piatta(mgl(r.matrix_world)),
                 piedi=int(r.get('in_piedi', 0)), chinato=round(float(r.get('chinato', 0)), 4), dz=round(float(r.get('dz', 0)), 4))
        for k in ('spalla', 'mano', 'polo', 'gomito'):
            if k + '_dx' in r:
                d[k] = [vgl(r[k + '_dx']), vgl(r[k + '_sx'])]
        for k in ('corde_contatto', 'arco_dir', 'arco_faccia'):
            if k in r:
                d[k] = vgl(r[k])
        for lato in ('dx', 'sx'):   # le percussioni: dove colpisce ogni mano (punto e verso della bacchetta), e cosa
            if 'colpi_' + lato in r:
                c = list(r['colpi_' + lato])
                d['colpi_' + lato] = [vgl(c[i:i + 3]) + vgl(c[i + 3:i + 6]) for i in range(0, len(c), 6)]
                d['tag_' + lato] = r['tag_' + lato].split('|')
                d['L_' + lato] = round(float(r['L_' + lato]), 4)
        for k in ('arco_L', 'colpo'):
            if k in r:
                d[k] = round(float(r[k]), 4)
        for ch in r.children:
            suf = ch.name[len(r.name) + 1:]
            if ch.name not in mobili:
                continue
            if suf == 'occhio':
                d['occhio'] = vgl(ch.matrix_basis.translation); d['testa'] = ch.data.name
            elif suf in ('mazza_dx', 'mazza_sx'):
                d[suf] = ch.data.name
            elif suf in ('busto', 'strumento', 'arco', 'bacchetta'):
                d[suf] = dict(mesh=ch.data.name, m=piatta(mgl(ch.matrix_basis)))
        musicisti.append(d)
    musicisti.sort(key=lambda d: d['nome'])
    return fermi, usate, musicisti


def esporta(cartella, lato=4096, campioni=256):
    os.makedirs(cartella, exist_ok=True)
    sc = bpy.context.scene
    print('ESPORTA: orchestra')
    fermi, usate, musicisti = _orchestra()
    materiali = {}
    for nome in usate:
        for m in bpy.data.meshes[nome].materials:
            materiali[m.name] = _materiale_web(m)

    print('ESPORTA: occhio')
    _cuoci_occhio(cartella, bpy.data.meshes['occhio'])

    print('ESPORTA: teatro (unisco e svolgo le UV)')
    teatro = bpy.data.collections['TEATRO']
    obs = [o for o in teatro.objects if o.type == 'MESH' and o.name != 'SCHERMO']
    PALCO = {'palco', 'palco_gradino', 'gradone_1', 'gradone_2', 'gradone_3', 'scala', 'fila', 'sala_pavimento'}
    # le minuzie (tanti pezzetti): la luce nei vertici, non in una texture (si mangerebbero tutto il posto)
    MINUZIE = {'calcinacci', 'lastre_rotte', 'poltrona', 'poltrona_balc', 'rampicanti_tralci', 'rampicanti_foglie',
               'balconata_ringhiera_sx', 'balconata_ringhiera_dx', 'porta_sx', 'porta_dx'}
    base = lambda o: o.name.split('.')[0]
    g_min = [o for o in obs if base(o) in MINUZIE]
    g_palco = [o for o in obs if base(o) in PALCO]
    g_arch = [o for o in obs if o not in g_palco and o not in g_min]
    arch = _unisci('TEATRO_ARCH', g_arch)
    palco = _unisci('TEATRO_PALCO', g_palco)
    minuzie = _unisci('TEATRO_MINUZIE', g_min, svolgi=False)

    schermo_mat = bpy.data.materials['schermo']
    em = next(n for n in schermo_mat.node_tree.nodes if n.type == 'EMISSION')
    luci = [o for o in bpy.data.objects if o.type == 'LIGHT']
    bg = sc.world.node_tree.nodes['Background']
    luce = {}
    piedi = [o for o in luci if o.name.startswith('piede_')]
    # A: la sala con le sue luci (il rosso dall'alto), lo schermo e la ribalta spenti
    em.inputs['Strength'].default_value = 0.0
    for L in piedi:
        L.hide_render = True
    for ob, nome in ((arch, 'arch'), (palco, 'palco')):
        print('ESPORTA: cuocio A', nome)
        img = _cuoci(ob, 'luceA_' + nome, lato, campioni)
        luce['A_' + nome] = dict(file='luce-a-%s.webp' % nome, k=_salva_webp(img, os.path.join(cartella, 'luce-a-%s.webp' % nome)))
    print('ESPORTA: cuocio A minuzie')
    _cuoci_vertici(minuzie, 'A', campioni)
    # C: solo la ribalta, le lampade bianche dal basso (nel sito sfarfallano)
    forza_bg = bg.inputs['Strength'].default_value
    bg.inputs['Strength'].default_value = 0.0
    for L in luci:
        L.hide_render = L not in piedi
    for ob, nome in ((arch, 'arch'), (palco, 'palco')):
        print('ESPORTA: cuocio C', nome)
        img = _cuoci(ob, 'luceC_' + nome, lato // 2, max(64, campioni // 2))
        luce['C_' + nome] = dict(file='luce-c-%s.webp' % nome, k=_salva_webp(img, os.path.join(cartella, 'luce-c-%s.webp' % nome), 84))
    print('ESPORTA: cuocio C minuzie')
    _cuoci_vertici(minuzie, 'C', max(64, campioni // 2))
    # B: solo lo schermo, bianco
    for L in luci:
        L.hide_render = True
    em.inputs['Strength'].default_value = 1.0
    em.inputs['Color'].default_value = (1, 1, 1, 1)
    for ob, nome in ((arch, 'arch'), (palco, 'palco')):
        print('ESPORTA: cuocio B', nome)
        img = _cuoci(ob, 'luceB_' + nome, lato // 2, max(64, campioni // 2))
        luce['B_' + nome] = dict(file='luce-b-%s.webp' % nome, k=_salva_webp(img, os.path.join(cartella, 'luce-b-%s.webp' % nome), 84))
    print('ESPORTA: cuocio B minuzie')
    _cuoci_vertici(minuzie, 'B', max(64, campioni // 2))
    luce['minuzie'] = _unisci_vertici(minuzie)
    bg.inputs['Strength'].default_value = forza_bg
    for L in luci:
        L.hide_render = False

    print('ESPORTA: glb')
    # il teatro esce con un materiale semplice (la luce la mette il sito)
    for ob, nome in ((arch, 'luce_arch'), (palco, 'luce_palco'), (minuzie, 'luce_minuzie')):
        m = bpy.data.materials.new(nome)
        ob.data.materials.clear(); ob.data.materials.append(m)
        for p in ob.data.polygons:
            p.material_index = 0
    copie = []
    for nome in sorted(usate):
        o = bpy.data.objects.new('PEZZO__' + nome, bpy.data.meshes[nome]); sc.collection.objects.link(o); copie.append(o)
    schermo = bpy.data.objects['SCHERMO']
    _seleziona([arch, palco, minuzie, schermo] + copie, arch)
    bpy.ops.export_scene.gltf(filepath=os.path.join(cartella, 'sala.glb'), export_format='GLB', use_selection=True,
                              export_yup=True, export_apply=True, export_materials='EXPORT', export_image_format='NONE',
                              export_cameras=False, export_lights=False, export_animations=False, export_extras=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                              export_draco_position_quantization=14, export_draco_normal_quantization=10,
                              export_draco_texcoord_quantization=14, export_draco_color_quantization=12,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False)

    import teatro as T
    S = T.SCHERMO
    dati = dict(versione=1, luce=luce, materiali=materiali, fermi=fermi, musicisti=musicisti,
                piedi=[[vgl(da), vgl(a), dove] for da, a, dove in T.PIEDI], fari=[[vgl(da), vgl(a)] for da, a in T.FARI],
                schermo=dict(angoli=[vgl((S['x0'], S['y'], S['z0'])), vgl((S['x1'], S['y'], S['z0'])), vgl((S['x1'], S['y'], S['z1'])), vgl((S['x0'], S['y'], S['z1']))]),
                podio=vgl((T.PODIO[0], T.PODIO[1], T.PALCO_Z)))
    with open(os.path.join(cartella, 'sala.json'), 'w', encoding='utf-8') as f:
        json.dump(dati, f, separators=(',', ':'))
    print('ESPORTA: fatto', cartella, 'musicisti', len(musicisti), 'mesh', len(usate), 'gruppi fermi', len(fermi))
