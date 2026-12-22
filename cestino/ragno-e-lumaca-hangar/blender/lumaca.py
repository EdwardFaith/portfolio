"""LA LUMACA ROBOT dell'hangar. Uso: blender -b -P lumaca.py [-- --foto]
Guscio a spirale logaritmica corazzato (piastre d'acciaio e carbonio, fasce lucide, una feritoia coi
pistoni), il mozzo a turbina al centro della spirale, il corpo a segmenti sovrapposti come un
armadillo, il piede a piastre incernierate, gli ingranaggi d'ottone sotto il guscio, la testa a cupola
coi sensori e due steli ad anelli con le telecamere. Nodi per three.js: 'lumaca' (radice),
'lumaca_testa' (perno sul collo), 'stelo_S'/'stelo_D' (perno alla base), 'occhio_S'/'occhio_D'."""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comune import *

random.seed(5)
azzera()
FOTO = '--foto' in sys.argv
R90 = math.pi / 2
M = dict(
    corazza=materiale('corazza', (0.13, 0.135, 0.14), 0.8, 0.48),
    acciaio=materiale('acciaio', (0.62, 0.63, 0.65), 1.0, 0.3),
    giunto=materiale('metallo_scuro', (0.06, 0.06, 0.065), 0.9, 0.36),
    carbonio=materiale('carbonio', (0.16, 0.16, 0.17), 0.3, 0.38, tex='carbonio'),
    cromo=materiale('cromo', (0.85, 0.85, 0.87), 1.0, 0.14, tex=None),
    rame=materiale('rame', (0.8, 0.42, 0.25), 1.0, 0.32, tex=None),
    ottone=materiale('ottone', (0.72, 0.56, 0.3), 1.0, 0.35, tex=None),
    gomma=materiale('gomma', (0.02, 0.02, 0.022), 0.0, 0.62, tex=None),
    lente=materiale('vetro_lente', (0.01, 0.012, 0.015), 0.2, 0.05, tex=None),
    ciano=materiale('occhio_ciano', (0.05, 0.6, 0.9), 0.0, 0.1, tex=None, emissione=(0.15, 0.85, 1.0), forza=12),
    ambra=materiale('lente_ambra', (0.6, 0.35, 0.05), 0.0, 0.05, tex=None, emissione=(0.9, 0.55, 0.12), forza=1.5),
)


def asse(nome, r, w, pos, ax='y', mat=None, lati=16, smusso=0.005):
    rot = {'x': (0, R90, 0), 'y': (R90, 0, 0), 'z': (0, 0, 0)}[ax]
    return cilindro(nome, r, w, pos, rot, mat or M['giunto'], lati, smusso=smusso)


pezzi = []
# ================================================================ IL GUSCIO
S = Vector((0, 0.3, 0.9))
GIRI, CRESCITA = 2.4, 2.6
LAT = 1.35   # il tubo è più largo di fianco: il guscio diventa tondo, non un disco
b = math.log(CRESCITA) / (2 * math.pi)
TM = GIRI * 2 * math.pi
R_FIN = 0.45


def centro(th):
    """centro del tubo: spirale nel piano YZ (vista dal fianco), si chiude in senso orario
    e finisce in basso, con la bocca che guarda avanti"""
    r = R_FIN * math.exp(b * (th - TM))
    a = -R90 + (TM - th)   # all'ultimo giro: sotto il centro
    return S + Vector((-0.12 * (th / TM - 1) ** 2, r * math.cos(a), r * math.sin(a))), r


def telaio(th):
    c, r = centro(th); c2, _ = centro(th + 0.01)
    t = (c2 - c).normalized(); radiale = (c - S); radiale.x = 0; radiale.normalize()
    lato = t.cross(radiale).normalized()
    return c, r, t, radiale, lato


NT, NF = 80, 16
punti = []
for i in range(NT + 1):
    th = 0.6 + (TM - 0.6) * i / NT
    c, r, t, rad, lat = telaio(th)
    rho = 0.72 * r
    punti.append([c + (rad * math.cos(f / NF * 2 * math.pi) + lat * LAT * math.sin(f / NF * 2 * math.pi)) * rho for f in range(NF)])
guscio = griglia('guscio', punti, True, M['acciaio'])
anima = griglia('guscio_anima', [[c.lerp(punti[i][0] * 0 + telaio(0.6 + (TM - 0.6) * i / NT)[0], 0.1) for c in riga] for i, riga in enumerate(punti)], True, M['giunto'])
# la feritoia: sull'esterno dell'ultimo giro manca la corazza, dentro si vedono i pistoni
bm = bmesh.new(); bm.from_mesh(guscio.data); bm.faces.ensure_lookup_table()
I0, I1 = int(NT * 0.62), int(NT * 0.8)
via = [f for f in bm.faces if I0 <= f.index // NF < I1 and (f.index % NF in (0, 1, NF - 1, NF - 2))]
bmesh.ops.delete(bm, geom=via, context='FACES'); bm.to_mesh(guscio.data); bm.free()
irregolare(guscio, 0.6, 11)
piastre(guscio, 0.012, 0.028, 0.014, 0.006)
# piastre di carbonio: metà delle piastre del giro esterno, a caso
bm = bmesh.new(); bm.from_mesh(guscio.data)
guscio.data.materials.append(M['carbonio'])
rr = random.Random(2)
for f in bm.faces:
    if f.calc_area() > 0.004 and rr.random() < 0.38: f.material_index = 1
bm.to_mesh(guscio.data); bm.free()
pezzi += [guscio, anima]
# la bocca del guscio: il tappo scuro e il collare (il mantello) che la chiude sul corpo
c, r, t, rad, lat = telaio(TM)
bm = bmesh.new(); vs = [bm.verts.new(p) for p in punti[-1]]; bm.faces.new(vs); pezzi.append(da_bmesh('tappo', bm, M['giunto']))
for k, (sc, dd, m) in enumerate([(1.06, 0.0, M['corazza']), (0.96, 0.05, M['acciaio']), (0.86, 0.1, M['giunto'])]):
    rho = 0.72 * r * sc
    co = griglia('collare', [sezione(c + t * (dd - 0.03), t, rad, rho * 2 * LAT, rho * 2, 24, 2.2), sezione(c + t * (dd + 0.05), t, rad, rho * 2 * LAT * 0.97, rho * 2 * 0.97, 24, 2.2)], True, m)
    sp = co.modifiers.new('s', 'SOLIDIFY'); sp.thickness = 0.03; applica(co); smussa(co, 0.006, 1, 30); pezzi.append(co)
# i pistoni nella feritoia, lungo la spirale
for k, fi in enumerate((-0.42, -0.14, 0.14, 0.42)):
    pts = []
    for i in range(I0, I1 + 1, 3):
        th = 0.6 + (TM - 0.6) * i / NT; c, r, t, rad, lat = telaio(th)
        pts.append(tuple(c + (rad * math.cos(fi) + lat * LAT * math.sin(fi)) * 0.66 * r))
    pezzi.append(tubo('pist', pts, 0.026, M['giunto'] if k % 2 else M['corazza'], 10, 2))
    for j in range(1, len(pts) - 1, 2):
        pezzi.append(asse('pa', 0.032, 0.04, pts[j], 'x', M['cromo'] if k % 2 else M['ottone'], 12))
# le fasce d'acciaio lucido intorno al tubo
for th in [TM - 0.35 - k * 0.95 for k in range(5)]:
    c, r, t, rad, lat = telaio(th); rho = 0.72 * r * 1.08
    anello = [sezione(c - t * 0.05, t, rad, rho * 2 * LAT, rho * 2, 28, 2), sezione(c + t * 0.05, t, rad, rho * 2 * LAT, rho * 2, 28, 2)]
    fa = griglia('fascia', anello, True, M['acciaio']); sp = fa.modifiers.new('s', 'SOLIDIFY'); sp.thickness = 0.018; applica(fa); smussa(fa, 0.005, 1, 30)
    pezzi.append(fa)
    for f in range(0, 28, 4):
        a = f / 28 * 2 * math.pi; p = c + (rad * math.cos(a) + lat * LAT * math.sin(a)) * rho * 1.03
        pezzi.append(sfera('rivetto', 0.011, tuple(p), (1, 1, 1), M['cromo'], 8, 5))
# il mozzo a turbina al centro della spirale, sui due fianchi
for s in (-1, 1):
    x = S.x + s * 0.2 - 0.02
    pezzi += [asse('mozzo', 0.22, 0.06, (x, S.y, S.z), 'x', M['corazza'], 32), asse('mozzo', 0.17, 0.09, (x + s * 0.02, S.y, S.z), 'x', M['giunto'], 32),
              asse('mozzo', 0.09, 0.12, (x + s * 0.04, S.y, S.z), 'x', M['acciaio'], 24), asse('mozzo', 0.045, 0.15, (x + s * 0.05, S.y, S.z), 'x', M['cromo'], 16)]
    for k in range(16):   # le alette della turbina
        a = k / 16 * 2 * math.pi
        al = cubo('aletta', (0.012, 0.075, 0.02), (x + s * 0.045, S.y + math.cos(a) * 0.13, S.z + math.sin(a) * 0.13), (a, 0, 0), M['acciaio'])
        al.rotation_euler = (a + 0.5, 0, 0); pezzi.append(al)
    for k in range(10):
        a = k / 10 * 2 * math.pi
        pezzi.append(asse('bul', 0.01, 0.02, (x + s * 0.035, S.y + math.cos(a) * 0.195, S.z + math.sin(a) * 0.195), 'x', M['cromo'], 6, 0))

# ================================================================ IL CORPO: segmenti sovrapposti
def via_corpo(t):
    """la linea del corpo: dalla coda (t=0) alla testa (t=1)"""
    pts = [(0, 1.15, 0.02), (0, 0.6, 0.05), (0, 0.0, 0.07), (0, -0.55, 0.12), (0, -0.9, 0.34), (0, -1.05, 0.6)]
    # Catmull-Rom semplice
    n = len(pts) - 1; u = min(n - 1e-6, t * n); i = int(u); f = u - i
    P = [Vector(pts[max(0, min(n, i + k))]) for k in (-1, 0, 1, 2)]
    return 0.5 * ((2 * P[1]) + (-P[0] + P[2]) * f + (2 * P[0] - 5 * P[1] + 4 * P[2] - P[3]) * f * f + (-P[0] + 3 * P[1] - 3 * P[2] + P[3]) * f ** 3)


def misura(t):
    w = 0.24 + 0.58 * math.sin(min(1, t * 1.7) * R90) - 0.42 * max(0, t - 0.55)
    h = 0.14 + 0.36 * min(1, t * 1.5) + 0.04 * max(0, t - 0.7)
    return w, h


NS = 22
for k in range(NS):
    t0, t1 = k / NS, (k + 1.25) / NS
    anelli = []
    for q in range(4):
        t = t0 + (min(t1, 1) - t0) * q / 3
        c = via_corpo(t); tg = (via_corpo(min(1, t + 0.01)) - via_corpo(max(0, t - 0.01))).normalized()
        w, h = misura(t); sc = 1 + 0.06 * q / 3
        anelli.append(sezione(c + Vector((0, 0, h * 0.25)), tg, (0, 0, 1), w * sc, h * sc * 1.1, 18, 2.4, piatto=0.55))
    seg = griglia('segmento', anelli, True, M['acciaio'] if k % 3 == 0 else M['corazza'])
    sp = seg.modifiers.new('s', 'SOLIDIFY'); sp.thickness = 0.015; applica(seg)
    smussa(seg, 0.006, 1, 30)
    pezzi.append(seg)
    if k % 2 == 0 and 0.15 < t0 < 0.9:   # la cresta dei rivetti
        c = via_corpo(t0 + 0.02); w, h = misura(t0)
        for s in (-1, 1): pezzi.append(sfera('rv', 0.012, tuple(c + Vector((s * w * 0.32, 0, h * 0.25 + h * 0.52))), (1, 1, 1), M['cromo'], 8, 5))
# il ventre pieno sotto i segmenti
pezzi.append(griglia('ventre', [sezione(via_corpo(t / 30) + Vector((0, 0, misura(t / 30)[1] * 0.2)), (via_corpo(min(1, t / 30 + 0.01)) - via_corpo(max(0, t / 30 - 0.01))).normalized(), (0, 0, 1), misura(t / 30)[0] * 0.93, misura(t / 30)[1] * 1.0, 16, 2.4, 0.55) for t in range(31)], True, M['giunto']))
# il piede: piastre incernierate sui due lati, aperte a ventaglio
for s in (-1, 1):
    for k in range(17):
        t = 0.02 + k * 0.042
        c = via_corpo(t); w, h = misura(t); tg = (via_corpo(t + 0.01) - c).normalized()
        if t > 0.75: break
        yaw = math.atan2(tg.x, -tg.y)
        pl = cubo('piede', (0.04, 0.14, 0.13), (c.x + s * (w / 2 + 0.005), c.y, 0.065), (0, -s * math.radians(24), yaw), M['acciaio'] if k % 2 else M['corazza'], 0.01)
        pezzi.append(pl)
        pezzi.append(asse('cerniera', 0.016, 0.05, (c.x + s * (w / 2 - 0.01), c.y + 0.072, 0.11), 'y', M['giunto'], 8, 0))
# gli ingranaggi d'ottone e i tubi intrecciati sotto il guscio
for s in (-1, 1):
    for (yy, zz, r, n) in [(-0.12, 0.42, 0.12, 18), (0.03, 0.36, 0.08, 12), (-0.02, 0.5, 0.06, 10), (-0.2, 0.33, 0.05, 9)]:
        pezzi.append(ingranaggio('ingr', r, n, 0.025, (s * 0.3, yy, zz), 'x', M['ottone']))
        pezzi.append(asse('perno', r * 0.3, 0.05, (s * 0.3, yy, zz), 'x', M['cromo'], 12))
    for k in range(3):
        pts = [(s * (0.2 + 0.04 * k), -0.45 + k * 0.04, 0.32 + k * 0.03), (s * (0.34 + 0.03 * k), -0.25, 0.42 + k * 0.05), (s * (0.38 + 0.02 * k), 0.05, 0.5 + 0.04 * k), (s * 0.3, 0.3, 0.42)]
        pezzi.append(tubo('tubo_intr', pts, 0.022, M['gomma'] if k != 1 else M['rame'], 8, 6))
        for j in range(1, 3):
            pezzi.append(asse('fascetta', 0.028, 0.025, pts[j], 'x', M['cromo'], 10, 0))

for o in pezzi: fissa(o)
corpo = unisci('lumaca_corpo', pezzi)

# ================================================================ LA TESTA (nodo che si muove)
T = via_corpo(1.0) + Vector((0, -0.06, 0.12))
tp = []
cupola = sfera('cupola', 1, (0, 0, 0), (1, 1, 1), M['acciaio'], 12, 9)
cupola.rotation_euler = (R90 + 0.3, 0, 0); cupola.scale = (0.24, 0.2, 0.27); cupola.location = tuple(T)
fissa(cupola); irregolare(cupola, 0.5, 21); piastre(cupola, 0.008, 0.014, 0.008, 0.004)
tp.append(cupola)
tp.append(sfera('cupola_in', 1, tuple(T), (0.22, 0.25, 0.18), M['giunto'], 12, 8))
# la fronte: un visore e la griglia della bocca
tp.append(cubo('visore', (0.24, 0.06, 0.08), (0, T.y - 0.24, T.z - 0.02), (0.2, 0, 0), M['corazza'], 0.02))
for k in range(5): tp.append(cubo('griglia', (0.18, 0.012, 0.008), (0, T.y - 0.27, T.z - 0.09 - k * 0.016), (0.2, 0, 0), M['giunto']))
tp.append(asse('led', 0.012, 0.02, (0, T.y - 0.27, T.z + 0.02), 'y', M['ciano'], 10, 0))
# i sensori: astine con lo snodo, come i tentacoli bassi
for k, (dx, dz, ax, az, l) in enumerate([(-0.12, -0.08, -0.5, -0.5, 0.2), (0.12, -0.08, 0.5, -0.5, 0.2), (-0.2, 0.0, -1.0, 0.1, 0.24), (0.2, 0.0, 1.0, 0.1, 0.24), (-0.08, 0.14, -0.4, 0.6, 0.16), (0.1, 0.15, 0.6, 0.4, 0.14)]):
    p0 = T + Vector((dx, -0.15, dz)); d = Vector((ax * 0.6, -1, az)).normalized()
    p1 = p0 + d * l * 0.55; p2 = p0 + d * l
    tp += [asse('sn', 0.03, 0.04, tuple(p0), 'y', M['corazza'], 12), tubo('sens', [tuple(p0), tuple(p1)], 0.014, M['acciaio'], 8, 2),
           sfera('sn', 0.02, tuple(p1), (1, 1, 1), M['giunto'], 10, 6), tubo('sens', [tuple(p1), tuple(p2)], 0.011, M['cromo'], 8, 2),
           asse('punta', 0.016, 0.03, tuple(p2), 'y', M['corazza'], 10, 0)]
for o in tp: fissa(o)
testa = unisci('lumaca_testa', tp)
perno(testa, tuple(via_corpo(0.82) + Vector((0, 0, 0.2))))

# gli steli: tubo flessibile ad anelli, con la telecamera in cima
steli = []
for s, nome in ((-1, 'S'), (1, 'D')):
    base = T + Vector((s * 0.1, -0.02, 0.2)); cima = base + Vector((s * 0.12, -0.1, 0.55))
    pts = [tuple(base), tuple(base + Vector((s * 0.02, -0.02, 0.2))), tuple(cima + Vector((s * -0.03, 0.05, -0.15))), tuple(cima)]
    sp = [tubo('stelo', pts, 0.03, M['giunto'], 10, 8)]
    for k in range(30):   # gli anelli del tubo corrugato
        t = 0.04 + k / 30 * 0.92
        p = Vector(pts[0]).lerp(Vector(pts[1]), min(1, t * 3)) if t < 0.33 else Vector(pts[1]).lerp(Vector(pts[3]), (t - 0.33) / 0.67)
        q = Vector(pts[0]).lerp(Vector(pts[1]), min(1, t * 3 + 0.01)) if t < 0.33 else Vector(pts[1]).lerp(Vector(pts[3]), (t - 0.32) / 0.67)
        an = toro('anello', 0.034, 0.011, tuple(p), (0, 0, 0), M['acciaio'], 12, 6)
        an.rotation_euler = (q - p).to_track_quat('Z', 'Y').to_euler(); sp.append(an)
    sp.append(tubo('filo', [tuple(base + Vector((s * 0.04, 0.03, 0))), tuple(base + Vector((s * 0.07, 0.02, 0.3))), tuple(cima + Vector((s * 0.05, 0.04, -0.06)))], 0.008, M['rame'], 6, 6))
    sp.append(asse('base', 0.06, 0.05, tuple(base), 'z', M['corazza'], 16))
    for o in sp: fissa(o)
    st = unisci(f'stelo_{nome}', sp); perno(st, tuple(base))
    # la telecamera
    oc = [asse('corpo', 0.07, 0.13, tuple(cima + Vector((0, -0.02, 0.03))), 'y', M['corazza'], 20),
          asse('ghiera', 0.075, 0.04, tuple(cima + Vector((0, -0.09, 0.03))), 'y', M['acciaio'], 20),
          asse('ghiera', 0.062, 0.03, tuple(cima + Vector((0, -0.12, 0.03))), 'y', M['giunto'], 20),
          asse('lente', 0.05, 0.012, tuple(cima + Vector((0, -0.135, 0.03))), 'y', M['ambra'], 20, 0.003),
          sfera('vetro', 0.05, tuple(cima + Vector((0, -0.135, 0.03))), (1, 0.25, 1), M['lente'], 20, 10),
          asse('piccola', 0.025, 0.06, tuple(cima + Vector((s * 0.085, -0.06, 0.07))), 'y', M['giunto'], 12),
          asse('piccola_l', 0.016, 0.01, tuple(cima + Vector((s * 0.085, -0.093, 0.07))), 'y', M['ciano'], 12, 0),
          asse('snodo', 0.035, 0.11, tuple(cima + Vector((0, 0.02, -0.02))), 'x', M['giunto'], 14)]
    for o in oc: fissa(o)
    occ = unisci(f'occhio_{nome}', oc); perno(occ, tuple(cima + Vector((0, 0.02, 0.0))))
    occ.parent = st; padre(occ, st)
    steli.append((st, occ))

radice = bpy.data.objects.new('lumaca', None); collega(radice)
corpo.parent = radice; padre(testa, radice)
for st, occ in steli: padre(st, testa)
bpy.context.view_layer.update()
tutti = [corpo, testa] + [x for st in steli for x in st]
for o in tutti: uv_scatola(o, 0.6)
print('triangoli', conta_triangoli(tutti))
uv_atlante(tutti, 0.003)
cuoci_ao(tutti, 'lumaca_ao', 1024, 48, 0.35)
esporta(OUT / 'lumaca.glb', [radice] + tutti)
if FOTO:
    studio(centro=(0, -0.1, 0.7), distanza=4.8, alt=14, azim=-58)
    fotografa('/tmp/claude-0/s/816593007653/scratchpad/lumaca.png')
