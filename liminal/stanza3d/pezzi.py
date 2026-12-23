# ============================================================
#  I PEZZI STACCATI della stanza: quelli che inferno.js mette dove
#  serve, perche' dipendono dalla misura dello schermo.
#  blender -b -P pezzi.py -- <pezzo> <scala> <campioni> <cartella>
#    banco       il banco col monitor sopra (unita': la larghezza dello schermo)
#    cornice     il monitor: si allunga solo in altezza, lo schermo e' un buco
#    tv          il televisore appeso, e le teste del Cerbero (schermo 1 x 0.75)
#    gomito      il tubo che entra di lato e scende (unita': lo spessore)
#    seduto      chi aspetta per terra, col cappuccio
#    passerella  un tratto che si ripete (unita': l'altezza della ringhiera)
# ============================================================
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from attrezzi import *

ARG = sys.argv[sys.argv.index('--') + 1:]
PEZZO, SCALA, CAMPIONI, USCITA = ARG[0], float(ARG[1]), int(ARG[2]), ARG[3]
mat('plastica', (0.050, 0.030, 0.036), 0.40, 0.0, grana=0.12, scala=30)
mat('scura', (0.012, 0.006, 0.009), 0.35)
mat('tasto', (0.10, 0.075, 0.075), 0.5)
mat('carta', (0.62, 0.50, 0.44), 0.8)
mat('stoffa', (0.016, 0.008, 0.013), 0.95, grana=0.5, scala=7)
mat('legno', (0.13, 0.045, 0.035), 0.42, 0.2, grana=0.9, scala=9)
mat('gomma', (0.55, 0.26, 0.17), 0.45)
mat('rosa', (0.62, 0.12, 0.22), 0.4)
mat('petalo', (0.70, 0.58, 0.52), 0.6)


def smussa(q, seg=2):
    for o in sc.objects:
        if o.type == 'MESH' and not o.get('liscio'): m = o.modifiers.new('smusso', 'BEVEL'); m.width = q; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(50)


def camera(x0, x1, z0, z1, dist=None, zc=None):
    """una finestra (x0..x1, z0..z1) sul piano y = 0. dist: prospettiva, con gli occhi a zc; senza, vista piatta"""
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); sc.camera = o; c.sensor_fit = 'HORIZONTAL'; L = x1 - x0
    o.rotation_euler = (math.pi / 2, 0, 0); c.clip_end = 100
    if dist is None: c.type = 'ORTHO'; c.ortho_scale = L; o.location = ((x0 + x1) / 2, -20, (z0 + z1) / 2)
    else: c.sensor_width = 36; c.lens = 36 * dist / L; o.location = (0, -dist, zc); c.shift_x = (x0 + x1) / 2 / L; c.shift_y = ((z0 + z1) / 2 - zc) / L
    sc.render.resolution_x = round(L * SCALA); sc.render.resolution_y = round((z1 - z0) * SCALA); sc.render.resolution_percentage = 100


def anello(loops, ma, nome):
    """una cornice: tanti giri di rettangoli stondati, cuciti uno all'altro. giro = (larghezza, altezza, raggio, y, centro z)"""
    V, F, n = [], [], 40
    for (w, h, r, y, cz) in loops:
        for q in range(4):
            cx, cy = (w / 2 - r) * (1 if q in (0, 3) else -1), (h / 2 - r) * (1 if q < 2 else -1)
            for i in range(n // 4): a = (q + i / (n / 4 - 1)) * math.pi / 2; V.append((cx + math.cos(a) * r, y, cz + cy + math.sin(a) * r))
    for l in range(len(loops) - 1):
        for i in range(n): j = (i + 1) % n; F.append((l * n + i, l * n + j, (l + 1) * n + j, (l + 1) * n + i))
    me = bpy.data.meshes.new(nome); me.from_pydata(V, [], F); me.materials.append(MAT[ma]); liscia(me, 35); o = bpy.data.objects.new(nome, me); o['liscio'] = 1; sc.collection.objects.link(o); return o


def biberon(x, y, z, s, liv=0.62):
    tubo('p', 'vetro', [(x, y, z), (x, y, z + s * 0.72)], lambda u: s * 0.20, 24); tubo('p', 'tanica', [(x, y, z + s * 0.02), (x, y, z + s * 0.72 * liv)], s * 0.175, 24)
    for i in range(5): scatola('p', 'rosa', x - s * 0.02, y - s * 0.205, z + s * (0.12 + i * 0.11), s * (0.14 if i % 2 else 0.09), 0.002, s * 0.010)
    tubo('p', 'rosa', [(x, y, z + s * 0.72), (x, y, z + s * 0.84)], s * 0.225, 24)
    P = [(0, .20), (.04, .17), (.09, .10), (.13, .065), (.19, .06), (.225, .035)]; tubo('p', 'gomma', [(x, y, z + s * (0.84 + a)) for a, _ in P], lambda u: s * P[min(5, round(u * 5))][1], 18)


def banco():
    PR = 0.75   # profondita' del banco; il bordo davanti sta in y = 0, il piano in z = 0
    scatola('p', 'legno', 0, PR / 2, -0.022, 2.04, PR, 0.044); scatola('p', 'ferro', 0, 0.012, -0.060, 2.0, 0.03, 0.045)
    for x in (-0.94, 0.94): scatola('p', 'ferro', x, 0.05, -0.75, 0.07, 0.07, 1.4); scatola('p', 'ferro', x, PR - 0.05, -0.75, 0.07, 0.07, 1.4)
    scatola('p', 'ferro', -0.45, PR - 0.05, -0.60, 0.95, 0.03, 0.05); tubo('p', 'ruggine', [(-0.94, PR - 0.05, -0.1), (0.0, PR - 0.05, -1.3)], 0.016, 8)
    scatola('p', 'armadio', 0.62, 0.36, -0.72, 0.50, 0.66, 1.28)   # la cassettiera
    for i in range(4): scatola('p', 'ferro', 0.62, 0.022, -0.22 - i * 0.30, 0.46, 0.03, 0.27); tubo('p', 'ruggine', [(0.54, -0.012, -0.20 - i * 0.30), (0.70, -0.012, -0.20 - i * 0.30)], 0.010, 8)
    # il piede del monitor
    tubo('p', 'scura', [(0, 0.55, 0.0), (0, 0.55, 0.018)], 0.19, 40); tubo('p', 'scura', [(0, 0.55, 0.018), (0, 0.55, 0.030)], 0.15, 40); scatola('p', 'scura', 0, 0.57, 0.22, 0.10, 0.06, 0.42)
    # la tastiera: vecchia, con qualche tasto che manca
    scatola('p', 'plastica', -0.05, 0.215, 0.012, 0.70, 0.215, 0.024, 0, 0.05)
    for r in range(5):
        for c in range(17):
            if R.random() < 0.05: continue
            if r == 0 and 4 < c < 11:
                if c == 5: scatola('p', 'tasto', -0.05 + (7.5 - 8) * 0.0395, 0.135, 0.030, 0.22, 0.032, 0.014)
                continue
            scatola('p', 'rosa' if (r, c) in ((4, 0), (2, 13)) else 'tasto', -0.05 + (c - 8) * 0.0395, 0.135 + r * 0.040, 0.030 + r * 0.002, 0.033, 0.033, 0.014)
    tubo('p', 'cavo', [(-0.2, 0.32, 0.02), (-0.25, 0.45, 0.01), (-0.12, 0.62, 0.012), (-0.05, 0.74, 0.0)], 0.007, 8)
    tubo('p', 'plastica', [(0.42, 0.16, 0.012), (0.42, 0.20, 0.018), (0.42, 0.25, 0.012)], lambda u: 0.030 * (0.75 + 0.5 * math.sin(u * math.pi)), 14); tubo('p', 'cavo', [(0.42, 0.26, 0.012), (0.44, 0.42, 0.008), (0.30, 0.60, 0.008), (0.20, 0.74, 0)], 0.006, 8)
    biberon(0.68, 0.36, 0.0, 0.27); biberon(0.86, 0.55, 0.0, 0.20, 0.25)
    # a sinistra: le cassette impilate, i fogli dei disegni, la margherita morta nel bicchiere
    for i in range(6): scatola('p', ('scura', 'plastica', 'rosa', 'scura', 'tasto', 'scura')[i], -0.78 + (R.random() - .5) * .02, 0.50, 0.018 + i * 0.034, 0.21, 0.13, 0.030, (R.random() - .5) * .3); scatola('p', 'carta', -0.78, 0.430, 0.018 + i * 0.034, 0.13, 0.004, 0.015)
    for i in range(5): scatola('p', 'carta', -0.60 + i * 0.022, 0.18 + (i % 3) * 0.03, 0.003 + i * 0.003, 0.20, 0.27, 0.0015, (R.random() - .5) * 0.9)
    tubo('p', 'vetro', [(-0.95, 0.30, 0), (-0.95, 0.30, 0.13)], 0.040, 20); G = [(-0.95, 0.30, 0.01), (-0.945, 0.30, 0.17), (-0.92, 0.29, 0.27), (-0.87, 0.28, 0.29), (-0.845, 0.28, 0.25)]; tubo('p', 'ruggine', G, 0.005, 6)
    for i in range(11): a = i / 11 * math.tau; tubo('p', 'petalo', [(-0.845 + math.cos(a) * 0.010, 0.275 + math.sin(a) * 0.010, 0.245), (-0.838 + math.cos(a) * 0.036, 0.27 + math.sin(a) * 0.036, 0.222), (-0.835 + math.cos(a) * 0.044, 0.27 + math.sin(a) * 0.044, 0.190)], lambda u: 0.004 + 0.007 * math.sin(u * math.pi * .8 + .3), 6)
    # i cavi che cadono dal bordo, aggrovigliati
    for i in range(20):
        x = -0.90 + R.random() * 1.2; e = x + (R.random() - .5) * 0.7; q = 0.006 + R.random() * 0.012; tubo('p', 'cavo' if R.random() < .75 else 'rosa', [(x, 0.45, 0.012), (x + (R.random() - .5) * .1, 0.10, 0.015), (x, -0.02, 0.0), (x + (e - x) * .3, -0.05, -0.18), (e, -0.04 - R.random() * .08, -0.55), (e + (R.random() - .5) * .3, -0.02, -1.4)], q, 8)
    monta(); smussa(0.004)
    area('schermo', (0, 0.42, 0.62), (0, 0.10, 0.0), 0.8, 20, (1.0, 0.80, 0.86)); area('rosone', (1.7, 4.0, 1.9), (0, 0.2, 0), 1.6, 1100, (1.0, 0.16, 0.24)); area('sinistra', (-3.0, 2.2, 1.2), (-0.4, 0.2, -0.2), 1.0, 300, (1.0, 0.08, 0.32)); area('noi', (-0.5, -3.5, 1.5), (0, 0, -0.4), 2.5, 55, (0.9, 0.30, 0.42))
    camera(-1.12, 1.12, 1.02 - 1.97, 1.02 - 0.42, 4.72, 1.02)


def cornice():
    # lo schermo e' 1 x 0.5625, il centro in (0, 0): sopra e ai lati 0.05, sotto 0.065
    w, h = 1.0, 0.5625; ow, oh, oc = 1.10, h + 0.115, -0.0075
    anello([(ow - .02, oh - .02, .010, .06, oc), (ow - .002, oh - .002, .016, .05, oc), (ow - .002, oh - .002, .016, .006, oc), (ow - .016, oh - .016, .012, 0, oc), (w + .030, h + .030, .010, 0, 0), (w + .006, h + .006, .004, .014, 0), (w, h, .003, .030, 0)], 'plastica', 'c')
    for x in (-.533, .533):
        for z in (oc - oh / 2 + .018, oc + oh / 2 - .018): tubo('p', 'ferro', [(x, .002, z), (x, -.003, z)], .006, 12); scatola('p', 'feritoia', x, -.004, z, .009, .001, .0018, 0, 0, .6)
    z = -h / 2 - .036
    for i in range(16): scatola('p', 'feritoia', -.15 + i * .02, -.001, z, .010, .004, .022)
    for i in range(4): tubo('p', 'scura', [(.27 + i * .035, 0, z), (.27 + i * .035, -.007, z)], .009, 18)
    tubo('p', 'ledR', [(.455, 0, z), (.455, -.004, z)], .006, 14); scatola('p', 'carta', -.33, -.001, z + .002, .105, .002, .026, 0, 0, .05)
    try: fo = bpy.data.fonts.load('C:/Windows/Fonts/consolab.ttf')
    except Exception: fo = None
    for t, x, q, ma in (('liminal', -.515, .030, 'tasto'), ('EB', -.352, .026, 'scura')):
        cu = bpy.data.curves.new(t, 'FONT'); cu.body = t; cu.size = q; cu.extrude = .0008
        if fo: cu.font = fo
        o = bpy.data.objects.new(t, cu); o.location = (x, -.004, z - .008); o.rotation_euler = (math.pi / 2, 0, 0); cu.materials.append(MAT[ma]); sc.collection.objects.link(o)
    monta(); area('sopra', (.6, -.10, 1.2), (0, 0, .2), .5, 40, (1.0, .16, .26)); area('lato', (-1.4, -.12, .6), (0, 0, 0), .4, 30, (1.0, .12, .36)); area('schermo', (0, -.6, 0), (0, 0, 0), .5, 5, (1.0, .8, .86))
    camera(-ow / 2, ow / 2, oc - oh / 2, oc + oh / 2)


def tv():
    w, h = 1.0, 0.75; ow, oh, oc = 1.24, 1.03, -0.055
    anello([(ow - .16, oh - .16, .06, .50, oc), (ow - .02, oh - .02, .06, .14, oc), (ow, oh, .055, .05, oc), (ow - .03, oh - .03, .05, 0, oc), (w + .10, h + .10, .12, 0, 0), (w + .055, h + .055, .12, .035, 0), (w - .02, h - .02, .11, .07, 0)], 'plastica', 'c')
    z = -h / 2 - .115
    for i in range(18): scatola('p', 'feritoia', -.52 + i * .027, -.001, z, .013, .006, .062)
    for i, x in enumerate((.18, .32)):
        tubo('p', 'scura', [(x, 0, z), (x, -.012, z)], .046, 28); tubo('p', 'tasto', [(x, -.012, z), (x, -.040, z)], .034, 24); a = (.7, -1.1)[i]; scatola('p', 'scura', x + math.sin(a) * .016, -.042, z + math.cos(a) * .016, .006, .004, .030, 0, 0, a)
    tubo('p', 'ledR', [(.46, 0, z), (.46, -.008, z)], .013, 16); scatola('p', 'ruggine', 0, .10, oc + oh / 2 + .010, .30, .10, .03)
    for x in (-.40, .40): tubo('p', 'ferro', [(x, .10, oc + oh / 2 - .01), (x, .10, oc + oh / 2 + .05)], .022, 10)
    for x in (-.57, .57):
        for zz in (oc - oh / 2 + .05, oc + oh / 2 - .05): tubo('p', 'ferro', [(x, .002, zz), (x, -.006, zz)], .013, 12)
    monta(); area('sopra', (.6, -.10, 1.5), (0, 0, .3), .6, 75, (1.0, .16, .28)); area('lato', (-1.7, -.16, .7), (0, 0, 0), .5, 60, (1.0, .12, .36)); area('schermo', (0, -.9, 0), (0, 0, 0), .5, 11, (1.0, .74, .72))
    camera(-.68, .68, -.62, .54)


def gomito():
    P = [(-3.4, 0, 0), (-1.0, 0, 0)] + [(-.9 + math.sin(a / 8 * math.pi / 2) * .9, 0, -.9 + math.cos(a / 8 * math.pi / 2) * .9) for a in range(9)] + [(0, 0, -1.2), (0, 0, -8)]
    tubo('p', 'ruggine', P, .5, 28)
    for a, b in (((-1.25, 0, 0), (-1.05, 0, 0)), ((-1.02, 0, 0), (-.84, 0, 0)), ((0, 0, -1.02), (0, 0, -1.2)), ((0, 0, -1.23), (0, 0, -1.42)), ((0, 0, -4.4), (0, 0, -4.6)), ((0, 0, -4.63), (0, 0, -4.82))): tubo('p', 'ferro', [a, b], .70, 28)
    for q in range(10):
        w = q / 10 * math.tau; c, s_ = math.cos(w) * .61, math.sin(w) * .61; tubo('p', 'ferro', [(-1.32, c, s_), (-.76, c, s_)], .055, 6)
        for z in (-1.22, -4.62): tubo('p', 'ferro', [(c, s_, z - .28), (c, s_, z + .28)], .055, 6)
    tubo('p', 'ferro', [(0, -.4, -2.7), (0, -1.0, -2.7)], .10, 12); tubo('p', 'rosa', [(math.cos(i / 24 * math.tau) * .52, -1.0, -2.7 + math.sin(i / 24 * math.tau) * .52) for i in range(24)], .065, 10, True)   # la valvola
    for i in range(5): a = i / 5 * math.tau; tubo('p', 'rosa', [(0, -1.0, -2.7), (math.cos(a) * .5, -1.0, -2.7 + math.sin(a) * .5)], .045, 8)
    monta(); area('dietro', (4, .8, 1.5), (0, 0, -2), 2, 2600, (1.0, .16, .26)); area('sopra', (-3, .3, 4), (-1.5, 0, 0), 1.5, 1300, (1.0, .10, .34)); area('noi', (-2, -7, 1), (0, 0, -2), 4, 260, (.9, .24, .42))
    camera(-3.0, 1.0, -7.0, 1.0)


def seduto():
    # le masse del corpo sotto la felpa: poi una pelle sola le copre
    def seme(P, r0, r1=None): r1 = r0 if r1 is None else r1; tubo('corpo', 'stoffa', P, lambda u: r0 + (r1 - r0) * u, 20); [sasso_liscio(p, r) for p, r in ((P[0], r0), (P[-1], r1))]
    def sasso_liscio(p, r): x, y, z = p; tubo('corpo', 'stoffa', [(x, y, z - r + r * 2 * i / 12) for i in range(13)], lambda u: max(.004, r * math.sqrt(max(0, 1 - (2 * u - 1) ** 2))), 20)
    seme([(0, .10, .10), (.0, .12, .34), (.02, .06, .56)], .205, .185); seme([(-.17, .06, .56), (.21, .06, .56)], .10)
    for s in (-1, 1): seme([(.02 + s * .09, .0, .10), (.02 + s * .13, -.30, .40)], .105, .085); seme([(.02 + s * .13, -.30, .40), (.02 + s * .12, -.40, .05)], .080, .065); seme([(.02 + s * .12, -.42, .035), (.02 + s * .13, -.54, .03)], .055, .045); seme([(.02 + s * .19, .04, .55), (.02 + s * .235, -.16, .34)], .078, .065); seme([(.02 + s * .235, -.16, .34), (.02 - s * .03, -.40, .37)], .063, .050)
    seme([(.02, .02, .60), (.03, -.05, .74)], .12, .165); seme([(.03, -.06, .75), (.03, .02, .82)], .165, .13); seme([(.03, .08, .70), (.02, .15, .58)], .12, .10)
    O = monta(); o = O[0]; m = o.modifiers.new('pelle', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .013; m.use_smooth_shade = True; q = o.modifiers.new('liscia', 'SMOOTH'); q.factor = .6; q.iterations = 9
    t = bpy.data.textures.new('pieghe', 'CLOUDS'); t.noise_scale = .10; t.noise_depth = 2; d = o.modifiers.new('pieghe', 'DISPLACE'); d.texture = t; d.strength = .040; d.mid_level = .5
    # il buco del cappuccio, e dentro la luce rotta
    k = bpy.data.objects.new('buco', None); tubo('buco', 'feritoia', [(.03, -.30, .73), (.03, -.10, .755)], lambda u: .108, 24)
    for x in monta(): x.scale = (1, 1, 1.12); x.location.z = -.09; b = o.modifiers.new('buco', 'BOOLEAN'); b.object = x; b.operation = 'DIFFERENCE'; x.hide_render = True
    for i in range(15): scatola('p', ('ledC', 'ledA', 'ledC', 'ledR', 'neon')[i % 5], .03 + (R.random() - .5) * .10, -.135 - R.random() * .02, .665 + i * .0115, .02 + R.random() * .075, .004, .0060)
    monta()
    perno = bpy.data.objects.new('perno', None); sc.collection.objects.link(perno)   # girato di tre quarti: le ginocchia si vedono
    for x in list(sc.objects):
        if x.type == 'MESH': x.parent = perno
    perno.rotation_euler = (0, 0, math.radians(48))
    area('dietro', (1.5, .55, 1.3), (0, 0, .4), .5, 230, (1.0, .17, .26)); area('sopra', (-1.2, .35, 1.5), (0, 0, .4), .4, 200, (1.0, .09, .34)); area('noi', (-.8, -2.6, 1.2), (0, 0, .4), 1.4, 26, (.8, .24, .45))
    camera(-.45, .55, -.02, .98)


def passerella():
    for z in (1.0, .52): tubo('p', 'ferro', [(-1, 0, z), (5, 0, z)], .035, 10)
    for i in range(-1, 6): tubo('p', 'ferro', [(i * .8 + .4, 0, 0), (i * .8 + .4, 0, 1.0)], .030, 8); tubo('p', 'ruggine', [(i * .8 + .4, 0, .96), (i * .8 + .4, 0, 1.05)], .055, 8)
    scatola('p', 'ferro', 2, 0, -.05, 6, .7, .10); scatola('p', 'ruggine', 2, -.33, -.08, 6, .05, .22); scatola('p', 'ferro', 2, 0, -.62, 6, .10, .08)
    for i in range(-1, 6): tubo('p', 'ferro', [(i * .8, 0, -.12), (i * .8 + .4, 0, -.62), (i * .8 + .8, 0, -.12)], .032, 8)
    for i in range(3): tubo('p', 'cavo', [(j * .4, -.30, -.30 - i * .06 - .10 * math.sin((j % 8) / 8 * math.pi) * (1 + i * .5)) for j in range(-2, 13)], .022, 6)
    monta(); area('dietro', (2, .8, 3.0), (2, 0, .3), 5, 1100, (1.0, .15, .26)); area('noi', (2, -5, 2), (2, 0, 0), 4, 200, (.9, .2, .4))
    camera(0, 3.2, -.75, 1.10)


mondo((0.02, 0.002, 0.007), 0.4); globals()[PEZZO]()
rendi(os.path.join(USCITA, PEZZO + '.png'), CAMPIONI, True); print('FATTO', PEZZO, sc.render.resolution_x, sc.render.resolution_y)
