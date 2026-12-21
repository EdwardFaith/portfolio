"""LE PORTE DELL'HANGAR, VESTITE: gli oggetti attorno a ogni porta, per capire cosa c'è dietro.

Ogni porta ha il suo gruppo 'tema_<id>' nelle coordinate della porta (Blender: l'origine è il
centro della soglia, x lungo la porta, -y verso l'hangar, z in su; in three.js il gruppo va
dentro il 'quadro' della porta e si allinea da solo). Dentro, un pezzo per materiale:
'tema_<id>_<materiale>'. Le cose che si muovono o si dipingono in JS hanno un nome loro.

  I    chi           l'attaccapanni col cappotto e il cappello, lo specchio, lo zerbino
  II   kaoss         le casse (due torri), il microfono sull'asta, l'antenna, i cavi, la scatola ON AIR
  III  visual        la pila di televisori a tubo (lo schermo: 'tv_schermo'), la cinepresa sul treppiede
  IV   cosmo         il telescopio puntato in alto, il pianeta con l'anello appeso ('pianeta_cosmo')
  V    codice        (è la porta dell'hotel) il carrello dei bagagli con le valigie, il campanello, il posacenere, la passatoia
  VI   illustrazioni il cavalletto con la tela, la matita gigante appoggiata al muro, i barattoli di vernice

Uscita: kaoss3d/hangar/porte.glb (poi: bash comprimi.sh porte)
uso: blender -b -P porte.py [-- --foto]
"""
import os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comune import *

azzera()
FOTO = '--foto' in sys.argv
R = random.Random(7)
TAU = 2 * math.pi

M = dict(
    struttura=materiale('struttura', (0.13, 0.15, 0.145), 0.75, 0.5),
    scuro=materiale('metallo_scuro', (0.06, 0.06, 0.065), 0.9, 0.36),
    acciaio=materiale('acciaio', (0.58, 0.59, 0.61), 1.0, 0.3),
    cromo=materiale('cromo', (0.85, 0.85, 0.87), 1.0, 0.14, tex=None),
    ottone=materiale('ottone', (0.72, 0.56, 0.3), 1.0, 0.35, tex=None),
    gomma=materiale('gomma', (0.02, 0.02, 0.022), 0.0, 0.62, tex=None),
    lente=materiale('vetro_lente', (0.01, 0.012, 0.015), 0.2, 0.05, tex=None),
    legno=materiale('legno', (0.25, 0.14, 0.07), 0.0, 0.6, tex=None),
    tessuto=materiale('tessuto', (0.1, 0.025, 0.02), 0.0, 0.92, tex=None),
    plastica=materiale('plastica', (0.03, 0.03, 0.033), 0.1, 0.5, tex=None),
    specchio=materiale('specchio', (0.9, 0.9, 0.92), 1.0, 0.04, tex=None),
    vernice=materiale('vernice_rossa', (0.55, 0.03, 0.02), 0.0, 0.35, tex=None),
    rosa=materiale('gomma_rosa', (0.7, 0.33, 0.33), 0.0, 0.75, tex=None),
    tela=materiale('tela', (0.75, 0.72, 0.65), 0.0, 0.85, tex=None),
    pianeta=materiale('pianeta', (0.3, 0.07, 0.05), 0.3, 0.5, tex=None),
    led=materiale('led', (1, 0.1, 0.05), 0, 0.5, tex=None, emissione=(1, 0.08, 0.04), forza=6),
    neon=materiale('neon_rosso', (1, 0.1, 0.05), 0, 0.5, tex=None, emissione=(1, 0.08, 0.04), forza=6),
    tv=materiale('tv_schermo', (0.1, 0.12, 0.12), 0, 0.2, tex=None),
    pelle=materiale('pelle', (0.16, 0.07, 0.035), 0.0, 0.55, tex=None),
    tappeto=materiale('tappeto', (0.32, 0.02, 0.02), 0.0, 0.95, tex=None),
)
TEMI = {}   # id -> [oggetti]


def metti(id_, *obs):
    TEMI.setdefault(id_, []).extend(o for o in obs if o)
    return obs[0] if len(obs) == 1 else obs


def gira(obs, ang, perno=(0, 0, 0), su=(0, 0, 0)):
    """ruota (intorno a z) e sposta un gruppo di oggetti già messi"""
    Rm = Matrix.Translation(Vector(perno) + Vector(su)) @ Matrix.Rotation(ang, 4, 'Z') @ Matrix.Translation(-Vector(perno))
    bpy.context.view_layer.update()
    for o in obs: o.matrix_world = Rm @ o.matrix_world


def trasforma(obs, Mx):
    """applica una matrice a oggetti appena creati (prima si aggiorna la loro matrice)"""
    bpy.context.view_layer.update()
    for o in obs: o.matrix_world = Mx @ o.matrix_world


def treppiede(id_, c, alto, apri=0.38, r=0.016, mat=None):
    out = []
    for k in range(3):
        a = k * TAU / 3 + 0.5
        out.append(tubo('gamba', [(c[0], c[1], alto), (c[0] + math.cos(a) * apri, c[1] + math.sin(a) * apri, 0.0)], r, mat or M['scuro'], 6, 1))
    out.append(cilindro('testa', 0.05, 0.08, (c[0], c[1], alto), mat=M['scuro'], lati=10))
    return metti(id_, *out)


# ================================================================ I · CHI SONO
def chi():
    i = 'chi'
    # l'attaccapanni: a sinistra della porta, col cappotto rosso scuro e la bombetta
    x, y = -2.15, -0.42
    o = [cilindro('asta', 0.03, 1.9, (x, y, 0.95), mat=M['legno'], lati=10)]
    for k in range(4):
        a = k * TAU / 4 + 0.4
        o.append(tubo('piede', [(x, y, 0.22), (x + math.cos(a) * 0.18, y + math.sin(a) * 0.18, 0.08), (x + math.cos(a) * 0.3, y + math.sin(a) * 0.3, 0.0)], 0.02, M['legno'], 6, 3))
    for k in range(4):
        a = k * TAU / 4
        o.append(tubo('gancio', [(x, y, 1.78), (x + math.cos(a) * 0.12, y + math.sin(a) * 0.12, 1.85), (x + math.cos(a) * 0.16, y + math.sin(a) * 0.16, 1.95)], 0.012, M['ottone'], 6, 3))
    o.append(sfera('pomo', 0.045, (x, y, 1.92), mat=M['legno'], seg=10, anelli=6))
    # il cappotto: un tronco di cono con le spalle, appeso al gancio verso l'hangar
    bm = bmesh.new()
    prof = [(1.78, 0.05), (1.74, 0.16), (1.66, 0.21), (1.45, 0.2), (1.1, 0.22), (0.7, 0.26), (0.45, 0.29)]
    n = 14; anelli = []
    for z, r in prof:
        anelli.append([bm.verts.new((x + r * math.cos(TAU * j / n), y - 0.1 + r * 0.55 * math.sin(TAU * j / n) - (0.02 * math.sin(3 * TAU * j / n) if z < 1.0 else 0), z)) for j in range(n)])
    for a, b in zip(anelli, anelli[1:]):
        for j in range(n): bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
    cap = da_bmesh('cappotto', bm, M['tessuto']); liscia(cap)
    o.append(cap)
    for s in (-1, 1):   # le maniche
        o.append(tubo('manica', [(x + s * 0.19, y - 0.1, 1.62), (x + s * 0.23, y - 0.12, 1.25), (x + s * 0.2, y - 0.16, 0.95)], 0.065, M['tessuto'], 10, 3, rastremato=[1, 0.95, 0.8]))
    o.append(cilindro('cappello', 0.12, 0.13, (x + 0.12, y - 0.02, 2.01), (0.25, 0, 0), M['scuro'], 14, r2=0.105))
    o.append(cilindro('falda', 0.2, 0.012, (x + 0.12, y - 0.015, 1.945), (0.25, 0, 0), M['scuro'], 18))
    metti(i, *o)
    # lo specchio ovale in piedi, a destra, girato un po' verso chi arriva
    x, y = 2.15, -0.35
    s = [toro('cornice', 1.0, 0.045, (0, 0, 0), (math.pi / 2, 0, 0), M['ottone'], 36, 8)]
    s[0].scale = (0.36, 0.62, 0.36)   # ovale (dopo la rotazione: x e z)
    lastra = cilindro('lastra', 1.0, 0.01, (0, 0.006, 0), (math.pi / 2, 0, 0), M['specchio'], 32); lastra.scale = (0.35, 0.6, 1)
    s.append(lastra)
    retro = cilindro('retro', 1.0, 0.02, (0, 0.025, 0), (math.pi / 2, 0, 0), M['legno'], 32); retro.scale = (0.37, 0.63, 1); s.append(retro)
    for o2 in s: o2.location.z += 1.25; o2.location.x += x; o2.location.y += y
    for sx in (-1, 1):
        s.append(tubo('gamba', [(x + sx * 0.38, y, 1.3), (x + sx * 0.4, y - 0.05, 0.6), (x + sx * 0.42, y - 0.22, 0.0)], 0.022, M['legno'], 6, 3))
        s.append(cilindro('perno', 0.03, 0.05, (x + sx * 0.38, y, 1.25), (0, math.pi / 2, 0), M['ottone'], 10))
    s.append(tubo('traverso', [(x - 0.41, y - 0.12, 0.3), (x + 0.41, y - 0.12, 0.3)], 0.015, M['legno'], 6, 1))
    gira(s, 0.35, (x, y, 0)); metti(i, *s)
    # lo zerbino davanti
    metti(i, cubo('zerbino', (1.7, 0.85, 0.025), (0, -0.85, 0.0125), mat=M['gomma'], smusso=0.008))


# ================================================================ II · RADIO KAOSS
def cassa(c, w, d, h, woofer):
    x, y, z = c
    o = [cubo('mobile', (w, d, h), (x, y, z + h / 2), mat=M['plastica'], smusso=0.02)]
    for k, (zz, r) in enumerate(woofer):
        fz = y - d / 2 - 0.005
        o.append(cilindro('bordo', r, 0.03, (x, fz, z + zz), (math.pi / 2, 0, 0), M['scuro'], 24))
        o.append(cilindro('cono', r * 0.88, 0.06, (x, fz + 0.03, z + zz), (math.pi / 2, 0, 0), M['gomma'], 24, r2=r * 0.25))
        o.append(sfera('cupola', r * 0.22, (x, fz + 0.0, z + zz), (1, 0.5, 1), M['scuro'], 12, 6))
        for a in range(6):   # le viti
            aa = a * TAU / 6
            o.append(cilindro('vite', 0.012, 0.012, (x + math.cos(aa) * r * 1.07, fz - 0.016, z + zz + math.sin(aa) * r * 1.07), (math.pi / 2, 0, 0), M['acciaio'], 6))
    for sx in (-1, 1):   # gli angolari
        for zz in (0.02, h - 0.02):
            o.append(cubo('angolo', (0.06, 0.06, 0.06), (x + sx * (w / 2 - 0.02), y - d / 2 + 0.02, z + zz), mat=M['acciaio'], smusso=0.01))
    return o


def kaoss():
    i = 'kaoss'
    for sx in (-1, 1):
        x = sx * 2.15
        o = cassa((x, -0.45, 0.0), 0.86, 0.62, 1.0, [(0.32, 0.3), (0.72, 0.13)])
        o += cassa((x, -0.43, 1.0), 0.7, 0.54, 0.78, [(0.3, 0.2), (0.6, 0.07)])
        gira(o, -sx * 0.18, (x, -0.45, 0)); metti(i, *o)
    # l'antenna sulla cassa di destra
    metti(i, tubo('antenna', [(2.3, -0.35, 1.78), (2.45, -0.3, 2.9), (2.62, -0.25, 3.7)], 0.012, M['cromo'], 6, 1),
          sfera('punta', 0.025, (2.62, -0.25, 3.71), mat=M['cromo'], seg=8, anelli=5))
    # la scatola ON AIR sopra la cassa di sinistra (la scritta la accende hangar.js)
    metti(i, cubo('onair', (0.86, 0.14, 0.34), (-2.15, -0.05, 2.95), mat=M['scuro'], smusso=0.02),
          cubo('onair_staffa', (0.06, 0.2, 0.06), (-2.15, 0.05, 3.15), mat=M['acciaio']))
    # il microfono sull'asta, davanti a sinistra, girato verso l'hangar
    x, y = -1.35, -1.25
    m = [cilindro('base', 0.17, 0.03, (x, y, 0.015), mat=M['scuro'], lati=18), cilindro('asta', 0.013, 1.35, (x, y, 0.69), mat=M['cromo'], lati=8),
         tubo('braccio', [(x, y, 1.35), (x + 0.12, y - 0.15, 1.5), (x + 0.2, y - 0.3, 1.52)], 0.01, M['cromo'], 6, 2),
         cilindro('corpo', 0.03, 0.14, (x + 0.22, y - 0.36, 1.5), (math.radians(70), 0, 0), M['scuro'], 12),
         sfera('griglia', 0.048, (x + 0.24, y - 0.43, 1.53), mat=M['acciaio'], seg=12, anelli=8)]
    m.append(tubo('cavo', [(x + 0.22, y - 0.3, 1.45), (x + 0.05, y, 1.0), (x + 0.02, y + 0.05, 0.4), (x + 0.3, y + 0.4, 0.01), (-2.0, -0.7, 0.01)], 0.008, M['gomma'], 6, 4))
    metti(i, *m)
    # i cavi delle casse che entrano sotto la porta
    for sx in (-1, 1):
        metti(i, tubo('cavo', [(sx * 1.85, -0.2, 0.15), (sx * 1.6, -0.5, 0.01), (sx * 0.8, -0.35, 0.01), (sx * 0.3, 0.0, 0.01)], 0.014, M['gomma'], 6, 4))


# ================================================================ III · VISUAL & AI
def tv(c, w, h, d, ang):
    x, y, z = c
    o = [cubo('mobile', (w, d, h), (x, y, z + h / 2), mat=M['plastica'], smusso=0.03),
         cubo('retro', (w * 0.7, d * 0.5, h * 0.7), (x, y + d * 0.6, z + h / 2), mat=M['plastica'], smusso=0.04),
         cubo('tv_schermo', (w * 0.74, 0.01, h * 0.7), (x - w * 0.07, y - d / 2 - 0.004, z + h * 0.55), mat=M['tv'], smusso=0.0)]
    for k in range(2): o.append(cilindro('manopola', 0.025, 0.03, (x + w * 0.4, y - d / 2 - 0.01, z + h * (0.65 - k * 0.22)), (math.pi / 2, 0, 0), M['acciaio'], 10))
    gira(o, ang, (x, y, 0)); return o


def visual():
    i = 'visual'
    metti(i, *tv((-2.4, -0.45, 0.0), 0.72, 0.6, 0.55, 0.12), *tv((-1.75, -0.55, 0.0), 0.6, 0.5, 0.5, -0.1),
          *tv((-2.15, -0.42, 0.6), 0.66, 0.56, 0.52, 0.05), *tv((-2.35, -0.4, 1.16), 0.5, 0.42, 0.42, 0.2))
    metti(i, tubo('cavo', [(-1.75, -0.3, 0.2), (-1.4, -0.6, 0.01), (-0.6, -0.4, 0.01), (-0.2, 0.0, 0.01)], 0.012, M['gomma'], 6, 4))
    # la cinepresa sul treppiede, a destra, che guarda verso l'hangar
    x, y = 2.05, -0.7
    o = list(treppiede(i, (x, y, 0), 1.3, 0.42, 0.017))
    cam = [cubo('corpo', (0.26, 0.42, 0.3), (x, y, 1.5), mat=M['scuro'], smusso=0.02),
           cilindro('obiettivo', 0.075, 0.24, (x, y - 0.32, 1.5), (math.pi / 2, 0, 0), M['scuro'], 16),
           cilindro('lente', 0.068, 0.01, (x, y - 0.445, 1.5), (math.pi / 2, 0, 0), M['lente'], 16),
           cilindro('paraluce', 0.1, 0.08, (x, y - 0.48, 1.5), (math.pi / 2, 0, 0), M['scuro'], 4, r2=0.13),
           cilindro('mirino', 0.03, 0.18, (x + 0.1, y + 0.25, 1.58), (math.pi / 2, 0, 0), M['scuro'], 10)]
    for dy in (-0.1, 0.16):   # le due bobine
        cam.append(cilindro('bobina', 0.16, 0.05, (x, y + dy, 1.82), (0, math.pi / 2, 0), M['scuro'], 24))
        cam.append(cilindro('mozzo', 0.03, 0.07, (x, y + dy, 1.82), (0, math.pi / 2, 0), M['acciaio'], 10))
        for a in range(3):
            aa = a * TAU / 3
            cam.append(cilindro('foro', 0.035, 0.055, (x, y + dy + math.cos(aa) * 0.09, 1.82 + math.sin(aa) * 0.09), (0, math.pi / 2, 0), M['plastica'], 8))
    gira(cam, 0.5, (x, y, 0)); metti(i, *cam)
    # un faro da set sul suo cavalletto, dietro la cinepresa
    x, y = 2.55, -0.25
    treppiede(i, (x, y, 0), 1.7, 0.32, 0.014)
    f = [cilindro('faro', 0.16, 0.26, (x, y - 0.08, 1.85), (math.radians(110), 0, 0), M['scuro'], 16),
         cilindro('vetro', 0.14, 0.01, (x, y - 0.21, 1.81), (math.radians(110), 0, 0), M['lente'], 16)]
    for k in range(4):
        aa = k * TAU / 4 + TAU / 8
        f.append(cubo('aletta', (0.2, 0.01, 0.12), (x + math.cos(aa) * 0.15, y - 0.26, 1.85 + math.sin(aa) * 0.15), (math.radians(20), 0, aa), M['scuro']))
    gira(f, 0.7, (x, y, 0)); metti(i, *f)


# ================================================================ IV · MEMORIE DEL COSMO
def cosmo():
    i = 'cosmo'
    # il telescopio sul treppiede, puntato in alto verso le capriate
    x, y = -2.05, -0.75
    treppiede(i, (x, y, 0), 1.15, 0.45, 0.02)
    t = [cilindro('tubo', 0.11, 1.4, (0, 0, 0), mat=M['tela'], lati=20), cilindro('anello', 0.125, 0.07, (0, 0, 0.62), mat=M['ottone'], lati=20),
         cilindro('anello', 0.125, 0.05, (0, 0, -0.3), mat=M['ottone'], lati=20), cilindro('paraluce', 0.125, 0.25, (0, 0, 0.82), mat=M['scuro'], lati=20, tappi=False),
         cilindro('oculare', 0.025, 0.14, (0, 0, -0.76), mat=M['scuro'], lati=10), cilindro('cercatore', 0.03, 0.4, (0.15, 0, 0.25), mat=M['ottone'], lati=10),
         cilindro('lente', 0.1, 0.01, (0, 0, 0.9), mat=M['lente'], lati=20)]
    trasforma(t, Matrix.Translation((x, y, 1.35)) @ Matrix.Rotation(-0.4, 4, 'Z') @ Matrix.Rotation(math.radians(-50), 4, 'X'))
    t.append(cubo('forcella', (0.3, 0.06, 0.25), (x, y, 1.25), mat=M['scuro'], smusso=0.01))
    metti(i, *t)
    # il pianeta con l'anello, appeso alla passerella (gira: hangar.js)
    x, y, z = 2.0, -0.95, 3.25
    p = [sfera('globo', 0.46, (x, y, z), mat=M['pianeta'], seg=28, anelli=16),
         toro('anello', 0.78, 0.02, (x, y, z), (0, 0, 0), M['ottone'], 40, 6)]
    p[1].scale = (1, 1, 0.12)
    disco = cilindro('anello_d', 0.74, 0.008, (x, y, z), mat=M['ottone'], lati=40); p.append(disco)
    buco = cilindro('anello_buco', 0.58, 0.02, (x, y, z), mat=M['ottone'], lati=40)
    md = disco.modifiers.new('b', 'BOOLEAN'); md.object = buco; md.operation = 'DIFFERENCE'; applica(disco); bpy.data.objects.remove(buco)
    trasforma(p, Matrix.Translation((x, y, z)) @ Matrix.Rotation(0.42, 4, 'X') @ Matrix.Translation((-x, -y, -z)))
    luna = sfera('luna', 0.12, (x + 1.05, y - 0.1, z + 0.35), mat=M['tela'], seg=14, anelli=8); p.append(luna)
    p.append(tubo('braccio', [(x, y, z), (x + 0.55, y - 0.05, z + 0.25), (x + 1.05, y - 0.1, z + 0.35)], 0.008, M['ottone'], 6, 2))
    pl = unisci('pianeta_cosmo', p)
    metti(i, pl)
    metti(i, tubo('filo', [(x, y, z + 0.44), (x, y, 6.9)], 0.006, M['acciaio'], 4, 1))


# ================================================================ V · HOTEL (la porta in fondo porta alla hall dell'hotel)
def valigia(c, dim, ang, mat):
    x, y, z = c; w, d, h = dim
    o = [cubo('valigia', (w, d, h), (x, y, z + h / 2), mat=mat, smusso=0.025)]
    for sx in (-1, 1):   # le cinghie e gli angolari d'ottone
        o.append(cubo('cinghia', (0.04, d + 0.01, h + 0.01), (x + sx * w * 0.3, y, z + h / 2), mat=M['plastica']))
        for sz in (0, 1):
            o.append(cubo('angolo', (0.05, d + 0.012, 0.05), (x + sx * (w / 2 - 0.015), y, z + 0.02 + sz * (h - 0.04)), mat=M['ottone'], smusso=0.008))
    o.append(tubo('maniglia', [(x - 0.09, y, z + h), (x, y, z + h + 0.06), (x + 0.09, y, z + h)], 0.012, M['plastica'], 6, 3))
    gira(o, ang, (x, y, 0)); return o


def hotel():
    i = 'codice'
    # il carrello dei bagagli, d'ottone, con le valigie: a sinistra
    x, y = -2.35, -0.55
    o = [cubo('pianale', (1.0, 0.6, 0.05), (x, y, 0.16), mat=M['pelle'], smusso=0.01),
         tubo('bordo', [(x - 0.5, y - 0.3, 0.19), (x + 0.5, y - 0.3, 0.19), (x + 0.5, y + 0.3, 0.19), (x - 0.5, y + 0.3, 0.19)], 0.018, M['ottone'], 8, 1, chiuso=True)]
    for sx in (-1, 1):
        o.append(tubo('montante', [(x + sx * 0.48, y, 0.18), (x + sx * 0.48, y, 1.55), (x + sx * 0.4, y, 1.82), (x, y, 1.95), (x - sx * 0.4, y, 1.82)], 0.022, M['ottone'], 8, 4))
        o.append(tubo('appendino', [(x + sx * 0.48, y, 1.45), (x, y, 1.45)], 0.014, M['ottone'], 6, 1))
        for sy in (-1, 1):
            o.append(cilindro('ruota', 0.075, 0.04, (x + sx * 0.4, y + sy * 0.24, 0.075), (0, math.pi / 2, 0), M['gomma'], 14))
    o += valigia((x - 0.02, y + 0.02, 0.19), (0.78, 0.26, 0.52), 0.05, M['pelle'])
    o += valigia((x + 0.05, y - 0.04, 0.71), (0.6, 0.22, 0.4), -0.12, M['vernice'])
    o.append(cilindro('cappelliera', 0.17, 0.24, (x - 0.15, y - 0.02, 1.23), mat=M['tela'], lati=20))
    o.append(cilindro('coperchio', 0.18, 0.04, (x - 0.15, y - 0.02, 1.37), mat=M['vernice'], lati=20))
    gira(o, 0.25, (x, y, 0)); metti(i, *o)
    # la colonnina col campanello del ricevimento, e il posacenere a colonna: a destra
    x, y = 2.15, -0.5
    metti(i, cilindro('base', 0.2, 0.05, (x, y, 0.025), mat=M['ottone'], lati=20), cilindro('colonna', 0.07, 0.95, (x, y, 0.52), mat=M['legno'], lati=16),
          cilindro('piano', 0.2, 0.04, (x, y, 1.0), mat=M['ottone'], lati=20), cilindro('campanello_b', 0.075, 0.02, (x, y, 1.03), mat=M['legno'], lati=16),
          sfera('campanello', 0.065, (x, y, 1.04), (1, 1, 0.75), M['ottone'], 16, 8), cilindro('pulsante', 0.01, 0.04, (x, y, 1.105), mat=M['ottone'], lati=8),
          sfera('pomo', 0.018, (x, y, 1.13), mat=M['ottone'], seg=8, anelli=5))
    x = 2.75
    metti(i, cilindro('base', 0.17, 0.04, (x, y + 0.1, 0.02), mat=M['ottone'], lati=18), cilindro('fusto', 0.05, 0.62, (x, y + 0.1, 0.33), mat=M['ottone'], lati=12, r2=0.035),
          cilindro('coppa', 0.16, 0.07, (x, y + 0.1, 0.67), mat=M['ottone'], lati=18, r2=0.11), cilindro('sabbia', 0.15, 0.01, (x, y + 0.1, 0.70), mat=M['tela'], lati=18))
    # la passatoia rossa davanti alla porta, con le barre d'ottone
    metti(i, cubo('passatoia', (1.9, 3.0, 0.012), (0, -1.65, 0.006), mat=M['tappeto']))
    for k in range(3):
        metti(i, cilindro('barra', 0.012, 2.0, (0, -0.4 - k * 1.2, 0.016), (0, math.pi / 2, 0), M['ottone'], 8))
    # il cartellino «non disturbare» appeso alla maniglia lo dipinge porte.js


# ================================================================ VI · ILLUSTRAZIONI
def illustrazioni():
    i = 'illustrazioni'
    # il cavalletto con la tela (il disegno lo fa hangar.js, su 'tela_cavalletto'), a destra
    x, y = 2.1, -0.75
    o = [tubo('gamba', [(x - 0.32, y - 0.1, 0.0), (x - 0.05, y + 0.05, 2.0)], 0.022, M['legno'], 6, 1),
         tubo('gamba', [(x + 0.32, y - 0.1, 0.0), (x + 0.05, y + 0.05, 2.0)], 0.022, M['legno'], 6, 1),
         tubo('gamba', [(x, y + 0.6, 0.0), (x, y + 0.08, 1.9)], 0.02, M['legno'], 6, 1),
         cubo('mensola', (0.8, 0.09, 0.03), (x, y - 0.14, 0.75), (-0.08, 0, 0), M['legno']),
         cubo('tela', (0.84, 0.03, 1.04), (x, y - 0.07, 1.3), (-0.08, 0, 0), M['tela']),
         cubo('fermo', (0.2, 0.06, 0.04), (x, y - 0.02, 1.84), (-0.08, 0, 0), M['legno'])]
    gira(o, 0.45, (x, y, 0)); metti(i, *o)
    # la matita gigante appoggiata al muro, a sinistra
    L = 2.7
    m = [cilindro('matita', 0.11, L, (0, 0, L / 2), mat=M['vernice'], lati=6),
         cilindro('legno', 0.11, 0.32, (0, 0, -0.16), mat=M['legno'], lati=6, r2=0.03),
         cilindro('mina', 0.03, 0.08, (0, 0, -0.36), mat=M['scuro'], lati=6, r2=0.003),
         cilindro('ghiera', 0.115, 0.14, (0, 0, L + 0.07), mat=M['acciaio'], lati=16),
         cilindro('gomma', 0.105, 0.16, (0, 0, L + 0.22), mat=M['rosa'], lati=16, smusso=0.02)]
    trasforma(m, Matrix.Translation((-2.2, -0.75, 0.4)) @ Matrix.Rotation(0.3, 4, 'Z') @ Matrix.Rotation(math.radians(17), 4, 'X'))
    metti(i, *m)
    # i barattoli di vernice, uno rovesciato, e la macchia per terra
    for (bx, by, rov) in [(-1.45, -0.55, False), (-1.15, -0.85, False), (-1.55, -1.05, True)]:
        if rov:
            b = [cilindro('barattolo', 0.12, 0.26, (0, 0, 0), mat=M['acciaio'], lati=16), cilindro('vernice', 0.11, 0.005, (0, 0, 0.13), mat=M['vernice'], lati=16)]
            trasforma(b, Matrix.Translation((bx, by, 0.12)) @ Matrix.Rotation(0.8, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
            metti(i, *b)
        else:
            metti(i, cilindro('barattolo', 0.12, 0.26, (bx, by, 0.13), mat=M['acciaio'], lati=16), cilindro('vernice', 0.112, 0.006, (bx, by, 0.258), mat=M['vernice'], lati=16),
                  tubo('manico', [(bx - 0.12, by, 0.2), (bx, by + 0.02, 0.38), (bx + 0.12, by, 0.2)], 0.006, M['acciaio'], 4, 3),
                  tubo('colatura', [(bx + 0.11, by - 0.04, 0.26), (bx + 0.122, by - 0.05, 0.15)], 0.008, M['vernice'], 4, 1, rastremato=[1, 0.5]))
    macchia = cilindro('macchia', 1.0, 0.004, (-1.25, -1.25, 0.002), mat=M['vernice'], lati=20)
    me = macchia.data
    for v in me.vertices:
        if abs(v.co.z) > 0 and math.hypot(v.co.x, v.co.y) > 0.5:
            a = math.atan2(v.co.y, v.co.x); k = 0.75 + 0.35 * math.sin(a * 3 + 1) + 0.15 * math.sin(a * 7)
            v.co.x *= k; v.co.y *= k
    macchia.scale = (0.55, 0.38, 1); metti(i, macchia)
    # il pennello nella macchia
    metti(i, cilindro('pennello', 0.018, 0.4, (-0.95, -1.3, 0.02), (math.pi / 2, 0, 1.0), M['legno'], 8),
          cubo('setole', (0.06, 0.02, 0.1), (-0.79, -1.42, 0.015), (math.pi / 2, 0, 1.0), M['vernice']))


for f in (chi, kaoss, visual, cosmo, hotel, illustrazioni): f()

# ================================================================ un pezzo per materiale, per porta
CON_TEXTURE = ('struttura', 'metallo_scuro', 'acciaio')   # quelli che in hangar.js hanno la texture che si ripete
radici = []
for id_, obs in TEMI.items():
    vuoto = bpy.data.objects.new('tema_' + id_, None); collega(vuoto); radici.append(vuoto)
    per_mat, a_parte = {}, [o for o in obs if o.name.startswith('pianeta_')]
    for o in obs:
        if o in a_parte: continue
        fissa(o); per_mat.setdefault(o.data.materials[0].name, []).append(o)
    for nome_m, lista in per_mat.items():
        u = unisci(f'tema_{id_}_{nome_m}', lista); u.parent = vuoto
        if nome_m in CON_TEXTURE: uv_scatola(u, 1.0)
        else:   # senza texture: niente UV (il .glb pesa meno)
            while u.data.uv_layers: u.data.uv_layers.remove(u.data.uv_layers[0])
    for o in a_parte:
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
        o.parent = vuoto
    print('tema', id_, conta_triangoli([c for c in vuoto.children]), 'triangoli')

tutti = radici + [c for r in radici for c in r.children]
esporta(OUT / 'porte.glb', tutti)

if FOTO:
    # tutte e sei in fila, per vederle
    for k, r in enumerate(radici): r.location.x = (k - 2.5) * 5.6
    studio(centro=(0, 0, 1.2), distanza=19, alt=12, azim=0, lato=(1800, 700), campioni=32, lente=35)
    fotografa('/tmp/claude-0/s/816593007653/scratchpad/porte.png')
