# ============================================================
#  liminal.exe - LA STANZA INFERNO, costruita in Blender
#  Una navata gotica di server che va verso il rosone-occhio.
#  Si rende a strati (lontano, medio, vicino, lava): inferno.js li
#  muove a velocita' diverse quando la camera si allontana.
#
#  blender -b -P stanza.py -- <formato> <strato> <px per rosa> <campioni> <cartella>
#    formato: largo | alto      strato: lontano | medio | vicino | lava | tutto
#    strato "blend": salva solo stanza.blend, da aprire e guardare
#
#  Le misure sono in RAGGI DEL ROSONE (rosa): inferno.js mette il centro
#  del rosone in (G.gx, G.gy) e scala tutto con G.rosa. L'orizzonte sta
#  sempre 1.45 raggi sotto il centro. FORMATI dice quanto si vede intorno
#  (sinistra, destra, sopra, sotto): gli stessi numeri sono in inferno.js.
# ============================================================
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from attrezzi import *
from attrezzi import _p

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
FORMATO = ARG[0] if len(ARG) > 0 else 'largo'
STRATO = ARG[1] if len(ARG) > 1 else 'tutto'
PPR = float(ARG[2]) if len(ARG) > 2 else 50
CAMPIONI = int(ARG[3]) if len(ARG) > 3 else 24
USCITA = ARG[4] if len(ARG) > 4 else os.path.dirname(os.path.abspath(__file__))

FORMATI = {'largo': (9.2, 6.0, 2.9, 4.0), 'alto': (2.8, 2.2, 3.2, 8.7)}
D, RR, HC, GIU = 40.0, 3.2, 2.5, 1.45          # distanza e raggio del rosone, altezza degli occhi, orizzonte
ZR = HC + GIU * RR                             # altezza del centro del rosone
MEZZA, IMPOSTA, FRECCIA = 6.0, 6.5, 5.6        # navata: mezza larghezza, dove parte l'arco, quanto sale
CAMPATE = [9, 14, 19, 24, 29, 34, 39]


def pavimento_mat():
    """piastrelle a scacchi, bagnate: dove c'e' acqua sono uno specchio"""
    m = mat('scacchi', (0.03, 0.01, 0.015), 0.25); n, l = m.node_tree.nodes, m.node_tree.links; p = n['Principled BSDF']
    g = n.new('ShaderNodeNewGeometry'); mp = n.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (0.5, 0.013, 0.31); mp.inputs['Scale'].default_value = (1 / 1.2, 1 / 1.2, 1e-4)
    ck = n.new('ShaderNodeTexChecker'); ck.inputs['Scale'].default_value = 1; ck.inputs['Color1'].default_value = (0.105, 0.034, 0.046, 1); ck.inputs['Color2'].default_value = (0.010, 0.003, 0.006, 1)
    l.new(g.outputs['Position'], mp.inputs[0]); l.new(mp.outputs[0], ck.inputs['Vector']); l.new(ck.outputs[0], p.inputs['Base Color'])
    no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 0.55; no.inputs['Detail'].default_value = 5; l.new(g.outputs['Position'], no.inputs['Vector'])
    ra = n.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position = 0.40; ra.color_ramp.elements[0].color = (0.035, 0.035, 0.035, 1); ra.color_ramp.elements[1].position = 0.64; ra.color_ramp.elements[1].color = (0.42, 0.42, 0.42, 1)
    l.new(no.outputs['Fac'], ra.inputs[0]); l.new(ra.outputs[0], p.inputs['Roughness'])
    br = n.new('ShaderNodeTexBrick'); br.offset = 0; br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = 1; br.inputs['Row Height'].default_value = 1; br.inputs['Mortar Size'].default_value = 0.014
    br.inputs['Color1'].default_value = br.inputs['Color2'].default_value = (1, 1, 1, 1); br.inputs['Mortar'].default_value = (0, 0, 0, 1)
    fi = n.new('ShaderNodeTexNoise'); fi.inputs['Scale'].default_value = 7; l.new(g.outputs['Position'], fi.inputs['Vector'])
    so = n.new('ShaderNodeMath'); so.operation = 'MULTIPLY_ADD'; so.inputs[1].default_value = 0.10
    b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 0.35; b.inputs['Distance'].default_value = 0.03
    l.new(mp.outputs[0], br.inputs['Vector']); l.new(fi.outputs['Fac'], so.inputs[0]); l.new(br.outputs['Color'], so.inputs[2]); l.new(so.outputs[0], b.inputs['Height']); l.new(b.outputs[0], p.inputs['Normal'])


pavimento_mat()


def rosone_mat():
    """il vetro acceso: bianco al centro, oro, arancio, magenta, vino. Ogni tessera ha la sua tinta. In mezzo la pupilla"""
    m = bpy.data.materials.new('rosone'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links
    g = n.new('ShaderNodeNewGeometry'); s = n.new('ShaderNodeVectorMath'); s.operation = 'SUBTRACT'; s.inputs[1].default_value = (0, D, ZR)
    sc2 = n.new('ShaderNodeVectorMath'); sc2.operation = 'SCALE'; sc2.inputs['Scale'].default_value = 1 / RR
    le = n.new('ShaderNodeVectorMath'); le.operation = 'LENGTH'; ra = n.new('ShaderNodeValToRGB'); cr = ra.color_ramp
    P = [(0.0, (0.0, 0.0, 0.0)), (0.115, (0.002, 0, 0)), (0.135, (1.0, 0.50, 0.12)), (0.20, (1.0, 0.78, 0.42)), (0.33, (1.0, 0.42, 0.10)), (0.56, (1.0, 0.13, 0.10)), (0.80, (0.85, 0.03, 0.20)), (1.0, (0.32, 0.008, 0.10))]
    cr.elements[0].position, cr.elements[0].color = P[0][0], (*P[0][1], 1); cr.elements[1].position, cr.elements[1].color = P[-1][0], (*P[-1][1], 1)
    for q, c in P[1:-1]: e = cr.elements.new(q); e.color = (*c, 1)
    vo = n.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 9
    hs = n.new('ShaderNodeHueSaturation'); mh = n.new('ShaderNodeMapRange'); mh.inputs['To Min'].default_value = 0.47; mh.inputs['To Max'].default_value = 0.53
    mv = n.new('ShaderNodeMapRange'); mv.inputs['To Min'].default_value = 0.45; mv.inputs['To Max'].default_value = 1.5
    sp = n.new('ShaderNodeSeparateColor'); em = n.new('ShaderNodeEmission'); em.inputs[1].default_value = 2.6; LUCI.append(em.inputs[1])
    l.new(g.outputs['Position'], s.inputs[0]); l.new(s.outputs[0], sc2.inputs[0]); l.new(sc2.outputs[0], le.inputs[0]); l.new(le.outputs['Value'], ra.inputs[0])
    l.new(sc2.outputs[0], vo.inputs['Vector']); l.new(vo.outputs['Color'], sp.inputs[0]); l.new(sp.outputs[0], mh.inputs[0]); l.new(sp.outputs[1], mv.inputs[0])
    l.new(mh.outputs[0], hs.inputs['Hue']); l.new(mv.outputs[0], hs.inputs['Value']); l.new(ra.outputs[0], hs.inputs['Color']); l.new(hs.outputs[0], em.inputs[0]); l.new(em.outputs[0], n['Material Output'].inputs[0])
    MAT['rosone'] = m


rosone_mat()

def strato(y): return 'vicino' if y < 15.5 else 'medio' if y < 25.5 else 'lontano'
def zarco(x, a=MEZZA): return IMPOSTA + FRECCIA * max(0.0, 1 - abs(x) / a) ** 0.60
def arco(y, dz=0.0, k=1.0, passi=36): return [(-MEZZA * k * math.cos(i / passi * math.pi), y, zarco(math.cos(i / passi * math.pi) * MEZZA) + dz) for i in range(passi + 1)]
def led(): q = R.random(); return 'ledR' if q < 0.58 else 'ledC' if q < 0.80 else 'ledA'


# ---- i pilastri e gli archi: ogni pilastro e' un armadio di server stretto fra quattro colonnine
for y in CAMPATE:
    st = strato(y)
    for s in (-1, 1):
        x = s * (MEZZA + 0.35)
        scatola(st, 'ferro', x, y, 3.3, 1.05, 1.05, 6.6)
        for i, (w, h) in enumerate(((1.75, 0.28), (1.55, 0.22), (1.38, 0.20))): scatola(st, 'pietra', x, y, 0.14 + i * 0.24, w, w, h)
        for i, w in enumerate((1.30, 1.48, 1.72)): scatola(st, 'pietra', x, y, 6.10 + i * 0.20, w, w, 0.17)
        for a in (-1, 1):
            for b in (-1, 1):
                cx, cy = x + a * 0.56, y + b * 0.56
                tubo(st, 'pietra', [(cx, cy, 0.7), (cx, cy, 6.05)], 0.13, 10)
                for zz in (2.4, 4.2): tubo(st, 'ruggine', [(cx, cy, zz), (cx, cy, zz + 0.12)], 0.17, 10)
        z = 0.95
        while z < 5.9:   # le unita' nell'armadio, davanti e sul fianco che guarda la navata
            h = R.choice((0.13, 0.13, 0.26))
            scatola(st, 'armadio', x, y - 0.55, z + h / 2, 0.80, 0.10 + R.random() * 0.05, h * 0.82); scatola(st, 'armadio', x - s * 0.55, y, z + h / 2, 0.10 + R.random() * 0.05, 0.80, h * 0.82)
            for q in range(5):
                if R.random() < 0.42: scatola(st, led(), x - 0.32 + q * 0.13, y - 0.625, z + h / 2, 0.055, 0.02, 0.035)
                if R.random() < 0.42: scatola(st, led(), x - s * 0.625, y - 0.32 + q * 0.13, z + h / 2, 0.02, 0.055, 0.035)
            z += h
        scatola(st, 'filo', x - s * 0.70, y - 0.70, 3.4, 0.025, 0.025, 5.2)   # il filo di luce sullo spigolo
    tubo(st, 'pietra', arco(y), 0.36, 10)
    for d in (-0.36, 0.36): tubo(st, 'pietra', [(a, b + d, c + 0.05) for a, b, c in arco(y)], 0.15, 8)
    tubo(st, 'filo', [(a * 0.985, b - 0.30, c - 0.27) for a, b, c in arco(y)], 0.022, 5)

# ---- la volta, coi costoloni che si incrociano e la chiave in mezzo
for i in range(len(CAMPATE)):
    y0 = CAMPATE[i]; y1 = CAMPATE[i + 1] if i + 1 < len(CAMPATE) else D + 0.4; st = strato(y0); V, F = _p(st, 'volta'); k = len(V); n = 40
    for y in (y0, y1):
        for j in range(n + 1): x = -MEZZA * math.cos(j / n * math.pi) * 1.03; V.append((x, y, zarco(x / 1.03) + 0.32))
    for j in range(n): F.append((k + j, k + j + 1, k + n + 1 + j + 1, k + n + 1 + j))
    if i + 1 < len(CAMPATE):
        for d in (0, 1): tubo(st, 'pietra', [(-MEZZA * math.cos(j / 28 * math.pi), (y0 + (y1 - y0) * j / 28) if d else (y1 - (y1 - y0) * j / 28), zarco(MEZZA * math.cos(j / 28 * math.pi)) + 0.10) for j in range(29)], 0.15, 8)
        ym = (y0 + y1) / 2; tubo(st, 'ruggine', [(0, ym, IMPOSTA + FRECCIA - 0.25), (0, ym, IMPOSTA + FRECCIA + 0.2)], 0.42, 12); scatola(st, led(), 0, ym, IMPOSTA + FRECCIA - 0.27, 0.16, 0.16, 0.03)

# ---- le pareti: tre piani di armadi, coi led; le passerelle dei cavi; il muro dietro
for i in range(len(CAMPATE) - 1):
    y0, y1 = CAMPATE[i], CAMPATE[i + 1]; st = strato(y0)
    for s in (-1, 1):
        scatola(st, 'volta', s * 8.3, (y0 + y1) / 2, 4.5, 0.3, y1 - y0, 9.0)
        for col in range(4):
            yy = y0 + 0.95 + col * 1.04
            for piano in range(3):
                zz = 0.15 + piano * 2.08; xx = s * (7.35 + R.random() * 0.12)
                scatola(st, 'armadio', xx + s * 0.4, yy, zz + 1.0, 0.8, 0.98, 1.98)
                z = zz + 0.10
                while z < zz + 1.85:
                    h = R.choice((0.10, 0.10, 0.15, 0.21)); scatola(st, 'ferro' if R.random() < 0.6 else 'feritoia', xx - s * 0.01, yy, z + h / 2, 0.05 + R.random() * 0.07, 0.84, h * 0.80)
                    for q in range(7):
                        if R.random() < 0.26: scatola(st, led(), xx - s * 0.075, yy - 0.36 + q * 0.12, z + h / 2, 0.02, 0.06 if R.random() < 0.7 else 0.16, 0.034)
                    z += h
        for zz in (2.18, 4.26, 6.38): scatola(st, 'ruggine', s * 7.15, (y0 + y1) / 2, zz, 0.55, y1 - y0, 0.06)
        for q in range(5): xx = s * (6.95 + q * 0.09); tubo(st, 'cavo', pende((xx, y0, 6.50 + R.random() * 0.1), (xx, y1, 6.50 + R.random() * 0.1), 0.05 + R.random() * 0.25, 8), 0.03 + R.random() * 0.025, 6)
        for q in range(3):   # fasci che cadono dalla passerella dentro gli armadi
            ya = y0 + 0.8 + R.random() * 3.6; tubo(st, 'cavo', [(s * 6.95, ya, 6.4), (s * 6.80, ya + 0.1, 5.4), (s * 6.98, ya + 0.3, 4.2 - R.random() * 2), (s * 7.3, ya + 0.35, 3.6 - R.random() * 2)], 0.045, 6)

# ---- il muro di fondo e il rosone: un occhio
for k in range(26):
    zz = 0.3 + k * 0.52
    for j in range(-6, 7): scatola('lontano', 'pietra', j * 1.15 + (k % 2) * 0.57, D + 0.55 + R.random() * 0.05, zz, 1.10, 0.5, 0.48)
V, F = _p('lontano', 'rosone'); k = len(V); V.append((0, D, ZR))
for j in range(96): V.append((math.cos(j / 96 * math.tau) * RR, D, ZR + math.sin(j / 96 * math.tau) * RR))
for j in range(96): F.append((k, k + 1 + (j + 1) % 96, k + 1 + j))


def cerchio(cx, cz, r, n=48, y=D - 0.10): return [(cx * RR + math.cos(i / n * math.tau) * r * RR, y, ZR + cz * RR + math.sin(i / n * math.tau) * r * RR) for i in range(n)]
def raggio(a, r0, r1, y=D - 0.10): return [(math.cos(a) * r0 * RR, y, ZR + math.sin(a) * r0 * RR), (math.cos(a) * r1 * RR, y, ZR + math.sin(a) * r1 * RR)]


for r, w in ((1.0, 0.16), (1.10, 0.10), (0.66, 0.055), (0.335, 0.075), (0.135, 0.03)): tubo('lontano', 'pietra' if r > 1.05 else 'piombo', cerchio(0, 0, r, 96), w, 10, True)
for i in range(12):
    a = i / 12 * math.tau; b = a + math.pi / 12
    tubo('lontano', 'piombo', raggio(a, 0.335, 1.0), 0.055, 6)
    tubo('lontano', 'piombo', cerchio(math.cos(b) * 0.80, math.sin(b) * 0.80, 0.135, 24), 0.035, 6, True); tubo('lontano', 'piombo', cerchio(math.cos(b) * 0.50, math.sin(b) * 0.50, 0.095, 20), 0.028, 6, True)
    for d in (-0.16, 0.16): tubo('lontano', 'piombo', cerchio(math.cos(b + d) * 0.925, math.sin(b + d) * 0.925, 0.045, 14), 0.02, 5, True)
for i in range(36): tubo('lontano', 'piombo', raggio(i / 36 * math.tau, 0.15, 0.30 if i % 2 else 0.335), 0.012, 4)
for s in (-1, 1):   # le palpebre: due archi di pietra che fanno del rosone un occhio
    tubo('lontano', 'pietra', [((-1 + 2 * i / 40) * RR * 0.99, D - 0.22, ZR + s * RR * 0.47 * math.cos((-1 + 2 * i / 40) * math.pi / 2) ** 0.85) for i in range(41)], lambda u: 0.035 + 0.075 * math.sin(u * math.pi), 8)

# ---- il pavimento, il canale del latte, i tubi per terra
V, F = _p('terra', 'scacchi'); k = len(V)
for a, b in ((-9.0, -0.72), (0.72, 9.0)): k = len(V); V += [(a, 0, 0), (b, 0, 0), (b, D + 0.4, 0), (a, D + 0.4, 0)]; F.append((k, k + 1, k + 2, k + 3))
k = len(V)
V2, F2 = _p('terra', 'latte'); q = len(V2); V2 += [(-0.72, 0, -0.10), (0.72, 0, -0.10), (0.72, D, -0.10), (-0.72, D, -0.10)]; F2.append((q, q + 1, q + 2, q + 3))
for i in range(34):
    for s in (-1, 1): scatola('terra', 'pietra', s * 0.80, 0.6 + i * 1.2, 0.03, 0.22, 1.12, 0.17 + R.random() * 0.03)
for (x0, y0, x1, y1, r) in ((-8, 13.2, -0.9, 12.4, 0.12), (8, 17.5, 0.9, 16.4, 0.10), (-8, 22.6, -0.9, 21.8, 0.10), (8, 27.5, 0.9, 26.8, 0.09)):
    P = [(x0 + (x1 - x0) * i / 14, y0 + (y1 - y0) * i / 14 + math.sin(i * 0.9 + x0) * 0.18, r) for i in range(15)] + [(x1 * 0.75, y1, r * 0.6), (x1 * 0.62, y1, -0.1)]
    tubo('terra', 'cavo', P, r, 10)
    for i in (3, 8, 12): a, b = Vector(P[i]), Vector(P[i + 1]); tubo('terra', 'ruggine', [a, a.lerp(b, 0.25)], r * 1.35, 10)

# ---- le taniche del latte, fra i pilastri: alte, di vetro, coi tubi che portano al canale
for (s, y) in ((-1, 16.6), (1, 16.6), (-1, 21.6), (1, 21.6), (-1, 26.6), (1, 26.6), (1, 31.6), (-1, 31.6)):
    st = strato(y); x = s * 5.55; h = 2.3 + R.random() * 0.5; liv = 0.5 + R.random() * 0.4
    tubo(st, 'ferro', [(x, y, 0), (x, y, 0.38)], 0.62, 20); tubo(st, 'ferro', [(x, y, h), (x, y, h + 0.22)], 0.60, 20); tubo(st, 'ruggine', [(x, y, h + 0.22), (x, y, h + 0.55)], lambda u: 0.42 - 0.24 * u, 16)
    tubo(st, 'vetro', [(x, y, 0.38), (x, y, h)], 0.52, 24); tubo(st, 'tanica', [(x, y, 0.40), (x, y, 0.40 + (h - 0.45) * liv)], 0.48, 24)
    for a in range(4): w = a * math.pi / 2 + 0.6; tubo(st, 'ferro', [(x + math.cos(w) * 0.57, y + math.sin(w) * 0.57, 0.3), (x + math.cos(w) * 0.57, y + math.sin(w) * 0.57, h + 0.1)], 0.028, 6)
    tubo(st, 'cavo', [(x, y, h + 0.5), (x - s * 0.1, y, h + 1.2), (x + s * 0.5, y, h + 2.2), (x + s * 1.4, y, h + 2.9)], 0.07, 8); tubo(st, 'cavo', [(x - s * 0.55, y, 0.2), (x - s * 1.4, y - 0.1, 0.10), (x - s * 3.2, y + 0.15, 0.08), (x - s * 4.65, y, 0.10), (x - s * 4.95, y, -0.08)], 0.06, 8)

# ---- le macerie davanti al rosone: la cima e' all'altezza degli occhi (ci ballano sopra le margherite)
for i in range(420):
    u = R.random() * 2 - 1; pr = max(0.0, 1 - abs(u) ** 2.2); x = 0.35 + u * 4.4; y = 33.2 + (R.random() - 0.5) * 3.0; cima = HC * pr * (1 - abs(y - 33.2) / 2.6); z = max(0.05, cima * (0.35 + 0.60 * R.random()))
    if R.random() < 0.6: sasso('medio', 'maceria', x, y, z, 0.16 + R.random() * 0.36)
    else: scatola('medio', 'maceria' if R.random() < 0.6 else 'armadio', x, y, z, 0.3 + R.random() * 0.8, 0.3 + R.random() * 0.5, 0.12 + R.random() * 0.4, R.random() * 3, R.random() - 0.5, R.random() - 0.5)
for i in range(16):
    u = R.random() * 2 - 1; x = 0.35 + u * 3.8; z = HC * (1 - abs(u) ** 2.2) * 0.8; a = (R.random() - 0.5) * 1.6; h = 0.5 + R.random() * 0.9; tubo('medio', 'ruggine', [(x, 32.8, z), (x + a * 0.5 * h, 32.6, z + h * 0.7), (x + a * h, 32.5, z + h * (0.9 + R.random() * 0.3))], 0.025, 5)

# ---- i cavi che pendono dalla volta
for i in range(64):
    y = 9.5 + R.random() * 28; st = strato(y); xa = (R.random() * 2 - 1) * 5.2; xb = max(-5.6, min(5.6, xa + (R.random() - 0.5) * 6)); yb = min(38, y + (R.random() - 0.5) * 3)
    tubo(st, 'cavo', pende((xa, y, zarco(xa) + 0.2), (xb, yb, zarco(xb) + 0.2), 0.6 + R.random() * 2.2, 20), 0.022 + R.random() * 0.045, 6)
for i in range(18):   # e quelli tagliati, che finiscono nel vuoto (qualcuno ancora acceso)
    y = 11 + R.random() * 25; st = strato(y); x = (R.random() * 2 - 1) * 4.6; z = zarco(x); lu = 1.5 + R.random() * 3.4
    tubo(st, 'cavo', [(x, y, z + 0.2), (x + 0.05, y, z - lu * 0.5), (x - 0.04, y, z - lu * 0.85), (x + (R.random() - 0.5) * 0.5, y, z - lu)], 0.03, 6)
    if R.random() < 0.5: scatola(st, led(), x, y, z - lu, 0.07, 0.07, 0.07)

# ---- le crepe: la lava (sta in un'immagine a parte, cosi' pulsa)
for i in range(30):
    x, y = (R.random() * 2 - 1) * 6.4, 7 + R.random() * 24
    if abs(x) < 1.4: x += math.copysign(1.6, x)
    P = [(x, y, 0.012)]; a = R.random() * math.tau
    for j in range(5 + int(R.random() * 7)): a += (R.random() - 0.5) * 1.5; x += math.cos(a) * 0.42; y += math.sin(a) * 0.62; P.append((x, y, 0.012))
    if min(abs(q[0]) for q in P) < 1.0: continue
    w0 = 0.02 + R.random() * 0.05; V, F = _p('lava', 'lava'); k = len(V)
    for j, (px, py, pz) in enumerate(P): w = w0 * math.sin((j + 0.4) / len(P) * math.pi) * (0.6 + R.random()); V += [(px - w, py - w * 0.4, pz), (px + w, py + w * 0.4, pz)]
    for j in range(len(P) - 1): F.append((k + j * 2, k + j * 2 + 1, k + j * 2 + 3, k + j * 2 + 2))


# ---- l'insegna: NON USCIRE. La U e' morta
def insegna():
    if FORMATO == 'largo': x, y, z, s = -5.55, 17.0, 5.55, 0.40
    else: x, y, z, s = -3.90, 22.0, 6.25, 0.36
    try: fo = bpy.data.fonts.load('C:/Windows/Fonts/consolab.ttf')
    except Exception: fo = None
    pa = s * 0.62
    for i, ch in enumerate('NON USCIRE'):
        if ch == ' ': continue
        cu = bpy.data.curves.new('neon' + str(i), 'FONT'); cu.body = ch; cu.size = s; cu.extrude = 0.015
        if fo: cu.font = fo
        ob = bpy.data.objects.new('neon' + str(i), cu); ob.location = (x + i * pa, y, z); ob.rotation_euler = (math.pi / 2, 0, 0); cu.materials.append(MAT['neonmorto' if ch == 'U' else 'neon']); sc.collection.objects.link(ob); ob['strato'] = 'medio'
    scatola('medio', 'feritoia', x + pa * 4.9, y + 0.09, z + s * 0.30, pa * 10.9, 0.08, s * 1.25)
    for a in (0.6, 9.2): tubo('medio', 'cavo', [(x + pa * a, y + 0.09, z + s * 0.9), (x + pa * a, y + 0.09, z + 4.5)], 0.018, 5)


insegna()

monta()

# ---------------------------------------------------------------- le luci
LAMPADE = [area('rosone', (0, D - 0.6, ZR), (0, 10, 2.0), 5.6, 15000, (1.0, 0.27, 0.20)),
           area('fornace', (0, 36.5, 1.2), (0, 20, 5.0), 5.0, 2600, (1.0, 0.06, 0.18)),
           area('noi', (-2, 1.0, 8.0), (0, 18, 2.0), 7.0, 150, (0.75, 0.16, 0.50))]
cielo = mondo((0.02, 0.002, 0.007), 0.5)

# ---------------------------------------------------------------- la camera: guarda dritto, si sposta solo l'inquadratura
S, DE, SU, GI = FORMATI[FORMATO]; LA, AL = S + DE, SU + GI
c = bpy.data.cameras.new('camera'); cam = bpy.data.objects.new('camera', c); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (0, 0, HC); cam.rotation_euler = (math.pi / 2, 0, 0); c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 36; c.lens = 36 / (LA * RR / D); c.clip_end = 100; c.clip_start = 0.1
c.shift_x = (DE - S) / 2 / LA; c.shift_y = -((GI - SU) / 2 - GIU) / LA
rd = sc.render; rd.resolution_x = round(LA * PPR); rd.resolution_y = round(AL * PPR); rd.resolution_percentage = 100

# ---------------------------------------------------------------- che cosa si vede in questo strato
for o in sc.objects:
    st = o.get('strato')
    if st is None: continue
    if STRATO == 'lava': continue
    if st == 'lava': o.hide_render = STRATO != 'blend'; continue
    if STRATO in ('tutto', 'blend'): continue
    # gli altri strati non si vedono, ma fanno ombra e si specchiano lo stesso
    o.visible_camera = (st == STRATO) or (st == 'terra' and STRATO == 'lontano')
if STRATO == 'lava':
    acceso = MAT['lava'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value
    for q in LUCI: q.default_value = 0
    MAT['lava'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = acceso
    for q in LAMPADE: q.hide_render = True
    cielo.inputs[1].default_value = 0

if STRATO == 'blend':
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(USCITA, 'stanza.blend'), compress=True)
else:
    rendi(os.path.join(USCITA, FORMATO + '-' + STRATO + '.png'), CAMPIONI, STRATO in ('medio', 'vicino'))
print('FATTO', FORMATO, STRATO, rd.resolution_x, rd.resolution_y, 'facce', sum(len(o.data.polygons) for o in sc.objects if o.type == 'MESH'))
