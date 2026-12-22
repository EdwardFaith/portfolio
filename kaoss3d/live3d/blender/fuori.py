"""IL MONDO FUORI (kaoss3d/fuori.js) — il ferro dell'hangar, aggiunto a pezzi.

Il mondo fuori resta quello di fuori.js (i palazzi li fa il codice, si rompono, il sole si muove): da qui
arrivano solo pezzi di ferro nei punti chiave, col colore e le ombre di contatto cotti (fuori-colore.webp).
La luce resta tutta dal vivo, perche' il sole scende e risale.

Pezzo 1 (il cortile e la piazza):
  · la tettoia d'acciaio sulla botola del bunker: tre mensole a sbalzo chiodate, i tiranti fino a due
    ritti sul tetto del casotto, la lamiera ondulata arrugginita, la gronda, una lampada da hangar;
  · il traliccio dello schermo gigante: due torri a traliccio ai lati, la trave reticolare in cima (dove
    stanno i fari), la passerella grigliata sotto lo schermo, appesa, col parapetto.

  blender --background --factory-startup --python fuori.py -- [--anteprima F.png --camera a,b] [--esporta CARTELLA]
"""
import bpy, bmesh, sys, os, math
QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
sys.modules.pop('attrezzi', None); sys.modules.pop('sala', None)
from attrezzi import *
from attrezzi import _bm_ob
from stanza import mat_acciaio, trave_h, chiodi
import sala
from sala import lin, args
from mathutils import Vector, Matrix

G = sala.G
# fuori.js: il casotto della botola, lo schermo gigante
CZ = 55.4; CZF = CZ - 2.0          # il casotto: la faccia col portellone a z 53.4, verso il cortile
SW, SX, SYc = 28.0, 21.45, 30.6
SH = SW * 9 / 16
TX0, TX1 = 20.95, 21.75            # le torri del traliccio, in x
TZ = SW / 2 + 0.95                 # e in z (+-)
HT = 40.6                          # alte fin sopra la trave in cima

CAMERE = {
    'cortile': ((1.5, 1.6, 47.0), (0.0, 2.4, 55.0), 18),
    'sotto': ((0.6, 1.6, 50.6), (0.0, 3.2, 53.6), 14),
    'schermo': ((-6.0, 1.7, 4.0), (21.0, 24.0, 0.0), 16),
    'torre': ((10.0, 1.7, 9.0), (21.3, 22.0, 15.0), 18),
}


class Fasci:
    """Tante barre (e piastre) in un oggetto solo."""
    def __init__(self):
        self.bm = bmesh.new()

    def barra(self, a, b, s=0.08, t=None):
        a, b = P(*a), P(*b); d = b - a; L = d.length
        if L < 1e-4:
            return
        g = bmesh.ops.create_cube(self.bm, size=1.0)
        bmesh.ops.scale(self.bm, vec=(s, t or s, L), verts=g['verts'])
        su = Vector((0, 0, 1)) if abs(d.normalized().z) < 0.99 else Vector((0, 1, 0))
        z = d.normalized(); x = su.cross(z).normalized(); y = z.cross(x)
        M = Matrix((x, y, z)).transposed().to_4x4(); M.translation = (a + b) / 2
        bmesh.ops.transform(self.bm, matrix=M, verts=g['verts'])

    def scatola(self, dim, c):
        w, h, d = dim
        g = bmesh.ops.create_cube(self.bm, size=1.0)
        bmesh.ops.scale(self.bm, vec=(w, d, h), verts=g['verts'])
        bmesh.ops.translate(self.bm, vec=P(*c), verts=g['verts'])

    def fai(self, nome, mat, coll=None):
        return _bm_ob(nome, self.bm, mat, coll or G['guscio'], (0, 0, 0), (0, 0, 0))


def tetto_ondulato(nome, mat, x0, x1, z0, z1, y0, y1, passo=0.15, amp=0.025):
    """La lamiera ondulata stesa: le onde corrono lungo z (da z0 a z1, scendendo da y0 a y1)."""
    bm = bmesh.new(); n = int((x1 - x0) / passo * 4); righe = []
    for j, (z, y) in enumerate(((z0, y0), (z1, y1))):
        righe.append([bm.verts.new(P(x0 + (x1 - x0) * i / n, y + amp * math.sin((x1 - x0) * i / n / passo * 2 * math.pi), z)) for i in range(n + 1)])
    for i in range(n):
        f = bm.faces.new((righe[0][i], righe[0][i + 1], righe[1][i + 1], righe[1][i])); f.normal_update()
        if f.normal.z < 0:
            f.normal_flip()
    # lo spessore: la lamiera vista da sotto ha la sua faccia
    sotto = bmesh.ops.duplicate(bm, geom=list(bm.faces))['geom']
    vs = [e for e in sotto if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=(0, 0, -0.004), verts=vs)
    bmesh.ops.reverse_faces(bm, faces=[e for e in sotto if isinstance(e, bmesh.types.BMFace)])
    return _bm_ob(nome, bm, mat, G['guscio'], (0, 0, 0), (0, 0, 0), liscio=True)


# ================================================================== la tettoia sulla botola
def tettoia():
    c = G['guscio']; cs = G['semplici']
    ac = mat_acciaio('acciaio_fuori', (0.05, 0.05, 0.052), 0.5)
    ac2 = mat_acciaio('acciaio_fuori_chiaro', (0.085, 0.085, 0.088), 0.55)
    la = mat_acciaio('lamiera_fuori', (0.09, 0.05, 0.03), 0.85)
    ch = []
    Zp = CZF - 2.4   # la punta delle mensole
    yw, yp = 2.98, 2.80
    for i, x in enumerate((-2.9, 0.0, 2.9)):
        if x == 0.0:   # quella in mezzo sta sopra il portellone: piu' alta, corta, fa da rompitratta
            trave_h('tettoia_mensola_m', c, ac, (0, yw + 0.02, CZF), (0, yp + 0.02, Zp), alt=0.14, lar=0.1, sp=0.012)
            continue
        trave_h(f'tettoia_mensola_{i}', c, ac, (x, yw, CZF), (x, yp, Zp), alt=0.16, lar=0.12, sp=0.014)
        scatola(f'tettoia_piastra_{i}', c, ac2, (0.3, 0.42, 0.02), (x, yw - 0.06, CZF - 0.012))
        for dy in (-0.2, 0.08):
            for dx in (-0.1, 0.1):
                ch.append(((x + dx, yw - 0.06 + dy, CZF - 0.024), (0, 0, -1)))
        # il ritto sul tetto del casotto e il tirante fino alla punta
        yt = 3.65 - 0.065 * x   # il tetto del casotto pende (rotation.z = -0.065)
        trave_h(f'tettoia_ritto_{i}', c, ac, (x, yt, CZF + 0.25), (x, yt + 0.9, CZF + 0.25), alt=0.12, lar=0.1, sp=0.012)
        f = Fasci(); f.barra((x, yt + 0.85, CZF + 0.25), (x, yp + 0.05, Zp + 0.05), 0.028); f.fai(f'tettoia_tirante_{i}', ac2)
        # i chiodi sull'ala, lungo la mensola
        for k in range(1, 8):
            t = k / 8; z = CZF + (Zp - CZF) * t; y = yw + (yp - yw) * t
            for dx in (-0.04, 0.04):
                ch.append(((x + dx, y - 0.081, z), (0, -1, 0)))
    # il corrente contro il muro e la gronda davanti
    trave_h('tettoia_corrente', c, ac, (-3.3, yw + 0.02, CZF - 0.07), (3.3, yw + 0.02, CZF - 0.07), alt=0.12, lar=0.08, sp=0.012)
    f = Fasci()
    f.barra((-3.35, yp + 0.06, Zp - 0.08), (3.35, yp + 0.06, Zp - 0.08), 0.12, 0.16)   # la gronda
    f.fai('tettoia_gronda', ac2)
    tetto_ondulato('tettoia_lamiera', la, -3.4, 3.4, CZF + 0.02, Zp - 0.12, yw + 0.115, yp + 0.105)
    # la lampada da hangar, appesa in mezzo
    f = Fasci(); f.barra((0.0, yp + 0.06, CZF - 1.2), (0.0, 2.45, CZF - 1.2), 0.02); f.fai('tettoia_lampada_asta', ac2)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=False, segments=20, radius1=0.32, radius2=0.08, depth=0.24)
    _bm_ob('tettoia_lampada', bm, ac2, c, P(0, 2.36, CZF - 1.2), (0, 0, 0), liscio=True)
    sfera('vetro_lampada', cs, materiale('vetro', (1, 0.8, 0.5), 0.3, (1, 0.7, 0.35), 4.0), 0.09, (0, 2.27, CZF - 1.2))
    chiodi('chiodi_tettoia', cs, ac2, ch, r=0.014)


# ================================================================== il traliccio dello schermo
def traliccio():
    ac = mat_acciaio('acciaio_traliccio', (0.2, 0.19, 0.17), 0.6)   # zincato, chiaro: si legge contro la facciata scura
    gr = mat_acciaio('grigliato', (0.03, 0.03, 0.032), 0.4)
    for s in (-1, 1):   # le due torri
        f = Fasci(); z0, z1 = s * TZ - 0.4, s * TZ + 0.4
        for x in (TX0, TX1):
            for z in (z0, z1):
                f.barra((x, 0, z), (x, HT, z), 0.17)
        y = 0.0; k = 0
        while y < HT - 0.5:
            y1 = min(HT, y + 1.0)
            for (xa, za), (xb, zb) in (((TX0, z0), (TX1, z0)), ((TX0, z1), (TX1, z1)), ((TX0, z0), (TX0, z1)), ((TX1, z0), (TX1, z1))):
                f.barra((xa, y1, za), (xb, y1, zb), 0.09)
                if k % 2:
                    f.barra((xa, y, za), (xb, y1, zb), 0.08)
                else:
                    f.barra((xb, y, zb), (xa, y1, za), 0.08)
            y = y1; k += 1
        f.scatola((1.3, 0.04, 1.3), ((TX0 + TX1) / 2, 0.02, s * TZ))   # la piastra a terra
        f.fai(f'traliccio_torre_{s}', ac)
    # la trave reticolare in cima: due correnti per parte, montanti e diagonali
    f = Fasci(); yb, yt = HT - 1.1, HT - 0.1; ZT = TZ + 0.4
    for x in (TX0, TX1):
        for y in (yb, yt):
            f.barra((x, y, -ZT), (x, y, ZT), 0.15)
    n = 30
    for i in range(n + 1):
        z = -ZT + 2 * ZT * i / n
        for x in (TX0, TX1):
            f.barra((x, yb, z), (x, yt, z), 0.06)
        f.barra((TX0, yt, z), (TX1, yt, z), 0.05); f.barra((TX0, yb, z), (TX1, yb, z), 0.05)
        if i < n:
            z2 = -ZT + 2 * ZT * (i + 1) / n
            for x in (TX0, TX1):
                f.barra((x, yb, z) if i % 2 else (x, yt, z), (x, yt, z2) if i % 2 else (x, yb, z2), 0.05)
    f.fai('traliccio_trave', ac)
    # la passerella grigliata sotto lo schermo, appesa alla cornice; il parapetto verso la piazza
    yf = SYc - (SH + 0.9) / 2 - 0.45; xa, xb = 20.35, 21.35
    f = Fasci()
    f.scatola((xb - xa, 0.03, 2 * TZ - 0.8), ((xa + xb) / 2, yf, 0))
    f.fai('passerella_grigliato', gr)
    f = Fasci()
    for x in (xa, xb):
        f.barra((x, yf - 0.06, -TZ + 0.4), (x, yf - 0.06, TZ - 0.4), 0.08, 0.12)   # i longheroni
    z = -TZ + 0.5
    while z <= TZ - 0.5:
        f.barra((xa, yf + 1.05, z), (xa, yf - 0.1, z), 0.04)       # i ritti del parapetto
        f.barra((xb, yf - 0.06, z), (xb, yf + 0.45, z), 0.05)       # i pendini, su fino alla cornice
        z += 1.2
    for y in (yf + 1.05, yf + 0.55):
        f.barra((xa, y, -TZ + 0.4), (xa, y, TZ - 0.4), 0.04)
    for s in (-1, 1):   # gli attacchi alle torri
        f.barra((xa, yf - 0.06, s * (TZ - 0.4)), (TX0, yf - 0.06, s * (TZ - 0.4)), 0.08)
    f.fai('passerella_telaio', ac)


# ================================================================== quel che fa ombra (non si esporta)
def ombre():
    c = collezione('OMBRE'); m = materiale('cemento_ombra', (0.25, 0.24, 0.22), 0.9)
    scatola('suolo', c, m, (120, 0.1, 140), (0, -0.05, 20))
    scatola('casotto', c, m, (6, 3.4, 4), (0, 1.7, CZ))
    scatola('casotto_tetto', c, m, (6.6, 0.3, 4.6), (0, 3.5, CZ))
    scatola('palazzo_schermo', c, m, (13, 42, 38), (28.5, 21, 0))
    scatola('cornice_schermo', c, m, (0.6, SH + 0.9, SW + 0.9), (SX + 0.36, SYc, 0))
    scatola('schermo', c, materiale('schermo', (0.01, 0.01, 0.015), 0.3), (0.02, SH, SW), (SX, SYc, 0))


def luci():
    c = G['luci']; sc = bpy.context.scene
    w = bpy.data.worlds.new('mondo'); sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = w.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value = (*lin(0x8a8a98), 1); bg.inputs['Strength'].default_value = 0.6
    w.light_settings.distance = 1.2
    l = bpy.data.lights.new('sole', 'SUN'); l.energy = 3.0; l.color = lin(0xffa060); l.angle = math.radians(2)
    o = bpy.data.objects.new('sole', l); c.objects.link(o)
    o.rotation_euler = guarda(P(-0.93 * 90, 0.2 * 90, 0.35 * 90), P(0, 0, 0))


def costruisci():
    azzera()
    for k in ('guscio', 'semplici', 'luci'):
        G[k] = collezione(k.upper())
    tettoia()
    traliccio()
    ombre()
    luci()
    print('OGGETTI', len(bpy.data.objects), flush=True)


def pesi(mn):
    if mn.startswith('lamiera') or mn == 'acciaio_fuori' or mn == 'acciaio_fuori_chiaro':
        return 2.2   # la tettoia si vede da vicino
    return 0.8


if __name__ == '__main__':
    a = args()
    costruisci()
    if a.anteprima:
        sala.anteprima(a, CAMERE)
    if a.esporta:
        bpy.context.scene.cycles.use_adaptive_sampling = False
        # tutti i pezzi con la posa applicata: il pezzo unito parte da zero (se no eredita la rotazione della prima trave)
        tutti = list(G['guscio'].objects) + list(G['semplici'].objects)
        bpy.ops.object.select_all(action='DESELECT')
        for o in tutti:
            o.select_set(True)
        bpy.context.view_layer.objects.active = tutti[0]
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        sala.esporta(os.path.abspath(a.esporta), a.lato, a.campioni, 'fuori', pesi, 256)
