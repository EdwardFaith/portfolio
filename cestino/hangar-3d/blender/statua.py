"""LA SCULTURA dell'hangar: il sole-occhio sul fascio di cavi. Uso: blender -b -P statua.py [-- --foto]
Bronzo scuro brunito con le vene di rame. Dal piedistallo i cavi si aprono come radici, si stringono
in una treccia legata da collari d'acciaio, salgono a S e si aprono a ventaglio dietro il sole:
i raggi a fiamma, gli anelli meccanici e l'occhio al centro. Ferma. Un solo nodo, 'statua'."""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comune import *

random.seed(11)
azzera()
FOTO = '--foto' in sys.argv
R90 = math.pi / 2
M = dict(
    bronzo=materiale('bronzo_scuro', (0.12, 0.11, 0.1), 0.85, 0.4),
    veste=materiale('bronzo_veste', (0.1, 0.095, 0.09), 0.8, 0.46),
    rame=materiale('rame', (0.8, 0.42, 0.25), 1.0, 0.32, tex=None),
    rame_s=materiale('rame_scuro', (0.42, 0.22, 0.13), 1.0, 0.4),
    giunto=materiale('metallo_scuro', (0.06, 0.06, 0.065), 0.9, 0.36),
    cromo=materiale('cromo', (0.85, 0.85, 0.87), 1.0, 0.14, tex=None),
    sclera=materiale('sclera', (0.5, 0.48, 0.44), 0.0, 0.25, tex=None),
    iride=materiale('iride', (0.12, 0.32, 0.38), 0.2, 0.2, tex=None, emissione=(0.1, 0.4, 0.45), forza=0.6),
    pupilla=materiale('pupilla', (0.005, 0.005, 0.006), 0.0, 0.05, tex=None),
)
Z0 = 0.62   # il piano del piedistallo
V = Vector


def tronco(nome, p0, p1, r0, r1, mat, lati=16, smusso=0.0):
    p0, p1 = V(p0), V(p1); d = p1 - p0
    ob = cilindro(nome, 1, 1, (0, 0, 0), (0, 0, 0), mat, lati, r2=1)
    bm = bmesh.new(); bm.from_mesh(ob.data)
    for v in bm.verts:
        t = v.co.z + 0.5; r = r0 + (r1 - r0) * t; v.co.x *= r; v.co.y *= r; v.co.z = t * d.length
    bm.to_mesh(ob.data); bm.free()
    ob.location = p0; ob.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    if smusso: smussa(ob, smusso, 2, 40)
    for p in ob.data.polygons: p.use_smooth = True
    return fissa(ob)


def capsula(nome, p0, p1, r0, r1, mat, lati=14):
    return [tronco(nome, p0, p1, r0, r1, mat, lati), sfera(nome, r0, tuple(p0), (1, 1, 1), mat, lati, 8), sfera(nome, r1, tuple(p1), (1, 1, 1), mat, lati, 8)]


def snodo(c, r, asse_v, mat=None):
    """un'articolazione meccanica: sfera, collare e due dischi"""
    c = V(c); a = V(asse_v).normalized()
    out = [sfera('sn', r, tuple(c), (1, 1, 1), mat or M['giunto'], 16, 10)]
    for s in (-1, 1):
        d = cilindro('snd', r * 0.75, r * 0.35, tuple(c + a * s * r * 0.75), (0, 0, 0), M['bronzo'], 16, smusso=0.004)
        d.rotation_euler = a.to_track_quat('Z', 'Y').to_euler(); out.append(fissa(d))
    return out


def ruota(punti, mat_w):
    return [mat_w @ V(p) for p in punti]


corpo, ali = [], []

# ================================================================ IL FASCIO DI CAVI E IL SOLE
SC = V((0.0, -0.25, Z0 + 6.2))
spina = [V((0.0, 0.0, Z0 - 0.02)), V((0.0, 0.0, Z0 + 0.9)), V((-0.35, 0.1, Z0 + 2.1)), V((-0.45, 0.25, Z0 + 3.3)), V((0.1, 0.25, Z0 + 4.3)),
         V((0.35, 0.15, Z0 + 5.0)), SC + V((0, 0.35, -0.3))]


def lungo_spina(t):
    n = len(spina) - 1; u = min(n - 1e-6, t * n); i = int(u); f = u - i
    Pp = [spina[max(0, min(n, i + k))] for k in (-1, 0, 1, 2)]
    return 0.5 * ((2 * Pp[1]) + (-Pp[0] + Pp[2]) * f + (2 * Pp[0] - 5 * Pp[1] + 4 * Pp[2] - Pp[3]) * f * f + (-Pp[0] + 3 * Pp[1] - 3 * Pp[2] + Pp[3]) * f ** 3)


def telaio_spina(t):
    c = lungo_spina(t); tg = (lungo_spina(min(1, t + 0.01)) - lungo_spina(max(0, t - 0.01))).normalized()
    n1 = tg.cross(V((0, 1, 0))).normalized(); n2 = tg.cross(n1)
    return c, tg, n1, n2


def apertura(t):
    """quanto si apre il fascio: largo come radici in basso, stretto nella treccia, a ventaglio in cima"""
    radici = max(0.0, 1 - t / 0.12) ** 2 * 6.5
    ventaglio = max(0.0, (t - 0.9) / 0.1) ** 2 * 3.2
    return 1 + radici + ventaglio


cavi = []
NC = 21
COLLARI = [0.22, 0.43, 0.64, 0.82]
for k in range(NC):
    a0 = k / NC * 2 * math.pi; strato = k % 3
    rr = 0.06 + 0.06 * strato; pts = []
    for j in range(56):
        t = j / 55; c, tg, n1, n2 = telaio_spina(t)
        a = a0 + t * 9.0 * (1 if strato != 1 else -1)
        stretto = min(1.0, min(abs(t - q) for q in COLLARI) / 0.03) * 0.25 + 0.75
        sp = rr * apertura(t) * stretto
        p = c + (n1 * math.cos(a) + n2 * math.sin(a)) * sp
        if t < 0.12:   # le radici scendono a terra sul piedistallo
            p.z = min(p.z, Z0 + 0.04 + (t / 0.12) ** 1.5 * (c.z - Z0))
        pts.append(tuple(p))
    raggio = [0.042, 0.03, 0.022][strato]
    cavi.append(tubo('cavo_sole', pts, raggio, [M['giunto'], M['rame'], M['bronzo']][k % 3], 8, 2, rastremato=[0.4] + [1] * 54 + [0.8]))
    if strato == 0:   # gli anelli del cavo corrugato
        for j in range(8, 50, 2):
            an = toro('anello', raggio * 1.04, raggio * 0.3, pts[j], (0, 0, 0), M['bronzo'], 10, 4)
            an.rotation_euler = (V(pts[j + 1]) - V(pts[j])).to_track_quat('Z', 'Y').to_euler(); cavi.append(an)
# i collari d'acciaio che stringono la treccia, coi bulloni
for q in COLLARI:
    c, tg, n1, n2 = telaio_spina(q)
    rot = tg.to_track_quat('Z', 'Y').to_euler()
    for dz, r, h, m in ((0, 0.27, 0.12, M['bronzo']), (0.07, 0.29, 0.025, M['rame']), (-0.07, 0.29, 0.025, M['rame'])):
        cl = cilindro('collare', r, h, tuple(c + tg * dz), rot, m, 40, smusso=0.008); cavi.append(cl)
    for k in range(8):
        a = k / 8 * 2 * math.pi
        cavi.append(sfera('bul', 0.018, tuple(c + (n1 * math.cos(a) + n2 * math.sin(a)) * 0.275), (1, 1, 1), M['cromo'], 8, 5))
# i fili sottili sciolti che salgono intorno alla treccia
for k in range(10):
    a0 = k / 10 * 2 * math.pi; pts = []
    for j in range(40):
        t = 0.1 + 0.82 * j / 39; c, tg, n1, n2 = telaio_spina(t)
        a = a0 - t * 14; sp = 0.3 + 0.05 * math.sin(t * 30 + k)
        pts.append(tuple(c + (n1 * math.cos(a) + n2 * math.sin(a)) * sp))
    cavi.append(tubo('filo', pts, 0.007, M['rame'] if k % 2 else M['giunto'], 5, 2))
# il sole: piastra, anelli, raggi a fiamma, l'occhio
sole = []
ASSE = V((0, -1, 0))   # l'occhio guarda avanti
def disco(r, sp, y, mat, lati=48, smusso=0.01):
    return cilindro('disco', r, sp, tuple(SC + V((0, y, 0))), (R90, 0, 0), mat, lati, smusso=smusso)
sole += [disco(0.85, 0.12, 0.1, M['bronzo']), disco(0.74, 0.08, 0.0, M['giunto']), disco(0.6, 0.06, -0.06, M['bronzo'])]
for R_, r_, y, m in ((0.8, 0.045, -0.03, M['rame']), (0.7, 0.03, -0.06, M['bronzo']), (0.62, 0.025, -0.1, M['rame_s']), (0.86, 0.03, 0.06, M['bronzo'])):
    sole.append(toro('anello_sole', R_, r_, tuple(SC + V((0, y, 0))), (R90, 0, 0), m, 64, 8))
for k in range(36):   # i blocchi meccanici sull'anello
    a = k / 36 * 2 * math.pi; p = SC + V((math.cos(a) * 0.67, -0.1, math.sin(a) * 0.67))
    b = cubo('blocco', (0.05, 0.04, 0.035), tuple(p), (0, -a, 0), M['giunto'] if k % 2 else M['bronzo'], 0.005); sole.append(b)
    if k % 3 == 0: sole.append(sfera('bullone', 0.014, tuple(SC + V((math.cos(a) * 0.76, -0.08, math.sin(a) * 0.76))), (1, 1, 1), M['cromo'], 8, 5))
# l'occhio: bulbo con iride e pupilla, le palpebre a mandorla
bulbo = sfera('bulbo', 0.34, tuple(SC + V((0, -0.08, 0))), (1, 1, 1), M['sclera'], 72, 56)
bulbo.rotation_euler = (R90, 0, 0); fissa(bulbo)
bulbo.data.materials.append(M['iride']); bulbo.data.materials.append(M['pupilla'])
for p in bulbo.data.polygons:
    c = (p.center - (SC + V((0, -0.08, 0)))).normalized(); ang = math.degrees(math.acos(max(-1, min(1, c.dot(ASSE)))))
    p.material_index = 2 if ang < 11 else (1 if ang < 30 else 0)
sole.append(bulbo)
palp = sfera('palpebre', 0.39, tuple(SC + V((0, -0.06, 0))), (1, 1, 1), M['bronzo'], 48, 32)
bm = bmesh.new(); bm.from_mesh(palp.data)
mandorla = lambda x, z: abs(z) < 0.25 * (1 - (x / 0.38) ** 2) ** 0.9 if abs(x) < 0.38 else False
via = [f for f in bm.faces if f.calc_center_median().y < 0 and mandorla(f.calc_center_median().x, f.calc_center_median().z)]
via += [f for f in bm.faces if f.calc_center_median().y > 0.05]
bmesh.ops.delete(bm, geom=via, context='FACES'); bm.to_mesh(palp.data); bm.free()
s = palp.modifiers.new('s', 'SOLIDIFY'); s.thickness = 0.02; applica(palp); sole.append(palp)
orlo = []
for k in range(41):
    x = -0.38 + 0.76 * k / 40; z = 0.25 * (1 - (x / 0.38) ** 2) ** 0.9
    orlo.append((x, z))
for sg in (1, -1):
    pts = [tuple(SC + V((x, -0.06 - math.sqrt(max(0, 0.39 ** 2 - x * x - z * z)), sg * z))) for x, z in orlo]
    sole.append(tubo('orlo', pts[::4], 0.018, M['rame'], 8, 4))
# i raggi: fiamme ondulate, alternate lunghe e corte, col filo di rame dentro
NR = 22
for k in range(NR):
    a = k / NR * 2 * math.pi + 0.07; lungo = k % 2 == 0
    L = 0.95 if lungo else 0.62; W = 0.32 if lungo else 0.24
    rad = V((math.cos(a), 0, math.sin(a))); tan = V((-math.sin(a), 0, math.cos(a)))
    for strato, (wf, yy, m) in enumerate(((1.0, 0.04, M['bronzo']), (0.45, -0.005, M['rame']))):
        righe = []
        for i in range(12):
            t = i / 11
            c = SC + rad * (0.78 + L * t) + tan * (0.12 * math.sin(t * math.pi * 2.2 + k) * t) + V((0, yy - 0.04 * t, 0))
            w = W * wf * (1 - t) ** 0.8 * (1 + 0.22 * math.sin(t * 8 + k))
            righe.append([c - tan * w / 2, c + V((0, -0.025 * wf, 0)), c + tan * w / 2])
        rg = griglia('raggio', righe, False, m); s_ = rg.modifiers.new('s', 'SOLIDIFY'); s_.thickness = 0.03 if strato == 0 else 0.012; applica(rg); sole.append(rg)

# ================================================================ IL PIEDISTALLO
base = [cilindro('base', 1.5, 0.16, (0, 0, 0.08), (0, 0, 0), M['giunto'], 64, smusso=0.02),
        cilindro('base', 1.42, 0.36, (0, 0, 0.32), (0, 0, 0), M['bronzo'], 64, smusso=0.02),
        cilindro('base', 1.36, 0.1, (0, 0, Z0 - 0.05), (0, 0, 0), M['bronzo'], 64, smusso=0.015)]
for k, (z, m, r) in enumerate([(0.2, M['rame'], 0.028), (0.26, M['giunto'], 0.03), (0.32, M['rame_s'], 0.028), (0.38, M['giunto'], 0.03), (0.44, M['rame'], 0.026)]):
    for j in range(3):   # la treccia: tre giri sfasati
        pts = [tuple(V((math.cos(a) * (1.45 + 0.012 * math.sin(a * 40 + j * 2.1)), math.sin(a) * (1.45 + 0.012 * math.sin(a * 40 + j * 2.1)), z + 0.012 * math.cos(a * 40 + j * 2.1)))) for a in [q / 120 * 2 * math.pi for q in range(120)]]
        base.append(tubo('treccia', pts, r * 0.45, m, 5, 1, chiuso=True))
for k in range(10):   # le staffe
    a = k / 10 * 2 * math.pi + 0.2
    st = cubo('staffa', (0.12, 0.05, 0.42), (math.cos(a) * 1.5, math.sin(a) * 1.5, 0.33), (0, 0, a), M['giunto'], 0.01); base.append(st)
    for z in (0.18, 0.48): base.append(sfera('bul', 0.018, (math.cos(a) * 1.53, math.sin(a) * 1.53, z), (1, 1, 1), M['cromo'], 8, 5))
base.append(toro('incisione', 1.2, 0.012, (0, 0, Z0), (0, 0, 0), M['rame_s'], 96, 6))
base.append(toro('incisione', 0.9, 0.008, (0, 0, Z0), (0, 0, 0), M['giunto'], 96, 6))

tutti = [o for o in cavi + sole + base]
for o in tutti: fissa(o)
statua = unisci('statua', tutti)
liscia(statua, 50)
uv_scatola(statua, 0.8)
print('triangoli', conta_triangoli([statua]))
uv_atlante([statua], 0.002)
cuoci_ao([statua], 'statua_ao', 2048, 48, 0.5)
esporta(OUT / 'statua.glb', [statua])
if FOTO:
    studio(centro=(0, 0, 3.9), distanza=15, alt=10, azim=-20, lato=(900, 1300), lente=50)
    fotografa('/tmp/claude-0/s/816593007653/scratchpad/statua.png')
