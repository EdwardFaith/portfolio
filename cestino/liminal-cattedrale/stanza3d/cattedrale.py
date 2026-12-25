# ============================================================
#  liminal.exe - LA SCHERMATA INFERNO, costruita in Blender.
#  Una cattedrale di server, tutta su un asse: in fondo il rosone acceso,
#  davanti il monitor (la pagina delle scelte), sotto l'altare coi server
#  e l'insegna NON USCIRE. I cavi di tutta la navata finiscono li' dentro.
#
#  python cattedrale.py <pezzo> <px per unita'> <campioni> <cartella>     (con «pip install bpy»)
#  blender -b -P cattedrale.py -- <pezzo> <px per unita'> <campioni> <cartella>
#    largo-lontano alto-lontano   la navata e il rosone (unita' = raggio del rosone)
#    largo-cavi    alto-cavi      i cavi e l'arco vicino, trasparente (stessa inquadratura)
#    altare        altare-neon    l'altare: unita' = la larghezza dell'insegna. neon: solo la sua luce, da sommare
#    cornice                      la cornice del monitor: gli angoli restano, i lati si allungano
#    torre                        la torre di server ai bordi, con due televisori (i buchi stanno in inferno.js)
#  Poi: python rifinisci.py <cartella>
#  FORMATI dice quanto si vede intorno al centro del rosone (sinistra, destra, sopra, sotto): gli stessi numeri in inferno.js.
# ============================================================
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from attrezzi import *
from attrezzi import _p

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
PEZZO, PPU, CAMPIONI, USCITA = ARG[0], float(ARG[1]), int(ARG[2]), ARG[3]
FORMATI = {'largo': (3.1, 3.1, 1.02, 1.85), 'alto': (1.35, 1.35, 1.75, 3.25)}
D, RR, HC, GIU = 34.0, 4.2, 2.2, 0.74          # distanza e raggio del rosone, altezza degli occhi, orizzonte (raggi sotto il centro)
ZR = HC + GIU * RR
MEZZA, IMPOSTA, FRECCIA = 6.2, 6.2, 6.4
CAMPATE = [7.5, 11.5, 15.5, 19.5, 23.5, 27.5, 31.5]
rd = sc.render; rd.resolution_percentage = 100


def led(): return 'ledR' if R.random() < 0.86 else 'ledC'
def zarco(x):   # l'arco a sesto acuto: due archi di cerchio che si toccano in cima
    a = min(1.0, abs(x) / MEZZA); return IMPOSTA + FRECCIA * (1 - a ** 1.9) ** 0.62
def arco(y, n=34): return [(-MEZZA * math.cos(i / n * math.pi), y, zarco(MEZZA * math.cos(i / n * math.pi))) for i in range(n + 1)]
def camera(pos, orto=None, lente=None, rot=(math.pi / 2, 0, 0)):
    c = bpy.data.cameras.new('camera'); o = bpy.data.objects.new('camera', c); sc.collection.objects.link(o); sc.camera = o; o.location = pos; o.rotation_euler = rot; c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 36; c.clip_end = 120; c.clip_start = 0.1
    if orto: c.type = 'ORTHO'; c.ortho_scale = orto
    if lente: c.lens = lente
    return c


# ============================================================ la navata
def navata():
    fmt, strato = PEZZO.split('-'); S, DE, SU, GI = FORMATI[fmt]; LA, AL = S + DE, SU + GI
    # il pavimento: lastre nere, bagnate, che specchiano il rosone
    m = mat('scacchi', (0.018, 0.012, 0.011), 0.16, nebbia=0.6); n, l = m.node_tree.nodes, m.node_tree.links; p = n['Principled BSDF']; g = n.new('ShaderNodeNewGeometry')
    no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 0.5; no.inputs['Detail'].default_value = 6; l.new(g.outputs['Position'], no.inputs['Vector'])
    ra = n.new('ShaderNodeValToRGB'); e = ra.color_ramp.elements; e[0].position = 0.42; e[0].color = (0.06, 0.06, 0.06, 1); e[1].position = 0.62; e[1].color = (0.42, 0.42, 0.42, 1); l.new(no.outputs['Fac'], ra.inputs[0]); l.new(ra.outputs[0], p.inputs['Roughness'])
    mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / 1.4, 1 / 1.4, 1e-4); l.new(g.outputs['Position'], mp.inputs[0])
    br = n.new('ShaderNodeTexBrick'); br.offset = 0.5; br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = 1; br.inputs['Row Height'].default_value = 1; br.inputs['Mortar Size'].default_value = 0.018
    br.inputs['Color1'].default_value = br.inputs['Color2'].default_value = (1, 1, 1, 1); br.inputs['Mortar'].default_value = (0, 0, 0, 1); l.new(mp.outputs[0], br.inputs['Vector'])
    fi = n.new('ShaderNodeTexNoise'); fi.inputs['Scale'].default_value = 5; l.new(g.outputs['Position'], fi.inputs['Vector']); so = n.new('ShaderNodeMath'); so.operation = 'MULTIPLY_ADD'; so.inputs[1].default_value = 0.12
    b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 0.35; b.inputs['Distance'].default_value = 0.03; l.new(fi.outputs['Fac'], so.inputs[0]); l.new(br.outputs['Color'], so.inputs[2]); l.new(so.outputs[0], b.inputs['Height']); l.new(b.outputs[0], p.inputs['Normal'])
    # il vetro del rosone: rosso, piu' chiaro verso il centro (che sta dietro al monitor)
    m = bpy.data.materials.new('rosone'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; g = n.new('ShaderNodeNewGeometry'); s = n.new('ShaderNodeVectorMath'); s.operation = 'SUBTRACT'; s.inputs[1].default_value = (0, D, ZR); le = n.new('ShaderNodeVectorMath'); le.operation = 'LENGTH'
    ra = n.new('ShaderNodeValToRGB'); cr = ra.color_ramp; cr.elements[0].position = 0.0; cr.elements[0].color = (1, 0.34, 0.16, 1); cr.elements[1].position = 1.0; cr.elements[1].color = (0.30, 0.006, 0.003, 1)
    for po, co in ((0.30, (1, 0.12, 0.05, 1)), (0.62, (0.80, 0.024, 0.012, 1))): q = cr.elements.new(po); q.color = co
    di = n.new('ShaderNodeMath'); di.operation = 'DIVIDE'; di.inputs[1].default_value = RR; ve = n.new('ShaderNodeTexVoronoi'); ve.inputs['Scale'].default_value = 1.7; l.new(g.outputs['Position'], ve.inputs['Vector'])
    mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY_ADD'; mu.inputs[1].default_value = 1.5; mu.inputs[2].default_value = 0.45; sp = n.new('ShaderNodeSeparateColor'); l.new(ve.outputs['Color'], sp.inputs[0]); l.new(sp.outputs[0], mu.inputs[0])   # ogni tessera ha la sua luce
    em = n.new('ShaderNodeEmission'); l.new(g.outputs['Position'], s.inputs[0]); l.new(s.outputs[0], le.inputs[0]); l.new(le.outputs['Value'], di.inputs[0]); l.new(di.outputs[0], ra.inputs[0]); l.new(ra.outputs[0], em.inputs[0]); l.new(mu.outputs[0], em.inputs[1]); l.new(em.outputs[0], n['Material Output'].inputs[0]); MAT['rosone'] = m

    # i pilastri e gli archi
    for y in CAMPATE:
        st = 'cavi' if y < 9 else 'lontano'
        for s in (-1, 1):
            x = s * (MEZZA + 0.1); tubo(st, 'pietra', [(x, y, 0), (x, y, 0.5)], 0.95, 8); tubo(st, 'pietra', [(x, y, IMPOSTA - 0.35), (x, y, IMPOSTA + 0.15)], lambda u: 0.55 + 0.3 * u, 8)
            for dx, dy in ((-0.42, -0.42), (0.42, -0.42), (-0.42, 0.42), (0.42, 0.42), (0, -0.62), (-s * 0.62, 0)): tubo(st, 'pietra', [(x + dx, y + dy, 0.4), (x + dx, y + dy, IMPOSTA)], 0.15, 8)
            z = 0.55
            while z < IMPOSTA - 0.5:   # dentro il pilastro, i server
                h = R.choice((0.12, 0.12, 0.18, 0.26)); scatola(st, 'armadio', x, y, z + h / 2, 1.02, 1.02, h * 0.86)
                for q in range(6):
                    if R.random() < 0.30: scatola(st, led(), x - 0.32 + q * 0.13, y - 0.52, z + h / 2, 0.05, 0.02, 0.03)
                    if R.random() < 0.30: scatola(st, led(), x - s * 0.52, y - 0.32 + q * 0.13, z + h / 2, 0.02, 0.05, 0.03)
                z += h
        tubo(st, 'pietra', arco(y), 0.34, 10)
        for d in (-0.34, 0.34): tubo(st, 'pietra', [(a, b + d, c + 0.05) for a, b, c in arco(y)], 0.14, 8)
    # la volta e i costoloni
    for i in range(len(CAMPATE)):
        y0 = CAMPATE[i]; y1 = CAMPATE[i + 1] if i + 1 < len(CAMPATE) else D + 0.4; st = 'lontano'; V, F = _p(st, 'volta'); k = len(V); n = 40
        for y in (y0, y1):
            for j in range(n + 1): x = -MEZZA * math.cos(j / n * math.pi) * 1.03; V.append((x, y, zarco(x / 1.03) + 0.32))
        for j in range(n): F.append((k + j, k + j + 1, k + n + 1 + j + 1, k + n + 1 + j))
        for d in (0, 1): tubo(st, 'pietra', [(-MEZZA * math.cos(j / 28 * math.pi), (y0 + (y1 - y0) * j / 28) if d else (y1 - (y1 - y0) * j / 28), zarco(MEZZA * math.cos(j / 28 * math.pi)) + 0.10) for j in range(29)], 0.10, 6)
    # le pareti: tre piani di armadi coi led
    for i in range(len(CAMPATE)):
        y0 = CAMPATE[i]; y1 = CAMPATE[i + 1] if i + 1 < len(CAMPATE) else D + 0.4; st = 'lontano'; passi = max(1, round((y1 - y0) / 1.0))
        for s in (-1, 1):
            scatola(st, 'volta', s * 8.6, (y0 + y1) / 2, 4.5, 0.3, y1 - y0, 9.0)
            for col in range(passi):
                yy = y0 + (col + 0.5) * (y1 - y0) / passi
                for piano in range(3):
                    zz = 0.15 + piano * 2.08; xx = s * (7.45 + R.random() * 0.14); scatola(st, 'armadio', xx + s * 0.4, yy, zz + 1.0, 0.8, 0.95, 1.98); z = zz + 0.10
                    while z < zz + 1.85:
                        h = R.choice((0.10, 0.10, 0.15, 0.21)); scatola(st, 'ferro' if R.random() < 0.6 else 'feritoia', xx - s * 0.01, yy, z + h / 2, 0.05 + R.random() * 0.07, 0.82, h * 0.80)
                        for q in range(7):
                            if R.random() < 0.17: scatola(st, led(), xx - s * 0.075, yy - 0.36 + q * 0.12, z + h / 2, 0.02, 0.06 if R.random() < 0.7 else 0.16, 0.034)
                        z += h
            for zz in (2.18, 4.26, 6.38): scatola(st, 'ferro', s * 7.2, (y0 + y1) / 2, zz, 0.6, y1 - y0, 0.06)
    # il muro di fondo e la tracciatura del rosone
    V, F = _p('lontano', 'pietra')
    for k in range(27):
        zz = 0.3 + k * 0.52
        for j in range(-7, 8): scatola('lontano', 'pietra', j * 1.15 + (k % 2) * 0.57, D + 0.55 + R.random() * 0.06, zz, 1.10, 0.5, 0.48)
    V, F = _p('lontano', 'rosone'); k = len(V); V.append((0, D, ZR))
    for j in range(96): V.append((math.cos(j / 96 * math.tau) * RR, D, ZR + math.sin(j / 96 * math.tau) * RR))
    for j in range(96): F.append((k, k + 1 + (j + 1) % 96, k + 1 + j))
    def cerchio(cx, cz, r, n=48, y=D - 0.12): return [(cx * RR + math.cos(i / n * math.tau) * r * RR, y, ZR + cz * RR + math.sin(i / n * math.tau) * r * RR) for i in range(n)]
    def raggio(a, r0, r1, y=D - 0.12): return [(math.cos(a) * r0 * RR, y, ZR + math.sin(a) * r0 * RR), (math.cos(a) * r1 * RR, y, ZR + math.sin(a) * r1 * RR)]
    for r, w, ma in ((1.0, 0.20, 'piombo'), (1.07, 0.16, 'pietra'), (1.14, 0.10, 'pietra'), (0.70, 0.075, 'piombo'), (0.42, 0.075, 'piombo')): tubo('lontano', ma, cerchio(0, 0, r, 96), w, 10, True)
    for i in range(24):
        a = i / 24 * math.tau; b = a + math.pi / 24; tubo('lontano', 'piombo', raggio(a, 0.42, 1.0), 0.075 if i % 2 == 0 else 0.045, 6)
        tubo('lontano', 'piombo', cerchio(math.cos(b) * 0.895, math.sin(b) * 0.895, 0.085, 20), 0.04, 6, True)
        if i % 2: tubo('lontano', 'piombo', cerchio(math.cos(a) * 0.70, math.sin(a) * 0.70, 0.10, 20), 0.035, 6, True)
    # per terra
    V, F = _p('terra', 'scacchi'); V += [(-9.5, 0.2, 0), (9.5, 0.2, 0), (9.5, D + 0.4, 0), (-9.5, D + 0.4, 0)]; F.append((0, 1, 2, 3))

    # I CAVI: da ogni parte della navata, tutti dentro il monitor (al centro, a sette metri). Grossi, a fasci, come radici
    ym = 7.0; cx0, cz0 = 0.0, HC + GIU * RR * ym / D
    q = ym / D * RR   # un raggio del rosone, visto alla distanza del monitor
    for i in range(58):
        a = (i + R.random()) / 58 * math.tau; lun = 1.6 + R.random() * 2.6; r0 = 0.10 + R.random() * 0.22; yy = 7.4 + R.random() * 5.5; kk = yy / ym
        ex, ez = math.cos(a) * lun * 1.3, math.sin(a) * lun
        cade = -(0.30 + R.random() * 0.75) * (1 if math.sin(a) > -0.2 else 0.25)   # il peso: a meta' strada si piega in giu'
        onda = (R.random() - 0.5) * 0.7; P = []
        for j in range(27):
            u = j / 26; e = u ** 1.25; x = math.cos(a) * r0 * (1 - e) + ex * e; z = math.sin(a) * r0 * (1 - e) + ez * e
            z += cade * math.sin(u * math.pi) * u; x += onda * math.sin(u * math.pi) * math.sin(a) + 0.03 * math.sin(u * 21 + i); y = ym + 0.35 + (yy - ym) * u
            P.append((cx0 + x * q * y / ym, y, max(0.03, HC + (cz0 - HC) * y / ym + z * q * y / ym)))
        w = (0.006 + R.random() ** 3.0 * 0.034) * (0.7 if math.sin(a) > 0.35 else 1); tubo('cavi', 'cavo', P, lambda u, w=w: w * (1 + 0.5 * u), 8)
        if R.random() < 0.13:   # qualche led lungo il cavo, che porta la corrente
            for j in range(6, 24, 6): x, y, z = P[j]; scatola('cavi', 'ledR', x, y - w * 1.6, z, 0.018, 0.02, 0.018)
    monta()
    area('rosone', (0, D - 0.7, ZR), (0, 8, 1.5), 7.0, 5200, (1.0, 0.105, 0.05)); area('sopra', (0, 13, 11.5), (0, 14, 0), 5.0, 260, (1.0, 0.07, 0.035))
    for s in (-1, 1): area('orlo', (s * 3.0, 13.5, 7.5), (0, 8, 3.2), 3.0, 520 if strato == 'cavi' else 0, (1.0, 0.12, 0.06))   # il filo di luce sui cavi
    mondo((0.02, 0.0016, 0.001), 0.35)
    c = camera((0, 0, HC), lente=36 / (LA * RR / D)); c.shift_x = (DE - S) / 2 / LA; c.shift_y = -((GI - SU) / 2 - GIU) / LA
    rd.resolution_x = round(LA * PPU); rd.resolution_y = round(AL * PPU)
    for o in sc.objects:
        st = o.get('strato')
        if st is None: continue
        if strato == 'lontano' and st == 'cavi': o.hide_render = True
        o.visible_camera = st == strato or (st == 'terra' and strato == 'lontano')
    return strato == 'cavi'


# ============================================================ l'altare, con l'insegna
LETTERE = {   # tubi di vetro piegati: larghezza e tratti, in altezze di lettera
    'N': (0.74, [[(0, 0), (0, 1), (0.74, 0), (0.74, 1)]]), 'U': (0.72, [[(0, 1), (0, 0.30), (0.05, 0.12), (0.17, 0.02), (0.36, 0), (0.55, 0.02), (0.67, 0.12), (0.72, 0.30), (0.72, 1)]]),
    'O': (0.80, ['cerchio']), 'C': (0.72, ['arco']), 'I': (0.0, [[(0, 0), (0, 1)]]), 'E': (0.58, [[(0.58, 1), (0, 1), (0, 0), (0.58, 0)], [(0, 0.52), (0.48, 0.52)]]),
    'R': (0.66, [[(0, 0), (0, 1), (0.36, 1), (0.54, 0.95), (0.63, 0.84), (0.64, 0.72), (0.60, 0.58), (0.48, 0.49), (0.32, 0.47), (0.02, 0.47)], [(0.34, 0.46), (0.66, 0)]]),
    'S': (0.62, [[(0.60, 0.80), (0.55, 0.92), (0.43, 0.99), (0.30, 1.0), (0.14, 0.96), (0.04, 0.85), (0.03, 0.72), (0.10, 0.60), (0.30, 0.52), (0.50, 0.44), (0.60, 0.32), (0.61, 0.20), (0.53, 0.07), (0.38, 0.0), (0.22, 0.0), (0.08, 0.06), (0.0, 0.20)]])}
def tratti(ch):
    la, T = LETTERE[ch]; out = []
    for t in T:
        if t == 'cerchio': t = [(la / 2 + la / 2 * math.sin(i / 32 * math.tau), 0.5 + 0.5 * math.cos(i / 32 * math.tau)) for i in range(33)]
        if t == 'arco': t = [(la * 0.56 + la * 0.56 * math.cos(math.radians(48 + i / 26 * 264)), 0.5 + 0.5 * math.sin(math.radians(48 + i / 26 * 264))) for i in range(27)]
        out.append(t)
    return la, out


def fitto(P, passo):   # punti vicini lungo la spezzata, cosi' gli angoli restano piegati e non schiacciati
    out = [P[0]]
    for a, b in zip(P, P[1:]):
        n = max(1, int(math.dist(a, b) / passo)); out += [tuple(a[k] + (b[k] - a[k]) * i / n for k in range(3)) for i in range(1, n + 1)]
    return out


LARGO_ALT, SOPRA_ALT, SOTTO_ALT = 3.3, 0.50, 1.55      # l'inquadratura intorno al centro dell'insegna (che e' larga INSEGNA)
INSEGNA = 1.46
def altare():
    neon = PEZZO.endswith('neon'); H = 0.142; sp = 0.047; parola = 'NON USCIRE'; tot = sum((LETTERE[c][0] * H if c != ' ' else 0.075) + sp for c in parola) - sp
    x = -tot / 2; st = 'a'
    # l'insegna: una vasca di lamiera nera, i tubi staccati dal fondo
    I = INSEGNA; scatola(st, 'ferro', 0, 0.06, 0, I, 0.07, 0.25); scatola(st, 'feritoia', 0, 0.02, 0, I - .035, 0.02, 0.215)
    for z in (-0.122, 0.122): scatola(st, 'ferro', 0, -0.015, z, I, 0.09, 0.018)
    for s in (-1, 1): scatola(st, 'ferro', s * (I / 2 - .003), -0.015, 0, 0.018, 0.09, 0.25)
    for ch in parola:
        if ch == ' ': x += 0.075 + sp; continue
        la, T = tratti(ch)
        for t in T:
            P = [(x + a * H, -0.028, (b - 0.5) * H) for a, b in t]; P = [(P[0][0], 0.02, P[0][2])] + P + [(P[-1][0], 0.02, P[-1][2])]
            tubo(st, 'neon' if neon else 'neonmorto', fitto(P, 0.02), 0.0068, 10)
            for q in (0, -1): tubo(st, 'piombo', [(P[q][0], -0.03, P[q][2]), (P[q][0], 0.03, P[q][2])], 0.0105, 8)
        x += la * H + sp
    # il collo che regge il monitor, sopra l'insegna
    tubo(st, 'ferro', [(0, 0.12, 0.12), (0, 0.12, 0.60)], 0.075, 16); scatola(st, 'ferro', 0, 0.12, 0.155, 0.46, 0.20, 0.05); scatola(st, 'ferro', 0, 0.12, 0.40, 0.30, 0.10, 0.09)
    # i gradoni: server messi in fila, sempre piu' larghi verso il basso
    z = -0.135; passi = [(1.62, 0.17), (1.92, 0.19), (2.26, 0.21), (2.64, 0.24), (3.1, 0.27), (3.6, 0.32)]; y = 0.0
    for k, (la, al) in enumerate(passi):
        y -= 0.10; prof = 0.9; zc = z - al / 2
        scatola(st, 'ferro', 0, y + prof / 2, z - 0.008, la, prof, 0.016); scatola(st, 'armadio', 0, y + prof / 2 + 0.02, zc, la - 0.03, prof, al)
        n = max(4, round(la / 0.21)); lw = (la - 0.05) / n
        for i in range(n):
            xx = -la / 2 + 0.025 + (i + 0.5) * lw; righe = max(2, round(al / 0.062)); rh = (al - 0.03) / righe
            for j in range(righe):
                zz = z - 0.022 - (j + 0.5) * rh; scatola(st, 'ferro' if R.random() < 0.55 else 'feritoia', xx, y + 0.012, zz, lw * 0.92, 0.02 + R.random() * 0.02, rh * 0.80)
                for q in range(5):
                    if R.random() < 0.15: scatola(st, led(), xx - lw * 0.34 + q * lw * 0.12, y - 0.012, zz, 0.007, 0.006, 0.005)
        z -= al
    # i cavi colano sui gradoni, e in mezzo resta libero: li' ci sono i tasti
    for i in range(58):
        s = -1 if i % 2 else 1; xa = s * (0.06 + R.random() * 0.20); xb = s * (1.08 + R.random() * 0.85); zi = R.random() * 0.22; P = []; w = 0.005 + R.random() ** 2 * 0.017; yy = 0.04 + R.random() * 0.05
        for j in range(30):
            u = j / 29; e = u ** 1.4; P.append((xa + (xb - xa) * (1 - (1 - u) ** 1.7) + 0.018 * math.sin(u * 13 + i * 2.1), 0.30 + yy - 0.95 * max(0, u - 0.12) - 0.03, 0.42 + zi - 1.95 * e + 0.05 * math.sin(u * 9 + i)))
        tubo(st, 'cavo', P, w, 8)
    # le schede e i tubi catodici morti, buttati sui gradoni
    for s in (-1, 1):
        for (xx, yy, zz, g, rz) in ((0.90, -0.16, -0.225, 0.19, 0.35), (1.15, -0.29, -0.395, 0.24, -0.25), (1.40, -0.40, -0.60, 0.21, 0.5)):
            xx = s * xx + (R.random() - 0.5) * 0.05; rz = s * rz; scatola(st, 'armadio', xx, yy, zz, g, g * 0.8, g * 0.80, rz); cz, sn = math.cos(rz), math.sin(rz); d = g * 0.41
            scatola(st, 'ferro', xx + sn * d, yy - cz * d, zz, g * 0.96, 0.012, g * 0.76, rz); scatola(st, 'feritoia', xx + sn * (d + 0.004), yy - cz * (d + 0.004), zz + g * 0.05, g * 0.74, 0.012, g * 0.54, rz)
    monta()
    if neon:
        for q in LUCI: q.default_value = 0
        MAT['neon'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 4.2; mondo((0, 0, 0), 0)
    else:
        MAT['neonmorto'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0.10
        area('dietro', (0, 2.6, 2.3), (0, 0.2, -0.3), 2.0, 900, (1.0, 0.095, 0.05)); area('sx', (-2.8, 0.1, 0.9), (0, 0, -0.5), 1.0, 230, (1.0, 0.085, 0.045)); area('dx', (2.8, 0.1, 0.9), (0, 0, -0.5), 1.0, 230, (1.0, 0.085, 0.045))
        area('schermo', (0, -1.1, 0.95), (0, -0.1, -0.3), 0.9, 40, (1.0, 0.80, 0.64)); mondo((0.02, 0.002, 0.0012), 0.3)
    LA, AL = LARGO_ALT, SOPRA_ALT + SOTTO_ALT; dist = 7.0; c = camera((0, -dist, 0.9), lente=36 * dist / LA); c.shift_y = (-0.9 + (SOPRA_ALT - SOTTO_ALT) / 2) / LA
    rd.resolution_x = round(LA * PPU); rd.resolution_y = round(AL * PPU); return not neon


# ============================================================ la cornice del monitor
def cornice():
    LA, AL, sp, st = 2.0, 1.5, 0.115, 'a'
    def giro(l, a, r, y, ma, l2, a2, r2, y2):   # una fascia fra due rettangoli stondati
        V, F = _p(st, ma); k = len(V); n = 8; pt = []
        for (L, A, rr, yy) in ((l, a, r, y), (l2, a2, r2, y2)):
            for (sx, sz, a0) in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
                for i in range(n + 1): w = math.radians(a0 + i / n * 90); V.append((sx * (L / 2 - rr) + math.cos(w) * rr, yy, sz * (A / 2 - rr) + math.sin(w) * rr))
        m = 4 * (n + 1)
        for i in range(m): j = (i + 1) % m; F.append((k + i, k + j, k + m + j, k + m + i))
    b = sp * 2
    giro(LA, AL, .035, .10, 'ferro', LA, AL, .035, -.02); giro(LA, AL, .035, -.02, 'ferro', LA - .016, AL - .016, .03, -.036)   # la lamiera di fuori
    giro(LA - .016, AL - .016, .03, -.036, 'ferro', LA - .10, AL - .10, .022, -.036); giro(LA - .10, AL - .10, .022, -.036, 'ferro', LA - .112, AL - .112, .02, -.018)
    giro(LA - .112, AL - .112, .02, -.018, 'armadio', LA - b + .03, AL - b + .03, .016, -.010); giro(LA - b + .03, AL - b + .03, .016, -.010, 'feritoia', LA - b, AL - b, .012, .05)
    for sx in (-1, 1):
        for sz in (-1, 1):   # agli angoli: la staffa e i bulloni
            scatola(st, 'ferro', sx * (LA / 2 - .10), -.045, sz * (AL / 2 - .029), .20, .02, .058); scatola(st, 'ferro', sx * (LA / 2 - .029), -.045, sz * (AL / 2 - .10), .058, .02, .20)
            for (dx, dz) in ((.029, .029), (.165, .029), (.029, .165)): tubo(st, 'ferro', [(sx * (LA / 2 - dx), -.05, sz * (AL / 2 - dz)), (sx * (LA / 2 - dx), -.068, sz * (AL / 2 - dz))], .0125, 6)
    scatola(st, 'ledR', LA / 2 - .235, -.05, -AL / 2 + .029, .016, .008, .008)   # la spia
    monta(); area('sopra', (0, 1.2, 2.6), (0, 0, 0), 1.6, 600, (1.0, 0.10, 0.05)); area('sotto', (0, -1.0, -2.0), (0, 0, -.6), 1.2, 160, (1.0, 0.07, 0.035)); area('davanti', (0, -2.4, 1.6), (0, 0, 0), 1.0, 90, (1.0, 0.80, 0.64)); area('sx', (-2.6, -.4, .4), (0, 0, 0), 1.2, 260, (1.0, .10, .05)); area('dx', (2.6, -.4, .4), (0, 0, 0), 1.2, 260, (1.0, .10, .05)); mondo((.02, .002, .001), .4)
    camera((0, -5, 0), orto=LA); rd.resolution_x = round(LA * PPU); rd.resolution_y = round(AL * PPU); return True


# ============================================================ la torre ai bordi: server e due televisori
def torre():
    st, W, H = 'a', 1.0, 2.6; buchi = ((0.52, 1.93, 0.60), (0.50, 0.98, 0.52))     # centro x, centro z (dal basso), larghezza dello schermo (4:3)
    scatola(st, 'armadio', W * 0.46, 0.55, H / 2, W * 0.92, 0.9, H); z = 0.0
    for s in (0.02, 0.90): scatola(st, 'ferro', s, -0.02, H / 2, 0.045, 0.26, H)
    def libero(z0, z1): return all(z1 < bz - bl * .375 - .10 or z0 > bz + bl * .375 + .08 for _, bz, bl in buchi)
    while z < H:
        h = R.choice((.055, .055, .08, .11))
        if libero(z, z + h):
            scatola(st, 'ferro' if R.random() < .6 else 'feritoia', .46, .06, z + h / 2, .82, .06 + R.random() * .05, h * .82)
            for q in range(14):
                if R.random() < .14: scatola(st, led(), .10 + q * .053, .012, z + h / 2, .018 if R.random() < .7 else .04, .01, .010)
        z += h
    for bx, bz, bl in buchi:
        bh = bl * .75
        for sx in (-1, 1): scatola(st, 'ferro', bx + sx * (bl / 2 + .035), -.10, bz, .07, .34, bh + .14); scatola(st, 'feritoia', bx + sx * (bl / 2 + .004), -.22, bz, .012, .10, bh)
        for sz in (-1, 1): scatola(st, 'ferro', bx, -.10, bz + sz * (bh / 2 + .035), bl + .14, .34, .07); scatola(st, 'feritoia', bx, -.22, bz + sz * (bh / 2 + .004), bl, .10, .012)
        scatola(st, 'nero', bx, -.16, bz, bl, .02, bh)
        for i in range(3): tubo(st, 'ferro', [(bx + bl * (.22 + i * .1), -.27, bz - bh / 2 - .036), (bx + bl * (.22 + i * .1), -.295, bz - bh / 2 - .036)], .014, 10)
    for i in range(34):   # i cavi che cadono davanti
        xa, xb = R.random() * W, R.random() * W * 1.02
        xa, xb = (.02 + xa * .11, .02 + xb * .11) if i % 3 else (.93 + xa * .06, .93 + xb * .06)   # ai lati: gli schermi restano liberi
        w = .006 + R.random() ** 2 * .022; P = [(xa + (xb - xa) * j / 30 + .016 * math.sin(j * .5 + i), -.30 - R.random() * .004 - w, H + .05 - j / 30 * (H + .1)) for j in range(31)]; tubo(st, 'cavo', P, w, 8)
    monta(); area('rosone', (3.4, 1.0, 1.7), (.4, 0, 1.2), 1.6, 700, (1.0, .10, .05)); area('davanti', (2.6, -2.2, 2.0), (.4, 0, 1.2), 1.2, 210, (1.0, .10, .055)); mondo((.02, .002, .001), .3)
    camera((W / 2, -5, H / 2), orto=H); sc.camera.data.sensor_fit = 'VERTICAL'; rd.resolution_x = round(W * PPU); rd.resolution_y = round(H * PPU); return True


mat('nero', (0, 0, 0), 1.0, nebbia=0)
trasparente = navata() if '-lontano' in PEZZO or '-cavi' in PEZZO else {'altare': altare, 'altare-neon': altare, 'cornice': cornice, 'torre': torre}[PEZZO]()
rendi(os.path.join(USCITA, PEZZO + '.png'), CAMPIONI, trasparente)
print('FATTO', PEZZO, rd.resolution_x, rd.resolution_y, 'facce', sum(len(o.data.polygons) for o in sc.objects if o.type == 'MESH'))
