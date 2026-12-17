"""LA PORTA DI RADIO KAOSS LIVE — una porta da studio, in Blender: il telaio di ferro, l'anta pesante
di lamiera verniciata di rosso (graffiata, la ruggine in basso), il vetro retinato stretto, il maniglione
antipanico, la piastra in basso, i rivetti, le cerniere; sopra, la cassetta luminosa dell'insegna
(nel sito ci si scrive LIVE o SALA, in rosso, e si accende).

  blender --background --factory-startup --python porta.py -- --esporta CARTELLA [--anteprima FILE.png]

Esce porta.glb (telaio, anta col perno sulla cerniera, cromature, vetro, insegna, insegna_vetro)
e porta.webp (il colore, con l'occlusione gia' dentro). Nel sito la porta e' illuminata dal vivo."""
import bpy, bmesh, sys, os, math, argparse
QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
sys.modules.pop('attrezzi', None)
from attrezzi import *

W, HD, T = 1.0, 2.15, 0.065       # l'anta: larghezza, altezza, spessore


def mat_vernice():
    m = bpy.data.materials.new('vernice'); A = Albero(m); p = A.pos()
    base = A.mescola((0.16, 0.018, 0.014), (0.26, 0.035, 0.025), A.rampa(A.rumore(p, 3, 8), [(0.3, (0, 0, 0)), (0.7, (1, 1, 1))]))
    # i graffi: righe sottili che scoprono il ferro
    gr = A.rumore(p, 2.0, 4, 0.5, 0.0, stira=(14, 14, 0.8))
    graffi = A.rampa(gr, [(0.72, (0, 0, 0)), (0.74, (1, 1, 1))])
    c = A.mescola(base, (0.2, 0.2, 0.21), graffi)
    # la vernice saltata a scaglie
    sc = A.rampa(A.rumore(p, 5, 12, 0.7), [(0.66, (0, 0, 0)), (0.68, (1, 1, 1))])
    c = A.mescola(c, (0.12, 0.115, 0.11), sc)
    # la ruggine che sale da terra e cola dai rivetti
    sep = A.nodo('ShaderNodeSeparateXYZ'); A.unisci(p, sep.inputs['Vector'])
    basso = A.rampa(sep.outputs['Z'], [(0.0, (1, 1, 1)), (0.45, (0, 0, 0))])
    ru = A.rampa(A.rumore(p, 4, 10, 0.65), [(0.4, (0, 0, 0)), (0.7, (1, 1, 1))])
    ru = A.mescola(ru, basso, 1.0, 'MULTIPLY')
    c = A.mescola(c, (0.16, 0.06, 0.02), ru)
    col = A.rampa(A.rumore(p, 1.5, 5, 0.6, 0.0, stira=(10, 10, 0.5)), [(0.62, (0, 0, 0)), (0.72, (0.7, 0.7, 0.7))])
    c = A.mescola(c, (0.1, 0.04, 0.02), col)
    # lo sporco delle mani, all'altezza del maniglione
    mani = A.rampa(sep.outputs['Z'], [(0.85, (0, 0, 0)), (1.0, (0.6, 0.6, 0.6)), (1.2, (0, 0, 0))])
    c = A.mescola(c, (0.04, 0.02, 0.015), A.mescola(mani, A.rampa(A.rumore(p, 6, 4), [(0.4, (0, 0, 0)), (0.7, (1, 1, 1))]), 1.0, 'MULTIPLY'))
    A.colore(c)
    return m


def costruisci():
    azzera()
    c = collezione('PORTA')
    ve = mat_vernice()
    fe = mat_sporco('ferro_porta', (0.035, 0.036, 0.04), 0.5, 0.35)
    cr = mat_sporco('cromo_porta', (0.42, 0.42, 0.44), 0.3, 0.25)
    ne = mat_sporco('gomma', (0.012, 0.012, 0.013), 0.8, 0.15)
    vt = materiale('vetro_porta', (0.02, 0.025, 0.028), 0.1)
    # ---- il telaio
    tel = []
    for s in (-1, 1):
        tel.append(scatola(f'stipite{s}', c, fe, (0.1, HD + 0.08, 0.2), (s * (W / 2 + 0.05), (HD + 0.08) / 2, 0), 0, 0.01))
        # la battuta interna
        tel.append(scatola(f'battuta{s}', c, fe, (0.025, HD, 0.04), (s * (W / 2 - 0.0), HD / 2, -0.06), 0, 0.004))
    tel.append(scatola('traverso', c, fe, (W + 0.2, 0.1, 0.2), (0, HD + 0.04, 0), 0, 0.01))
    tel.append(scatola('soglia', c, cr, (W + 0.12, 0.02, 0.24), (0, 0.01, 0), 0, 0.004))
    for k, y in enumerate((0.25, 1.05, 1.9)):   # le cerniere sul telaio
        tel.append(cilindro(f'cerniera{k}', c, cr, 0.018, 0.14, (-W / 2 - 0.005, y, 0.05), seg=12))
    for i, y in enumerate([0.15 + i * 0.25 for i in range(9)]):   # i rivetti del telaio
        for s in (-1, 1):
            tel.append(sfera(f'rivetto_t{i}{s}', c, fe, 0.009, (s * (W / 2 + 0.05), y, 0.1), sca=(1, 1, 0.5), seg=8))
    # ---- l'insegna luminosa sopra la porta
    ins = scatola('insegna', c, fe, (0.86, 0.26, 0.12), (0, HD + 0.36, 0.08), 0, 0.012)
    for s in (-1, 1):
        tel.append(asta(f'insegna_staffa{s}', c, fe, (s * 0.3, HD + 0.23, 0.08), (s * 0.3, HD + 0.09, 0.02), 0.012))
    gabbia = []
    for k in range(5):   # la griglia di protezione davanti al vetro
        gabbia.append(asta(f'insegna_griglia{k}', c, fe, (-0.4 + k * 0.2, HD + 0.245, 0.148), (-0.4 + k * 0.2, HD + 0.475, 0.148), 0.004))
    gabbia.append(asta('insegna_griglia_o', c, fe, (-0.42, HD + 0.36, 0.148), (0.42, HD + 0.36, 0.148), 0.004))
    vin = piano('insegna_vetro', c, materiale('insegna_luce', (0.3, 0.02, 0.02), 0.3, (1, 0.1, 0.06), 3.0), 0.78, 0.19, (0, HD + 0.36, 0.141), (math.pi / 2, 0, 0))
    vin.data.uv_layers.new(name='UV')
    for poly in vin.data.polygons:
        for li in poly.loop_indices:
            co = vin.data.vertices[vin.data.loops[li].vertex_index].co
            vin.data.uv_layers[0].data[li].uv = (co.x / 0.78 + 0.5, co.y / 0.19 + 0.5)
    # ---- l'anta: il perno e' sulla cerniera (x = -W/2)
    anta = vuoto_ = bpy.data.objects.new('anta', None); c.objects.link(anta); anta.location = P(-W / 2, 0, 0)
    pezzi = []
    def pz(o):
        o.location = o.location - anta.location
        o.parent = anta
        pezzi.append(o)
        return o
    w2 = W - 0.01
    # la lamiera, con le cornici in rilievo (due pannelli) e il buco del vetro
    pz(scatola('anta_sotto', c, ve, (w2, 0.95, T), (0, 0.5 + 0.475 - 0.47, 0), 0, 0.006)).location.x += W / 2
    pz(scatola('anta_sopra', c, ve, (w2, HD - 1.55 - 0.01, T), (0, 1.55 + (HD - 1.55) / 2, 0), 0, 0.006)).location.x += W / 2
    # tra 1.0 e 1.55: la lamiera intorno al vetro (il vetro sta a destra, verso la maniglia)
    vx0, vx1, vy0, vy1 = 0.56, 0.78, 1.0, 1.55
    pz(scatola('anta_mezzo_sx', c, ve, (vx0, vy1 - vy0, T), (vx0 / 2, (vy0 + vy1) / 2, 0), 0, 0.004)).location.x += 0
    pz(scatola('anta_mezzo_dx', c, ve, (w2 - vx1, vy1 - vy0, T), ((vx1 + w2) / 2, (vy0 + vy1) / 2, 0), 0, 0.004))
    for o in pezzi[2:]:
        pass
    # le cornici in rilievo
    for (y0, y1) in ((0.32, 0.92), (1.62, 2.02)):
        for (a, b, cx, cy) in ((w2 - 0.16, 0.03, w2 / 2, y0), (w2 - 0.16, 0.03, w2 / 2, y1), (0.03, y1 - y0, 0.08 + 0.015, (y0 + y1) / 2), (0.03, y1 - y0, w2 - 0.08 - 0.015, (y0 + y1) / 2)):
            pz(scatola(f'cornice_{y0}_{cx:.2f}_{cy:.2f}', c, ve, (a, b, 0.012), (cx, cy, T / 2 + 0.006), 0, 0.004))
    # il vetro retinato, con la sua cornice di gomma
    pz(piano('vetro', c, vt, vx1 - vx0, vy1 - vy0, ((vx0 + vx1) / 2, (vy0 + vy1) / 2, 0), (math.pi / 2, 0, 0)))
    for (a, b, cx, cy) in ((vx1 - vx0 + 0.04, 0.02, (vx0 + vx1) / 2, vy0), (vx1 - vx0 + 0.04, 0.02, (vx0 + vx1) / 2, vy1), (0.02, vy1 - vy0, vx0, (vy0 + vy1) / 2), (0.02, vy1 - vy0, vx1, (vy0 + vy1) / 2)):
        pz(scatola(f'guarnizione_{cx:.2f}_{cy:.2f}', c, ne, (a, b, T + 0.012), (cx, cy, 0), 0, 0.003))
    for k in range(1, 4):   # la rete nel vetro
        pz(scatola(f'rete_o{k}', c, fe, (vx1 - vx0, 0.002, 0.002), ((vx0 + vx1) / 2, vy0 + k * (vy1 - vy0) / 4, 0.001)))
    for k in range(1, 3):
        pz(scatola(f'rete_v{k}', c, fe, (0.002, vy1 - vy0, 0.002), (vx0 + k * (vx1 - vx0) / 3, (vy0 + vy1) / 2, 0.001)))
    # la piastra in basso
    pz(scatola('piastra', c, cr, (w2 - 0.04, 0.24, 0.004), (w2 / 2, 0.14, T / 2 + 0.002), 0, 0.002))
    # il maniglione: due supporti e la barra
    cromi = []
    for xx in (0.18, w2 - 0.1):
        cromi.append(pz(scatola(f'maniglione_supporto{xx:.2f}', c, cr, (0.05, 0.08, 0.08), (xx, 1.0, T / 2 + 0.04), 0, 0.01)))
    cromi.append(pz(cilindro('maniglione', c, cr, 0.02, w2 - 0.22, ((0.18 + w2 - 0.1) / 2, 1.0, T / 2 + 0.07), asse='x', seg=16)))
    cromi.append(pz(cilindro('serratura', c, cr, 0.022, 0.012, (w2 - 0.09, 1.2, T / 2 + 0.006), asse='z', seg=16)))
    cromi.append(pz(scatola('chiudiporta', c, fe, (0.4, 0.06, 0.07), (0.3, HD - 0.08, T / 2 + 0.035), 0, 0.01)))
    cromi.append(pz(asta('chiudiporta_braccio', c, fe, (0.48, HD - 0.08, T / 2 + 0.05), (0.75, HD - 0.03, T / 2 + 0.03), 0.01)))
    # i rivetti dell'anta
    for i in range(12):
        for xx in (0.04, w2 - 0.04):
            pz(sfera(f'rivetto_a{i}_{xx:.2f}', c, fe, 0.008, (xx, 0.1 + i * 0.18, T / 2), sca=(1, 1, 0.5), seg=8))
    # la scritta a stencil sulla lamiera
    st = materiale('stencil', (0.55, 0.52, 0.46), 0.8)
    pz(testo('stencil', c, st, 'STUDIO 2', 0.075, (w2 / 2, 1.78, T / 2 + 0.0135), (math.pi / 2, 0, 0), 0.0005))
    pz(testo('stencil2', c, st, 'NON ENTRARE  ·  IN ONDA', 0.032, (w2 / 2, 0.42, T / 2 + 0.0135), (math.pi / 2, 0, 0), 0.0005))
    for o in list(c.objects):
        if o.type == 'MESH' and o.parent is anta and o.name != 'vetro':
            pass
    return c, anta, vin


def luci_prova():
    sc = bpy.context.scene
    w = bpy.data.worlds.new('m'); sc.world = w
    bg = w.node_tree.nodes.get('Background'); bg.inputs['Color'].default_value = (0.05, 0.06, 0.08, 1)
    l = bpy.data.lights.new('k', 'AREA'); l.energy = 150; l.size = 1.5
    o = bpy.data.objects.new('k', l); sc.collection.objects.link(o); o.location = P(1.2, 2.4, 2.0); o.rotation_euler = guarda(o.location, P(0, 1.1, 0))


def esporta(cartella, campioni):
    import numpy as np
    sys.modules.pop('cuoci', None)
    import cuoci
    sc = bpy.context.scene
    gpu(sc)
    c = bpy.data.collections['PORTA']
    obs = cuoci._converti([o for o in c.objects if o.name != 'insegna_vetro'])
    # un oggetto per gruppo: il telaio (fermo), l'anta (gira), le cromature dell'anta, il vetro, l'insegna
    anta = bpy.data.objects['anta']
    def gruppo(filtro, nome):
        g = [o for o in bpy.data.collections['PORTA'].objects if o.type == 'MESH' and filtro(o)]
        mw = {o.name: o.matrix_world.copy() for o in g}
        return cuoci._unisci(g, nome) if len(g) > 1 else g[0]
    CROMI = ('maniglione', 'serratura', 'piastra')
    cromo = gruppo(lambda o: o.parent is anta and o.name.startswith(CROMI), 'anta_cromo')
    vetro = bpy.data.objects['vetro']
    lam = gruppo(lambda o: o.parent is anta and o not in (cromo, vetro), 'anta_lamiera')
    telaio = gruppo(lambda o: o.parent is None and o.name not in ('insegna_vetro', 'anta') and o.type == 'MESH', 'telaio')
    for o in (lam, cromo, vetro):
        if o.parent is not anta:
            mw = o.matrix_world.copy(); o.parent = anta; o.matrix_parent_inverse = anta.matrix_world.inverted()
    parti = [telaio, lam, cromo, vetro]
    cuoci._uv_luce(parti, 0.004)
    lato = 1024
    # il colore e l'occlusione, poi insieme
    col = bpy.data.images.new('col', lato, lato, alpha=False, float_buffer=True); col.colorspace_settings.name = 'Linear Rec.709'
    ao = bpy.data.images.new('ao', lato, lato, alpha=False, float_buffer=True); ao.colorspace_settings.name = 'Non-Color'
    def metti(img):
        for o in parti:
            for s in o.material_slots:
                nt = s.material.node_tree
                n = nt.nodes.get('COTTURA') or nt.nodes.new('ShaderNodeTexImage'); n.name = 'COTTURA'; n.image = img; nt.nodes.active = n
    cuoci._sel(parti)
    sc.cycles.samples = 16; metti(col)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, margin=8, use_clear=True)
    sc.cycles.samples = campioni; sc.world.light_settings.distance = 0.25
    metti(ao)
    bpy.ops.object.bake(type='AO', margin=8, use_clear=True)
    a = np.empty(lato * lato * 4, dtype=np.float32); col.pixels.foreach_get(a)
    b = np.empty(lato * lato * 4, dtype=np.float32); ao.pixels.foreach_get(b)
    a = a.reshape(-1, 4); b = b.reshape(-1, 4)
    a[:, :3] *= (0.35 + 0.65 * b[:, :1])
    col.pixels.foreach_set(a.ravel())
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = 0
    s = sc.render.image_settings; s.file_format = 'WEBP'; s.quality = 86; s.color_mode = 'RGB'
    p = os.path.join(cartella, 'porta.webp'); col.save_render(p, scene=sc)
    print('SALVATA', p, os.path.getsize(p))
    for o in list(bpy.data.objects):
        if o.type in ('LIGHT', 'CAMERA'):
            bpy.data.objects.remove(o)
    sel = parti + [bpy.data.objects['insegna_vetro'], anta]
    cuoci._sel(sel, telaio)
    p = os.path.join(cartella, 'porta.glb')
    bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_apply=True,
                              export_materials='NONE', export_normals=True, export_texcoords=True,
                              export_yup=True, export_lights=False, export_cameras=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                              export_draco_position_quantization=14, export_draco_texcoord_quantization=12, export_draco_normal_quantization=10)
    print('ESPORTATO', p, os.path.getsize(p))


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    ap = argparse.ArgumentParser(); ap.add_argument('--esporta'); ap.add_argument('--anteprima'); ap.add_argument('--campioni', type=int, default=64)
    ap.add_argument('--aperta', type=float, default=0.35)
    a = ap.parse_args(argv)
    costruisci()
    if a.anteprima:
        luci_prova()
        sc = bpy.context.scene; gpu(sc); sc.cycles.samples = 64; sc.cycles.use_denoising = True
        sc.view_settings.view_transform = 'AgX'
        bpy.data.objects['anta'].rotation_euler.z = -a.aperta
        sc.render.resolution_x = 700; sc.render.resolution_y = 900
        cam = bpy.data.cameras.new('c'); cam.lens = 35; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
        co.location = P(1.0, 1.4, 3.2); co.rotation_euler = guarda(co.location, P(0, 1.25, 0))
        sc.render.filepath = os.path.abspath(a.anteprima); bpy.ops.render.render(write_still=True)
        bpy.data.objects['anta'].rotation_euler.z = 0
    if a.esporta:
        esporta(os.path.abspath(a.esporta), a.campioni)
