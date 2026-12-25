"""I NEURONI di liminal.exe: il nervo che scende dall'occhio, passa accanto alla lettera e si apre in quattro cellule, una per sito.
Uso, dalla cartella del sito, col Python che ha dentro Blender (bpy):   python tools/liminal-forgia/neuroni.py largo|alto
Scrive liminal/neuroni-<formato>.bin (lo legge liminal/corridoio.js). Misure: lo schermo e' alto 8.4; il centro della rete e' 0,0,0;
il corridoio comincia a z = -14. In Blender: x a destra, y verso il fondo (-z), z in su."""
import tempfile, os
import sys, math, random, struct, os, gzip
import bpy, numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

FMT = sys.argv[-1] if sys.argv[-1] in ('largo', 'alto') else 'largo'; ALTO = FMT == 'alto'
# le cellule: centro (x, y in su, z verso chi guarda) e semiassi
CEL = [(-.62, 2.95, 0, 1.12, .60), (.62, 1.38, .1, 1.12, .60), (-.62, -1.38, .1, 1.12, .60), (.62, -2.95, 0, 1.12, .60)] if ALTO else \
      [(-5.15, .75, -.1, 1.50, .82), (-2.02, -1.25, .15, 1.50, .82), (2.02, 1.10, .15, 1.50, .82), (5.15, -.85, -.1, 1.50, .82)]
XN = -1.62 if ALTO else -3.75            # dove corre il nervo accanto alla lettera
random.seed(7 if ALTO else 11); R = random.random
def rr(a, b): return a + (b - a) * R()
V = Vector
rami = []        # ogni ramo: lista di (punto, raggio, s, chi)
def dentro(p, margine=1.0):              # quanto un punto e' dentro una cellula (che non sia la sua)
    m = 9
    for i, c in enumerate(CEL): m = min(m, (((p.x - c[0]) / (c[3] * margine)) ** 2 + ((p.y - c[1]) / (c[4] * margine)) ** 2) ** .5)
    return m
def ramo(p, d, r, lung, s, chi, liv, rmin=.017):
    """un dendrite: cammina, trema, si assottiglia, si divide"""
    pt = [(p.copy(), r, s, chi)]; fatto = 0; passo = .085; r0 = r; tors = V((rr(-1, 1), rr(-1, 1), rr(-1, 1)))
    prossimo = rr(.20, .38) * lung
    while fatto < lung:
        k = fatto / lung; n = noise.noise_vector(p * .9 + V((chi * 7.1, liv * 3.3, 0))) + noise.noise_vector(p * 2.7) * .5
        d = (d + n * .20 + tors * .018).normalized()
        # via dalle altre cellule (se le passa davanti), dal buco in mezzo, e non troppo verso chi guarda
        for i, c in enumerate(CEL):
            if i == chi and fatto < 1: continue
            q = V(((p.x - c[0]) / (c[3] * 1.18), (p.y - c[1]) / (c[4] * 1.25), 0)); L = q.length
            if L < 1.25: d = (d + V((q.x / c[3], q.y / c[4], -.55)) * (1.25 - L) * .9).normalized()
        c0 = V((p.x / (.95 if not ALTO else .8), p.y / (.95 if not ALTO else .45), 0))
        if c0.length < 1.25: d = (d + c0 * (1.3 - c0.length) * .35).normalized()
        if p.z > .55: d.z -= .16
        if p.z < -2.4: d.z += .1
        p = p + d * passo; fatto += passo; r = max(rmin, r0 * ((1 - k) ** 1.15 * .72 + .28 * math.exp(-fatto * 5)) * (1 + .10 * noise.noise(p * 5)))
        pt.append((p.copy(), r, s + fatto, chi))
        if fatto > prossimo and liv < 4 and r > rmin * 1.15:
            prossimo = fatto + rr(.16, .32) * lung; a = rr(.40, .90) * (1 if R() < .5 else -1); asse = V((rr(-.5, .5), rr(-.5, .5), 1)).normalized()
            d2 = d.copy(); d2.rotate(__import__('mathutils').Quaternion(asse, a)); ramo(p, d2, r * rr(.62, .85), (lung - fatto) * rr(.6, 1.0) + .25, s + fatto, chi, liv + 1, rmin)
            d.rotate(__import__('mathutils').Quaternion(asse, -a * .4))
        if liv and R() < .10 and r < .05:     # le spine: piccole gemme sul ramo
            q = p + V((rr(-1, 1), rr(-1, 1), rr(-1, 1))).normalized() * (r + .035); rami.append([(p, r * .6, s + fatto, chi), (q, .024, s + fatto + .04, chi)])
    rami.append(pt)
def curva(P, r, s0, chi, n=60, trem=.10, seme=0):
    """un assone: passa per i punti dati, liscio (Catmull-Rom), coi suoi rigonfiamenti"""
    Q = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; o = []; s = s0; prima = None; tot = len(P) - 1
    for i in range(tot):
        a, b, c, d = Q[i:i + 4]; m = max(6, int((c - b).length / .09))
        for j in range(m + (i == tot - 1)):
            t = j / m; p = .5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
            p = p + noise.noise_vector(p * .8 + V((seme * 5.7, 0, 0))) * trem + noise.noise_vector(p * 2.6 + V((0, seme * 3, 0))) * trem * .35
            if prima is not None: s += (p - prima).length
            prima = p; u = (i + t) / tot; rag = r(u) if callable(r) else r
            o.append((p, rag * (1 + .13 * math.sin(s * 3.1 + seme) + .10 * noise.noise(p * 4)), s, chi))
    rami.append(o); return s
def ciuffi(da, a, quanti, lung, r):       # le radichette che escono dal nervo
    tutti = [q for x in rami[da:a] for q in x[4:-4]]
    for _ in range(quanti):
        p, rag, s, chi = random.choice(tutti); d = V((rr(-1, 1), rr(-.9, .5), rr(-1, .3))).normalized(); ramo(p, d, min(rag * .55, r), rr(.4, 1) * lung, s, chi, 1, .013)

# ---- il nervo ottico: tre fibre intrecciate, dall'occhio alla rete ----
CIMA, NODO = 13.6, (4.55 if not ALTO else 4.35)
def nervo(k, dx, dz):
    P = [V((dx * 7.5, CIMA + 1.1, -.9)), V((dx * 2.6, CIMA - .35, -.7)), V((XN * .28 + dx, CIMA - 1.7, -.5 + dz)), V((XN * .86 - dx, 11.0, -.35 - dz)), V((XN + dx, 9.6, -.3 + dz)), V((XN * 1.03 - dx, 8.2, -.3 - dz)), V((XN * .97 + dx, 6.9, -.35 + dz)), V((XN * .62 - dx, 5.6, -.4)), V((XN * (.1 if not ALTO else -.1) + dx * .5, NODO, -.35))]
    return P
j0 = len(rami); fine = []
for k, (dx, dz, r) in enumerate([(-.12, .10, .115), (.11, -.09, .095), (.02, .14, .07)]): fine.append(curva(nervo(k, dx, dz), lambda u, r=r: r * (.55 + .45 * min(1, u * 6)), 0, 4, trem=.09, seme=k))
for k in range(9 if not ALTO else 6):          # le radici attaccate all'occhio
    x = rr(-1, 1) * (3.0 if not ALTO else 1.5); curva([V((x, CIMA + 1.25 + rr(0, .4), -1.0)), V((x * .62, CIMA + .15, -.85)), V((x * .16 + XN * .1, CIMA - 1.05, -.6)), V((XN * .5, CIMA - 2.1, -.45))], lambda u: .018 + .05 * u, 0, 4, trem=.22, seme=20 + k)
j1 = len(rami); ciuffi(j0, j1, 26 if not ALTO else 18, 1.25 if not ALTO else .8, .035); SN = max(fine)
# ---- dal nodo alle cellule ----
nodo = V((XN * (.1 if not ALTO else -.1), NODO, -.35)); SC = []
if ALTO: vie = [[V((-1.2, 3.9, -.3))], [V((1.55, 3.6, -.5)), V((1.62, 2.3, -.3))], [V((1.0, 3.9, -.9)), V((1.72, 1.2, -1.0)), V((.7, -.1, -.8)), V((-.9, -.35, -.5))], [V((-1.3, 3.6, -1.1)), V((-1.75, 1.2, -1.2)), V((-1.7, -1.6, -.8)), V((-.5, -2.25, -.5))]]
else: vie = [[V((-2.4, 3.5, -.5)), V((-4.4, 2.5, -.4))], [V((-1.0, 3.2, -.7)), V((-1.55, 1.2, -.5))], [V((.7, 3.5, -.6)), V((1.7, 2.7, -.3))], [V((1.7, 3.9, -.8)), V((4.3, 3.0, -.8)), V((5.3, 1.2, -.4))]]
for i, c in enumerate(CEL): SC.append(curva([nodo] + vie[i] + [V((c[0], c[1], c[2] - .1))], lambda u: .075 + .05 * u * u + .10 * max(0, u - .85) / .15, SN, i, trem=.12, seme=30 + i))
# ---- da una cellula all'altra ----
for a, b in ((0, 1), (1, 2), (2, 3)):
    A, B = CEL[a], CEL[b]; m = V(((A[0] + B[0]) / 2 + (0 if not ALTO else (1.25 if a == 0 else -1.2 if a == 2 else 1.5)), (A[1] + B[1]) / 2 + (-.55 if a == 1 and not ALTO else .25), -.75))
    if a == 1 and not ALTO: m = V((0, -1.75, -.9))
    curva([V((A[0], A[1], -.1)), m, V((B[0], B[1], -.1))], lambda u: .06 + .07 * abs(2 * u - 1) ** 3, SC[a], b, trem=.16, seme=50 + a)
# ---- i dendriti ----
for i, c in enumerate(CEL):
    n = 10 if not ALTO else 9; off = R()
    for k in range(n):
        a = (k + off + rr(-.22, .22)) / n * math.tau; d = V((math.cos(a), math.sin(a), rr(-.55, .18))).normalized()
        p = V((c[0] + math.cos(a) * c[3] * .72, c[1] + math.sin(a) * c[4] * .72, c[2] - .1)); ramo(p, d, rr(.15, .22) * (1 if not ALTO else .72), rr(2.0, 3.7) * (1 if not ALTO else .58), SC[i] + .6, i, 0)
# ---- le fibre che vanno nel corridoio: entrano dal soffitto ----
for k, (x, y) in enumerate([(-.9, 2.3), (.5, 2.6), (1.2, 2.0), (-.2, 2.9)] if not ALTO else [(-.7, 2.2), (.6, 2.4), (.1, 2.7)]):
    curva([nodo + V((0, -.1, -.1)), V((x * 1.3, y, -3)), V((x * .9, 1.35 + rr(-.1, .2), -8)), V((x * .7, 1.16, -13.5)), V((x * .7, 1.14, -16))], lambda u: .07 - .02 * u, SN, 4, trem=.14, seme=70 + k)
print('rami', len(rami), 'punti', sum(len(x) for x in rami))

# ---- la pelle: tubi + cellule, fusi insieme ----
bpy.ops.wm.read_factory_settings(use_empty=True); vs, fs = [], []
def tubo(pt, lati=8):
    b = len(vs); up = V((.3, .2, 1)).normalized()
    for i, (p, r, s, c) in enumerate(pt):
        t = (pt[min(i + 1, len(pt) - 1)][0] - pt[max(i - 1, 0)][0]).normalized(); u = t.cross(up); u = u.normalized() if u.length > 1e-3 else V((1, 0, 0)); w = t.cross(u)
        for j in range(lati): a = j / lati * math.tau; vs.append(p + (u * math.cos(a) + w * math.sin(a)) * r)
    for i in range(len(pt) - 1):
        for j in range(lati): a, c = b + i * lati + j, b + i * lati + (j + 1) % lati; fs.append((a, c, c + lati, a + lati))
    fs.append(tuple(b + j for j in reversed(range(lati)))); fs.append(tuple(b + (len(pt) - 1) * lati + j for j in range(lati)))
for x in rami:
    if len(x) > 1: tubo(x)
for i, c in enumerate(CEL):
    b = len(vs); N, M = 28, 44; pz = c[4] * .72
    for a in range(N + 1):
        th = math.pi * a / N
        for m in range(M):
            f = math.tau * m / M; q = V((math.sin(th) * math.cos(f), math.cos(th), math.sin(th) * math.sin(f)))
            g = 1 + .10 * noise.noise(q * 1.5 + V((i * 9, 0, 0))) + .035 * noise.noise(q * 4 + V((i * 5, 0, 0))); vs.append(V((c[0] + q.x * c[3] * g, c[1] + q.y * c[4] * g, c[2] - .05 + q.z * pz * g)))
    for a in range(N):
        for m in range(M): p, q = b + a * M + m, b + a * M + (m + 1) % M; fs.append((p, q, q + M, p + M))
me = bpy.data.meshes.new('n'); me.from_pydata([v[:] for v in vs], [], fs); me.update(); o = bpy.data.objects.new('n', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
def mod(t, **k):
    m = o.modifiers.new(t, t)
    for a, b in k.items(): setattr(m, a, b)
    bpy.ops.object.modifier_apply(modifier=m.name)
mod('REMESH', mode='VOXEL', voxel_size=.019 if not ALTO else .0165, use_smooth_shade=True); print('voxel', len(o.data.polygons)); mod('SMOOTH', factor=.6, iterations=5)
TETTO = 66000 if not ALTO else 48000; mod('DECIMATE', ratio=min(1, TETTO / (2 * len(o.data.polygons)))); mod('TRIANGULATE')
me = o.data; n = len(me.vertices); P = np.empty(n * 3, 'f'); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); N = np.empty(n * 3, 'f'); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3); T = np.empty(len(me.polygons) * 3, 'i'); me.polygons.foreach_get('vertices', T); T = T.reshape(-1, 3)
# di chi e' ogni punto, e a che distanza sta dall'occhio lungo il nervo
tutti = [(q[0], q[1], q[2], q[3]) for x in rami for q in x]; kd = KDTree(len(tutti))
for i, q in enumerate(tutti): kd.insert(q[0], i)
kd.balance(); S = np.empty(n, 'f'); C = np.empty(n, 'i'); K = np.zeros(n, 'f')
for i in range(n):
    p = V(P[i].tolist()); best = min(kd.find_n(p, 6), key=lambda h: h[2] - tutti[h[1]][1]); q = tutti[best[1]]; S[i] = q[2]; C[i] = q[3]
    for j, c in enumerate(CEL):
        e = math.sqrt(((p.x - c[0]) / c[3]) ** 2 + ((p.y - c[1]) / c[4]) ** 2 + ((p.z - c[2]) / (c[4] * .72)) ** 2)
        K[i] = max(K[i], 1 - max(0, e - 1.08) / .5)
        if e < 1.12: C[i] = j; S[i] = SC[j] + (p - V(c[:3])).length * .5
# l'ombra che le cose si fanno da vicino
bv = BVHTree.FromPolygons(P.tolist(), T.tolist()); dirs = []
for i in range(20): a = i * 2.399963; h = 1 - 2 * (i + .5) / 20; q = math.sqrt(1 - h * h); dirs.append(V((math.cos(a) * q, h, math.sin(a) * q)))
A = np.empty(n, 'f')
for i in range(n):
    nn = V(N[i].tolist()); p = V(P[i].tolist()) + nn * .02; t = w = 0
    for d in dirs:
        c = d.dot(nn)
        if c < .1: continue
        w += c; h = bv.ray_cast(p, d, .8)
        if h[0] is not None: t += c * (1 - h[3] / .8)
    A[i] = 1 - t / max(w, 1e-3)
# ---- il file: 'NEUR', punti, triangoli, cellule, lunghezza; poi i punti (12 byte) e gli indici (16 bit a pezzi, o 32) ----
print('punti', n, 'triangoli', len(T), 's', S.min(), S.max()); assert n < 65536
sm = float(S.max()); q = np.clip(np.round(P * 1500), -32767, 32767).astype('<i2'); nn = np.clip(np.round(N * 127), -127, 127).astype('i1')
# si riordina per triangoli vicini: la scheda video lavora meno
buf = np.zeros(n, dtype=[('p', '<i2', 3), ('s', '<u2'), ('n', 'i1', 3), ('c', 'u1'), ('a', 'u1'), ('x', 'u1', 3)]); buf['p'] = q; buf['s'] = np.round(S / sm * 65535).astype('<u2'); buf['n'] = nn; buf['c'] = C; buf['a'] = np.round(np.clip(A, 0, 1) * 255); buf['x'][:, 0] = np.round(np.clip(K, 0, 1) * 255)      # x[0]: quanto e' corpo della cellula
f = f'liminal/neuroni-{FMT}.bin'; F = gzip.open(f, 'wb', 9); F.write(struct.pack('<4sIIf', b'NEUR', n, len(T), sm)); F.write(np.array([[c[0], c[1], c[2], c[3], c[4]] for c in CEL], '<f4').tobytes()); F.write(buf.tobytes()); F.write(T.astype('<u2').tobytes()); F.close(); print(f, os.path.getsize(f))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(tempfile.gettempdir(), f'neuroni-{FMT}.blend'))
