"""LA SALA 3D — costruisce da zero la scena in Blender (il teatro abbandonato e l'orchestra con gli occhi).

Si lancia senza aprire Blender:
  blender --background --factory-startup --python costruisci.py -- [opzioni]
    --anteprima FILE.png   rende l'inquadratura (Cycles)
    --campioni N           campioni del render (default 96)
    --larghezza W          larghezza del render (default 1600; l'altezza e' 16:9)
    --camera NOME          l'inquadratura da rendere (vedi CAMERE)
    --salva FILE.blend     salva la scena
    --senza-orchestra      solo il teatro (piu' veloce, per provare)
"""
import bpy, sys, os, math, argparse

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
for m in ('util', 'materiali', 'teatro', 'orchestra', 'strumenti', 'esporta'):
    sys.modules.pop(m, None)
from util import *
import materiali as M
import teatro

# le inquadrature di prova: (posizione, dove guarda, obiettivo mm)
CAMERE = {
    'campo': ((0, -16.8, 5.0), (0, 6.0, 3.3), 25),
    'palco': ((0, -10.0, 3.2), (0, 4.0, 2.2), 28),
    'violini': ((-7.5, -7.0, 2.4), (-3.2, 0.0, 1.0), 40),
    'celli': ((7.5, -7.0, 2.4), (3.2, 0.0, 1.0), 40),
    'percussioni': ((-3.0, 2.0, 3.6), (-1.0, 11.0, 2.4), 32),
    'direttore': ((1.2, -7.5, 2.4), (0.0, -1.0, 1.7), 50),
}


def argomenti():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument('--anteprima')
    p.add_argument('--campioni', type=int, default=96)
    p.add_argument('--larghezza', type=int, default=1600)
    p.add_argument('--camera', default='campo')
    p.add_argument('--salva')
    p.add_argument('--senza-orchestra', action='store_true')
    p.add_argument('--esporta', help='cartella dove esportare per il sito')
    p.add_argument('--lato', type=int, default=4096, help='lato della luce cotta')
    p.add_argument('--campioni-cottura', type=int, default=256)
    return p.parse_args(argv)


def azzera():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.collections):
        for d in list(coll):
            coll.remove(d)


def luci(coll):
    sc = bpy.context.scene
    w = sc.world or bpy.data.worlds.new('mondo'); sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value = M.hx('#100405'); bg.inputs['Strength'].default_value = 0.6

    def area(nome, loc, verso, w_, h_, potenza, colore):
        L = bpy.data.lights.new(nome, 'AREA'); L.shape = 'RECTANGLE'; L.size = w_; L.size_y = h_
        L.energy = potenza; L.color = colore[:3]
        ob = bpy.data.objects.new(nome, L); coll.objects.link(ob)
        ob.location = loc; ob.rotation_euler = guarda(loc, verso)
        return ob

    def faro(nome, loc, verso, potenza, colore, cono=40, morb=0.4, raggio=0.3):
        L = bpy.data.lights.new(nome, 'SPOT'); L.energy = potenza; L.color = colore[:3]
        L.spot_size = math.radians(cono); L.spot_blend = morb; L.shadow_soft_size = raggio
        ob = bpy.data.objects.new(nome, L); coll.objects.link(ob)
        ob.location = loc; ob.rotation_euler = guarda(loc, verso)
        return ob

    # ROSSO DALL'ALTO: lavaggi morbidi sui muri e i fari stretti sull'orchestra; un filo caldo sul direttore
    import teatro as T
    area('luce_alto', (0, 3.5, 13.5), (0, 3.5, 0), 20, 14, 900, M.hx('#ff2c1a'))
    area('luce_sala', (0, -16, 11), (0, 3, 1), 22, 6, 220, M.hx('#b0342a'))
    faro('faro_direttore', (0, -9, 12), (0, -1.5, 1.2), 900, M.hx('#ffdca6'), 26, 1.0, 1.0)
    for da, a in T.FARI:
        faro('faro_rosso', da, a, 5200, M.hx('#ff1c10'), 24, 0.55, 0.35)
    for s in (-1, 1):
        faro('faro_lato', (s * 10, -3, 11), (s * 12, 4, 4.0), 2000, M.hx('#ff1608'), 48, 1.0, 1.5)
        area('luce_balconata', (s * 14.5, 3, 7.5), (s * 11, 3, 4.5), 6, 12, 60, M.hx('#c02a1c'))
        area('luce_muri', (s * 6.5, -1, 10.5), (s * 13, 3, 5.5), 10, 14, 240, M.hx('#e83020'))
    # il bagliore dello schermo arriva da solo (e' un'emissione); qui un aiuto sulla parete di fondo
    area('luce_arco', (0, 9, 15.5), (0, 12.5, 12), 20, 2, 500, M.hx('#d02818'))
    # un po' di GIALLO sugli ottoni e sul gong, e pochissimo VERDE marcio dentro le porte buie
    faro('faro_ambra', (4.5, -1.0, 11.0), (1.2, 7.4, 1.4), 1800, M.hx('#ffae16'), 34, 0.8, 0.6)
    faro('faro_ambra_gong', (-6.0, 5.0, 9.0), (-1.8, 11.4, 2.4), 800, M.hx('#ffb422'), 22, 0.8, 0.4)
    for s in (-1, 1):
        area('luce_muffa', (s * 14.6, 6.0, 1.9), (s * 11, 5.0, 0.6), 1.5, 2.5, 70, M.hx('#2fae46'))
    # BIANCO DAL BASSO: la ribalta (nel sito sfarfalla: si cuoce a parte, per questo il nome comincia con 'piede_')
    for da, a, dove in T.PIEDI:
        faro('piede_' + dove, da, a, 600 if dove == 'palco' else 2200, M.hx('#fff0dc'), 110 if dove == 'palco' else 85, 0.9, 0.12)


def camera(coll, nome='campo'):
    loc, verso, mm = CAMERE[nome]
    cam = bpy.data.cameras.new('camera'); cam.lens = mm; cam.clip_end = 200
    ob = bpy.data.objects.new('CAMERA', cam); coll.objects.link(ob)
    ob.location = loc; ob.rotation_euler = guarda(loc, verso)
    bpy.context.scene.camera = ob
    return ob


def render(sc, campioni, larghezza):
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = campioni
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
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
                    break
            except Exception:
                pass
    except Exception:
        pass
    sc.render.resolution_x = larghezza
    sc.render.resolution_y = round(larghezza * 9 / 16)
    sc.render.resolution_percentage = 100
    sc.view_settings.view_transform = 'Khronos PBR Neutral'
    sc.view_settings.exposure = 0.25


def main():
    a = argomenti()
    azzera()
    sc = bpy.context.scene
    sc.unit_settings.system = 'METRIC'
    C_TEATRO = collezione('TEATRO')
    C_LUCI = collezione('LUCI')
    teatro.costruisci(C_TEATRO)
    if not a.senza_orchestra:
        import orchestra
        orchestra.costruisci(collezione('ORCHESTRA'))
    luci(C_LUCI)
    nomi = a.camera.split(',')
    cam = camera(C_LUCI, nomi[0])
    render(sc, a.campioni, a.larghezza)
    print('OGGETTI', len(bpy.data.objects), 'MESH', len(bpy.data.meshes), 'DEVICE', sc.cycles.device)
    if a.salva:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a.salva))
    if a.anteprima:
        radice, est = os.path.splitext(os.path.abspath(a.anteprima))
        for nome in nomi:      # piu' inquadrature: anteprima-<nome>.png
            loc, verso, mm = CAMERE[nome]
            cam.location = loc; cam.rotation_euler = guarda(loc, verso); cam.data.lens = mm
            sc.render.filepath = radice + ('-' + nome if len(nomi) > 1 else '') + est
            bpy.ops.render.render(write_still=True)
            print('RENDER FATTO', sc.render.filepath)
    if a.esporta:          # per ultimo: unisce il teatro e cambia le luci (la scena dopo non e' piu' quella di prima)
        import esporta
        esporta.esporta(os.path.abspath(a.esporta), a.lato, a.campioni_cottura)


main()
