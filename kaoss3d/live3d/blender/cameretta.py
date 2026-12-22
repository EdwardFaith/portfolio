"""LA CAMERETTA (Memorie del Cosmo, kaoss3d/cameretta.js) — il guscio e i mobili rifatti in Blender, col ferro.

Le misure sono quelle di cameretta.js (5,6 x 4,8, alta 2,8: una stanza vera, a misura di bambino). La carta
blu scura dei muri, il pavimento di assi e il soffitto sono le stesse immagini del sito
(kaoss3d/tex/desktop/cameretta-*.webp). Sopra, il ferro dell'hangar in piccolo: pilastrini a H negli
angoli, due travi chiodate sul soffitto, il listello in alto, la lamiera ondulata in basso, il tubo della
corrente che scende alla scrivania, i telai di ferro delle finestre.

Come la sala e la cucina: la luce vera resta in three (i neon rossi sfarfallano, il faro passa dalle
finestre, gli schermi cambiano); da qui arrivano il colore (con l'occlusione) e la luce che rimbalza.
Restano in cameretta.js: i vetri e la citta' fuori, la coperta, il coniglio, la sedia, il CRT, gli schermi,
i neon, i manifesti, i giocattoli, i libri, la lampada lava, la giostrina, il tappeto, la porta.

  blender --background --factory-startup --python cameretta.py -- [--anteprima F.png --camera a,b] [--esporta CARTELLA]
"""
import bpy, sys, os, math
QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
sys.modules.pop('attrezzi', None); sys.modules.pop('sala', None)
from attrezzi import *
from stanza import mat_acciaio, trave_h, chiodi, lamiera
import sala
from sala import mat_img, blocco, lin, args

G = sala.G
X0, X1, Z0, Z1, H, T = -2.8, 2.8, -2.4, 2.4, 2.8, 0.22
LX, LZ = X1 - X0, Z1 - Z0
FIN = [(0.7, 1.9), (3.5, 4.7)]            # le finestre sul muro di fondo (x dal bordo sinistro)
FY0, FY1 = 0.95, 2.15
LX_LETTO, LZ_LETTO = X0 + 0.5, Z0 + 1.22  # il letto (come cameretta.js)
SX0, SZ0 = X1 - 0.38, -0.6                # la scrivania
NCX, NCZ = X0 + 1.3, Z0 + 0.3             # il comodino
PORTA_X = -1.0                            # la porta, sul muro davanti
TRAVI_X = (-1.2, 1.2)                     # le travi del soffitto, da un muro all'altro (lungo z)
HT = 0.18                                 # alte cosi': i neon passano appena sotto (H - 0.25)

CAMERE = {
    'porta': ((-1.0, 1.6, 1.3), (0.6, 1.5, -2.4), 18),
    'letto': ((1.6, 1.5, 1.6), (-2.5, 0.9, -1.6), 18),
    'scrivania': ((-1.2, 1.5, 0.8), (2.8, 1.0, -0.8), 18),
    'soffitto': ((0.0, 1.2, 1.9), (0.0, 2.8, -1.5), 14),
}


def M(nome, file, rilievo=None, forza=0.3, tinta=None):
    return mat_img(nome, f'cameretta-{file}.webp', f'cameretta-{rilievo}.webp' if rilievo is not None else None, forza, tinta)


# ================================================================== i muri (quello di fondo con le finestre), il pavimento, il soffitto
def guscio():
    mf = M('muro_fondo', 3, 7); mv = M('muro_davanti', 11, 15)
    ms = M('muro_sx', 19, 23); md = M('muro_dx', 27, 31)
    pa = M('pavimento', 32, 33, 0.25, tinta=tuple(lin(0x8a7a6a)))
    so = M('soffitto', 34, 35, 0.25, tinta=tuple(lin(0x4a4a5a)))
    # il muro di fondo: a pezzi attorno ai buchi delle finestre, con le spalle dentro lo spessore
    uvf = lambda x, y, z, f: ((x - X0) / LX, y / H)
    za, zb = Z0 - T, Z0
    xs = [0.0, FIN[0][0], FIN[0][1], FIN[1][0], FIN[1][1], LX]
    for i in range(5):
        a, b = X0 + xs[i], X0 + xs[i + 1]
        buco = i in (1, 3)
        blocco(f'muro_fondo_giu_{i}', mf, (a, 0, za), (b, FY0, zb), ['+z', '+y'] if buco else ['+z'], uvf)
        blocco(f'muro_fondo_su_{i}', mf, (a, FY1, za), (b, H, zb), ['+z', '-y'] if buco else ['+z'], uvf)
        if not buco:
            facce = ['+z'] + (['+x'] if i < 4 else []) + (['-x'] if i > 0 else [])
            blocco(f'muro_fondo_mezzo_{i}', mf, (a, FY0, za), (b, FY1, zb), facce, uvf)
    blocco('muro_davanti', mv, (X0, 0, Z1), (X1, H, Z1 + 0.2), ['-z'], lambda x, y, z, f: ((X1 - x) / LX, y / H))
    blocco('muro_sx', ms, (X0 - 0.2, 0, Z0), (X0, H, Z1), ['+x'], lambda x, y, z, f: ((Z1 - z) / LZ, y / H))
    blocco('muro_dx', md, (X1, 0, Z0), (X1 + 0.2, H, Z1), ['-x'], lambda x, y, z, f: ((z - Z0) / LZ, y / H))
    blocco('pavimento', pa, (X0, -0.01, Z0), (X1, 0, Z1), ['+y'], lambda x, y, z, f: ((x - X0) / LX, (Z1 - z) / LZ))
    blocco('soffitto', so, (X0, H, Z0), (X1, H + 0.01, Z1), ['-y'], lambda x, y, z, f: ((x - X0) / LX, (z - Z0) / LZ))


# ================================================================== i mobili (le misure di cameretta.js)
def mobili():
    c = G['guscio']
    legno = mat_legno('legno_cameretta', (0.016, 0.009, 0.006), (0.034, 0.02, 0.012))
    mat_m = mat_sporco('materasso', lin(0xbab0a0), 0.95, 0.3)
    cus = mat_sporco('cuscino', lin(0xd8d0c0), 1.0, 0.25)
    crt = mat_sporco('plastica_crt', lin(0xcfc6b0), 0.6, 0.45)
    cromo = mat_sporco('maniglia', lin(0x8a8e99), 0.3, 0.2)
    telaio = mat_sporco('telaio_finestre', lin(0x1a1a1e), 0.6, 0.3)
    lx, lz = LX_LETTO, LZ_LETTO
    # il letto: la cassa, la testata (verso la finestra), la pediera, il materasso, il cuscino
    scatola('letto', c, legno, (0.95, 0.3, 2.0), (lx, 0.15, lz))
    scatola('letto_testata', c, legno, (0.95, 0.75, 0.06), (lx, 0.375, lz - 1.0))
    scatola('letto_pediera', c, legno, (0.95, 0.5, 0.06), (lx, 0.25, lz + 1.0))
    scatola('materasso', c, mat_m, (0.88, 0.16, 1.9), (lx, 0.38, lz), smusso=0.03)
    scatola('cuscino', c, cus, (0.6, 0.12, 0.35), (lx, 0.52, lz - 0.75), rot=(0, 0.08, 0), smusso=0.04)
    # la scrivania, il case del computer sotto
    scatola('scrivania', c, legno, (0.7, 0.04, 1.4), (SX0, 0.75, SZ0))
    for a in (-1, 1):
        for b in (-1, 1):
            scatola(f'scrivania_gamba_{a}_{b}', c, legno, (0.04, 0.75, 0.04), (SX0 + a * 0.31, 0.375, SZ0 + b * 0.66))
    scatola('case_pc', c, crt, (0.45, 0.42, 0.2), (SX0 + 0.15, 0.21, SZ0 + 0.5), smusso=0.01)
    # il comodino, la cassa della pila di televisori, le due mensole
    scatola('comodino', c, legno, (0.42, 0.5, 0.36), (NCX, 0.25, NCZ))
    scatola('comodino_maniglia', c, cromo, (0.36, 0.02, 0.01), (NCX, 0.33, NCZ + 0.185))
    scatola('cassa_tv', c, legno, (0.7, 0.5, 0.5), (X0 + 0.45, 0.25, Z1 - 0.5))
    scatola('mensola_0', c, legno, (0.9, 0.03, 0.22), (-0.5, 1.45, Z0 + 0.11))
    scatola('mensola_1', c, legno, (1.0, 0.03, 0.22), (-0.3, 1.92, Z0 + 0.11))
    # i telai delle finestre, di ferro, con la croce; il davanzale
    for k, (fa, fb) in enumerate(FIN):
        cx, cy, w, h = X0 + (fa + fb) / 2, (FY0 + FY1) / 2, fb - fa, FY1 - FY0
        for j, (bw, bh, ox, oy) in enumerate(((w + 0.1, 0.06, 0, h / 2), (w + 0.1, 0.06, 0, -h / 2), (0.06, h, -w / 2, 0), (0.06, h, w / 2, 0), (w, 0.04, 0, 0), (0.04, h, 0, 0))):
            scatola(f'telaio_{k}_{j}', c, telaio, (bw, bh, 0.08), (cx + ox, cy + oy, Z0 - T / 2))
        scatola(f'davanzale_{k}', c, telaio, (w + 0.2, 0.05, 0.25), (cx, FY0 - 0.02, Z0 + 0.05))


# ================================================================== il ferro dell'hangar, in piccolo
def ferro():
    c = G['guscio']; cs = G['semplici']
    ac = mat_acciaio('acciaio_cameretta', (0.04, 0.04, 0.045), 0.4)
    ac2 = mat_acciaio('acciaio_cameretta_chiaro', (0.07, 0.07, 0.075), 0.5)
    la = mat_acciaio('lamiera_cameretta', (0.05, 0.052, 0.06), 0.6)
    ch = []
    # ---- i pilastrini a H negli angoli, con la piastra a terra
    for i, (sx, sz) in enumerate(((1, 1), (-1, 1), (1, -1), (-1, -1))):
        x = (X0 if sx > 0 else X1) + sx * 0.085
        z = (Z0 if sz > 0 else Z1) + sz * 0.085
        trave_h(f'pilastro_{i}', c, ac, (x, 0, z), (x, H, z), alt=0.16, lar=0.15, sp=0.012)
        scatola(f'pilastro_piastra_{i}', c, ac2, (0.24, 0.012, 0.24), (x, 0.006, z))
        for k in range(1, 12):
            for dx in (-0.045, 0.045):
                ch.append(((x + dx, k * 0.23, z + sz * 0.081), (0, 0, sz)))   # sull'ala che guarda la stanza
    # ---- le travi del soffitto, da un muro all'altro, con le piastre ai muri
    for i, x in enumerate(TRAVI_X):
        trave_h(f'trave_{i}', c, ac, (x, H - HT / 2, Z0), (x, H - HT / 2, Z1), alt=HT, lar=0.1, sp=0.012)
        for s, zw in ((1, Z0 + 0.006), (-1, Z1 - 0.006)):
            scatola(f'trave_piastra_{i}_{s}', c, ac2, (0.16, 0.3, 0.012), (x, H - 0.15, zw))
            for dy in (-0.09, 0.09):
                for dx in (-0.05, 0.05):
                    ch.append(((x + dx, H - 0.15 + dy, zw + s * 0.006), (0, 0, s)))
        for k in range(16):
            z = Z0 + 0.2 + k * (LZ - 0.4) / 15
            ch.append(((x - 0.03, H - HT, z), (0, -1, 0))); ch.append(((x + 0.03, H - HT, z), (0, -1, 0)))
    # ---- il listello in alto, su tutti i muri
    yc, hc, dc = H - 0.04, 0.08, 0.04
    scatola('listello_fondo', c, ac, (LX, hc, dc), (0, yc, Z0 + dc / 2))
    scatola('listello_davanti', c, ac, (LX, hc, dc), (0, yc, Z1 - dc / 2))
    scatola('listello_sx', c, ac, (dc, hc, LZ), (X0 + dc / 2, yc, 0))
    scatola('listello_dx', c, ac, (dc, hc, LZ), (X1 - dc / 2, yc, 0))
    # ---- la lamiera ondulata in basso, alta come il materasso
    hl, amp, passo, o = 0.42, 0.01, 0.06, 0.02
    pd = 0.6
    lamiera('lamiera_fondo', c, la, LX, hl, (0, 0, Z0 + o), 0, passo=passo, amp=amp)
    lamiera('lamiera_davanti', c, la, LX, hl, (0, 0, Z1 - o), math.pi, passo=passo, amp=amp, salta=(-PORTA_X - pd, -PORTA_X + pd))
    lamiera('lamiera_dx', c, la, LZ, hl, (X1 - o, 0, 0), math.pi / 2, passo=passo, amp=amp)
    lamiera('lamiera_sx', c, la, LZ, hl, (X0 + o, 0, 0), -math.pi / 2, passo=passo, amp=amp)
    for nome, dim, pos in (('fondo', (LX, 0.025, 0.04), (0, hl, Z0 + 0.02)), ('dx', (0.04, 0.025, LZ), (X1 - 0.02, hl, 0)),
                           ('sx', (0.04, 0.025, LZ), (X0 + 0.02, hl, 0)),
                           ('davanti_a', (PORTA_X - pd - X0, 0.025, 0.04), ((X0 + PORTA_X - pd) / 2, hl, Z1 - 0.02)),
                           ('davanti_b', (X1 - PORTA_X - pd, 0.025, 0.04), ((PORTA_X + pd + X1) / 2, hl, Z1 - 0.02))):
        scatola(f'lamiera_bordo_{nome}', c, ac2, dim, pos)
    # ---- il tubo della corrente: dall'angolo lungo il soffitto, poi giu' fino alla scatola sopra la scrivania
    xt, zt = X1 - 0.07, 0.45
    asta('tubo_soffitto', c, ac2, (xt, H - 0.1, Z1 - 0.2), (xt, H - 0.1, zt), 0.016)
    asta('tubo_giu', c, ac2, (xt, H - 0.1, zt), (xt, 1.05, zt), 0.016)
    scatola('tubo_curva', c, ac2, (0.06, 0.06, 0.06), (xt, H - 0.1, zt))
    scatola('scatola_corrente', c, ac2, (0.05, 0.16, 0.12), (X1 - 0.03, 0.98, zt), smusso=0.005)
    for k, z in enumerate((1.2, 1.9)):
        scatola(f'tubo_fascetta_s{k}', c, ac, (0.04, 0.03, 0.025), (xt, H - 0.085, z))
    for k, y in enumerate((1.5, 2.2)):
        scatola(f'tubo_fascetta_g{k}', c, ac, (0.04, 0.025, 0.04), (xt, y, zt))
    chiodi('chiodi_cameretta', cs, ac2, ch, r=0.009)


# ================================================================== le luci (come cameretta.js, da cuocere: rimbalzano)
def luci():
    c = G['luci']; sc = bpy.context.scene
    w = bpy.data.worlds.new('mondo'); sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = w.node_tree.nodes.get('Background')   # la luce fioca viola (HemisphereLight 0x5a4a9a)
    bg.inputs['Color'].default_value = (*lin(0x5a4a9a), 1); bg.inputs['Strength'].default_value = 0.08
    w.light_settings.distance = 0.5

    def punto(nome, pos, hexc, potenza, r=0.15):
        l = bpy.data.lights.new(nome, 'POINT'); l.energy = potenza; l.color = lin(hexc); l.shadow_soft_size = r
        o = bpy.data.objects.new(nome, l); c.objects.link(o); o.location = P(*pos)

    def area(nome, pos, verso, hexc, potenza, w, h):
        l = bpy.data.lights.new(nome, 'AREA'); l.energy = potenza; l.color = lin(hexc); l.shape = 'RECTANGLE'; l.size = w; l.size_y = h
        o = bpy.data.objects.new(nome, l); c.objects.link(o); o.location = P(*pos); o.rotation_euler = guarda(P(*pos), P(*verso))
    # i neon rossi (tre punti lungo ogni tubo), quello rosa in basso
    for k, x in enumerate((-1.6, 0.0, 1.6)):
        punto(f'neon_fondo_{k}', (x, H - 0.3, Z0 + 0.12), 0xff1a2a, 10)
    for k, z in enumerate((-1.4, 0.0, 1.4)):
        punto(f'neon_sx_{k}', (X0 + 0.12, H - 0.3, z), 0xff1a2a, 10)
    for k, z in enumerate((0.7, 1.7)):
        punto(f'neon_basso_{k}', (X1 - 0.12, 0.2, z), 0xff2a5a, 4)
    # gli schermi, la lampada lava, il led sotto il letto
    punto('crt', (SX0 - 0.45, 1.05, SZ0), 0x9ac4ff, 6)
    punto('schermo_muro', (X1 - 0.3, 1.75, SZ0), 0x6aff8a, 3)
    punto('lava', (NCX, 0.75, NCZ + 0.1), 0xff7a30, 4)
    punto('led', (LX_LETTO + 0.55, 0.05, LZ_LETTO), 0x3affe0, 2)
    # la citta' fuori: entra dalle finestre, blu con un filo di rosa
    for k, (fa, fb) in enumerate(FIN):
        cx = X0 + (fa + fb) / 2
        area(f'finestra_{k}', (cx, 1.55, Z0 - 0.3), (cx + (0.3 if k else -0.3), 0.6, 1.5), 0x6a7aff if k else 0x9a6aff, 22, 1.2, 1.2)


def costruisci():
    azzera()
    for k in ('guscio', 'semplici', 'luci'):
        G[k] = collezione(k.upper())
    guscio()
    mobili()
    ferro()
    luci()
    print('OGGETTI', len(bpy.data.objects), flush=True)


def pesi(mn):
    if mn.startswith(('muro_', 'pavimento', 'soffitto')):
        return 1.0
    if mn.startswith(('legno', 'materasso', 'cuscino')):
        return 0.9
    if mn.startswith('lamiera'):
        return 0.5
    return 0.6


if __name__ == '__main__':
    a = args()
    costruisci()
    if a.salva:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a.salva))
    if a.anteprima:
        sala.anteprima(a, CAMERE)
    if a.esporta:
        bpy.context.scene.cycles.use_adaptive_sampling = False   # la stanza e' buia: il granello si vede, meglio tutti i campioni
        sala.esporta(os.path.abspath(a.esporta), a.lato, a.campioni, 'cameretta', pesi, 1024)
